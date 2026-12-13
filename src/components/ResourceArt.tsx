import React, { useId } from 'react';

export type ResourceKind =
  | 'gold'
  | 'wood'
  | 'stone'
  | 'starShards'
  | 'prayerSeals'
  | 'skillEssence'
  | 'ore'
  | 'refinedOre'
  | 'astralOre'
  | 'energy';

export type OreKind = 'ore' | 'refinedOre' | 'astralOre';

export const RESOURCE_META: Record<
  ResourceKind,
  {
    label: string;
    shortLabel: string;
    accentClass: string;
    ringHex: string;
    bgTop: string;
    bgBot: string;
  }
> = {
  gold: {
    label: 'Gold',
    shortLabel: 'Gold',
    accentClass: 'text-amber-300',
    ringHex: '#FBBF24',
    bgTop: '#451A03',
    bgBot: '#1A120B',
  },
  wood: {
    label: 'Timber Wood',
    shortLabel: 'Wood',
    accentClass: 'text-amber-400',
    ringHex: '#B45309',
    bgTop: '#451A03',
    bgBot: '#181008',
  },
  stone: {
    label: 'Quarry Stone',
    shortLabel: 'Stone',
    accentClass: 'text-slate-300',
    ringHex: '#94A3B8',
    bgTop: '#334155',
    bgBot: '#0F172A',
  },
  starShards: {
    label: 'Star Shards',
    shortLabel: 'Shards',
    accentClass: 'text-orange-300',
    ringHex: '#FB923C',
    bgTop: '#431407',
    bgBot: '#180F0B',
  },
  prayerSeals: {
    label: 'Prayer Seals',
    shortLabel: 'Seals',
    accentClass: 'text-sky-300',
    ringHex: '#38BDF8',
    bgTop: '#0C4A6E',
    bgBot: '#091529',
  },
  skillEssence: {
    label: 'Skill Essence',
    shortLabel: 'Essence',
    accentClass: 'text-emerald-300',
    ringHex: '#34D399',
    bgTop: '#064E3B',
    bgBot: '#071B17',
  },
  ore: {
    label: 'Ore',
    shortLabel: 'Ore',
    accentClass: 'text-amber-200',
    ringHex: '#D97706',
    bgTop: '#332419',
    bgBot: '#141316',
  },
  refinedOre: {
    label: 'Refined Ore',
    shortLabel: 'Refined',
    accentClass: 'text-sky-300',
    ringHex: '#38BDF8',
    bgTop: '#172554',
    bgBot: '#0B1324',
  },
  astralOre: {
    label: 'Astral Ore',
    shortLabel: 'Astral',
    accentClass: 'text-purple-300',
    ringHex: '#C084FC',
    bgTop: '#3B0764',
    bgBot: '#120820',
  },
  energy: {
    label: 'Energy',
    shortLabel: 'Energy',
    accentClass: 'text-yellow-300',
    ringHex: '#FACC15',
    bgTop: '#422006',
    bgBot: '#17120A',
  },
};

const INK = '#0B0E14';

interface PxProps {
  x: number;
  y: number;
  w?: number;
  h?: number;
  f: string;
}

const Px: React.FC<PxProps> = ({ x, y, w = 1, h = 1, f }) => (
  <rect x={x} y={y} width={w} height={h} fill={f} />
);

/**
 * Crisp 24x24 pixel-art sprite for every resource in Sword X Staff.
 */
