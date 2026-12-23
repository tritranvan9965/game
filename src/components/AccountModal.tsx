import React, { useState } from 'react';

interface AccountModalProps {
  username: string | null;
  status: string;
  onSubmit: (mode: 'login' | 'register', username: string, password: string) => Promise<void>;
  onLogout: () => Promise<void>;
  onClose: () => void;
}

const inputClass =
  'w-full px-3 py-2 bg-[#14110E] border border-[#EAE2D0]/35 text-[#EAE2D0] text-base focus:outline-none focus:border-[#D49B42]';

export const AccountModal: React.FC<AccountModalProps> = ({ username, status, onSubmit, onLogout, onClose }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await task();
      setPassword('');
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
      <div className="w-full max-w-sm ink-panel p-5 sm:p-6 text-[#EAE2D0] my-auto">
        <h2 className="font-display font-bold text-2xl mb-3">Tài Khoản</h2>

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
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void run(() => onSubmit(mode, name, password));
            }}
          >
            <div className="grid grid-cols-2 gap-2 mb-4">
              {([['login', 'Đăng Nhập'], ['register', 'Đăng Ký']] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={mode === id}
                  onClick={() => {
                    setMode(id);
                    setError('');
                  }}
                  className={`py-1.5 text-sm border ${
                    mode === id ? 'bg-[#B8251E] border-[#B8251E] font-semibold' : 'border-[#EAE2D0]/30 text-[#9E9382]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <label className="block text-xs text-[#9E9382] mb-3">
              <span>Tên đăng nhập</span>
              <input
                autoFocus
                required
                autoComplete="username"
                autoCapitalize="none"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block text-xs text-[#9E9382] mb-3">
              <span>Mật khẩu</span>
              <input
                required
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
              />
            </label>
            {mode === 'register' && (
              <p className="text-xs text-[#9E9382] mb-3">
                Không cần email. Đừng dùng họ tên thật làm tên đăng nhập. Quên mật khẩu thì không lấy lại được.
              </p>
            )}
            {error && <p className="text-sm text-[#FF6B5B] mb-3">{error}</p>}
            <div className="flex gap-3">
              <button type="button" onClick={onClose} className="px-4 py-2 border border-[#EAE2D0]/35 text-sm">
                Đóng
              </button>
              <button type="submit" disabled={busy} className="flex-1 px-4 py-2 bg-[#B8251E] text-sm font-semibold disabled:opacity-50">
                {busy ? 'Đang xử lý...' : mode === 'login' ? 'Đăng Nhập' : 'Tạo Tài Khoản'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
