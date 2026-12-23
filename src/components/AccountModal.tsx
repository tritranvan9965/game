import React, { useState } from 'react';

interface AccountModalProps {
  username: string | null;
  status: string;
  onSubmit: (mode: 'login' | 'register', username: string, password: string) => Promise<void>;
  onLogout: () => Promise<void>;
  onClose: () => void;
}

const inputClass =
  'mt-1 w-full px-3 py-2 [@media(max-height:500px)]:py-1.5 bg-[#14110E] border border-[#EAE2D0]/35 text-[#EAE2D0] text-base focus:outline-none focus:border-[#D49B42]';

export const AccountModal: React.FC<AccountModalProps> = ({ username, status, onSubmit, onLogout, onClose }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const isRegister = mode === 'register';
  // Cùng quy tắc với máy chủ, để báo lỗi ngay tại chỗ
  const nameOk = /^[a-z0-9_.]{3,24}$/.test(name.trim().toLowerCase());
  const passOk = password.length >= 6;

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setConfirm('');
    setError('');
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !password) return setError('Hãy nhập tên đăng nhập và mật khẩu.');
    if (isRegister) {
      if (!nameOk) return setError('Tên đăng nhập gồm 3–24 ký tự: chữ không dấu, số, dấu chấm hoặc gạch dưới.');
      if (!passOk) return setError('Mật khẩu cần ít nhất 6 ký tự.');
      if (password !== confirm) return setError('Hai lần nhập mật khẩu chưa giống nhau.');
    }
    void run(() => onSubmit(mode, name.trim(), password));
  };
  const [busy, setBusy] = useState(false);

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await task();
      setPassword('');
      setConfirm('');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Tài Khoản"
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 overflow-y-auto"
      // Không để phím gõ trong ô nhập kích hoạt phím tắt của game
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Escape') onClose();
      }}
    >
      <div className="w-full max-w-sm [@media(max-height:500px)]:max-w-xl ink-panel p-5 sm:p-6 [@media(max-height:500px)]:!p-4 text-[#EAE2D0] my-auto">
        <h2 className="font-display font-bold text-2xl [@media(max-height:500px)]:text-xl">
          {username ? 'Tài Khoản' : isRegister ? 'Tạo Tài Khoản' : 'Đăng Nhập'}
        </h2>
        <p className="text-xs text-[#9E9382] mt-1 mb-3 [@media(max-height:500px)]:mb-2">
          {username
            ? 'Tiến trình chơi được giữ theo tài khoản này.'
            : isRegister
              ? 'Lưu tiến trình để chơi tiếp trên máy khác. Không cần email.'
              : 'Đăng nhập để lấy lại tiến trình đã lưu.'}
        </p>

        {username ? (
          <>
            <p className="text-sm mb-1">
              <span>Đang đăng nhập: </span>
              <strong className="text-[#D49B42]">{username}</strong>
            </p>
            <p className="text-xs text-[#9E9382] mb-4">{status}</p>
            <p className="text-xs text-[#9E9382] mb-4">Đăng xuất sẽ xóa tiến trình khỏi máy này; bản trên tài khoản vẫn giữ.</p>
            {error && <p className="text-sm text-[#FF6B5B] mb-3">{error}</p>}
            <div className="flex gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => run(onLogout)}
                className="flex-1 px-4 py-2 border border-[#EAE2D0]/35 text-sm hover:border-[#D49B42] disabled:opacity-50"
              >
                Đăng Xuất
              </button>
              <button type="button" onClick={onClose} className="flex-1 px-4 py-2 bg-[#B8251E] text-sm font-semibold">
                Đóng
              </button>
            </div>
          </>
        ) : (
          <form noValidate onSubmit={submit}>
            <div className="[@media(max-height:500px)]:grid [@media(max-height:500px)]:grid-cols-2 [@media(max-height:500px)]:gap-x-3">
              <label className="block text-xs text-[#9E9382] mb-3 [@media(max-height:500px)]:mb-2">
                <span>Tên đăng nhập</span>
                <input
                  autoFocus
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={24}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputClass}
                />
                {isRegister && (
                  <span className={`block mt-1 ${nameOk ? 'text-[#7BB875]' : ''}`}>
                    {nameOk ? '✓' : '•'} 3–24 ký tự: chữ không dấu, số, . hoặc _
                  </span>
                )}
              </label>
              <label className="block text-xs text-[#9E9382] mb-3 [@media(max-height:500px)]:mb-2">
                <span>Mật khẩu</span>
                <input
                  type={show ? 'text' : 'password'}
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  maxLength={100}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={inputClass}
                />
                {isRegister && (
                  <span className={`block mt-1 ${passOk ? 'text-[#7BB875]' : ''}`}>{passOk ? '✓' : '•'} Ít nhất 6 ký tự</span>
                )}
              </label>
              {isRegister && (
                <label className="block text-xs text-[#9E9382] mb-3 [@media(max-height:500px)]:mb-2">
                  <span>Nhập lại mật khẩu</span>
                  <input
                    type={show ? 'text' : 'password'}
                    autoComplete="new-password"
                    maxLength={100}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    className={inputClass}
                  />
                  {confirm && (
                    <span className={`block mt-1 ${confirm === password ? 'text-[#7BB875]' : 'text-[#FF6B5B]'}`}>
                      {confirm === password ? '✓ Khớp' : 'Chưa khớp'}
                    </span>
                  )}
                </label>
              )}
              <div className="self-center">
                <label className="flex items-center gap-2 text-xs text-[#9E9382] mb-3 [@media(max-height:500px)]:mb-2">
                  <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
                  <span>Hiện mật khẩu</span>
                </label>
              </div>
            </div>
            {isRegister && (
              <p className="text-xs text-[#D49B42] mb-3 [@media(max-height:500px)]:mb-2">
                Đừng dùng họ tên thật. Quên mật khẩu thì không lấy lại được.
              </p>
            )}
            {error && (
              <p role="alert" className="text-sm text-[#FF6B5B] mb-3 [@media(max-height:500px)]:mb-2">
                {error}
              </p>
            )}
            <div className="flex gap-3">
              <button type="button" onClick={onClose} className="px-4 py-2 border border-[#EAE2D0]/35 text-sm">
                Đóng
              </button>
              <button type="submit" disabled={busy} className="flex-1 px-4 py-2 bg-[#B8251E] text-sm font-semibold disabled:opacity-50">
                {busy ? 'Đang xử lý...' : isRegister ? 'Tạo Tài Khoản' : 'Đăng Nhập'}
              </button>
            </div>
            <p className="mt-3 [@media(max-height:500px)]:mt-2 text-xs text-center text-[#9E9382]">
              <span>{isRegister ? 'Đã có tài khoản? ' : 'Chưa có tài khoản? '}</span>
              <button
                type="button"
                onClick={() => switchMode(isRegister ? 'login' : 'register')}
                className="underline underline-offset-2 text-[#E8C547]"
              >
                {isRegister ? 'Đăng nhập' : 'Đăng ký'}
              </button>
            </p>
          </form>
        )}
      </div>
    </div>
  );
};
