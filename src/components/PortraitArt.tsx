import { useTexture } from '../engine/texturePack';
import { spriteForPortrait, spriteUrl } from '../engine/sprites';
import React from 'react';
import { InventoryItem, PortraitId, PortraitMood } from '../types/game';

interface PortraitProps {
  portrait: PortraitId;
  mood: PortraitMood;
  gender?: 'nam' | 'nu';
  isSpeaking?: boolean;
  /** Tên người nói, để chọn đúng dáng khi nhiều người chung mã chân dung */
  speaker?: string;
}

const DrawnPortrait: React.FC<PortraitProps> = ({
  portrait,
  mood,
  gender = 'nam',
  isSpeaking = false,
}) => {
  const accent =
    mood === 'hostile'
      ? '#D6342A'
      : mood === 'hopeful'
      ? '#D49B42'
      : mood === 'tears'
      ? '#8EA4B8'
      : '#EAE2D0';

  const renderCharacter = () => {
    switch (portrait) {
      case 'chi_hanh':
        return (
          <g>
            {/* Khăn mỏ quạ / tóc búi */}
            <path d="M28 52 C28 24, 72 24, 72 52 L76 86 L24 86 Z" fill="#1C1917" stroke="#EAE2D0" strokeWidth="1.5" />
            <ellipse cx="50" cy="48" rx="16" ry="19" fill="#D9CEB8" stroke="#161412" strokeWidth="1.5" />
            {/* Áo nâu cổ đứng */}
            <path d="M24 88 C28 70, 72 70, 76 88 Z" fill="#2B241E" stroke="#EAE2D0" strokeWidth="1.4" />
            {/* Mắt sắc bén */}
            <path d="M39 45 L46 46" stroke="#161412" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M54 46 L61 45" stroke="#161412" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="43" cy="48" r="1.7" fill="#161412" />
            <circle cx="57" cy="48" r="1.7" fill="#161412" />
            <path d={mood === 'hopeful' ? 'M45 58 Q50 61 55 58' : 'M45 59 L55 59'} stroke="#161412" strokeWidth="1.7" fill="none" />
          </g>
        );
      case 'ba_tu':
        return (
          <g>
            <path d="M28 48 C28 26, 72 26, 72 48" fill="#6E665B" stroke="#EAE2D0" strokeWidth="1.4" />
            <ellipse cx="50" cy="50" rx="16" ry="19" fill="#CFC4AE" stroke="#161412" strokeWidth="1.5" />
            {/* Nếp nhăn & mắt buồn */}
            <path d="M38 46 Q43 49 47 46" stroke="#161412" strokeWidth="1.7" fill="none" />
            <path d="M53 46 Q57 49 62 46" stroke="#161412" strokeWidth="1.7" fill="none" />
            <path d="M45 60 Q50 57 55 60" stroke="#161412" strokeWidth="1.6" fill="none" />
            <path d="M24 88 C28 70, 72 70, 76 88 Z" fill="#3B352E" stroke="#EAE2D0" strokeWidth="1.3" />
          </g>
        );
      case 'nguoi_doi':
        return (
          <g>
            <ellipse cx="50" cy="48" rx="14" ry="18" fill="#BEB39D" stroke="#161412" strokeWidth="1.5" />
            <path d="M34 38 C38 26, 62 26, 66 38" fill="#2A2622" />
            {/* Hốc mắt sâu */}
            <ellipse cx="43" cy="47" rx="3.5" ry="2.5" fill="#2A2622" />
            <ellipse cx="57" cy="47" rx="3.5" ry="2.5" fill="#2A2622" />
            {mood === 'tears' && <path d="M43 50 L43 56 M57 50 L57 56" stroke="#8EA4B8" strokeWidth="1.6" />}
            <path d="M45 59 Q50 58 55 59" stroke="#161412" strokeWidth="1.6" fill="none" />
            <path d="M24 88 L34 68 L66 68 L76 88 Z" fill="#443D34" stroke="#9E9382" strokeWidth="1.2" />
          </g>
        );
      case 'cau_be_bao':
        return (
          <g>
            {/* Mũ cát két cũ */}
            <path d="M30 38 C34 22, 66 22, 70 38 L78 40 L26 40 Z" fill="#4A4237" stroke="#EAE2D0" strokeWidth="1.3" />
            <ellipse cx="50" cy="51" rx="14" ry="15" fill="#DDD2BC" stroke="#161412" strokeWidth="1.4" />
            <circle cx="44" cy="50" r="2" fill="#161412" />
            <circle cx="56" cy="50" r="2" fill="#161412" />
            <path d="M45 58 Q50 61 55 58" stroke="#161412" strokeWidth="1.5" fill="none" />
            <path d="M28 88 L34 68 L66 68 L72 88 Z" fill="#3B352D" stroke="#EAE2D0" strokeWidth="1.2" />
          </g>
        );
      case 'ke_dom_ngo':
        return (
          <g>
            {/* Mũ phớt và cổ áo ba đờ xuy */}
            <path d="M24 38 L76 38 L66 24 L34 24 Z" fill="#2A2622" stroke="#D6342A" strokeWidth="1.3" />
            <ellipse cx="50" cy="50" rx="15" ry="17" fill="#C9BEA8" stroke="#161412" strokeWidth="1.5" />
            <path d="M38 45 L46 48 M62 45 L54 48" stroke="#161412" strokeWidth="2.2" />
            <circle cx="43" cy="49" r="1.6" fill="#161412" />
            <circle cx="57" cy="49" r="1.6" fill="#161412" />
            <path d="M44 59 L56 57" stroke="#161412" strokeWidth="1.8" />
            <path d="M22 88 L32 64 L50 76 L68 64 L78 88 Z" fill="#5C5343" stroke="#EAE2D0" strokeWidth="1.3" />
          </g>
        );
      case 'linh_gac':
      case 'linh_nhat':
        return (
          <g>
            {/* Mũ sắt / mũ lưỡi trai kê-pi Nhật */}
            <path d="M28 40 C28 22, 72 22, 72 40 L75 43 L25 43 Z" fill="#3B3F2E" stroke="#EAE2D0" strokeWidth="1.4" />
            <rect x="46" y="28" width="8" height="8" rx="1" fill="#B8251E" />
            <ellipse cx="50" cy="52" rx="15" ry="16" fill="#D2C7B0" stroke="#161412" strokeWidth="1.5" />
            <path d="M39 48 L46 49 M54 49 L61 48" stroke="#161412" strokeWidth="2" />
            <circle cx="43" cy="51" r="1.6" fill="#161412" />
            <circle cx="57" cy="51" r="1.6" fill="#161412" />
            <path d="M45 61 L55 61" stroke="#161412" strokeWidth="1.8" />
            <path d="M24 88 L30 68 L70 68 L76 88 Z" fill="#3A3D2D" stroke="#EAE2D0" strokeWidth="1.3" />
          </g>
        );
      case 'bac_tho_in':
      case 'bac_tho_ca':
        return (
          <g>
            <path d="M31 44 C32 25, 68 25, 69 44" fill="#3A3530" stroke="#EAE2D0" strokeWidth="1.2" />
            <ellipse cx="50" cy="49" rx="16" ry="18" fill="#D4C7AF" stroke="#161412" strokeWidth="1.5" />
            {portrait === 'bac_tho_in' && (
              <>
                <circle cx="43" cy="48" r="5" fill="none" stroke="#161412" strokeWidth="1.5" />
                <circle cx="57" cy="48" r="5" fill="none" stroke="#161412" strokeWidth="1.5" />
                <line x1="48" y1="48" x2="52" y2="48" stroke="#161412" strokeWidth="1.5" />
              </>
            )}
            <circle cx="43" cy="48" r="1.7" fill="#161412" />
            <circle cx="57" cy="48" r="1.7" fill="#161412" />
            <path d="M42 58 Q50 56 58 58" stroke="#2D2722" strokeWidth="2.2" fill="none" />
            <path d="M22 88 L30 67 L70 67 L78 88 Z" fill="#2A2D34" stroke="#EAE2D0" strokeWidth="1.3" />
          </g>
        );
      case 'ba_ba':
        return (
          <g>
            <path d="M32 45 C32 24, 68 24, 68 45 L72 68 L28 68 Z" fill="#231F1D" stroke="#EAE2D0" strokeWidth="1.3" />
            <ellipse cx="50" cy="49" rx="15" ry="17" fill="#DFD4BE" stroke="#161412" strokeWidth="1.5" />
            <circle cx="43" cy="48" r="1.7" fill="#161412" />
            <circle cx="57" cy="48" r="1.7" fill="#161412" />
            <path d={mood === 'hopeful' ? 'M45 58 Q50 61 55 58' : 'M45 59 L55 59'} stroke="#161412" strokeWidth="1.7" fill="none" />
            <path d="M24 88 L32 67 L68 67 L76 88 Z" fill="#4C3B30" stroke="#EAE2D0" strokeWidth="1.3" />
          </g>
        );
      case 'hoc_sinh':
        return (
          <g>
            <path d="M32 44 C32 24, 68 24, 68 44" fill="#1D1A17" stroke="#EAE2D0" strokeWidth="1.3" />
            <ellipse cx="50" cy="49" rx="15" ry="17" fill="#E6DCC8" stroke="#161412" strokeWidth="1.5" />
            <circle cx="43" cy="48" r="1.8" fill="#161412" />
            <circle cx="57" cy="48" r="1.8" fill="#161412" />
            <path d="M45 58 Q50 61 55 58" stroke="#161412" strokeWidth="1.6" fill="none" />
            <path d="M24 88 L32 66 L68 66 L76 88 Z" fill={gender === 'nu' ? '#EAE2D0' : '#32302C'} stroke="#161412" strokeWidth="1.3" />
          </g>
        );
      case 'can_bo':
      case 'dien_gia':
        return (
          <g>
            <path d="M33 41 C33 24, 67 24, 67 41" fill="#1C1917" stroke="#EAE2D0" strokeWidth="1.3" />
            <ellipse cx="50" cy="49" rx="15" ry="17" fill="#DFD4BE" stroke="#161412" strokeWidth="1.5" />
            <path d="M39 44 L46 45 M54 45 L61 44" stroke="#161412" strokeWidth="2" />
            <circle cx="43" cy="48" r="1.8" fill="#161412" />
            <circle cx="57" cy="48" r="1.8" fill="#161412" />
            <path d="M44 58 Q50 62 56 58" stroke="#161412" strokeWidth="1.7" fill="none" />
            <path d="M22 88 L30 66 L70 66 L78 88 Z" fill="#2A2622" stroke="#D49B42" strokeWidth="1.3" />
            <rect x="61" y="72" width="11" height="6" fill="#B8251E" />
          </g>
        );
      case 'em_be':
        return (
          <g>
            <circle cx="50" cy="49" r="15" fill="#E3D9C4" stroke="#161412" strokeWidth="1.5" />
            <path d="M36 42 C39 30, 61 30, 64 42" fill="#1E1B18" />
            <circle cx="44" cy="49" r="1.9" fill="#161412" />
            <circle cx="56" cy="49" r="1.9" fill="#161412" />
            {mood === 'tears' ? (
              <>
                <path d="M44 52 L44 57 M56 52 L56 57" stroke="#8EA4B8" strokeWidth="1.8" />
                <ellipse cx="50" cy="58" rx="3.5" ry="2.5" fill="#161412" />
              </>
            ) : (
              <path d="M45 57 Q50 61 55 57" stroke="#161412" strokeWidth="1.7" fill="none" />
            )}
            <path d="M30 88 L35 66 L65 66 L70 88 Z" fill="#52463A" stroke="#EAE2D0" strokeWidth="1.2" />
          </g>
        );
      case 'narrator':
      default:
        return (
          <g>
            {/* Ngọn đèn hoa kỳ & Sao vàng ký ức */}
            <path d="M42 78 L58 78 L55 62 L45 62 Z" fill="#3A3126" stroke="#EAE2D0" strokeWidth="1.4" />
            <ellipse cx="50" cy="54" rx="10" ry="12" fill="rgba(212, 155, 66, 0.25)" stroke="#D49B42" strokeWidth="1.4" />
            <path d="M50 46 C53 51, 53 56, 50 58 C47 56, 47 51, 50 46 Z" fill="#D49B42" />
            <path d="M50 22 L53 31 L62 31 L55 36 L57 44 L50 39 L43 44 L45 36 L38 31 L47 31 Z" fill="none" stroke="#B8251E" strokeWidth="1.5" />
          </g>
        );
    }
  };

  const animClass =
    mood === 'hostile'
      ? 'animate-portrait-hostile'
      : mood === 'hopeful'
      ? 'animate-portrait-hopeful'
      : mood === 'tense'
      ? 'animate-portrait-tense'
      : mood === 'tears'
      ? 'animate-portrait-tears'
      : 'animate-portrait-calm';

  const particleColor =
    mood === 'hostile'
      ? '#D6342A'
      : mood === 'hopeful'
      ? '#E8C547'
      : mood === 'tears'
      ? '#8EA4B8'
      : '#D6342A';

  return (
    <svg viewBox="0 0 100 100" className="w-full h-full bg-[#13110F] overflow-hidden" aria-hidden="true">
      <defs>
        <radialGradient id={`portraitGlow-${portrait}-${mood}`} cx="50%" cy="42%" r="60%">
          <stop offset="0%" stopColor={accent} stopOpacity={mood === 'hostile' ? '0.32' : '0.20'} />
          <stop offset="65%" stopColor="#1A1112" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#0B0A09" stopOpacity="0.98" />
        </radialGradient>
      </defs>
      <rect width="100" height="100" fill={`url(#portraitGlow-${portrait}-${mood})`} />
      {/* Hatch lines for woodcut texture */}
      <g stroke="rgba(234,226,208,0.06)" strokeWidth="1">
        <line x1="0" y1="14" x2="100" y2="14" />
        <line x1="0" y1="28" x2="100" y2="28" />
        <line x1="0" y1="42" x2="100" y2="42" />
        <line x1="0" y1="56" x2="100" y2="56" />
        <line x1="0" y1="70" x2="100" y2="70" />
        <line x1="0" y1="84" x2="100" y2="84" />
      </g>
      {/* Drifting ink-crimson ash & petal motes in backdrop */}
      <g pointerEvents="none">
        {[
          { x: 16, y: 74, r: 1.7, delay: '0s', dur: '4.8s' },
          { x: 34, y: 86, r: 1.2, delay: '1.1s', dur: '5.6s' },
          { x: 76, y: 80, r: 1.9, delay: '0.6s', dur: '4.4s' },
          { x: 86, y: 66, r: 1.3, delay: '2.2s', dur: '5.1s' },
          { x: 56, y: 92, r: 1.5, delay: '1.7s', dur: '6.0s' },
        ].map((p, idx) => (
          <circle
            key={idx}
            cx={p.x}
            cy={p.y}
            r={p.r}
            fill={particleColor}
            opacity="0.72"
            className="animate-ash-float"
            style={{ animationDelay: p.delay, animationDuration: p.dur }}
          />
        ))}
      </g>
      <g key={portrait} className="animate-portrait-enter">
      <g className={animClass}>
        <g className={isSpeaking && portrait !== 'narrator' ? 'animate-portrait-speaking' : ''}>
          {renderCharacter()}
          {/* Subtle natural eyelid blink for human characters */}
          {portrait !== 'narrator' && (
            <g className="animate-eye-blink" style={{ transformOrigin: '50px 48px' }}>
              <ellipse cx="43" cy="48.5" rx="4.2" ry="2.6" fill="#D5C9B2" />
              <ellipse cx="57" cy="48.5" rx="4.2" ry="2.6" fill="#D5C9B2" />
              <path d="M39 48.5 Q43 50.5 47 48.5" stroke="#161412" strokeWidth="1.2" fill="none" />
              <path d="M53 48.5 Q57 50.5 61 48.5" stroke="#161412" strokeWidth="1.2" fill="none" />
            </g>
          )}
          {/* Animated talking mouth while typewriter line reveals */}
          {isSpeaking && portrait !== 'narrator' && (
            <g className="animate-mouth-talk">
              <ellipse
                cx="50"
                cy={portrait === 'linh_gac' || portrait === 'linh_nhat' ? '61' : portrait === 'cau_be_bao' || portrait === 'em_be' ? '58' : '59'}
                rx="3.8"
                ry="3"
                fill="#2B1B18"
                stroke="#161412"
                strokeWidth="0.8"
              />
              <rect x="47.6" y={portrait === 'linh_gac' || portrait === 'linh_nhat' ? 58.6 : portrait === 'cau_be_bao' || portrait === 'em_be' ? 55.6 : 56.6} width="4.8" height="1.2" fill="#F4EEDD" />
            </g>
          )}
          {/* Animated falling tears */}
          {mood === 'tears' && portrait !== 'narrator' && (
            <g fill="#A8C4D8" className="animate-tear-drop">
              <ellipse cx="43" cy="52" rx="1.2" ry="2.2" />
              <ellipse cx="57" cy="52" rx="1.2" ry="2.2" />
            </g>
          )}
        </g>
      </g>
      </g>
      {/* Crisp ink inner corner brackets */}
      <g stroke={accent} strokeOpacity="0.65" strokeWidth="1.4" fill="none">
        <path d="M4 14 L4 4 L14 4" />
        <path d="M86 4 L96 4 L96 14" />
        <path d="M4 86 L4 96 L14 96" />
        <path d="M86 96 L96 96 L96 86" />
      </g>
      <rect x="3" y="3" width="94" height="94" fill="none" stroke={accent} strokeOpacity="0.4" strokeWidth="1.1" />
    </svg>
  );
};

