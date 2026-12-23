import React, { useState } from 'react';
import { clearTexturePack, importTexturePack, useTexturePackInfo } from '../engine/texturePack';
import { soundEngine } from '../audio/soundEngine';

export const TexturePackSection: React.FC = () => {
  const { count, imported } = useTexturePackInfo();
  const [message, setMessage] = useState('');

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMessage('Đang nạp...');
    try {
      const n = await importTexturePack(file);
      setMessage(n ? `Đã nhập ${n} ảnh.` : 'Không thấy ảnh đúng tên trong tệp zip.');
    } catch {
      setMessage('Không đọc được tệp. Hãy chọn tệp .zip.');
    }
  };

  return (
    <div className="border-t border-[#2C241B]/30 pt-3">
      <div className="font-semibold mb-1">Gói hình ảnh (texture)</div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="px-3 py-1.5 text-xs border border-[#2C241B] cursor-pointer hover:bg-[#2C241B]/10">
          <span>Nhập tệp .zip</span>
          <input type="file" accept=".zip,application/zip" onChange={pick} className="sr-only" />
        </label>
        {imported && (
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              setMessage('');
              void clearTexturePack();
            }}
            className="px-3 py-1.5 text-xs border border-[#B8251E] text-[#B8251E]"
          >
            Dùng lại hình gốc
          </button>
        )}
        <span className="text-xs">{message || (count ? `Đang dùng ${count} ảnh.` : 'Đang dùng hình gốc.')}</span>
      </div>
      <p className="text-[11px] mt-1 opacity-75">Thư mục trong zip: characters, objects, tiles, portraits, items. Chỉ lưu trên máy này.</p>
    </div>
  );
};