export const ResourceSprite: React.FC<{
  kind: ResourceKind;
  size?: number;
  className?: string;
}> = ({ kind, size = 18, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      shapeRendering="crispEdges"
      className={`pixelated shrink-0 select-none ${className}`}
      aria-hidden="true"
    >
      {kind === 'gold' && (
        <g>
          {/* Back coin */}
          <Px x={8} y={3} w={8} h={1} f={INK} />
          <Px x={6} y={4} w={12} h={1} f={INK} />
          <Px x={5} y={5} w={14} h={9} f={INK} />
          <Px x={6} y={14} w={12} h={1} f={INK} />
          <Px x={8} y={4} w={8} h={1} f="#FEF08A" />
          <Px x={6} y={5} w={12} h={8} f="#FACC15" />
          <Px x={7} y={6} w={10} h={6} f="#EAB308" />
          <Px x={8} y={6} w={3} h={2} f="#FEF9C3" />
          {/* Front overlapping coin */}
          <Px x={5} y={9} w={8} h={1} f={INK} />
          <Px x={3} y={10} w={12} h={1} f={INK} />
          <Px x={2} y={11} w={14} h={8} f={INK} />
          <Px x={3} y={19} w={12} h={1} f={INK} />
          <Px x={5} y={20} w={8} h={1} f={INK} />
          <Px x={5} y={10} w={8} h={1} f="#FEF9C3" />
          <Px x={3} y={11} w={12} h={8} f="#FACC15" />
          <Px x={4} y={12} w={10} h={6} f="#D97706" />
          <Px x={5} y={13} w={8} h={4} f="#FACC15" />
          <Px x={8} y={13} w={2} h={4} f="#FEF08A" />
          <Px x={15} y={15} w={3} h={2} f="#B45309" />
          <Px x={15} y={13} w={4} h={2} f="#F59E0B" />
        </g>
      )}

      {kind === 'ore' && (
        <g>
          {/* Jagged dark stone outline */}
          <Px x={8} y={3} w={6} h={1} f={INK} />
          <Px x={6} y={4} w={11} h={2} f={INK} />
          <Px x={4} y={6} w={15} h={4} f={INK} />
          <Px x={3} y={10} w={18} h={7} f={INK} />
          <Px x={5} y={17} w={14} h={3} f={INK} />
          <Px x={7} y={20} w={10} h={1} f={INK} />
          {/* Raw rock facets */}
          <Px x={8} y={4} w={6} h={2} f="#94A3B8" />
          <Px x={6} y={6} w={11} h={4} f="#64748B" />
          <Px x={4} y={10} w={15} h={6} f="#475569" />
          <Px x={6} y={16} w={12} h={3} f="#334155" />
          <Px x={7} y={5} w={4} h={3} f="#CBD5E1" />
          {/* Raw copper/amber ore veins */}
          <Px x={10} y={8} w={4} h={3} f="#D97706" />
          <Px x={11} y={9} w={2} h={2} f="#FBBF24" />
          <Px x={6} y={12} w={4} h={3} f="#B45309" />
          <Px x={7} y={12} w={2} h={2} f="#FDE68A" />
          <Px x={14} y={13} w={4} h={3} f="#D97706" />
          <Px x={15} y={13} w={2} h={2} f="#FBBF24" />
          <Px x={11} y={16} w={2} h={2} f="#F59E0B" />
        </g>
      )}

      {kind === 'refinedOre' && (
        <g>
          {/* Back ingot shadow bar */}
          <Px x={7} y={4} w={11} h={1} f={INK} />
          <Px x={5} y={5} w={15} h={6} f={INK} />
          <Px x={7} y={5} w={10} h={2} f="#BAE6FD" />
          <Px x={6} y={7} w={12} h={3} f="#0284C7" />
          {/* Front forged mithril ingot */}
          <Px x={6} y={9} w={11} h={1} f={INK} />
          <Px x={4} y={10} w={15} h={2} f={INK} />
          <Px x={2} y={12} w={19} h={6} f={INK} />
          <Px x={4} y={18} w={15} h={2} f={INK} />
          {/* Top specular face */}
          <Px x={6} y={10} w={11} h={2} f="#E0F2FE" />
          <Px x={7} y={11} w={5} h={1} f="#FFFFFF" />
          {/* Beveled front face */}
          <Px x={4} y={12} w={14} h={4} f="#38BDF8" />
          <Px x={5} y={13} w={7} h={2} f="#7DD3FC" />
          {/* Right shade face */}
          <Px x={16} y={12} w={3} h={6} f="#0369A1" />
          {/* Bottom edge */}
          <Px x={4} y={16} w={14} h={2} f="#0284C7" />
          {/* Sparkle */}
          <Px x={18} y={4} w={1} h={3} f="#FEF08A" />
          <Px x={17} y={5} w={3} h={1} f="#FEF08A" />
        </g>
      )}

      {kind === 'astralOre' && (
        <g>
          {/* Floating celestial shard spires */}
          <Px x={11} y={2} w={3} h={2} f={INK} />
          <Px x={9} y={4} w={6} h={3} f={INK} />
          <Px x={5} y={6} w={14} h={11} f={INK} />
          <Px x={4} y={11} w={16} h={6} f={INK} />
          <Px x={7} y={17} w={10} h={3} f={INK} />
          <Px x={9} y={20} w={6} h={1} f={INK} />
          {/* Center tall prism */}
          <Px x={11} y={3} w={2} h={15} f="#C084FC" />
          <Px x={10} y={5} w={2} h={11} f="#E9D5FF" />
          <Px x={13} y={6} w={2} h={11} f="#9333EA" />
          {/* Left crystal */}
          <Px x={6} y={8} w={3} h={8} f="#A855F7" />
          <Px x={6} y={9} w={1} h={5} f="#F3E8FF" />
          {/* Right crystal */}
          <Px x={15} y={9} w={3} h={7} f="#7E22CE" />
          <Px x={16} y={10} w={1} h={4} f="#D8B4FE" />
          {/* Gold base veins */}
          <Px x={8} y={16} w={8} h={3} f="#581C87" />
          <Px x={10} y={14} w={3} h={3} f="#FDE047" />
          {/* Starlight motes */}
          <Px x={3} y={5} w={2} h={2} f="#FEF08A" />
          <Px x={19} y={6} w={2} h={2} f="#FEF08A" />
          <Px x={11} y={9} w={2} h={2} f="#FFFFFF" />
        </g>
      )}

      {kind === 'skillEssence' && (
        <g>
          {/* Stopper */}
          <Px x={9} y={2} w={6} h={1} f={INK} />
          <Px x={8} y={3} w={8} h={3} f={INK} />
          <Px x={10} y={3} w={4} h={2} f="#FBBF24" />
          {/* Neck */}
          <Px x={8} y={6} w={8} h={2} f={INK} />
          <Px x={10} y={6} w={4} h={2} f="#E2E8F0" />
          {/* Flask body */}
          <Px x={6} y={8} w={12} h={2} f={INK} />
          <Px x={4} y={10} w={16} h={9} f={INK} />
          <Px x={6} y={19} w={12} h={2} f={INK} />
          {/* Emerald liquid */}
          <Px x={7} y={9} w={10} h={2} f="#6EE7B7" />
          <Px x={5} y={11} w={14} h={7} f="#10B981" />
          <Px x={7} y={18} w={10} h={1} f="#047857" />
          <Px x={6} y={12} w={4} h={4} f="#A7F3D0" />
          <Px x={7} y={13} w={2} h={2} f="#FFFFFF" />
          <Px x={14} y={15} w={3} h={2} f="#059669" />
          <Px x={14} y={11} w={2} h={1} f="#D1FAE5" />
        </g>
      )}

      {kind === 'starShards' && (
        <g>
          {/* 4-point star outline */}
          <Px x={11} y={2} w={2} h={20} f={INK} />
          <Px x={2} y={11} w={20} h={2} f={INK} />
          <Px x={9} y={5} w={6} h={14} f={INK} />
          <Px x={5} y={9} w={14} h={6} f={INK} />
          <Px x={7} y={7} w={10} h={10} f={INK} />
          {/* Radiant amber-orange star */}
          <Px x={11} y={3} w={2} h={18} f="#F97316" />
          <Px x={3} y={11} w={18} h={2} f="#F97316" />
          <Px x={10} y={6} w={4} h={12} f="#FB923C" />
          <Px x={6} y={10} w={12} h={4} f="#FB923C" />
          <Px x={8} y={8} w={8} h={8} f="#FDBA74" />
          <Px x={10} y={10} w={4} h={4} f="#FFF7ED" />
          <Px x={11} y={11} w={2} h={2} f="#FFFFFF" />
        </g>
      )}

      {kind === 'prayerSeals' && (
        <g>
          {/* Ribbon tails */}
          <Px x={7} y={15} w={4} h={6} f={INK} />
          <Px x={13} y={15} w={4} h={6} f={INK} />
          <Px x={8} y={16} w={2} h={4} f="#0284C7" />
          <Px x={14} y={16} w={2} h={4} f="#0284C7" />
          {/* Wings / Seal Medallion */}
          <Px x={6} y={3} w={12} h={2} f={INK} />
          <Px x={4} y={5} w={16} h={11} f={INK} />
          <Px x={6} y={16} w={12} h={1} f={INK} />
          {/* Golden outer bezel */}
          <Px x={6} y={4} w={12} h={11} f="#FBBF24" />
          {/* Azure inner crest */}
          <Px x={7} y={5} w={10} h={9} f="#0EA5E9" />
          <Px x={8} y={6} w={8} h={7} f="#38BDF8" />
          {/* Crossed Light core */}
          <Px x={11} y={7} w={2} h={5} f="#FEF9C3" />
          <Px x={9} y={9} w={6} h={1} f="#FEF9C3" />
        </g>
      )}

      {kind === 'wood' && (
        <g>
          {/* Bundled stacked oak logs */}
          <Px x={7} y={4} w={10} h={1} f={INK} />
          <Px x={5} y={5} w={14} h={5} f={INK} />
          <Px x={3} y={10} w={18} h={9} f={INK} />
          <Px x={5} y={19} w={14} h={1} f={INK} />
          {/* Top log bark + ring */}
          <Px x={7} y={5} w={10} h={4} f="#78350F" />
          <Px x={8} y={5} w={6} h={2} f="#92400E" />
          <Px x={15} y={5} w={3} h={4} f="#FDE68A" />
          <Px x={16} y={6} w={1} h={2} f="#D97706" />
          {/* Front left log */}
          <Px x={4} y={11} w={9} h={7} f="#92400E" />
          <Px x={5} y={11} w={6} h={3} f="#B45309" />
          <Px x={4} y={12} w={3} h={5} f="#FDE68A" />
          <Px x={5} y={13} w={1} h={3} f="#B45309" />
          {/* Front right log */}
          <Px x={11} y={11} w={9} h={7} f="#78350F" />
          <Px x={12} y={12} w={5} h={2} f="#92400E" />
          <Px x={17} y={12} w={3} h={5} f="#FDE68A" />
          <Px x={18} y={13} w={1} h={3} f="#D97706" />
          {/* Hemp binding strap */}
          <Px x={10} y={5} w={2} h={14} f="#F59E0B" />
          <Px x={10} y={10} w={2} h={2} f="#FEF08A" />
        </g>
      )}

      {kind === 'stone' && (
        <g>
          {/* Chiseled ashlar quarry blocks */}
          <Px x={7} y={4} w={10} h={1} f={INK} />
          <Px x={5} y={5} w={14} h={6} f={INK} />
          <Px x={3} y={11} w={18} h={9} f={INK} />
          <Px x={5} y={20} w={14} h={1} f={INK} />
          {/* Top block */}
          <Px x={7} y={5} w={10} h={2} f="#CBD5E1" />
          <Px x={6} y={7} w={12} h={3} f="#64748B" />
          <Px x={8} y={6} w={4} h={1} f="#F1F5F9" />
          {/* Bottom left block */}
          <Px x={4} y={12} w={8} h={2} f="#94A3B8" />
          <Px x={4} y={14} w={8} h={5} f="#475569" />
          <Px x={5} y={13} w={4} h={1} f="#E2E8F0" />
          {/* Bottom right block */}
          <Px x={13} y={12} w={7} h={2} f="#CBD5E1" />
          <Px x={13} y={14} w={7} h={5} f="#64748B" />
          <Px x={18} y={14} w={2} h={5} f="#334155" />
          {/* Chisel mortar seam */}
          <Px x={12} y={12} w={1} h={7} f={INK} />
        </g>
      )}

      {kind === 'energy' && (
        <g>
          <Px x={11} y={2} w={6} h={2} f={INK} />
          <Px x={9} y={4} w={7} h={4} f={INK} />
          <Px x={6} y={8} w={12} h={5} f={INK} />
          <Px x={8} y={13} w={8} h={4} f={INK} />
          <Px x={7} y={17} w={6} h={4} f={INK} />
          <Px x={12} y={3} w={4} h={2} f="#FEF08A" />
          <Px x={10} y={5} w={5} h={4} f="#FACC15" />
          <Px x={7} y={9} w={10} h={3} f="#FEF08A" />
          <Px x={10} y={12} w={5} h={4} f="#F59E0B" />
          <Px x={8} y={16} w={4} h={4} f="#FACC15" />
        </g>
      )}
    </svg>
  );
};

