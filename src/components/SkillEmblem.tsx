import React, { useId } from 'react';
import { Rarity, SkillDef } from '../types/game';
import { RARITY_CONFIG } from '../data/gameData';

interface SkillEmblemProps {
  skill: SkillDef;
  size?: number;
  level?: number;
  rarity?: Rarity;
  stars?: number;
  sealed?: boolean;
  unlocked?: boolean;
  equipped?: boolean;
}

const ELEMENT_PALETTES: Record<
  SkillDef['element'],
  { ring: string; ringLight: string; bgTop: string; bgBot: string; glow: string }
> = {
  Earth: {
    ring: '#D97706',
    ringLight: '#FDE68A',
    bgTop: '#451A03',
    bgBot: '#1C1917',
    glow: '#F59E0B',
  },
  Fire: {
    ring: '#F97316',
    ringLight: '#FED7AA',
    bgTop: '#7C2D12',
    bgBot: '#1F1014',
    glow: '#FB923C',
  },
  Water: {
    ring: '#3B82F6',
    ringLight: '#BAE6FD',
    bgTop: '#0C4A6E',
    bgBot: '#091529',
    glow: '#38BDF8',
  },
  Air: {
    ring: '#10B981',
    ringLight: '#A7F3D0',
    bgTop: '#064E3B',
    bgBot: '#071F1A',
    glow: '#34D399',
  },
  Light: {
    ring: '#FACC15',
    ringLight: '#FEF9C3',
    bgTop: '#713F12',
    bgBot: '#1E1B14',
    glow: '#FEF08A',
  },
  Blight: {
    ring: '#84CC16',
    ringLight: '#D9F99D',
    bgTop: '#1A2E05',
    bgBot: '#0F140A',
    glow: '#A3E635',
  },
  Shadow: {
    ring: '#6366F1',
    ringLight: '#C7D2FE',
    bgTop: '#1E1B4B',
    bgBot: '#0B0A1A',
    glow: '#818CF8',
  },
  Ash: {
    ring: '#EF4444',
    ringLight: '#FCA5A5',
    bgTop: '#450A0A',
    bgBot: '#170B0E',
    glow: '#F87171',
  },
  Void: {
    ring: '#A855F7',
    ringLight: '#E9D5FF',
    bgTop: '#3B0764',
    bgBot: '#0F0718',
    glow: '#C084FC',
  },
};