const DrawnItemSketch: React.FC<{ sketchType: InventoryItem['sketchType'] }> = ({ sketchType }) => {
  return (
    <svg viewBox="0 0 48 48" className="w-11 h-11 shrink-0 bg-[#181512] border border-[#9E9382]/40" aria-hidden="true">
      {sketchType === 'leaflets' && (
        <g stroke="#EAE2D0" strokeWidth="1.5" fill="none">
          <rect x="11" y="10" width="22" height="28" fill="#25211D" />
          <rect x="15" y="13" width="22" height="28" fill="#EAE2D0" stroke="#161412" />
          <line x1="19" y1="20" x2="33" y2="20" stroke="#B8251E" strokeWidth="2" />
          <line x1="19" y1="26" x2="31" y2="26" stroke="#161412" />
          <line x1="19" y1="31" x2="29" y2="31" stroke="#161412" />
        </g>
      )}
      {sketchType === 'paste' && (
        <g stroke="#EAE2D0" strokeWidth="1.5" fill="#2E2720">
          <ellipse cx="24" cy="15" rx="9" ry="3.5" />
          <path d="M15 15 C12 24, 13 36, 18 39 L30 39 C35 36, 36 24, 33 15 Z" />
          <path d="M17 16 Q24 18 31 16" stroke="#D49B42" fill="none" />
        </g>
      )}
      {sketchType === 'newspaper' && (
        <g stroke="#EAE2D0" strokeWidth="1.4" fill="#D9CEB8">
          <rect x="10" y="9" width="28" height="30" />
          <line x1="14" y1="15" x2="34" y2="15" stroke="#B8251E" strokeWidth="2.4" />
          <line x1="14" y1="21" x2="23" y2="21" stroke="#161412" />
          <line x1="14" y1="26" x2="23" y2="26" stroke="#161412" />
          <rect x="26" y="20" width="8" height="12" fill="#2A2622" />
        </g>
      )}
      {sketchType === 'id_card' && (
        <g stroke="#EAE2D0" strokeWidth="1.4" fill="#2D2924">
          <rect x="8" y="13" width="32" height="22" rx="1" />
          <rect x="12" y="17" width="8" height="11" fill="#9E9382" />
          <line x1="23" y1="19" x2="36" y2="19" />
          <line x1="23" y1="24" x2="34" y2="24" />
          <circle cx="32" cy="29" r="3.5" stroke="#B8251E" fill="none" />
        </g>
      )}
      {sketchType === 'taro' && (
        <g stroke="#EAE2D0" strokeWidth="1.4" fill="#6B5842">
          <ellipse cx="24" cy="25" rx="11" ry="8" />
          <path d="M18 22 Q24 26 30 22" fill="none" stroke="#EAE2D0" strokeOpacity="0.5" />
        </g>
      )}
      {sketchType === 'armband' && (
        <g stroke="#EAE2D0" strokeWidth="1.3">
          <rect x="10" y="17" width="28" height="14" fill="#B8251E" />
          <path d="M24 19 L25.5 23 L29.5 23 L26.2 25.5 L27.5 29 L24 26.8 L20.5 29 L21.8 25.5 L18.5 23 L22.5 23 Z" fill="#D49B42" stroke="none" />
        </g>
      )}
      {sketchType === 'matches' && (
        <g stroke="#EAE2D0" strokeWidth="1.4">
          <rect x="13" y="12" width="22" height="24" fill="#3D3125" />
          <rect x="16" y="16" width="16" height="14" fill="#B8251E" />
          <line x1="24" y1="19" x2="24" y2="28" stroke="#EAE2D0" strokeWidth="2" />
        </g>
      )}
      {sketchType === 'satchel' && (
        <g stroke="#EAE2D0" strokeWidth="1.4" fill="#3B352C">
          <rect x="11" y="17" width="26" height="20" rx="2" />
          <path d="M16 17 C16 10, 32 10, 32 17" fill="none" />
          <path d="M11 24 L24 28 L37 24" fill="none" />
        </g>
      )}
      {sketchType === 'flag' && (
        <g stroke="#EAE2D0" strokeWidth="1.3">
          <line x1="12" y1="10" x2="12" y2="40" strokeWidth="2" />
          <rect x="13" y="11" width="24" height="16" fill="#B8251E" />
          <path d="M25 14 L26.2 17.5 L30 17.5 L27 19.7 L28.1 23.2 L25 21 L21.9 23.2 L23 19.7 L20 17.5 L23.8 17.5 Z" fill="#E8C547" stroke="none" />
        </g>
      )}
    </svg>
  );
};

