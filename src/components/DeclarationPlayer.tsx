import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';

const COMMONS = 'https://commons.wikimedia.org/wiki/File:';
const AUDIO_PAGE = COMMONS + 'Ho_Chi_Minh_reading_the_Proclamation_of_Independence_of_the_Democratic_Republic_of_Vietnam_on_2_September_1945.wav';

// There is no film with sound of the reading: real photographs of 2/9 play over the recording.
const PHOTOS = [
  { src: '/assets/history/tuyen_ngon_badinh.jpg', caption: 'Lễ đài tại Quảng trường Ba Đình ngày 2/9/1945.', page: COMMONS + 'Ba_Dinh_Square_September_2nd,_1945.jpg' },
  { src: '/assets/history/tuyen_ngon_quannhac.jpg', caption: 'Đoàn quân nhạc trong ngày Tuyên ngôn Độc lập.', page: COMMONS + 'Hanoi_TN%C4%90L_1945,_3.jpg' },
  { src: '/assets/history/history_ch3_badinh.jpg', caption: 'Các hàng ngũ trước lễ đài ngày 2/9/1945.', page: COMMONS + 'To%C3%A0n_c%E1%BA%A3nh_l%E1%BB%85_%C4%91%C3%A0i_t%E1%BA%A1i_Qu%E1%BA%A3ng_tr%C6%B0%E1%BB%9Dng_Ba_%C4%90%C3%ACnh_-_H%C3%A0_N%E1%BB%99i,_ng%C3%A0y_02-09-1945.jpg' },
];
const SECONDS_PER_PHOTO = 12;

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export const DeclarationPlayer: React.FC = () => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.9);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.9;
    // Browsers may refuse autoplay; the play button is then the way in
    audio.play().catch(() => {});
    return () => audio.pause();
  }, []);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
  };

  const index = Math.floor(time / SECONDS_PER_PHOTO) % PHOTOS.length;

  return (
    <figure className="border border-[#D49B42]/60 bg-[#14110E]">
      <audio
        ref={audioRef}
        src="/assets/history/tuyen_ngon_giong_doc.mp3"
        preload="auto"
        muted={muted}
        onPlay={() => {
          soundEngine.stopBgm();
          soundEngine.setAmbienceMode('quiet');
          setPlaying(true);
        }}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
      />
      <div className="relative aspect-video max-h-[52vh] [@media(max-height:500px)]:max-h-[34vh] w-full bg-black overflow-hidden">
        {PHOTOS.map((p, i) => (
          <img
            key={p.src}
            src={p.src}
            alt={p.caption}
            className={`absolute inset-0 w-full h-full object-contain transition-opacity duration-1000 ${i === index ? 'opacity-100' : 'opacity-0'}`}
          />
        ))}
        <a
          href={PHOTOS[index].page}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute right-0 bottom-0 bg-black/75 px-2 py-1 text-[10px] font-mono-tabular text-[#EAE2D0] underline underline-offset-2"
        >
          Ảnh: phạm vi công cộng · Wikimedia Commons
        </a>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 px-3 py-2 border-t border-[#EAE2D0]/15">
        <button type="button" onClick={toggle} aria-label={playing ? 'Tạm dừng' : 'Phát'} className="shrink-0 w-9 h-9 flex items-center justify-center bg-[#B8251E] hover:bg-[#D6342A]">
          {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        </button>
        <input
          type="range"
          aria-label="Vị trí bản thu"
          min={0}
          max={duration || 1}
          step={1}
          value={time}
          onChange={(e) => {
            if (audioRef.current) audioRef.current.currentTime = Number(e.target.value);
          }}
          className="flex-1 min-w-0 accent-[#B8251E]"
        />
        <span className="shrink-0 text-[11px] font-mono-tabular text-[#9E9382]">
          {clock(time)} / {clock(duration)}
        </span>
        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          aria-pressed={muted}
          aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          className="shrink-0 w-9 h-9 flex items-center justify-center border border-[#EAE2D0]/30 hover:border-[#D49B42]"
        >
          {muted ? <VolumeX className="w-4 h-4 text-[#D6342A]" /> : <Volume2 className="w-4 h-4" />}
        </button>
        <input
          type="range"
          aria-label="Âm lượng"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          onChange={(e) => {
            const v = Number(e.target.value);
            setVolume(v);
            setMuted(false);
            if (audioRef.current) audioRef.current.volume = v;
          }}
          className="w-16 sm:w-24 accent-[#B8251E]"
        />
      </div>

      <figcaption className="px-3 pb-2.5 text-xs leading-relaxed">
        <div className="font-semibold text-[#E8C547]">Tuyên ngôn Độc lập · {PHOTOS[index].caption}</div>
        <div className="text-[#9E9382]">
          Giọng đọc là bản đọc lại của Chủ tịch Hồ Chí Minh, thu sau năm 1954, không phải âm thanh thu tại Ba Đình ngày 2/9/1945.{' '}
          <a href={AUDIO_PAGE} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-[#E8C547]">
            Nguồn bản thu: Cổng Thông tin Chính phủ, qua Wikimedia Commons
          </a>
        </div>
      </figcaption>
    </figure>
  );
};