function renderSkillArtwork(skill: SkillDef, uid: string) {
  switch (skill.id) {
    // ================= SWORDSMAN LIGHT =================
    case 'sw_earth_cleave':
      return (
        <g>
          {/* Shattered stone columns & earth shockwave */}
          <polygon points="10,48 22,34 28,48" fill="#78350F" />
          <polygon points="36,48 44,32 54,48" fill="#92400E" />
          <polygon points="14,50 32,42 50,50 44,58 20,58" fill="#B45309" />
          <path d="M12,44 Q32,54 52,44" stroke="#FCD34D" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          {/* Heavy plunging broadsword */}
          <g transform="rotate(14 32 30)">
            <rect x="29.5" y="10" width="5" height="28" rx="1" fill="#E2E8F0" stroke="#0B0E14" strokeWidth="1.2" />
            <polygon points="29.5,38 34.5,38 32,46" fill="#FFFFFF" />
            <rect x="23" y="16" width="18" height="3.5" rx="1.5" fill="#F59E0B" stroke="#0B0E14" strokeWidth="1" />
            <rect x="30.5" y="10" width="3" height="6" fill="#78350F" />
            <circle cx="32" cy="9" r="2.2" fill="#FDE047" />
          </g>
          {/* Flying rock chips */}
          <polygon points="16,35 20,33 18,38" fill="#F59E0B" />
          <polygon points="46,34 50,37 45,39" fill="#FBBF24" />
        </g>
      );

    case 'sw_fire_edge':
      return (
        <g>
          {/* Blazing flame vortex arc */}
          <path
            d="M14,44 C10,28 24,14 44,16 C36,20 34,26 48,30 C42,42 26,52 14,44 Z"
            fill={`url(#fireGrad_${uid})`}
          />
          <path d="M15,46 Q32,20 50,16" stroke="#FEF08A" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          {/* Curved blazing blade */}
          <path d="M18,44 L44,16 L47,20 L22,47 Z" fill="#FFF7ED" stroke="#7C2D12" strokeWidth="1.2" />
          <path d="M14,48 L22,40 L25,43 L17,51 Z" fill="#F59E0B" stroke="#0B0E14" strokeWidth="1" />
          <circle cx="24" cy="22" r="2" fill="#FDE047" />
          <circle cx="44" cy="39" r="1.8" fill="#FB923C" />
          <circle cx="38" cy="14" r="1.4" fill="#FEF08A" />
        </g>
      );

    case 'sw_water_surge':
      return (
        <g>
          {/* Rising crescent tidal wave */}
          <path
            d="M8,46 Q18,22 38,18 Q28,28 36,36 Q46,42 54,34 C50,50 22,56 8,46 Z"
            fill="#0284C7"
          />
          <path d="M12,44 Q22,26 39,20" stroke="#BAE6FD" strokeWidth="3" fill="none" strokeLinecap="round" />
          {/* Cerulean blade cutting wave */}
          <path d="M16,42 L48,14 L51,18 L20,46 Z" fill="#E0F2FE" stroke="#0C4A6E" strokeWidth="1.2" />
          <rect x="15" y="40" width="8" height="3" transform="rotate(-42 19 41)" fill="#FBBF24" />
          {/* Healing dew droplets */}
          <path d="M46,35 C46,35 49,40 49,42 A3,3 0 1,1 43,42 C43,40 46,35 46,35 Z" fill="#7DD3FC" />
          <circle cx="24" cy="22" r="1.8" fill="#FFFFFF" />
        </g>
      );

    case 'sw_air_flurry':
      return (
        <g>
          {/* Swirling emerald cyclone bands */}
          <path d="M12,34 Q32,12 52,28" stroke="#34D399" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <path d="M10,42 Q32,54 50,36" stroke="#10B981" strokeWidth="2.8" fill="none" strokeLinecap="round" />
          {/* Triple phantom wind blades */}
          <path d="M16,44 L40,14 L43,17 L20,46 Z" fill="#6EE7B7" opacity="0.55" />
          <path d="M22,48 L48,18 L51,21 L25,50 Z" fill="#ECFDF5" stroke="#065F46" strokeWidth="1" />
          <path d="M14,28 L34,14 L36,16 L17,31 Z" fill="#A7F3D0" opacity="0.8" />
          <circle cx="45" cy="34" r="1.8" fill="#D1FAE5" />
          <circle cx="20" cy="22" r="1.5" fill="#A7F3D0" />
        </g>
      );

    case 'sw_light_ult':
      return (
        <g>
          {/* Sunburst rays */}
          <circle cx="32" cy="30" r="18" fill={`url(#ultGlow_${uid})`} opacity="0.65" />
          <polygon points="32,8 35,24 52,24 38,33 44,50 32,39 20,50 26,33 12,24 29,24" fill="#FDE047" opacity="0.45" />
          {/* Winged golden guard */}
          <path d="M14,34 Q24,26 32,36 Q40,26 50,34 L44,40 Q32,34 20,40 Z" fill="#F59E0B" stroke="#451A03" strokeWidth="1" />
          {/* Ascending radiant greatsword */}
          <polygon points="32,8 36,16 35,44 29,44 28,16" fill="#FFFFFF" stroke="#B45309" strokeWidth="1.2" />
          <rect x="30.5" y="44" width="3" height="10" fill="#78350F" />
          <circle cx="32" cy="37" r="3" fill="#FEF08A" stroke="#D97706" strokeWidth="1" />
        </g>
      );

    // ================= MAGE LIGHT =================
    case 'mg_earth_spire':
      return (
        <g>
          {/* Magic ring base */}
          <ellipse cx="32" cy="48" rx="18" ry="5" fill="none" stroke="#FBBF24" strokeWidth="1.8" opacity="0.8" />
          {/* Erupting stone monolith spires */}
          <polygon points="15,48 20,24 26,48" fill="#B45309" stroke="#1C1917" strokeWidth="1" />
          <polygon points="38,48 44,22 49,48" fill="#D97706" stroke="#1C1917" strokeWidth="1" />
          <polygon points="24,50 32,12 40,50" fill="#F59E0B" stroke="#1C1917" strokeWidth="1.2" />
          <polygon points="32,12 36,28 32,46 28,28" fill="#FEF08A" opacity="0.7" />
          <circle cx="32" cy="24" r="2.2" fill="#FFFFFF" />
        </g>
      );

    case 'mg_fire_orb':
      return (
        <g>
          {/* Swirling solar flare corona */}
          <path
            d="M32,10 C45,10 52,22 48,34 C53,26 48,14 36,12 Z"
            fill="#F97316"
          />
          <path
            d="M14,28 C12,18 22,12 32,14 C22,22 20,38 34,48 C22,50 14,40 14,28 Z"
            fill="#EA580C"
          />
          {/* Incandescent fireball orb */}
          <circle cx="33" cy="33" r="12" fill={`url(#fireGrad_${uid})`} />
          <circle cx="34" cy="34" r="7" fill="#FEF08A" />
          <circle cx="36" cy="32" r="3" fill="#FFFFFF" />
          {/* Orbiting sparks */}
          <circle cx="20" cy="18" r="2" fill="#FDE047" />
          <circle cx="48" cy="20" r="1.8" fill="#FDBA74" />
          <circle cx="45" cy="46" r="2.2" fill="#FB923C" />
        </g>
      );

    case 'mg_water_lance':
      return (
        <g>
          {/* Frost swirl backdrop */}
          <circle cx="30" cy="34" r="16" fill="#0369A1" opacity="0.45" />
          <path d="M12,38 Q28,50 48,36" stroke="#38BDF8" strokeWidth="2" fill="none" />
          {/* Clustered crystalline ice/water lances */}
          <polygon points="16,46 38,16 42,20 22,48" fill="#7DD3FC" stroke="#0C4A6E" strokeWidth="1" />
          <polygon points="24,50 50,14 52,22 30,50" fill="#E0F2FE" stroke="#0369A1" strokeWidth="1.2" />
          <polygon points="12,36 28,22 31,26 16,38" fill="#BAE6FD" stroke="#0C4A6E" strokeWidth="1" />
          <polygon points="36,36 46,24 44,34" fill="#FFFFFF" opacity="0.8" />
          <circle cx="20" cy="18" r="1.8" fill="#E0F2FE" />
          <circle cx="48" cy="40" r="1.5" fill="#7DD3FC" />
        </g>
      );

    case 'mg_air_vortex':
      return (
        <g>
          {/* Spiral hurricane vortex */}
          <circle cx="32" cy="32" r="18" fill="#065F46" opacity="0.5" />
          <path d="M32,12 A20,20 0 0,1 52,32 C52,42 40,48 30,44 C20,40 18,28 26,22 C33,17 42,22 40,30 C39,35 32,37 29,33" stroke="#6EE7B7" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M12,32 A20,20 0 0,1 32,12" stroke="#A7F3D0" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <circle cx="32" cy="32" r="4.5" fill="#ECFDF5" />
          <circle cx="18" cy="44" r="1.8" fill="#6EE7B7" />
          <circle cx="48" cy="18" r="1.6" fill="#A7F3D0" />
        </g>
      );

    case 'mg_light_ult':
      return (
        <g>
          {/* Golden astrolabe rings & radiant prism */}
          <circle cx="32" cy="32" r="18" fill={`url(#ultGlow_${uid})`} opacity="0.55" />
          <ellipse cx="32" cy="44" rx="16" ry="5" fill="none" stroke="#FDE047" strokeWidth="1.8" />
          <polygon points="32,10 44,30 32,48 20,30" fill="#FEF08A" stroke="#B45309" strokeWidth="1.2" />
          <polygon points="32,10 44,30 32,32" fill="#FFFFFF" opacity="0.9" />
          <polygon points="32,32 44,30 32,48" fill="#F59E0B" opacity="0.85" />
          {/* Floating crystal motes */}
          <polygon points="15,24 18,20 21,24 18,28" fill="#FEF9C3" />
          <polygon points="43,24 46,20 49,24 46,28" fill="#FEF9C3" />
        </g>
      );

    // ================= DARK SKILLS (PROLOGUE SEALED) =================
    default: {
      const pal = ELEMENT_PALETTES[skill.element];
      const isSword = skill.classType === 'swordsman';
      return (
        <g>
          <circle cx="32" cy="32" r="16" fill={pal.glow} opacity="0.24" />
          <path d="M14,42 Q32,16 50,24" stroke={pal.glow} strokeWidth="2.5" fill="none" opacity="0.7" />
          <path d="M16,24 Q32,48 48,36" stroke={pal.ringLight} strokeWidth="1.8" fill="none" opacity="0.6" />
          {isSword ? (
            <path d="M18,46 L46,16 L49,19 L21,49 Z" fill={pal.ringLight} opacity="0.85" />
          ) : (
            <polygon points="32,14 42,32 32,48 22,32" fill={pal.glow} opacity="0.85" />
          )}
          <circle cx="32" cy="32" r="5" fill={pal.ringLight} opacity="0.8" />
        </g>
      );
    }
  }
}

