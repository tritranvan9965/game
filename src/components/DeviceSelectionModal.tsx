import React from 'react';
import { Monitor, Smartphone } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';

interface DeviceSelectionModalProps {
  isOpen: boolean;
  currentChoice?: 'pc' | 'mobile';
  onSelect: (choice: 'pc' | 'mobile') => void;
  onClose?: () => void;
}

export const DeviceSelectionModal: React.FC<DeviceSelectionModalProps> = ({
  isOpen,
  currentChoice = 'pc',
  onSelect,
  onClose,
}) => {
  if (!isOpen) return null;

  const handlePick = (choice: 'pc' | 'mobile') => {
    soundEngine.unlock();
    soundEngine.playStampSuccess();
    onSelect(choice);
  };

  const options = [
    { id: 'pc', Icon: Monitor, title: 'Máy tính', note: 'Bàn phím & chuột' },
    { id: 'mobile', Icon: Smartphone, title: 'Điện thoại / Bảng', note: 'Cần điều khiển cảm ứng' },
  ] as const;

  return (
    <div
      role="dialog"
      aria-label="Chọn thiết bị chơi game"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 pointer-events-auto animate-fade-in"
    >
      <div className="w-full max-w-md max-h-full overflow-y-auto ink-panel text-[#EAE2D0] p-5">
        <h2 className="font-display font-bold text-xl text-center mb-4">Bạn chơi trên thiết bị nào?</h2>

        <div className="grid grid-cols-2 gap-3">
          {options.map(({ id, Icon, title, note }) => (
            <button
              key={id}
              type="button"
              aria-pressed={currentChoice === id}
              onClick={() => handlePick(id)}
              className={`flex flex-col items-center text-center px-2 py-4 border-2 transition-colors ${
                currentChoice === id
                  ? 'border-[#D49B42] bg-[#B8251E]/20'
                  : 'border-[#EAE2D0]/20 bg-[#1A1612] hover:border-[#D49B42]/70'
              }`}
            >
              <Icon className="w-8 h-8 text-[#E8C547] mb-2" />
              <span className="font-display font-bold text-sm sm:text-base">{title}</span>
              <span className="text-xs text-[#9E9382] mt-1">{note}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 mt-4 text-xs text-[#9E9382]">
          <span>Đổi lại được bất cứ lúc nào.</span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 border border-[#EAE2D0]/30 text-[#EAE2D0] hover:border-[#D49B42] transition-colors"
            >
              Đóng
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