/** Biểu tượng cảm xúc đặt cạnh đầu nhân vật pixel. */
const EMOTES: Partial<Record<PortraitMood, React.ReactNode>> = {
  tears: <path d="M76 36 q7 11 0 15 q-7 -4 0 -15 M20 42 q5 8 0 11 q-5 -3 0 -11" fill="#8EC5E8" />,
  hostile: <path d="M72 14 q6 6 0 12 M88 14 q-6 6 0 12 M74 12 q6 6 12 0 M74 28 q6 -6 12 0" stroke="#FF5A4A" strokeWidth="3" fill="none" />,
  tense: <path d="M78 18 q8 13 0 17 q-8 -4 0 -17" fill="#BFE3F5" />,
  hopeful: <path d="M80 12 l3 9 9 3 -9 3 -3 9 -3 -9 -9 -3 9 -3z" fill="#F6D155" />,
};

export const PortraitArt: React.FC<PortraitProps> = (props) => {
  const skin = useTexture(`portraits/${props.portrait}`);
  const sprite = spriteForPortrait(props.portrait, props.gender, props.speaker);
  if (skin) {
    return <img key={props.portrait} src={skin.src} alt="" className={`w-full h-full object-cover bg-[#13110F] ${props.isSpeaking ? 'animate-portrait-speaking' : 'animate-portrait-calm'}`} />;
  }
  if (!sprite) return <DrawnPortrait {...props} />;
  const layer = 'absolute inset-0 w-full h-full object-contain';
  return (
    <div className="relative w-full h-full bg-[#4A3F33] overflow-hidden">
      <div key={sprite} className={`absolute inset-0 ${props.isSpeaking ? 'animate-portrait-speaking' : 'animate-portrait-calm'}`}>
        <img src={spriteUrl(sprite)} alt="" className={layer} />
        {props.isSpeaking ? (
          <img src={spriteUrl(`${sprite}_talk`)} alt="" className={`${layer} sprite-talk`} />
        ) : (
          <img src={spriteUrl(`${sprite}_blink`)} alt="" className={`${layer} sprite-blink`} />
        )}
      </div>
      {EMOTES[props.mood] && (
        <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full sprite-emote" aria-hidden="true">
          {EMOTES[props.mood]}
        </svg>
      )}
    </div>
  );
};

export const ItemSketchArt: React.FC<{ sketchType: InventoryItem['sketchType'] }> = (props) => {
  const skin = useTexture(`items/${props.sketchType}`);
  return skin ? (
    <img src={skin.src} alt="" className="w-11 h-11 shrink-0 object-contain bg-[#181512] border border-[#9E9382]/40" />
  ) : (
    <DrawnItemSketch {...props} />
  );
};
