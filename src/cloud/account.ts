/** Gọi API tài khoản (cloudflare/worker.js) và gộp tiến trình giữa máy và máy chủ. */
import { SaveSlotRecord } from '../types/game';

export interface Session {
  username: string;
  token: string;
}

export interface Archive {
  docs: string[];
  secrets: string[];
  totalDefeats: number;
}

export interface Progress {
  saves: SaveSlotRecord[];
  archive: Archive;
}

const SESSION_KEY = 'nldt_session_v1';

export function loadSession(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    return s?.username && s?.token ? s : null;
  } catch {
    return null;
  }
}

export function storeSession(session: Session | null) {
  try {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

const MESSAGES: Record<string, string> = {
  bad_username: 'Tên đăng nhập gồm 3–24 ký tự: chữ không dấu, số, dấu chấm hoặc gạch dưới.',
  bad_password: 'Mật khẩu cần ít nhất 6 ký tự.',
  taken: 'Tên đăng nhập này đã có người dùng.',
  wrong: 'Sai tên đăng nhập hoặc mật khẩu.',
  locked: 'Nhập sai quá nhiều lần. Hãy thử lại sau 15 phút.',
  too_many: 'Đăng ký quá nhiều lần. Hãy thử lại sau.',
  expired: 'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.',
};

export class ApiError extends Error {
  constructor(public code: string) {
    super(MESSAGES[code] ?? 'Không kết nối được máy chủ. Tiến trình vẫn được lưu trên máy này.');
  }
}

async function call<T>(path: string, method: string, body?: unknown, token?: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/${path}`, {
      method,
      headers: {
        'content-type': 'application/json',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('network');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new ApiError(data?.error ?? 'network');
  return data as T;
}

export const register = (username: string, password: string) =>
  call<Session>('register', 'POST', { username, password });
export const login = (username: string, password: string) =>
  call<Session>('login', 'POST', { username, password });
export const logout = (session: Session) => call('logout', 'POST', {}, session.token);
export const syncProgress = (session: Session, progress: Progress) =>
  call<Progress>('progress', 'PUT', progress, session.token);

/** Mỗi ô lưu lấy bản mới hơn, tư liệu đã mở thì cộng dồn (cùng quy tắc với máy chủ). */
export function mergeSaves(local: SaveSlotRecord[], remote: SaveSlotRecord[]): SaveSlotRecord[] {
  let changed = false;
  const next = local.map((mine) => {
    const theirs = remote.find((r) => r.slot === mine.slot)?.data;
    if (theirs && theirs.updatedAt > (mine.data?.updatedAt ?? 0)) {
      changed = true;
      return { slot: mine.slot, data: theirs };
    }
    return mine;
  });
  return changed ? next : local;
}

export function mergeArchive(local: Archive, remote: Archive): Archive {
  const docs = [...new Set([...local.docs, ...remote.docs])];
  const secrets = [...new Set([...local.secrets, ...remote.secrets])];
  const totalDefeats = Math.max(local.totalDefeats, remote.totalDefeats);
  return docs.length === local.docs.length &&
    secrets.length === local.secrets.length &&
    totalDefeats === local.totalDefeats
    ? local
    : { docs, secrets, totalDefeats };
}
