// API tài khoản và tiến trình: Cloudflare Worker + D1.
// Mật khẩu băm PBKDF2; phiên đăng nhập chỉ lưu dạng băm. Không thu email hay tên thật.

const DAY = 86_400_000;
const SESSION_MS = 30 * DAY;
const MAX_BODY = 64 * 1024;
const enc = new TextEncoder();

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
const fail = (status, error) => json({ error }, status);

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const random = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha256 = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));

async function hashPassword(password, salt) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return hex(
    await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 100_000 },
      key,
      256
    )
  );
}

function sameText(a, b) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function openSession(env, userId) {
  const token = random(32);
  await env.DB.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
    .bind(await sha256(token), userId, Date.now() + SESSION_MS)
    .run();
  return token;
}

async function sessionUser(request, env) {
  const token = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
  if (!token) return null;
  return env.DB.prepare(
    'SELECT u.id, u.username, u.progress FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?'
  )
    .bind(await sha256(token), Date.now())
    .first();
}

/** Gộp hai bản tiến trình: mỗi ô lưu lấy bản mới hơn, tư liệu đã mở thì cộng dồn. */
function mergeProgress(a, b) {
  const list = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 300) : []);
  const slot = (p, n) => {
    const d = Array.isArray(p?.saves) ? p.saves.find((r) => r?.slot === n)?.data : null;
    return d && typeof d === 'object' ? d : null;
  };
  return {
    saves: [1, 2, 3].map((n) => {
      const x = slot(a, n);
      const y = slot(b, n);
      return { slot: n, data: (Number(y?.updatedAt) || 0) > (Number(x?.updatedAt) || 0) ? y : x ?? y };
    }),
    archive: {
      docs: [...new Set([...list(a?.archive?.docs), ...list(b?.archive?.docs)])],
      secrets: [...new Set([...list(a?.archive?.secrets), ...list(b?.archive?.secrets)])],
      totalDefeats: Math.max(Number(a?.archive?.totalDefeats) || 0, Number(b?.archive?.totalDefeats) || 0),
    },
  };
}

async function readBody(request) {
  const text = await request.text();
  if (text.length > MAX_BODY) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export default {
  async fetch(request, env) {
    const route = `${request.method} ${new URL(request.url).pathname}`;
    try {
      if (route === 'POST /api/register') {
        const body = await readBody(request);
        const username = String(body?.username || '').trim().toLowerCase();
        const password = String(body?.password || '');
        if (!/^[a-z0-9_.]{3,24}$/.test(username)) return fail(400, 'bad_username');
        if (password.length < 6 || password.length > 100) return fail(400, 'bad_password');

        const ip = request.headers.get('x-forwarded-for')?.split(',')[0] || request.headers.get('cf-connecting-ip') || '';
        const ipHash = await sha256('signup:' + ip);
        await env.DB.prepare('DELETE FROM signups WHERE at < ?').bind(Date.now() - 3_600_000).run();
        // Để rộng vì cả phòng máy của trường có thể chung một địa chỉ
        const { n } = await env.DB.prepare('SELECT COUNT(*) AS n FROM signups WHERE ip_hash = ?').bind(ipHash).first();
        if (n >= 60) return fail(429, 'too_many');

        const salt = random(16);
        const made = await env.DB.prepare(
          'INSERT INTO users (username, salt, hash, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(username) DO NOTHING RETURNING id'
        )
          .bind(username, salt, await hashPassword(password, salt), Date.now())
          .first();
        if (!made) return fail(409, 'taken');
        await env.DB.prepare('INSERT INTO signups (ip_hash, at) VALUES (?, ?)').bind(ipHash, Date.now()).run();
        return json({ username, token: await openSession(env, made.id) });
      }

      if (route === 'POST /api/login') {
        const body = await readBody(request);
        const username = String(body?.username || '').trim().toLowerCase();
        const password = String(body?.password || '').slice(0, 100);
        const user = await env.DB.prepare('SELECT * FROM users WHERE username = ?').bind(username).first();
        if (!user) return fail(401, 'wrong');
        if (user.locked_until > Date.now()) return fail(429, 'locked');
        if (!sameText(await hashPassword(password, user.salt), user.hash)) {
          const failed = user.failed + 1;
          await env.DB.prepare('UPDATE users SET failed = ?, locked_until = ? WHERE id = ?')
            .bind(failed >= 8 ? 0 : failed, failed >= 8 ? Date.now() + 15 * 60_000 : 0, user.id)
            .run();
          return fail(401, 'wrong');
        }
        await env.DB.prepare('UPDATE users SET failed = 0, locked_until = 0 WHERE id = ?').bind(user.id).run();
        await env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(Date.now()).run();
        return json({ username, token: await openSession(env, user.id) });
      }

      if (route === 'POST /api/logout') {
        const token = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
        if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(token)).run();
        return json({ ok: true });
      }

      if (route === 'PUT /api/progress') {
        const user = await sessionUser(request, env);
        if (!user) return fail(401, 'expired');
        const body = await readBody(request);
        if (!body) return fail(400, 'bad_data');
        const merged = mergeProgress(user.progress ? JSON.parse(user.progress) : null, body);
        const text = JSON.stringify(merged);
        if (text.length > MAX_BODY) return fail(413, 'bad_data');
        await env.DB.prepare('UPDATE users SET progress = ? WHERE id = ?').bind(text, user.id).run();
        return json(merged);
      }

      return fail(404, 'not_found');
    } catch (e) {
      console.error(e);
      return fail(500, 'server');
    }
  },
};