/**
 * Framed Emblem Logos exclusively designed for Ore, Refined Ore, and Astral Ore.
 */
export const OreLogo: React.FC<{
  tier: OreKind;
  size?: number;
  className?: string;
}> = ({ tier, size = 48, className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const meta = RESOURCE_META[tier];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`shrink-0 select-none ${className}`}
      aria-label={`${meta.label} Logo`}
    >
      <defs>
        <radialGradient id={`oreBg_${uid}`} cx="50%" cy="38%" r="62%">
          <stop offset="0%" stopColor={meta.bgTop} />
          <stop offset="100%" stopColor={meta.bgBot} />
        </radialGradient>
        <linearGradient id={`ingot_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F0F9FF" />
          <stop offset="48%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0369A1" />
        </linearGradient>
        <linearGradient id={`astral_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FAF5FF" />
          <stop offset="45%" stopColor="#C084FC" />
          <stop offset="100%" stopColor="#6B21A8" />
        </linearGradient>
      </defs>

      {/* Outer Dark Crest Backing */}
      <polygon
        points="20,4 44,4 60,20 60,44 44,60 20,60 4,44 4,20"
        fill="#0B0E14"
        stroke={meta.ringHex}
        strokeWidth="2.4"
      />
      <polygon
        points="21,7 43,7 57,21 57,43 43,57 21,57 7,43 7,21"
        fill={`url(#oreBg_${uid})`}
        stroke={meta.ringHex}
        strokeOpacity="0.4"
        strokeWidth="1"
      />

      {tier === 'ore' && (
        <g>
          {/* Ambient glow */}
          <circle cx="32" cy="34" r="16" fill="#D97706" opacity="0.2" />
          {/* Jagged granite ore body */}
          <polygon
            points="16,42 19,24 31,14 45,21 49,38 41,49 23,49"
            fill="#475569"
            stroke="#0B0E14"
            strokeWidth="2"
          />
          <polygon points="19,24 31,14 35,28 24,33" fill="#94A3B8" />
          <polygon points="31,14 45,21 41,33 35,28" fill="#64748B" />
          <polygon points="24,33 35,28 41,49 23,49" fill="#334155" />
          {/* Gleaming amber-iron mineral seams */}
          <polygon points="27,21 34,25 30,30 24,27" fill="#F59E0B" stroke="#0B0E14" strokeWidth="1" />
          <polygon points="36,29 44,32 41,39 34,36" fill="#FBBF24" stroke="#0B0E14" strokeWidth="1" />
          <polygon points="21,36 27,38 25,44 19,41" fill="#F59E0B" stroke="#0B0E14" strokeWidth="1" />
          <circle cx="29" cy="24" r="1.6" fill="#FEF3C7" />
          <circle cx="40" cy="33" r="1.4" fill="#FEF3C7" />
        </g>
      )}

      {tier === 'refinedOre' && (
        <g>
          {/* Smithy Aura */}
          <circle cx="32" cy="33" r="17" fill="#38BDF8" opacity="0.22" />
          {/* Top stacked ingot */}
          <polygon
            points="23,16 39,16 44,23 19,23"
            fill="#E0F2FE"
            stroke="#0B0E14"
            strokeWidth="1.8"
          />
          <polygon
            points="19,23 44,23 42,29 21,29"
            fill="#0284C7"
            stroke="#0B0E14"
            strokeWidth="1.8"
          />
          {/* Front primary forged ingot */}
          <polygon
            points="18,29 46,29 52,38 12,38"
            fill="#F0F9FF"
            stroke="#0B0E14"
            strokeWidth="2"
          />
          <polygon
            points="12,38 52,38 48,47 16,47"
            fill={`url(#ingot_${uid})`}
            stroke="#0B0E14"
            strokeWidth="2"
          />
          {/* Specular shine + forge stamp */}
          <polygon points="22,31 35,31 37,35 20,35" fill="#FFFFFF" opacity="0.85" />
          <polygon points="32,39 36,42 32,45 28,42" fill="#BAE6FD" />
          {/* Tempered spark */}
          <polygon points="48,16 49.5,20 53,21.5 49.5,23 48,27 46.5,23 43,21.5 46.5,20" fill="#FEF08A" />
        </g>
      )}

      {tier === 'astralOre' && (
        <g>
          {/* Celestial ring & halo */}
          <circle cx="32" cy="33" r="19" fill="#A855F7" opacity="0.25" />
          <ellipse
            cx="32"
            cy="35"
            rx="20"
            ry="7"
            fill="none"
            stroke="#FDE047"
            strokeWidth="1.5"
            strokeDasharray="4 3"
            transform="rotate(-18 32 35)"
          />
          {/* Left & Right side crystal spires */}
          <polygon
            points="16,42 18,25 26,32 24,46"
            fill="#9333EA"
            stroke="#0B0E14"
            strokeWidth="1.6"
          />
          <polygon
            points="48,42 46,24 38,32 40,46"
            fill="#7E22CE"
            stroke="#0B0E14"
            strokeWidth="1.6"
          />
          {/* Central celestial crystal */}
          <polygon
            points="32,12 41,28 37,49 27,49 23,28"
            fill={`url(#astral_${uid})`}
            stroke="#0B0E14"
            strokeWidth="2"
          />
          <polygon points="32,12 32,49 27,49 23,28" fill="#F3E8FF" opacity="0.42" />
          {/* Golden starlight fracture veins */}
          <polyline
            points="27,31 32,35 37,29"
            fill="none"
            stroke="#FDE047"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Orbiting stars */}
          <polygon points="16,18 17.5,21 20.5,22 17.5,23 16,26 14.5,23 11.5,22 14.5,21" fill="#FEF08A" />
          <polygon points="48,16 49,18.5 51.5,19.5 49,20.5 48,23 47,20.5 44.5,19.5 47,18.5" fill="#FDE047" />
        </g>
      )}
    </svg>
  );
};

/**
 * Framed Crest Logo for any resource (uses OreLogo for the 3 ores, and a clean crest around ResourceSprite for others).
 */
export const ResourceLogo: React.FC<{
  kind: ResourceKind;
  size?: number;
  className?: string;
}> = ({ kind, size = 44, className = '' }) => {
  if (kind === 'ore' || kind === 'refinedOre' || kind === 'astralOre') {
    return <OreLogo tier={kind} size={size} className={className} />;
  }

  const meta = RESOURCE_META[kind];
  const innerSize = Math.round(size * 0.62);

  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-xl border-2 bg-[#0B0E14] shrink-0 select-none ${className}`}
      style={{
        width: size,
        height: size,
        borderColor: meta.ringHex,
        background: `radial-gradient(circle at 50% 35%, ${meta.bgTop}, ${meta.bgBot})`,
      }}
    >
      <ResourceSprite kind={kind} size={innerSize} />
    </div>
  );
};