export const SkillEmblem: React.FC<SkillEmblemProps> = ({
  skill,
  size = 54,
  rarity = 'common',
  stars = 0,
  sealed = false,
  unlocked = true,
  equipped = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const pal = ELEMENT_PALETTES[skill.element];
  const rarHex = RARITY_CONFIG[rarity]?.hex ?? '#9CA3AF';
  const isLockedDark = sealed || !unlocked;
  const starCount = unlocked && !sealed ? Math.max(0, Math.min(5, stars)) : 0;

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${
        isLockedDark ? 'opacity-65 grayscale-[0.45]' : ''
      }`}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox="0 0 64 64" className="overflow-visible">
        <defs>
          <clipPath id={`clip_${uid}`}>
            <circle cx="32" cy="32" r="25" />
          </clipPath>
          <radialGradient id={`bg_${uid}`} cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor={isLockedDark ? '#272C3A' : pal.bgTop} />
            <stop offset="100%" stopColor={isLockedDark ? '#0D1017' : pal.bgBot} />
          </radialGradient>
          <radialGradient id={`fireGrad_${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="55%" stopColor="#F97316" />
            <stop offset="100%" stopColor="#DC2626" />
          </radialGradient>
          <radialGradient id={`ultGlow_${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="60%" stopColor="#FACC15" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Outer metallic dark outline */}
        <circle cx="32" cy="32" r="30.5" fill="#0B0E14" />
        {/* Colored rarity rim */}
        <circle
          cx="32"
          cy="32"
          r="28.5"
          fill="none"
          stroke={isLockedDark ? '#475569' : rarity === 'unknown' ? `url(#rarUnknown_${uid})` : rarHex}
          strokeWidth={skill.isUltimate ? 4 : 3.4}
        />
        <defs>
          <linearGradient id={`rarUnknown_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F472B6" />
            <stop offset="50%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#FACC15" />
          </linearGradient>
        </defs>
        {/* Inner element rim highlight */}
        <circle
          cx="32"
          cy="32"
          r="25.8"
          fill={`url(#bg_${uid})`}
          stroke={isLockedDark ? '#64748B' : pal.ringLight}
          strokeWidth="1.1"
          strokeOpacity="0.7"
        />

        {/* Custom Multi-Layer Skill Artwork */}
        <g clipPath={`url(#clip_${uid})`}>
          {renderSkillArtwork(skill, uid)}
          {/* Subtle top specular glass glint */}
          <ellipse cx="32" cy="14" rx="18" ry="6" fill="#FFFFFF" opacity="0.12" />
        </g>

        {/* Equipped subtle gold notch */}
        {equipped && !isLockedDark && (
          <circle
            cx="32"
            cy="32"
            r="30.5"
            fill="none"
            stroke="#B9D86A"
            strokeWidth="2"
            strokeDasharray="6 4"
          />
        )}

        {/* Up to 5 ascension stars along the left perimeter */}
        {starCount > 0 &&
          Array.from({ length: starCount }).map((_, idx) => {
            const cy = 14 + idx * 9;
            const cx = idx === 2 ? 2.8 : idx === 1 || idx === 3 ? 3.8 : 5.5;
            return (
              <polygon
                key={idx}
                points={`${cx},${cy - 3.6} ${cx + 1.1},${cy - 1.1} ${cx + 3.6},${cy} ${cx + 1.1},${cy + 1.1} ${cx},${cy + 3.6} ${cx - 1.1},${cy + 1.1} ${cx - 3.6},${cy} ${cx - 1.1},${cy - 1.1}`}
                fill="#FACC15"
                stroke="#0B0E14"
                strokeWidth="0.9"
              />
            );
          })}
      </svg>

      {/* Sealed / Locked Dark Overlay */}
      {isLockedDark && (
        <span className="absolute inset-0 flex items-center justify-center text-[9px] font-extrabold font-pixel text-slate-200 drop-shadow-[0_1px_2px_rgba(0,0,0,1)]">
          {sealed ? 'Sealed' : 'Locked'}
        </span>
      )}
    </div>
  );
};
