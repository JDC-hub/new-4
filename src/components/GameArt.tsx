import React from 'react';
import {
  EnemyArchetype,
  EnemyTier,
  EquipSlot,
  GearItem,
  HeroClassId,
  OutfitAppearance,
  SkillElement,
} from '../types/game';
import { ENEMY_TIER_CONFIG, OUTFITS, RARITY_CONFIG } from '../data/gameData';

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

const INK = '#0B0E14';

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  if (Number.isNaN(n)) return hex;
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * factor)));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export const HeroSprite: React.FC<{
  heroClass: HeroClassId;
  outfitId: string;
  equipped?: Partial<Record<EquipSlot, GearItem | null>>;
  action?: 'idle' | 'attack' | 'hit';
  skillGlowColor?: string | null;
  isUltimateCast?: boolean;
  size?: number;
}> = ({
  heroClass,
  outfitId,
  equipped,
  action = 'idle',
  skillGlowColor = null,
  isUltimateCast = false,
  size = 192,
}) => {
  const outfit: OutfitAppearance = OUTFITS.find((o) => o.id === outfitId) ?? OUTFITS[0];
  const isAttack = action === 'attack';
  const isMage = heroClass === 'mage';

  const hairBase = outfit.hairColor;
  const hairLight = shadeHex(hairBase, 1.12);
  const hairMid = shadeHex(hairBase, 0.86);
  const hairDark = shadeHex(hairBase, 0.66);

  const cloakBase = outfit.cloakColor;
  const cloakLight = shadeHex(cloakBase, 1.2);
  const cloakDark = shadeHex(cloakBase, 0.62);

  const tunicBase = outfit.tunicColor;
  const tunicLight = shadeHex(tunicBase, 1.22);
  const tunicDark = shadeHex(tunicBase, 0.68);

  const eyeDeep = isMage ? '#0369A1' : '#9F1239';
  const eyeMid = isMage ? '#38BDF8' : '#F43F5E';
  const eyeGlow = isMage ? '#BAE6FD' : '#FDA4AF';

  const weapon = equipped ? equipped.weapon ?? null : undefined;
  const offhand = equipped ? equipped.offhand ?? null : undefined;
  const helm = equipped ? equipped.helm ?? null : undefined;
  const armor = equipped ? equipped.armor ?? null : undefined;
  const boots = equipped ? equipped.boots ?? null : undefined;

  const showStaff = weapon
    ? weapon.classVariant === 'mage' || (weapon.classVariant === 'neutral' && isMage)
    : isMage;
  const weaponRarityHex = weapon ? RARITY_CONFIG[weapon.rarity].hex : isMage ? '#38BDF8' : '#E2E8F0';
  const weaponRarityGlow = shadeHex(weaponRarityHex, 1.24);
  const armorRarityHex = armor ? RARITY_CONFIG[armor.rarity].hex : '#FBBF24';
  const helmRarityHex = helm ? RARITY_CONFIG[helm.rarity].hex : '#38BDF8';
  const bootRarityHex = boots ? RARITY_CONFIG[boots.rarity].hex : '#94A3B8';
  const offRarityHex = offhand
    ? RARITY_CONFIG[offhand.rarity].hex
    : isMage
    ? '#3B82F6'
    : '#DC2626';
  const showOffhand = equipped === undefined || Boolean(offhand);
  const showShieldOffhand = offhand
    ? offhand.classVariant === 'swordsman' || (offhand.classVariant === 'neutral' && !isMage)
    : !isMage;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      shapeRendering="crispEdges"
      style={
        skillGlowColor
          ? {
              filter: `drop-shadow(0 0 ${isUltimateCast ? 14 : 7}px ${skillGlowColor}) drop-shadow(0 0 ${
                isUltimateCast ? 24 : 13
              }px ${skillGlowColor})`,
            }
          : undefined
      }
      className={`pixelated select-none overflow-visible transition-transform duration-100 ${
        action === 'idle' ? 'animate-breathe' : ''
      } ${isAttack ? 'translate-x-3 -translate-y-1 scale-105' : ''} ${
        action === 'hit' ? '-translate-x-2 opacity-80' : ''
      }`}
    >
      {/* SAO System Charge Aura Behind Hero */}
      {skillGlowColor && (
        <g opacity={isUltimateCast ? 0.95 : 0.78}>
          <Px x={20} y={84} w={56} h={3} f={skillGlowColor} />
          <Px x={26} y={81} w={44} h={2} f="#FFFFFF" />
          <Px x={18} y={24} w={3} h={48} f={skillGlowColor} />
          <Px x={75} y={24} w={3} h={48} f={skillGlowColor} />
          <Px x={14} y={38} w={2} h={24} f="#FFFFFF" />
          <Px x={80} y={34} w={2} h={26} f="#FFFFFF" />
          {isUltimateCast && (
            <>
              <Px x={24} y={6} w={48} h={2} f="#FEF08A" />
              <Px x={30} y={3} w={36} h={2} f={skillGlowColor} />
              <Px x={11} y={16} w={4} h={4} f="#FFFFFF" />
              <Px x={81} y={16} w={4} h={4} f="#FFFFFF" />
            </>
          )}
        </g>
      )}

      {/* Crisp Pixel Ground Shadow */}
      <Px x={28} y={88} w={40} h={2} f="rgba(0,0,0,0.34)" />
      <Px x={32} y={90} w={32} h={2} f="rgba(0,0,0,0.22)" />
      <Px x={37} y={92} w={22} h={1} f="rgba(0,0,0,0.14)" />

      {/* Flowing Layered Cloak */}
      <Px x={28} y={48} w={40} h={22} f={INK} />
      <Px x={25} y={54} w={46} h={20} f={INK} />
      <Px x={23} y={64} w={50} h={14} f={INK} />
      <Px x={29} y={50} w={38} h={19} f={cloakBase} />
      <Px x={27} y={55} w={42} h={18} f={cloakBase} />
      <Px x={25} y={64} w={46} h={12} f={cloakBase} />
      {/* Cloak Highlights & Fold Shadows */}
      <Px x={29} y={51} w={6} h={10} f={cloakLight} />
      <Px x={61} y={51} w={6} h={10} f={cloakLight} />
      <Px x={25} y={68} w={4} h={8} f={cloakDark} />
      <Px x={34} y={60} w={2} h={16} f={cloakDark} />
      <Px x={60} y={60} w={2} h={16} f={cloakDark} />
      <Px x={67} y={68} w={4} h={8} f={cloakDark} />

      {/* Back Hair Drape */}
      <Px x={29} y={28} w={38} h={24} f={INK} />
      <Px x={27} y={36} w={42} h={16} f={INK} />
      <Px x={31} y={30} w={34} h={20} f={hairMid} />
      <Px x={29} y={38} w={38} h={12} f={hairDark} />

      {/* Floating Offhand Relic (Grimoire / Heraldic Shield) */}
      {showOffhand && (
        <g className="animate-float-slow">
          {showShieldOffhand ? (
            <g>
              <Px x={71} y={30} w={17} h={18} f={INK} />
              <Px x={73} y={48} w={13} h={3} f={INK} />
              <Px x={76} y={51} w={7} h={2} f={INK} />
              <Px x={73} y={32} w={13} h={15} f="#E2E8F0" />
              <Px x={75} y={47} w={9} h={3} f="#CBD5E1" />
              <Px x={75} y={34} w={9} h={12} f={offRarityHex} />
              <Px x={78} y={38} w={3} h={4} f="#FBBF24" />
              <Px x={79} y={39} w={1} h={2} f="#FEF08A" />
            </g>
          ) : (
            <g>
              <Px x={70} y={27} w={20} h={17} f={INK} />
              <Px x={72} y={29} w={7} h={13} f={offRarityHex} />
              <Px x={81} y={29} w={7} h={13} f={offRarityHex} />
              <Px x={73} y={30} w={5} h={10} f="#EFF6FF" />
              <Px x={82} y={30} w={5} h={10} f="#DBEAFE" />
              <Px x={74} y={33} w={3} h={1} f="#38BDF8" />
              <Px x={74} y={36} w={3} h={1} f="#38BDF8" />
              <Px x={83} y={33} w={3} h={1} f="#2563EB" />
              <Px x={79} y={29} w={2} h={13} f={INK} />
              {/* Floating Mana Spark Above Tome */}
              <Px x={78} y={20} w={4} h={5} f={INK} />
              <Px x={79} y={21} w={2} h={3} f="#38BDF8" />
              <Px x={79} y={21} w={1} h={1} f="#FFFFFF" />
            </g>
          )}
        </g>
      )}

      {/* Legs & Cuffed Boots / Armored Greaves */}
      <g>
        <Px x={36} y={71} w={9} h={19} f={INK} />
        <Px x={51} y={71} w={9} h={19} f={INK} />
        <Px x={38} y={71} w={5} h={7} f="#475569" />
        <Px x={53} y={71} w={5} h={7} f="#475569" />

        {boots ? (
          <>
            <Px x={34} y={76} w={12} h={14} f={INK} />
            <Px x={50} y={76} w={12} h={14} f={INK} />
            <Px x={36} y={77} w={8} h={11} f={boots.classVariant === 'mage' ? '#2563EB' : '#4338CA'} />
            <Px x={52} y={77} w={8} h={11} f={boots.classVariant === 'mage' ? '#2563EB' : '#4338CA'} />
            <Px x={36} y={76} w={8} h={3} f="#CBD5E1" />
            <Px x={52} y={76} w={8} h={3} f="#CBD5E1" />
            <Px x={36} y={81} w={8} h={2} f={bootRarityHex} />
            <Px x={52} y={81} w={8} h={2} f={bootRarityHex} />
            <Px x={35} y={86} w={9} h={2} f="#94A3B8" />
            <Px x={52} y={86} w={9} h={2} f="#94A3B8" />
          </>
        ) : (
          <>
            <Px x={35} y={77} w={10} h={13} f={INK} />
            <Px x={51} y={77} w={10} h={13} f={INK} />
            <Px x={37} y={78} w={6} h={10} f="#6B3F2E" />
            <Px x={53} y={78} w={6} h={10} f="#6B3F2E" />
            <Px x={37} y={78} w={6} h={2} f="#854D0E" />
            <Px x={53} y={78} w={6} h={2} f="#854D0E" />
            <Px x={36} y={86} w={7} h={2} f="#3A221C" />
            <Px x={53} y={86} w={7} h={2} f="#3A221C" />
          </>
        )}
      </g>

      {/* Tailored Tunic, Sash & Equipped Cuirass */}
      <Px x={34} y={48} w={28} h={25} f={INK} />
      <Px x={36} y={50} w={24} h={21} f={tunicBase} />
      <Px x={36} y={50} w={4} h={18} f={tunicLight} />
      <Px x={56} y={50} w={4} h={18} f={tunicDark} />

      {armor ? (
        <g>
          {/* Steel Cuirass & Rarity Breast Crest */}
          <Px x={36} y={50} w={24} h={15} f="#CBD5E1" />
          <Px x={38} y={51} w={20} h={11} f="#F1F5F9" />
          <Px x={43} y={51} w={10} h={12} f={armorRarityHex} />
          <Px x={46} y={53} w={4} h={4} f="#FBBF24" />
          {/* Sculpted Shoulder Pauldrons */}
          <Px x={27} y={46} w={13} h={10} f={INK} />
          <Px x={56} y={46} w={13} h={10} f={INK} />
          <Px x={29} y={48} w={9} h={6} f="#E2E8F0" />
          <Px x={58} y={48} w={9} h={6} f="#E2E8F0" />
          <Px x={29} y={52} w={9} h={2} f={armorRarityHex} />
          <Px x={58} y={52} w={9} h={2} f={armorRarityHex} />
        </g>
      ) : (
        <g>
          {/* Classic Ruffled Cravat Front */}
          <Px x={43} y={50} w={10} h={6} f="#F8FAFC" />
          <Px x={45} y={56} w={6} h={4} f="#E2E8F0" />
          <Px x={47} y={60} w={2} h={2} f="#CBD5E1" />
        </g>
      )}

      {/* Sash Belt & Buckle */}
      <Px x={36} y={64} w={24} h={3} f="#78350F" />
      <Px x={45} y={63} w={6} h={5} f={INK} />
      <Px x={46} y={64} w={4} h={3} f="#FBBF24" />

      {/* Fluffy White Collar Mantle */}
      <Px x={30} y={45} w={36} h={7} f={INK} />
      <Px x={32} y={46} w={32} h={4} f="#F8FAFC" />
      <Px x={34} y={50} w={28} h={1} f="#CBD5E1" />
      <Px x={46} y={47} w={4} h={4} f="#FBBF24" />
      <Px x={47} y={48} w={2} h={2} f="#FEF08A" />

      {/* Arms & Gauntleted Hands */}
      <Px x={29} y={55} w={7} h={7} f={INK} />
      <Px x={31} y={57} w={3} h={3} f={armor ? '#CBD5E1' : '#FFE4D5'} />
      <Px x={60} y={56} w={7} h={7} f={INK} />
      <Px x={62} y={58} w={3} h={3} f={armor ? '#CBD5E1' : '#FFE4D5'} />

      {/* Primary Weapon (Ornate Staff or Winged Broadsword) */}
      {showStaff ? (
        <g transform={isAttack ? 'translate(4,-3)' : undefined}>
          {/* Diagonal Gilded Staff */}
          {[
            [18, 45],
            [23, 48],
            [29, 51],
            [35, 54],
            [41, 57],
            [47, 60],
            [53, 63],
            [59, 66],
          ].map(([wx, wy], i) => (
            <g key={i}>
              <Px x={wx} y={wy} w={8} h={5} f={INK} />
              <Px x={wx + 1} y={wy + 1} w={6} h={2} f={weapon ? '#D97706' : '#78350F'} />
            </g>
          ))}
          {/* Sun-Crest Ring & Glowing Mana Crystal */}
          <Px x={63} y={63} w={16} h={16} f={INK} />
          <Px x={65} y={65} w={12} h={12} f="#FBBF24" />
          <Px x={68} y={62} w={6} h={3} f="#FDE047" />
          <Px x={68} y={77} w={6} h={3} f="#B45309" />
          <Px x={68} y={67} w={6} h={8} f={weaponRarityHex} />
          <Px x={67} y={69} w={8} h={4} f={weaponRarityHex} />
          <Px x={69} y={68} w={2} h={2} f={weaponRarityGlow} />
          <Px x={69} y={68} w={1} h={1} f="#FFFFFF" />
          {/* SAO Staff Crystal Ignition */}
          {skillGlowColor && (
            <g>
              <Px x={61} y={61} w={20} h={20} f={skillGlowColor} />
              <Px x={65} y={65} w={12} h={12} f="#FFFFFF" />
              <Px x={70} y={55} w={2} h={32} f="#FFFFFF" />
              <Px x={55} y={70} w={32} h={2} f="#FFFFFF" />
            </g>
          )}
        </g>
      ) : (
        <g transform={isAttack ? 'translate(5,-4)' : undefined}>
          {/* Pommel & Winged Gold Guard */}
          <Px x={18} y={70} w={7} h={7} f={INK} />
          <Px x={20} y={72} w={3} h={3} f="#EF4444" />
          <Px x={23} y={63} w={10} h={10} f={INK} />
          <Px x={25} y={65} w={6} h={6} f="#FBBF24" />
          {/* Steel Broadsword Blade */}
          {[
            [29, 60],
            [34, 56],
            [39, 52],
            [44, 48],
            [49, 44],
            [54, 40],
            [59, 36],
            [64, 32],
          ].map(([bx, by], i) => (
            <g key={i}>
              <Px x={bx} y={by} w={9} h={7} f={INK} />
              <Px x={bx + 2} y={by + 2} w={5} h={3} f={weapon ? '#F1F5F9' : '#A16207'} />
            </g>
          ))}
          <Px x={69} y={30} w={5} h={5} f={INK} />
          <Px x={70} y={31} w={3} h={3} f={weapon ? '#FFFFFF' : '#CA8A04'} />
          {weapon && (
            <>
              <Px x={38} y={55} w={4} h={2} f={weaponRarityHex} />
              <Px x={48} y={47} w={4} h={2} f={weaponRarityHex} />
              <Px x={58} y={39} w={4} h={2} f={weaponRarityHex} />
            </>
          )}
          {/* SAO Sword Skill Blade Flare */}
          {skillGlowColor && (
            <g>
              {[
                [29, 60],
                [34, 56],
                [39, 52],
                [44, 48],
                [49, 44],
                [54, 40],
                [59, 36],
                [64, 32],
                [69, 28],
              ].map(([bx, by], i) => (
                <g key={i}>
                  <Px x={bx} y={by} w={10} h={8} f={skillGlowColor} />
                  <Px x={bx + 2} y={by + 2} w={6} h={3} f="#FFFFFF" />
                </g>
              ))}
              <Px x={73} y={24} w={4} h={4} f="#FFFFFF" />
            </g>
          )}
        </g>
      )}

      {/* Fox Ears */}
      {outfit.earStyle === 'fox' && (
        <g>
          <Px x={27} y={9} w={11} h={13} f={INK} />
          <Px x={29} y={11} w={7} h={10} f={hairBase} />
          <Px x={31} y={14} w={4} h={6} f="#F9A8D4" />
          <Px x={58} y={9} w={11} h={13} f={INK} />
          <Px x={60} y={11} w={7} h={10} f={hairBase} />
          <Px x={61} y={14} w={4} h={6} f="#F9A8D4" />
        </g>
      )}

      {/* Sculpted Chibi Head */}
      <Px x={30} y={15} w={36} h={31} f={INK} />
      <Px x={27} y={20} w={42} h={22} f={INK} />
      <Px x={32} y={17} w={32} h={27} f={hairBase} />
      <Px x={29} y={21} w={38} h={19} f={hairBase} />

      {/* Warm Shaded Face */}
      <Px x={33} y={27} w={30} h={16} f="#FFE8DC" />
      <Px x={35} y={42} w={26} h={2} f="#F5C7B2" />
      <Px x={37} y={44} w={22} h={1} f="#E8AE98" />

      {/* Layered Hair Bangs + Crown Sheen + Cheek Locks */}
      <Px x={31} y={17} w={34} h={10} f={hairBase} />
      <Px x={34} y={18} w={28} h={3} f={hairLight} />
      <Px x={34} y={26} w={6} h={4} f={hairBase} />
      <Px x={44} y={26} w={8} h={5} f={hairBase} />
      <Px x={56} y={26} w={6} h={4} f={hairBase} />
      <Px x={30} y={28} w={4} h={14} f={hairMid} />
      <Px x={62} y={28} w={4} h={14} f={hairMid} />

      {/* Expressive 3-Tone Anime Pixel Eyes */}
      {[36, 54].map((ex, idx) => (
        <g key={idx}>
          {/* Brow */}
          <Px x={ex} y={28} w={6} h={1} f="#475569" />
          {/* Upper Lash Arch */}
          <Px x={ex - 1} y={31} w={8} h={2} f={INK} />
          <Px x={ex} y={33} w={6} h={6} f={INK} />
          {/* Sclera & Gradient Iris */}
          <Px x={ex + 1} y={33} w={4} h={5} f="#FFFFFF" />
          <Px x={ex + 1 + (idx === 0 ? 1 : 0)} y={33} w={3} h={2} f={eyeDeep} />
          <Px x={ex + 1 + (idx === 0 ? 1 : 0)} y={35} w={3} h={2} f={eyeMid} />
          <Px x={ex + 1 + (idx === 0 ? 1 : 0)} y={37} w={3} h={1} f={eyeGlow} />
          {/* Pupil & Dual Sparkles */}
          <Px x={ex + 2} y={35} w={2} h={2} f="#0F172A" />
          <Px x={ex + 1} y={33} w={2} h={2} f="#FFFFFF" />
          <Px x={ex + 4} y={37} w={1} h={1} f="#FFFFFF" />
        </g>
      ))}

      {/* Rosy Cheek Blush & Confident Smile */}
      <Px x={34} y={39} w={4} h={2} f="#FDA4AF" />
      <Px x={58} y={39} w={4} h={2} f="#FDA4AF" />
      <Px x={45} y={40} w={6} h={1} f="#9A3412" />
      <Px x={46} y={41} w={4} h={1} f="#7C2D12" />

      {/* Equipped Helm Winged Circlet OR Outfit Hair Accessory */}
      {helm ? (
        <g>
          {/* Silver Winged Circlet */}
          <Px x={31} y={21} w={34} h={4} f={INK} />
          <Px x={32} y={22} w={32} h={2} f="#94A3B8" />
          <Px x={25} y={17} w={7} h={6} f={INK} />
          <Px x={26} y={18} w={5} h={4} f="#E2E8F0" />
          <Px x={64} y={17} w={7} h={6} f={INK} />
          <Px x={65} y={18} w={5} h={4} f="#E2E8F0" />
          <Px x={44} y={18} w={8} h={7} f={INK} />
          <Px x={45} y={19} w={6} h={5} f={helmRarityHex} />
          <Px x={46} y={20} w={2} h={2} f="#FFFFFF" />
        </g>
      ) : (
        <g>
          {outfit.accessory === 'blossom' && (
            <g>
              <Px x={27} y={18} w={10} h={10} f={INK} />
              <Px x={29} y={19} w={6} h={8} f="#FB7185" />
              <Px x={28} y={20} w={8} h={6} f="#F43F5E" />
              <Px x={31} y={22} w={2} h={2} f="#FDE047" />
            </g>
          )}
          {outfit.accessory === 'crown' && (
            <g>
              <Px x={39} y={10} w={18} h={7} f={INK} />
              <Px x={41} y={11} w={3} h={4} f="#FBBF24" />
              <Px x={46} y={10} w={4} h={5} f="#FDE047" />
              <Px x={52} y={11} w={3} h={4} f="#FBBF24" />
              <Px x={41} y={14} w={14} h={2} f="#F59E0B" />
            </g>
          )}
          {outfit.accessory === 'ribbon' && (
            <g>
              <Px x={27} y={18} w={10} h={7} f={INK} />
              <Px x={28} y={19} w={3} h={5} f="#3B82F6" />
              <Px x={33} y={19} w={3} h={5} f="#60A5FA" />
              <Px x={31} y={20} w={2} h={3} f="#EFF6FF" />
            </g>
          )}
          {outfit.accessory === 'feather' && (
            <g>
              <Px x={26} y={11} w={7} h={13} f={INK} />
              <Px x={28} y={12} w={4} h={10} f="#34D399" />
              <Px x={29} y={14} w={2} h={6} f="#A7F3D0" />
            </g>
          )}
        </g>
      )}
    </svg>
  );
};

export const FamiliarSprite: React.FC<{
  familiarId: string;
  size?: number;
  bubbleText?: string;
}> = ({ familiarId, size = 76, bubbleText }) => {
  const palette =
    familiarId === 'emberkit'
      ? { body: '#FB923C', belly: '#FFF7ED', horn: '#EA580C', ear: '#F97316', eye: '#DC2626' }
      : familiarId === 'mossbear'
      ? { body: '#4ADE80', belly: '#ECFDF5', horn: '#15803D', ear: '#22C55E', eye: '#166534' }
      : familiarId === 'zephyrowl'
      ? { body: '#38BDF8', belly: '#F0F9FF', horn: '#0369A1', ear: '#0EA5E9', eye: '#0284C7' }
      : { body: '#A78BFA', belly: '#F5F3FF', horn: '#7E22CE', ear: '#8B5CF6', eye: '#6D28D9' };

  return (
    <div className="relative inline-flex flex-col items-center select-none">
      {bubbleText && (
        <div className="mb-0.5 px-1.5 py-0.5 bg-[#B9D86A] border-2 border-[#0B0E14] text-[8px] font-bold font-pixel text-[#0B0E14] leading-none shadow-xs">
          {bubbleText}
        </div>
      )}
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        shapeRendering="crispEdges"
        className="pixelated animate-bob-pet overflow-visible"
      >
        <Px x={18} y={55} w={28} h={3} f="rgba(0,0,0,0.32)" />
        <Px x={9} y={32} w={9} h={10} f={INK} />
        <Px x={10} y={33} w={7} h={8} f={palette.ear} />
        <Px x={11} y={34} w={3} h={4} f={palette.belly} />
        <Px x={18} y={36} w={28} h={15} f={INK} />
        <Px x={19} y={37} w={26} h={13} f={palette.body} />
        <Px x={25} y={40} w={14} h={8} f={palette.belly} />
        <Px x={21} y={50} w={6} h={6} f={INK} />
        <Px x={22} y={50} w={4} h={5} f={palette.body} />
        <Px x={37} y={50} w={6} h={6} f={INK} />
        <Px x={38} y={50} w={4} h={5} f={palette.body} />
        <Px x={19} y={18} w={26} h={20} f={INK} />
        <Px x={20} y={19} w={24} h={18} f={palette.belly} />
        <Px x={11} y={16} w={9} h={7} f={INK} />
        <Px x={12} y={17} w={7} h={5} f={palette.ear} />
        <Px x={44} y={16} w={9} h={7} f={INK} />
        <Px x={45} y={17} w={7} h={5} f={palette.ear} />
        <Px x={23} y={9} w={5} h={10} f={INK} />
        <Px x={24} y={10} w={3} h={8} f={palette.horn} />
        <Px x={36} y={9} w={5} h={10} f={INK} />
        <Px x={37} y={10} w={3} h={8} f={palette.horn} />
        <Px x={29} y={13} w={6} h={6} f={INK} />
        <Px x={30} y={14} w={4} h={4} f={palette.body} />
        <Px x={25} y={26} w={4} h={5} f={palette.eye} />
        <Px x={26} y={27} w={1} h={1} f="#FFFFFF" />
        <Px x={35} y={26} w={4} h={5} f={palette.eye} />
        <Px x={36} y={27} w={1} h={1} f="#FFFFFF" />
        <Px x={30} y={32} w={4} h={1} f={INK} />
      </svg>
    </div>
  );
};

export const ClassCrest: React.FC<{ heroClass: HeroClassId }> = ({ heroClass }) => {
  const color = heroClass === 'swordsman' ? '#F87171' : '#38BDF8';

  return (
    <svg
      width="68"
      height="68"
      viewBox="0 0 64 64"
      shapeRendering="crispEdges"
      className="pixelated opacity-50 pointer-events-none select-none"
    >
      <Px x={20} y={6} w={24} h={2} f={color} />
      <Px x={20} y={54} w={24} h={2} f={color} />
      <Px x={8} y={18} w={2} h={24} f={color} />
      <Px x={54} y={18} w={2} h={24} f={color} />
      <Px x={12} y={12} w={6} h={2} f={color} />
      <Px x={46} y={12} w={6} h={2} f={color} />
      <Px x={12} y={48} w={6} h={2} f={color} />
      <Px x={46} y={48} w={6} h={2} f={color} />

      {heroClass === 'swordsman' ? (
        <>
          <Px x={30} y={14} w={4} h={30} f={color} />
          <Px x={22} y={36} w={20} h={4} f={color} />
          <Px x={29} y={42} w={6} h={6} f={color} />
        </>
      ) : (
        <>
          <Px x={29} y={16} w={6} h={32} f={color} />
          <Px x={24} y={16} w={16} h={6} f={color} />
          <Px x={26} y={14} w={12} h={4} f="#BAE6FD" />
        </>
      )}
    </svg>
  );
};

export const GearIcon: React.FC<{
  slot: EquipSlot;
  variant?: number;
  size?: number;
  tier?: number;
  locked?: boolean;
}> = ({ slot, variant = 0, size = 44, tier, locked = false }) => {
  const cls = `pixelated ${locked ? 'brightness-[0.35] contrast-125 grayscale opacity-75' : ''}`;

  const renderSvg = () => {
    if (slot === 'weapon') {
      if (variant === 1) {
        // T0 Rare: Venetian Broadsword (Swordsman)
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
            <Px x={12} y={46} w={6} h={6} f={INK} />
            <Px x={13} y={47} w={4} h={4} f="#DC2626" />
            <Px x={16} y={38} w={10} h={10} f={INK} />
            <Px x={17} y={39} w={8} h={8} f="#FBBF24" />
            <Px x={24} y={34} w={8} h={6} f={INK} />
            <Px x={30} y={28} w={8} h={6} f={INK} />
            <Px x={36} y={22} w={8} h={6} f={INK} />
            <Px x={42} y={16} w={8} h={6} f={INK} />
            <Px x={46} y={12} w={6} h={6} f={INK} />
            <Px x={25} y={35} w={6} h={4} f="#E2E8F0" />
            <Px x={31} y={29} w={6} h={4} f="#F8FAFC" />
            <Px x={37} y={23} w={6} h={4} f="#E2E8F0" />
            <Px x={43} y={17} w={6} h={4} f="#F8FAFC" />
            <Px x={47} y={13} w={4} h={4} f="#FFFFFF" />
            <Px x={32} y={30} w={3} h={2} f="#EF4444" />
            <Px x={38} y={24} w={3} h={2} f="#EF4444" />
          </svg>
        );
      }
      if (variant === 2) {
        // T0 Common: Traveler Armament (Neutral Spear-Blade)
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
            <Px x={12} y={46} w={6} h={6} f={INK} />
            <Px x={16} y={42} w={6} h={6} f={INK} />
            <Px x={20} y={38} w={6} h={6} f={INK} />
            <Px x={24} y={34} w={6} h={6} f={INK} />
            <Px x={28} y={30} w={6} h={6} f={INK} />
            <Px x={13} y={47} w={4} h={4} f="#78350F" />
            <Px x={17} y={43} w={4} h={4} f="#92400E" />
            <Px x={21} y={39} w={4} h={4} f="#92400E" />
            <Px x={25} y={35} w={4} h={4} f="#B45309" />
            <Px x={29} y={31} w={4} h={4} f="#D97706" />
            <Px x={31} y={23} w={10} h={10} f={INK} />
            <Px x={33} y={25} w={6} h={6} f="#FBBF24" />
            <Px x={36} y={14} w={16} h={14} f={INK} />
            <Px x={42} y={10} w={12} h={12} f={INK} />
            <Px x={38} y={16} w={12} h={10} f="#CBD5E1" />
            <Px x={44} y={12} w={8} h={8} f="#F8FAFC" />
          </svg>
        );
      }
      if (variant === 3) {
        // T0 Uncommon: Quayside Halberd
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
            <Px x={11} y={47} w={6} h={6} f={INK} />
            <Px x={16} y={42} w={6} h={6} f={INK} />
            <Px x={21} y={37} w={6} h={6} f={INK} />
            <Px x={26} y={32} w={6} h={6} f={INK} />
            <Px x={31} y={27} w={6} h={6} f={INK} />
            <Px x={12} y={48} w={4} h={4} f="#57534E" />
            <Px x={17} y={43} w={4} h={4} f="#78716C" />
            <Px x={22} y={38} w={4} h={4} f="#78716C" />
            <Px x={27} y={33} w={4} h={4} f="#22C55E" />
            <Px x={32} y={28} w={4} h={4} f="#16A34A" />
            <Px x={34} y={16} w={18} h={16} f={INK} />
            <Px x={42} y={10} w={12} h={12} f={INK} />
            <Px x={36} y={18} w={14} h={12} f="#94A3B8" />
            <Px x={44} y={12} w={8} h={8} f="#E2E8F0" />
            <Px x={34} y={24} w={8} h={8} f="#4ADE80" />
          </svg>
        );
      }
      if (variant === 4) {
        // T1 Rare: Tempest Cutlass
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
            <Px x={12} y={46} w={8} h={6} f={INK} />
            <Px x={14} y={47} w={4} h={4} f="#38BDF8" />
            <Px x={17} y={37} w={10} h={11} f={INK} />
            <Px x={19} y={39} w={6} h={7} f="#0284C7" />
            <Px x={24} y={32} w={10} h={8} f={INK} />
            <Px x={32} y={25} w={10} h={8} f={INK} />
            <Px x={40} y={17} w={10} h={9} f={INK} />
            <Px x={45} y={12} w={8} h={7} f={INK} />
            <Px x={26} y={34} w={7} h={5} f="#7DD3FC" />
            <Px x={34} y={27} w={7} h={5} f="#BAE6FD" />
            <Px x={42} y={19} w={7} h={5} f="#E0F2FE" />
            <Px x={46} y={14} w={5} h={4} f="#FFFFFF" />
          </svg>
        );
      }
      if (variant === 5 || variant === 7) {
        // T1 Epic / Legendary Swordsman: Solstice Claymore & Sovereign Dawnblade
        const blade = variant === 7 ? '#FDE047' : '#FB923C';
        const core = variant === 7 ? '#FFFBEB' : '#FED7AA';
        const gem = variant === 7 ? '#F97316' : '#A855F7';
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
            <Px x={10} y={48} w={7} h={7} f={INK} />
            <Px x={12} y={50} w={3} h={3} f={gem} />
            <Px x={15} y={36} w={13} h={13} f={INK} />
            <Px x={17} y={38} w={9} h={9} f="#FBBF24" />
            <Px x={24} y={30} w={10} h={10} f={INK} />
            <Px x={31} y={23} w={10} h={10} f={INK} />
            <Px x={38} y={16} w={10} h={10} f={INK} />
            <Px x={45} y={10} w={9} h={9} f={INK} />
            <Px x={26} y={32} w={7} h={6} f={blade} />
            <Px x={33} y={25} w={7} h={6} f={core} />
            <Px x={40} y={18} w={7} h={6} f={blade} />
            <Px x={46} y={12} w={6} h={5} f="#FFFFFF" />
            <Px x={30} y={27} w={4} h={3} f={gem} />
          </svg>
        );
      }
      if (variant === 6 || variant === 8) {
        // T1 Epic / Legendary Mage: Astral Spire Scepter & Celestial Starwand
        const orb = variant === 8 ? '#F97316' : '#C084FC';
        const halo = variant === 8 ? '#FDE047' : '#38BDF8';
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
            <Px x={12} y={46} w={6} h={6} f={INK} />
            <Px x={16} y={42} w={6} h={6} f={INK} />
            <Px x={20} y={38} w={6} h={6} f={INK} />
            <Px x={24} y={34} w={6} h={6} f={INK} />
            <Px x={28} y={30} w={6} h={6} f={INK} />
            <Px x={13} y={47} w={4} h={4} f="#1E3A8A" />
            <Px x={17} y={43} w={4} h={4} f="#3B82F6" />
            <Px x={21} y={39} w={4} h={4} f="#6366F1" />
            <Px x={25} y={35} w={4} h={4} f="#8B5CF6" />
            <Px x={29} y={31} w={4} h={4} f={halo} />
            <Px x={30} y={10} w={24} h={24} f={INK} />
            <Px x={32} y={12} w={20} h={20} f={halo} />
            <Px x={35} y={15} w={14} h={14} f="#0F172A" />
            <Px x={38} y={18} w={8} h={8} f={orb} />
            <Px x={39} y={19} w={3} h={3} f="#FFFFFF" />
          </svg>
        );
      }
      // T0 Rare: Sun-Ruby Staff (Mage)
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
          <Px x={12} y={46} w={6} h={6} f={INK} />
          <Px x={16} y={42} w={6} h={6} f={INK} />
          <Px x={20} y={38} w={6} h={6} f={INK} />
          <Px x={24} y={34} w={6} h={6} f={INK} />
          <Px x={28} y={30} w={6} h={6} f={INK} />
          <Px x={13} y={47} w={4} h={4} f="#B45309" />
          <Px x={17} y={43} w={4} h={4} f="#D97706" />
          <Px x={21} y={39} w={4} h={4} f="#D97706" />
          <Px x={25} y={35} w={4} h={4} f="#F59E0B" />
          <Px x={29} y={31} w={4} h={4} f="#FBBF24" />
          <Px x={32} y={12} w={20} h={20} f={INK} />
          <Px x={34} y={14} w={16} h={16} f="#FBBF24" />
          <Px x={38} y={18} w={8} h={8} f="#EF4444" />
          <Px x={39} y={19} w={3} h={3} f="#FECACA" />
        </svg>
      );
    }

    if (slot === 'offhand') {
      if (variant === 1) {
        // T0 Rare: Aegis Kite Shield (Swordsman)
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
            <Px x={16} y={12} w={32} h={32} f={INK} />
            <Px x={20} y={44} w={24} h={6} f={INK} />
            <Px x={26} y={50} w={12} h={4} f={INK} />
            <Px x={18} y={14} w={28} h={28} f="#CBD5E1" />
            <Px x={22} y={42} w={20} h={6} f="#94A3B8" />
            <Px x={28} y={48} w={8} h={4} f="#94A3B8" />
            <Px x={21} y={17} w={22} h={22} f="#DC2626" />
            <Px x={28} y={24} w={8} h={8} f="#FBBF24" />
          </svg>
        );
      }
      if (variant === 2) {
        // T0 Common: Harbor Buckler
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
            <Px x={18} y={12} w={28} h={40} f={INK} />
            <Px x={12} y={18} w={40} h={28} f={INK} />
            <Px x={16} y={14} w={32} h={36} f={INK} />
            <Px x={20} y={14} w={24} h={36} f="#64748B" />
            <Px x={14} y={20} w={36} h={24} f="#64748B" />
            <Px x={20} y={18} w={24} h={28} f="#78350F" />
            <Px x={18} y={22} w={28} h={20} f="#92400E" />
            <Px x={26} y={26} w={12} h={12} f={INK} />
            <Px x={28} y={28} w={8} h={8} f="#FBBF24" />
            <Px x={29} y={29} w={3} h={3} f="#FEF08A" />
          </svg>
        );
      }
      if (variant === 3) {
        // T0 Uncommon: Tidewatch Targe
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
            <Px x={16} y={12} w={32} h={40} f={INK} />
            <Px x={12} y={16} w={40} h={32} f={INK} />
            <Px x={18} y={14} w={28} h={36} f="#94A3B8" />
            <Px x={14} y={18} w={36} h={28} f="#94A3B8" />
            <Px x={20} y={18} w={24} h={28} f="#0F766E" />
            <Px x={20} y={28} w={24} h={6} f="#2DD4BF" />
            <Px x={27} y={25} w={10} h={12} f={INK} />
            <Px x={29} y={27} w={6} h={8} f="#4ADE80" />
          </svg>
        );
      }
      if (variant === 4) {
        // T1 Rare: Coral Bulwark
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
            <Px x={15} y={11} w={34} h={34} f={INK} />
            <Px x={19} y={44} w={26} h={7} f={INK} />
            <Px x={17} y={13} w={30} h={30} f="#0284C7" />
            <Px x={21} y={43} w={22} h={6} f="#0369A1" />
            <Px x={20} y={17} w={24} h={22} f="#FB7185" />
            <Px x={27} y={23} w={10} h={10} f="#BAE6FD" />
          </svg>
        );
      }
      if (variant === 5) {
        // T1 Epic: Lioncrest Tower Shield
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
            <Px x={13} y={10} w={38} h={38} f={INK} />
            <Px x={18} y={48} w={28} h={6} f={INK} />
            <Px x={15} y={12} w={34} h={34} f="#FBBF24" />
            <Px x={19} y={16} w={26} h={28} f="#581C87" />
            <Px x={26} y={22} w={12} h={14} f="#FDE047" />
            <Px x={29} y={25} w={6} h={6} f="#A855F7" />
          </svg>
        );
      }
      if (variant === 6) {
        // T1 Epic: Siren's Star-Codex
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
            <Px x={13} y={11} w={38} h={42} f={INK} />
            <Px x={15} y={13} w={7} h={38} f="#E2E8F0" />
            <Px x={22} y={13} w={27} h={38} f="#4C1D95" />
            <Px x={24} y={15} w={23} h={34} f="#7C3AED" />
            <Px x={29} y={22} w={12} h={14} f="#FDE047" />
            <Px x={32} y={25} w={6} h={8} f="#38BDF8" />
          </svg>
        );
      }
      // T0 Rare: Sapphire Grimoire (Mage)
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
          <Px x={14} y={12} w={36} h={40} f={INK} />
          <Px x={16} y={14} w={6} h={36} f="#94A3B8" />
          <Px x={22} y={14} w={26} h={36} f="#1E3A8A" />
          <Px x={24} y={16} w={22} h={32} f="#2563EB" />
          <Px x={30} y={24} w={10} h={12} f="#38BDF8" />
          <Px x={32} y={26} w={4} h={4} f="#E0F2FE" />
        </svg>
      );
    }

    if (slot === 'helm') {
      if (variant === 1) {
        // T0 Rare: Vanguard Visor (Swordsman)
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
            <Px x={24} y={8} w={16} h={10} f={INK} />
            <Px x={26} y={10} w={12} h={6} f="#DC2626" />
            <Px x={14} y={16} w={36} h={32} f={INK} />
            <Px x={16} y={18} w={32} h={28} f="#CBD5E1" />
            <Px x={18} y={20} w={28} h={10} f="#F1F5F9" />
            <Px x={18} y={32} w={28} h={6} f={INK} />
            <Px x={22} y={34} w={7} h={2} f="#38BDF8" />
            <Px x={35} y={34} w={7} h={2} f="#38BDF8" />
            <Px x={28} y={18} w={8} h={14} f="#FBBF24" />
          </svg>
        );
      }
      if (variant === 2) {
        // T0 Common: Sailor Hood
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
            <Px x={20} y={14} w={24} h={8} f={INK} />
            <Px x={14} y={20} w={36} h={28} f={INK} />
            <Px x={16} y={22} w={32} h={24} f="#334155" />
            <Px x={22} y={16} w={20} h={8} f="#475569" />
            <Px x={20} y={26} w={24} h={16} f="#0F172A" />
            <Px x={18} y={40} w={28} h={6} f="#92400E" />
            <Px x={28} y={41} w={8} h={4} f="#FBBF24" />
          </svg>
        );
      }
      if (variant === 3) {
        // T0 Uncommon: Aqueduct Sallet
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
            <Px x={18} y={14} w={28} h={10} f={INK} />
            <Px x={14} y={22} w={36} h={24} f={INK} />
            <Px x={16} y={24} w={32} h={18} f="#64748B" />
            <Px x={20} y={16} w={24} h={10} f="#94A3B8" />
            <Px x={18} y={32} w={28} h={6} f="#0F172A" />
            <Px x={26} y={20} w={12} h={4} f="#22C55E" />
            <Px x={18} y={40} w={28} h={4} f="#D97706" />
          </svg>
        );
      }
      if (variant === 4) {
        // T1 Rare: Gale-Crest Helm
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
            <Px x={16} y={12} w={32} h={34} f={INK} />
            <Px x={18} y={14} w={28} h={28} f="#0EA5E9" />
            <Px x={22} y={16} w={20} h={10} f="#7DD3FC" />
            <Px x={20} y={28} w={24} h={10} f="#0F172A" />
            <Px x={28} y={12} w={8} h={14} f="#FDE047" />
          </svg>
        );
      }
      if (variant === 5) {
        // T1 Epic: Crimson Plate Helm
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
            <Px x={10} y={10} w={8} h={14} f={INK} />
            <Px x={46} y={10} w={8} h={14} f={INK} />
            <Px x={12} y={12} w={4} h={10} f="#FBBF24" />
            <Px x={48} y={12} w={4} h={10} f="#FBBF24" />
            <Px x={16} y={16} w={32} h={34} f={INK} />
            <Px x={18} y={18} w={28} h={30} f="#991B1B" />
            <Px x={20} y={28} w={24} h={8} f={INK} />
            <Px x={23} y={30} w={6} h={3} f="#FDE047" />
            <Px x={35} y={30} w={6} h={3} f="#FDE047" />
          </svg>
        );
      }
      if (variant === 6) {
        // T1 Epic: Starlight Diadem
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
            <Px x={12} y={16} w={40} h={24} f={INK} />
            <Px x={14} y={18} w={36} h={18} f="#A855F7" />
            <Px x={24} y={10} w={16} h={12} f={INK} />
            <Px x={26} y={12} w={12} h={8} f="#E9D5FF" />
            <Px x={28} y={24} w={8} h={8} f="#38BDF8" />
            <Px x={30} y={26} w={3} h={3} f="#FFFFFF" />
          </svg>
        );
      }
      // T0 Rare: Skywing Circlet (Mage)
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
          <Px x={10} y={14} w={10} h={14} f={INK} />
          <Px x={44} y={14} w={10} h={14} f={INK} />
          <Px x={12} y={16} w={6} h={10} f="#7DD3FC" />
          <Px x={46} y={16} w={6} h={10} f="#7DD3FC" />
          <Px x={16} y={22} w={32} h={22} f={INK} />
          <Px x={18} y={24} w={28} h={18} f="#E2E8F0" />
          <Px x={20} y={26} w={24} h={8} f="#94A3B8" />
          <Px x={28} y={28} w={8} h={8} f="#38BDF8" />
          <Px x={30} y={30} w={3} h={3} f="#E0F2FE" />
        </svg>
      );
    }

    if (slot === 'armor') {
      if (variant === 1) {
        // T0 Rare: Noble Brigandine (Swordsman)
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
            <Px x={10} y={16} w={44} h={14} f={INK} />
            <Px x={18} y={14} w={28} h={36} f={INK} />
            <Px x={20} y={16} w={24} h={32} f="#CBD5E1" />
            <Px x={12} y={18} w={10} h={10} f="#94A3B8" />
            <Px x={42} y={18} w={10} h={10} f="#94A3B8" />
            <Px x={28} y={16} w={8} h={18} f="#DC2626" />
            <Px x={20} y={36} w={24} h={5} f="#78350F" />
            <Px x={29} y={36} w={6} h={5} f="#FBBF24" />
          </svg>
        );
      }
      if (variant === 2) {
        // T0 Common: Linen Doublet
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
            <Px x={14} y={16} w={36} h={14} f={INK} />
            <Px x={18} y={14} w={28} h={36} f={INK} />
            <Px x={20} y={16} w={24} h={32} f="#64748B" />
            <Px x={16} y={18} w={6} h={10} f="#475569" />
            <Px x={42} y={18} w={6} h={10} f="#475569" />
            <Px x={28} y={16} w={8} h={14} f="#92400E" />
            <Px x={20} y={35} w={24} h={5} f="#451A03" />
            <Px x={30} y={35} w={4} h={5} f="#FBBF24" />
          </svg>
        );
      }
      if (variant === 3) {
        // T0 Uncommon: Vanguard Jerkin
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
            <Px x={12} y={16} w={40} h={14} f={INK} />
            <Px x={18} y={14} w={28} h={36} f={INK} />
            <Px x={20} y={16} w={24} h={32} f="#166534" />
            <Px x={14} y={18} w={8} h={10} f="#22C55E" />
            <Px x={42} y={18} w={8} h={10} f="#22C55E" />
            <Px x={27} y={16} w={10} h={16} f="#854D0E" />
            <Px x={20} y={35} w={24} h={5} f="#451A03" />
            <Px x={29} y={35} w={6} h={5} f="#FBBF24" />
          </svg>
        );
      }
      if (variant === 4) {
        // T1 Rare: Reefscale Hauberk
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
            <Px x={12} y={15} w={40} h={15} f={INK} />
            <Px x={18} y={13} w={28} h={38} f={INK} />
            <Px x={20} y={15} w={24} h={34} f="#0369A1" />
            <Px x={14} y={17} w={8} h={10} f="#38BDF8" />
            <Px x={42} y={17} w={8} h={10} f="#38BDF8" />
            <Px x={25} y={19} w={14} h={12} f="#7DD3FC" />
            <Px x={20} y={36} w={24} h={5} f="#1E293B" />
          </svg>
        );
      }
      if (variant === 5) {
        // T1 Epic: Solstice Plate Mail
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
            <Px x={9} y={14} w={46} h={16} f={INK} />
            <Px x={17} y={12} w={30} h={40} f={INK} />
            <Px x={19} y={14} w={26} h={36} f="#F59E0B" />
            <Px x={11} y={16} w={10} h={12} f="#FDE047" />
            <Px x={43} y={16} w={10} h={12} f="#FDE047" />
            <Px x={27} y={18} w={10} h={14} f="#B91C1C" />
            <Px x={19} y={36} w={26} h={5} f="#451A03" />
          </svg>
        );
      }
      if (variant === 6) {
        // T1 Epic: Astral Vestments
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
            <Px x={11} y={15} w={42} h={15} f={INK} />
            <Px x={17} y={13} w={30} h={39} f={INK} />
            <Px x={19} y={15} w={26} h={35} f="#4C1D95" />
            <Px x={13} y={17} w={8} h={11} f="#C084FC" />
            <Px x={43} y={17} w={8} h={11} f="#C084FC" />
            <Px x={28} y={17} w={8} h={16} f="#38BDF8" />
            <Px x={19} y={36} w={26} h={5} f="#FBBF24" />
          </svg>
        );
      }
      // T0 Rare: Cloudweaver Robe (Mage)
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
          <Px x={12} y={16} w={40} h={14} f={INK} />
          <Px x={18} y={14} w={28} h={36} f={INK} />
          <Px x={20} y={16} w={24} h={32} f="#EFF6FF" />
          <Px x={14} y={18} w={8} h={10} f="#38BDF8" />
          <Px x={42} y={18} w={8} h={10} f="#38BDF8" />
          <Px x={28} y={16} w={8} h={14} f="#2563EB" />
          <Px x={20} y={36} w={24} h={5} f="#1E293B" />
          <Px x={30} y={36} w={4} h={5} f="#FBBF24" />
        </svg>
      );
    }

    // Boots
    if (variant === 1) {
      // T0 Rare: Meadow Greaves (Swordsman)
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
          <Px x={12} y={14} w={16} h={36} f={INK} />
          <Px x={12} y={40} w={24} h={10} f={INK} />
          <Px x={14} y={16} w={12} h={24} f="#94A3B8" />
          <Px x={14} y={42} w={20} h={6} f="#475569" />
          <Px x={14} y={20} w={12} h={4} f="#DC2626" />
          <Px x={34} y={18} w={16} h={34} f={INK} />
          <Px x={34} y={42} w={20} h={10} f={INK} />
          <Px x={36} y={20} w={12} h={22} f="#CBD5E1" />
          <Px x={36} y={44} w={16} h={6} f="#64748B" />
          <Px x={36} y={24} w={12} h={4} f="#DC2626" />
        </svg>
      );
    }
    if (variant === 2) {
      // T0 Common: Dock Boots
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
          <Px x={12} y={14} w={16} h={36} f={INK} />
          <Px x={12} y={40} w={24} h={10} f={INK} />
          <Px x={14} y={16} w={12} h={24} f="#78350F" />
          <Px x={14} y={42} w={20} h={6} f="#451A03" />
          <Px x={14} y={20} w={12} h={4} f="#D97706" />
          <Px x={34} y={18} w={16} h={34} f={INK} />
          <Px x={34} y={42} w={20} h={10} f={INK} />
          <Px x={36} y={20} w={12} h={22} f="#92400E" />
          <Px x={36} y={44} w={16} h={6} f="#451A03" />
          <Px x={36} y={24} w={12} h={4} f="#D97706" />
        </svg>
      );
    }
    if (variant === 3) {
      // T0 Uncommon: Cobble Striders
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
          <Px x={12} y={14} w={16} h={36} f={INK} />
          <Px x={12} y={40} w={24} h={10} f={INK} />
          <Px x={14} y={16} w={12} h={24} f="#15803D" />
          <Px x={14} y={42} w={20} h={6} f="#14532D" />
          <Px x={14} y={20} w={12} h={4} f="#4ADE80" />
          <Px x={34} y={18} w={16} h={34} f={INK} />
          <Px x={34} y={42} w={20} h={10} f={INK} />
          <Px x={36} y={20} w={12} h={22} f="#16A34A" />
          <Px x={36} y={44} w={16} h={6} f="#14532D" />
          <Px x={36} y={24} w={12} h={4} f="#4ADE80" />
        </svg>
      );
    }
    if (variant === 4) {
      // T1 Rare: Windrunner Boots
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
          <Px x={12} y={14} w={16} h={36} f={INK} />
          <Px x={12} y={40} w={24} h={10} f={INK} />
          <Px x={14} y={16} w={12} h={24} f="#0284C7" />
          <Px x={14} y={42} w={20} h={6} f="#0369A1" />
          <Px x={14} y={20} w={12} h={4} f="#BAE6FD" />
          <Px x={34} y={18} w={16} h={34} f={INK} />
          <Px x={34} y={42} w={20} h={10} f={INK} />
          <Px x={36} y={20} w={12} h={22} f="#0EA5E9" />
          <Px x={36} y={44} w={16} h={6} f="#0369A1" />
          <Px x={36} y={24} w={12} h={4} f="#BAE6FD" />
        </svg>
      );
    }
    if (variant === 5) {
      // T1 Epic: Titan Sabatons
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
          <Px x={12} y={14} w={16} h={36} f={INK} />
          <Px x={12} y={40} w={24} h={10} f={INK} />
          <Px x={14} y={16} w={12} h={24} f="#D97706" />
          <Px x={14} y={42} w={20} h={6} f="#78350F" />
          <Px x={14} y={20} w={12} h={4} f="#FDE047" />
          <Px x={34} y={18} w={16} h={34} f={INK} />
          <Px x={34} y={42} w={20} h={10} f={INK} />
          <Px x={36} y={20} w={12} h={22} f="#F59E0B" />
          <Px x={36} y={44} w={16} h={6} f="#78350F" />
          <Px x={36} y={24} w={12} h={4} f="#FDE047" />
        </svg>
      );
    }
    if (variant === 6) {
      // T1 Epic: Starstep Slippers
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
          <Px x={12} y={14} w={16} h={36} f={INK} />
          <Px x={12} y={40} w={24} h={10} f={INK} />
          <Px x={14} y={16} w={12} h={24} f="#7C3AED" />
          <Px x={14} y={42} w={20} h={6} f="#4C1D95" />
          <Px x={14} y={20} w={12} h={4} f="#E9D5FF" />
          <Px x={34} y={18} w={16} h={34} f={INK} />
          <Px x={34} y={42} w={20} h={10} f={INK} />
          <Px x={36} y={20} w={12} h={22} f="#8B5CF6" />
          <Px x={36} y={44} w={16} h={6} f="#4C1D95" />
          <Px x={36} y={24} w={12} h={4} f="#E9D5FF" />
        </svg>
      );
    }
    // T0 Rare: Cobalt Striders (Mage)
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className={cls}>
        <Px x={12} y={14} w={16} h={36} f={INK} />
        <Px x={12} y={40} w={24} h={10} f={INK} />
        <Px x={14} y={16} w={12} h={24} f="#38BDF8" />
        <Px x={14} y={42} w={20} h={6} f="#1D4ED8" />
        <Px x={14} y={20} w={12} h={4} f="#E0F2FE" />
        <Px x={34} y={18} w={16} h={34} f={INK} />
        <Px x={34} y={42} w={20} h={10} f={INK} />
        <Px x={36} y={20} w={12} h={22} f="#2563EB" />
        <Px x={36} y={44} w={16} h={6} f="#1E3A8A" />
        <Px x={36} y={24} w={12} h={4} f="#E0F2FE" />
      </svg>
    );
  };

  if (tier === undefined) {
    return renderSvg();
  }

  return (
    <span className="relative inline-flex items-center justify-center shrink-0">
      {renderSvg()}
      <span
        className={`absolute -top-1 -left-1 px-1 py-[1px] rounded border text-[8px] font-extrabold font-mono-num leading-none pointer-events-none ${
          tier >= 1
            ? 'bg-purple-950/95 border-purple-400/70 text-purple-200'
            : 'bg-[#0B0E14]/95 border-slate-500/80 text-amber-200'
        }`}
      >
        T{tier}
      </span>
    </span>
  );
};

export const EnemyTierTag: React.FC<{
  tier?: EnemyTier;
  compact?: boolean;
}> = ({ tier = 'regular', compact = false }) => {
  const cfg = ENEMY_TIER_CONFIG[tier];
  if (!cfg || !cfg.showTag) return null;
  return (
    <span
      className={`inline-flex items-center rounded border font-extrabold font-pixel uppercase leading-none whitespace-nowrap ${cfg.badgeBg} ${cfg.badgeBorder} ${cfg.badgeText} ${
        compact ? 'px-1.5 py-0.5 text-[8px]' : 'px-2 py-0.5 text-[9px]'
      } ${tier === 'overlord' ? 'shadow-[0_0_8px_rgba(192,132,252,0.5)]' : ''}`}
    >
      {cfg.label}
    </span>
  );
};

export const MonsterSprite: React.FC<{
  biome: 'meadow' | 'woods' | 'ruins' | 'shrine' | 'spire';
  isBoss: boolean;
  tier?: EnemyTier;
  archetype?: EnemyArchetype;
  element?: SkillElement | 'Chaos';
  isHit?: boolean;
  hitColor?: string | null;
  size?: number;
}> = ({ biome, isBoss, tier, archetype, element, isHit, hitColor = null, size = 128 }) => {
  const resolvedTier: EnemyTier = tier ?? (isBoss ? 'boss' : 'regular');
  const resolvedArchetype: EnemyArchetype =
    archetype ??
    (biome === 'spire'
      ? isBoss
        ? 'general'
        : 'rime'
      : biome === 'shrine'
      ? isBoss
        ? 'general'
        : 'siege'
      : biome === 'woods'
      ? 'corsair'
      : biome === 'ruins'
      ? isBoss
        ? 'corsair'
        : 'beast'
      : isBoss
      ? 'siege'
      : 'thrall');

  const elemAccent =
    element === 'Blight'
      ? '#84CC16'
      : element === 'Shadow'
      ? '#818CF8'
      : element === 'Ash'
      ? '#F97316'
      : element === 'Void'
      ? '#A855F7'
      : element === 'Chaos'
      ? '#E879F9'
      : element === 'Water'
      ? '#38BDF8'
      : biome === 'meadow'
      ? '#84CC16'
      : biome === 'woods'
      ? '#818CF8'
      : biome === 'ruins'
      ? '#2DD4BF'
      : biome === 'shrine'
      ? '#F97316'
      : '#38BDF8';

  const tierRim =
    resolvedTier === 'overlord'
      ? '#E879F9'
      : resolvedTier === 'continent_boss'
      ? '#EF4444'
      : resolvedTier === 'boss'
      ? '#FB923C'
      : resolvedTier === 'miniboss'
      ? '#FACC15'
      : resolvedTier === 'elite'
      ? '#4ADE80'
      : null;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      shapeRendering="crispEdges"
      style={
        isHit && hitColor
          ? { filter: `brightness(1.45) drop-shadow(0 0 12px ${hitColor})` }
          : tierRim && (resolvedTier === 'overlord' || resolvedTier === 'continent_boss')
          ? { filter: `drop-shadow(0 0 8px ${tierRim}88)` }
          : undefined
      }
      className={`pixelated select-none overflow-visible transition-transform duration-100 ${
        isHit ? 'translate-x-2 brightness-150 scale-95' : 'animate-breathe'
      }`}
    >
      <Px x={14} y={56} w={36} h={3} f="rgba(0,0,0,0.4)" />

      {/* Tier Sigil / Aura behind unit */}
      {tierRim && resolvedTier !== 'regular' && (
        <g opacity={0.9}>
          <Px x={28} y={6} w={8} h={3} f={INK} />
          <Px x={29} y={7} w={6} h={2} f={tierRim} />
          {(resolvedTier === 'boss' || resolvedTier === 'continent_boss' || resolvedTier === 'overlord') && (
            <>
              <Px x={12} y={18} w={3} h={3} f={tierRim} />
              <Px x={49} y={18} w={3} h={3} f={tierRim} />
            </>
          )}
        </g>
      )}

      {/* ARCHETYPE: OVERLORD / AGENT OF CHAOS */}
      {resolvedArchetype === 'overlord' && (
        <g>
          {/* Floating Chaos Eclipse Halo */}
          <Px x={18} y={7} w={28} h={3} f={INK} />
          <Px x={20} y={8} w={24} h={2} f="#C084FC" />
          <Px x={11} y={16} w={4} h={8} f="#E879F9" />
          <Px x={49} y={16} w={4} h={8} f="#E879F9" />
          {/* Levitating Abyssal Cloak */}
          <Px x={16} y={24} w={32} h={28} f={INK} />
          <Px x={18} y={26} w={28} h={24} f="#2E1065" />
          <Px x={22} y={28} w={20} h={20} f="#1E1B4B" />
          <Px x={14} y={40} w={6} h={11} f="#4C1D95" />
          <Px x={44} y={40} w={6} h={11} f="#4C1D95" />
          {/* Split Eclipse Mask */}
          <Px x={21} y={12} w={22} h={16} f={INK} />
          <Px x={23} y={14} w={9} h={12} f="#F8FAFC" />
          <Px x={32} y={14} w={9} h={12} f="#31102F" />
          <Px x={25} y={19} w={5} h={3} f="#F43F5E" />
          <Px x={34} y={19} w={5} h={3} f="#E879F9" />
          {/* Chaos Core Sigil */}
          <Px x={29} y={32} w={6} h={6} f={INK} />
          <Px x={30} y={33} w={4} h={4} f="#F472B6" />
        </g>
      )}

      {/* ARCHETYPE: DARKNESS GENERAL */}
      {resolvedArchetype === 'general' && (
        <g>
          {/* Sweeping Warlord Cape */}
          <Px x={10} y={22} w={44} h={30} f={INK} />
          <Px x={12} y={24} w={40} h={26} f="#1E1B4B" />
          {/* Horns */}
          <Px x={15} y={6} w={6} h={10} f={INK} />
          <Px x={16} y={8} w={4} h={7} f={elemAccent} />
          <Px x={43} y={6} w={6} h={10} f={INK} />
          <Px x={44} y={8} w={4} h={7} f={elemAccent} />
          {/* Plate Helm & Glowing Visor */}
          <Px x={21} y={12} w={22} h={16} f={INK} />
          <Px x={23} y={14} w={18} h={12} f="#27272A" />
          <Px x={24} y={19} w={6} h={3} f={elemAccent} />
          <Px x={34} y={19} w={6} h={3} f={elemAccent} />
          {/* Spiked Pauldrons & Chestplate */}
          <Px x={12} y={26} w={10} h={10} f={INK} />
          <Px x={13} y={27} w={8} h={8} f="#3F3F46" />
          <Px x={42} y={26} w={10} h={10} f={INK} />
          <Px x={43} y={27} w={8} h={8} f="#3F3F46" />
          <Px x={22} y={28} w={20} h={18} f="#18181B" />
          <Px x={29} y={31} w={6} h={6} f={elemAccent} />
          {/* Legs */}
          <Px x={23} y={46} w={7} h={10} f={INK} />
          <Px x={24} y={47} w={5} h={8} f="#3F3F46" />
          <Px x={34} y={46} w={7} h={10} f={INK} />
          <Px x={35} y={47} w={5} h={8} f="#3F3F46" />
          {/* Greatsword */}
          <Px x={7} y={14} w={5} h={32} f={INK} />
          <Px x={8} y={15} w={3} h={24} f={elemAccent} />
          <Px x={5} y={39} w={9} h={3} f="#FBBF24" />
        </g>
      )}

      {/* ARCHETYPE: HARBINGER (THALASSA) */}
      {resolvedArchetype === 'harbinger' && (
        <g>
          {/* Tide-Fin Wings */}
          <Px x={8} y={18} w={12} h={22} f={INK} />
          <Px x={10} y={20} w={8} h={18} f="#0284C7" />
          <Px x={44} y={18} w={12} h={22} f={INK} />
          <Px x={46} y={20} w={8} h={18} f="#0284C7" />
          {/* Abyssal Crown */}
          <Px x={22} y={8} w={20} h={7} f={INK} />
          <Px x={24} y={9} w={4} h={5} f="#FEF08A" />
          <Px x={30} y={7} w={4} h={7} f="#38BDF8" />
          <Px x={36} y={9} w={4} h={5} f="#FEF08A" />
          {/* Head & Robe */}
          <Px x={21} y={14} w={22} h={14} f={INK} />
          <Px x={23} y={16} w={18} h={10} f="#7DD3FC" />
          <Px x={25} y={20} w={4} h={3} f="#FEF08A" />
          <Px x={35} y={20} w={4} h={3} f="#FEF08A" />
          <Px x={18} y={28} w={28} h={26} f={INK} />
          <Px x={20} y={30} w={24} h={22} f="#0369A1" />
          <Px x={26} y={32} w={12} h={16} f="#38BDF8" />
          {/* Siren Trident */}
          <Px x={51} y={10} w={3} h={42} f={INK} />
          <Px x={48} y={8} w={9} h={7} f="#FDE047" />
        </g>
      )}

      {/* ARCHETYPE: TIDE-CORRUPTED THRALL */}
      {resolvedArchetype === 'thrall' && (
        <g>
          {/* Hooded Sea-Thrall Silhouette */}
          <Px x={20} y={14} w={24} h={18} f={INK} />
          <Px x={22} y={16} w={20} h={14} f="#134E4A" />
          <Px x={24} y={20} w={16} h={8} f="#0F172A" />
          <Px x={26} y={22} w={4} h={3} f={elemAccent} />
          <Px x={34} y={22} w={4} h={3} f={elemAccent} />
          {/* Barnacled Mantle */}
          <Px x={17} y={30} w={30} h={20} f={INK} />
          <Px x={19} y={32} w={26} h={16} f="#115E59" />
          <Px x={23} y={35} w={5} h={5} f={elemAccent} />
          <Px x={36} y={38} w={4} h={4} f="#99F6E4" />
          {/* Legs */}
          <Px x={22} y={50} w={6} h={6} f={INK} />
          <Px x={36} y={50} w={6} h={6} f={INK} />
          {/* Hooked Coral Blade */}
          <Px x={10} y={26} w={6} h={20} f={INK} />
          <Px x={11} y={27} w={4} h={13} f={elemAccent} />
        </g>
      )}

      {/* ARCHETYPE: BLACK-SAIL CORSAIR */}
      {resolvedArchetype === 'corsair' && (
        <g>
          {/* Tricorne / Corsair Hat */}
          <Px x={15} y={12} w={34} h={7} f={INK} />
          <Px x={21} y={7} w={22} h={6} f={INK} />
          <Px x={17} y={14} w={30} h={4} f="#1E293B" />
          <Px x={23} y={9} w={18} h={5} f="#31102F" />
          <Px x={30} y={10} w={4} h={4} f={elemAccent} />
          {/* Face & Glowing Eyes */}
          <Px x={21} y={19} w={22} h={12} f={INK} />
          <Px x={23} y={21} w={18} h={8} f="#1F2937" />
          <Px x={25} y={23} w={4} h={3} f={elemAccent} />
          <Px x={35} y={23} w={4} h={3} f={elemAccent} />
          {/* Sea-Coat */}
          <Px x={17} y={30} w={30} h={20} f={INK} />
          <Px x={19} y={32} w={26} h={16} f="#312E81" />
          <Px x={27} y={32} w={10} h={16} f="#0F172A" />
          <Px x={29} y={35} w={6} h={3} f="#FBBF24" />
          {/* Legs */}
          <Px x={22} y={50} w={6} h={6} f={INK} />
          <Px x={36} y={50} w={6} h={6} f={INK} />
          {/* Cutlass */}
          <Px x={9} y={22} w={6} h={22} f={INK} />
          <Px x={10} y={23} w={4} h={15} f="#E2E8F0" />
          <Px x={9} y={38} w={7} h={3} f={elemAccent} />
        </g>
      )}

      {/* ARCHETYPE: CINDER-OATH SIEGE CORPS */}
      {resolvedArchetype === 'siege' && (
        <g>
          {/* Spiked Iron Helm */}
          <Px x={18} y={10} w={6} h={8} f={INK} />
          <Px x={19} y={12} w={4} h={5} f={elemAccent} />
          <Px x={40} y={10} w={6} h={8} f={INK} />
          <Px x={41} y={12} w={4} h={5} f={elemAccent} />
          <Px x={20} y={15} w={24} h={14} f={INK} />
          <Px x={22} y={17} w={20} h={10} f="#374151" />
          <Px x={24} y={21} w={16} h={4} f={INK} />
          <Px x={26} y={22} w={4} h={2} f={elemAccent} />
          <Px x={34} y={22} w={4} h={2} f={elemAccent} />
          {/* Heavy Armor */}
          <Px x={13} y={28} w={38} h={22} f={INK} />
          <Px x={15} y={30} w={34} h={18} f="#1F2937" />
          <Px x={17} y={31} w={8} h={8} f="#7F1D1D" />
          <Px x={39} y={31} w={8} h={8} f="#7F1D1D" />
          <Px x={28} y={34} w={8} h={6} f={elemAccent} />
          {/* Legs */}
          <Px x={20} y={50} w={8} h={6} f={INK} />
          <Px x={36} y={50} w={8} h={6} f={INK} />
          {/* Siege Mace */}
          <Px x={6} y={20} w={8} h={10} f={INK} />
          <Px x={7} y={21} w={6} h={8} f={elemAccent} />
          <Px x={9} y={30} w={3} h={18} f={INK} />
        </g>
      )}

      {/* ARCHETYPE: MIRE-SHELL / RAZORFIN BEAST */}
      {resolvedArchetype === 'beast' && (
        <g>
          {/* Dorsal Carapace Spikes */}
          <Px x={18} y={12} w={6} h={8} f={INK} />
          <Px x={19} y={14} w={4} h={6} f={elemAccent} />
          <Px x={30} y={10} w={6} h={10} f={INK} />
          <Px x={31} y={12} w={4} h={8} f={elemAccent} />
          <Px x={42} y={14} w={6} h={8} f={INK} />
          <Px x={43} y={16} w={4} h={6} f={elemAccent} />
          {/* Armored Shell Body */}
          <Px x={12} y={20} w={40} h={28} f={INK} />
          <Px x={14} y={22} w={36} h={24} f="#1E3A3A" />
          <Px x={16} y={24} w={32} h={10} f="#0F766E" />
          {/* Glowing Eyes & Fanged Maw */}
          <Px x={18} y={31} w={7} h={5} f={INK} />
          <Px x={19} y={32} w={5} h={3} f={elemAccent} />
          <Px x={37} y={31} w={7} h={5} f={INK} />
          <Px x={38} y={32} w={5} h={3} f={elemAccent} />
          <Px x={22} y={39} w={20} h={5} f={INK} />
          <Px x={24} y={39} w={3} h={3} f="#F8FAFC" />
          <Px x={31} y={39} w={3} h={3} f="#F8FAFC" />
          <Px x={37} y={39} w={3} h={3} f="#F8FAFC" />
          {/* Clawed Legs */}
          <Px x={14} y={48} w={7} h={7} f={INK} />
          <Px x={28} y={48} w={8} h={7} f={INK} />
          <Px x={43} y={48} w={7} h={7} f={INK} />
        </g>
      )}

      {/* ARCHETYPE: RIME-BOUND SENTINEL */}
      {resolvedArchetype === 'rime' && (
        <g>
          {/* Jagged Frost Crown/Hood */}
          <Px x={24} y={6} w={16} h={10} f={INK} />
          <Px x={26} y={8} w={12} h={8} f="#4C1D95" />
          <Px x={19} y={14} w={26} h={16} f={INK} />
          <Px x={21} y={16} w={22} h={12} f="#312E81" />
          <Px x={24} y={21} w={5} h={3} f="#67E8F9" />
          <Px x={35} y={21} w={5} h={3} f="#67E8F9" />
          {/* Void-Ice Mantle */}
          <Px x={16} y={29} w={32} h={22} f={INK} />
          <Px x={18} y={31} w={28} h={18} f="#1E1B4B" />
          <Px x={24} y={33} w={16} h={14} f="#38BDF8" />
          <Px x={28} y={36} w={8} h={6} f={elemAccent} />
          {/* Floating Ice Shard + Halberd */}
          <Px x={9} y={16} w={4} h={34} f={INK} />
          <Px x={7} y={12} w={8} h={9} f="#A5F3FC" />
          <Px x={51} y={22} w={5} h={9} f="#67E8F9" />
        </g>
      )}
    </svg>
  );
};

export const BossPortrait: React.FC<{
  bossId: string;
  size?: number;
}> = ({ bossId, size = 44 }) => {
  if (bossId === 'frostcrown_spire') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className="pixelated select-none shrink-0">
        <Px x={10} y={10} w={9} h={14} f={INK} />
        <Px x={12} y={12} w={5} h={10} f="#67E8F9" />
        <Px x={45} y={10} w={9} h={14} f={INK} />
        <Px x={47} y={12} w={5} h={10} f="#67E8F9" />
        <Px x={16} y={18} w={32} h={36} f={INK} />
        <Px x={12} y={26} w={40} h={24} f={INK} />
        <Px x={18} y={20} w={28} h={32} f="#E0F2FE" />
        <Px x={14} y={28} w={36} h={20} f="#BAE6FD" />
        <Px x={18} y={42} w={28} h={10} f="#7DD3FC" />
        <Px x={22} y={20} w={20} h={6} f="#38BDF8" />
        <Px x={20} y={30} w={8} h={5} f={INK} />
        <Px x={22} y={31} w={4} h={3} f="#22D3EE" />
        <Px x={36} y={30} w={8} h={5} f={INK} />
        <Px x={38} y={31} w={4} h={3} f="#22D3EE" />
        <Px x={24} y={40} w={16} h={4} f={INK} />
        <Px x={26} y={40} w={3} h={2} f="#FFFFFF" />
        <Px x={35} y={40} w={3} h={2} f="#FFFFFF" />
      </svg>
    );
  }

  if (bossId === 'outpost_ashen_fang') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className="pixelated select-none shrink-0">
        <Px x={12} y={8} w={8} h={14} f={INK} />
        <Px x={14} y={10} w={4} h={10} f="#F43F5E" />
        <Px x={44} y={12} w={7} h={10} f={INK} />
        <Px x={45} y={14} w={4} h={6} f="#A855F7" />
        <Px x={16} y={18} w={32} h={34} f={INK} />
        <Px x={18} y={20} w={28} h={30} f="#3B0764" />
        <Px x={22} y={20} w={20} h={10} f="#581C87" />
        <Px x={14} y={38} w={36} h={14} f={INK} />
        <Px x={16} y={40} w={32} h={10} f="#4C1D95" />
        <Px x={20} y={28} w={9} h={5} f={INK} />
        <Px x={22} y={29} w={5} h={3} f="#F472B6" />
        <Px x={35} y={28} w={9} h={5} f={INK} />
        <Px x={37} y={29} w={5} h={3} f="#F472B6" />
        <Px x={26} y={37} w={12} h={3} f={INK} />
        <Px x={28} y={37} w={2} h={2} f="#FB7185" />
        <Px x={34} y={37} w={2} h={2} f="#FB7185" />
      </svg>
    );
  }

  if (bossId === 'outpost_dreadreef') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className="pixelated select-none shrink-0">
        <Px x={14} y={10} w={10} h={10} f={INK} />
        <Px x={16} y={12} w={6} h={6} f="#FB7185" />
        <Px x={40} y={12} w={8} h={8} f={INK} />
        <Px x={42} y={14} w={4} h={4} f="#F43F5E" />
        <Px x={15} y={18} w={34} h={34} f={INK} />
        <Px x={17} y={20} w={30} h={30} f="#115E59" />
        <Px x={17} y={40} w={30} h={10} f="#0F172A" />
        <Px x={21} y={29} w={8} h={5} f={INK} />
        <Px x={23} y={30} w={4} h={3} f="#A3E635" />
        <Px x={35} y={29} w={8} h={5} f={INK} />
        <Px x={37} y={30} w={4} h={3} f="#A3E635" />
        <Px x={24} y={39} w={16} h={4} f={INK} />
        <Px x={26} y={39} w={3} h={2} f="#FDE047" />
        <Px x={35} y={39} w={3} h={2} f="#FDE047" />
      </svg>
    );
  }

  if (bossId === 'outpost_rimeblight') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className="pixelated select-none shrink-0">
        <Px x={14} y={10} w={36} h={42} f={INK} />
        <Px x={16} y={12} w={32} h={38} f="#4C1D95" />
        <Px x={20} y={16} w={24} h={28} f={INK} />
        <Px x={22} y={18} w={20} h={24} f="#E0F2FE" />
        <Px x={24} y={27} w={6} h={6} f={INK} />
        <Px x={26} y={29} w={3} h={3} f="#C084FC" />
        <Px x={34} y={27} w={6} h={6} f={INK} />
        <Px x={35} y={29} w={3} h={3} f="#C084FC" />
        <Px x={27} y={37} w={10} h={3} f={INK} />
        <Px x={29} y={14} w={6} h={4} f="#38BDF8" />
      </svg>
    );
  }

  if (bossId === 'outpost_gloomwake') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className="pixelated select-none shrink-0">
        <Px x={18} y={8} w={6} h={10} f={INK} />
        <Px x={20} y={10} w={2} h={6} f="#94A3B8" />
        <Px x={40} y={8} w={6} h={10} f={INK} />
        <Px x={42} y={10} w={2} h={6} f="#94A3B8" />
        <Px x={16} y={16} w={32} h={36} f={INK} />
        <Px x={18} y={18} w={28} h={32} f="#1E293B" />
        <Px x={20} y={20} w={24} h={8} f="#334155" />
        <Px x={20} y={29} w={24} h={6} f={INK} />
        <Px x={22} y={31} w={7} h={2} f="#EF4444" />
        <Px x={35} y={31} w={7} h={2} f="#EF4444" />
        <Px x={22} y={39} w={20} h={8} f="#0F172A" />
        <Px x={28} y={41} w={8} h={4} f="#A855F7" />
      </svg>
    );
  }

  if (bossId === 'smugglers_cove') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className="pixelated select-none shrink-0">
        <Px x={10} y={14} w={44} h={10} f={INK} />
        <Px x={18} y={8} w={28} h={8} f={INK} />
        <Px x={12} y={16} w={40} h={6} f="#1E293B" />
        <Px x={20} y={10} w={24} h={6} f="#334155" />
        <Px x={29} y={12} w={6} h={5} f="#FBBF24" />
        <Px x={18} y={24} w={28} h={26} f={INK} />
        <Px x={20} y={26} w={24} h={22} f="#F3C6AE" />
        <Px x={20} y={38} w={24} h={10} f="#BE123C" />
        <Px x={22} y={29} w={7} h={5} f={INK} />
        <Px x={20} y={28} w={11} h={2} f={INK} />
        <Px x={36} y={29} w={6} h={5} f={INK} />
        <Px x={37} y={30} w={3} h={3} f="#FFFFFF" />
        <Px x={27} y={40} w={10} h={2} f="#FDE047" />
      </svg>
    );
  }

  if (bossId === 'reef_trade_city') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className="pixelated select-none shrink-0">
        <Px x={12} y={12} w={10} h={14} f={INK} />
        <Px x={14} y={14} w={6} h={10} f="#F43F5E" />
        <Px x={42} y={12} w={10} h={14} f={INK} />
        <Px x={44} y={14} w={6} h={10} f="#F43F5E" />
        <Px x={16} y={16} w={32} h={36} f={INK} />
        <Px x={18} y={18} w={28} h={32} f="#31102F" />
        <Px x={22} y={20} w={20} h={10} f="#881337" />
        <Px x={20} y={29} w={9} h={5} f={INK} />
        <Px x={22} y={30} w={5} h={3} f="#2DD4BF" />
        <Px x={35} y={29} w={9} h={5} f={INK} />
        <Px x={37} y={30} w={5} h={3} f="#2DD4BF" />
        <Px x={22} y={39} w={4} h={9} f="#9F1239" />
        <Px x={30} y={39} w={4} h={10} f="#BE123C" />
        <Px x={38} y={39} w={4} h={9} f="#9F1239" />
      </svg>
    );
  }

  if (bossId === 'solstice_harbor') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className="pixelated select-none shrink-0">
        <Px x={22} y={6} w={20} h={10} f={INK} />
        <Px x={24} y={8} w={16} h={6} f="#F97316" />
        <Px x={15} y={16} w={34} h={36} f={INK} />
        <Px x={17} y={18} w={30} h={32} f="#27272A" />
        <Px x={19} y={20} w={26} h={8} f="#7F1D1D" />
        <Px x={19} y={28} w={26} h={7} f={INK} />
        <Px x={21} y={30} w={8} h={3} f="#FBBF24" />
        <Px x={35} y={30} w={8} h={3} f="#FBBF24" />
        <Px x={22} y={39} w={20} h={9} f="#450A0A" />
        <Px x={28} y={40} w={8} h={5} f="#EF4444" />
      </svg>
    );
  }

  if (bossId === 'valenport_prologue') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className="pixelated select-none shrink-0">
        <Px x={10} y={8} w={8} h={14} f={INK} />
        <Px x={12} y={10} w={4} h={10} f="#EF4444" />
        <Px x={46} y={8} w={8} h={14} f={INK} />
        <Px x={48} y={10} w={4} h={10} f="#EF4444" />
        <Px x={17} y={15} w={30} h={36} f={INK} />
        <Px x={19} y={17} w={26} h={32} f="#1F2937" />
        <Px x={21} y={19} w={22} h={8} f="#475569" />
        <Px x={19} y={27} w={26} h={7} f={INK} />
        <Px x={21} y={29} w={8} h={3} f="#F43F5E" />
        <Px x={35} y={29} w={8} h={3} f="#F43F5E" />
        <Px x={23} y={38} w={18} h={9} f="#7F1D1D" />
        <Px x={28} y={40} w={8} h={5} f="#FBBF24" />
      </svg>
    );
  }

  if (bossId !== 'water') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className="pixelated select-none shrink-0">
        <Px x={14} y={10} w={6} h={10} f={INK} />
        <Px x={15} y={12} w={4} h={6} f="#94A3B8" />
        <Px x={44} y={10} w={6} h={10} f={INK} />
        <Px x={45} y={12} w={4} h={6} f="#94A3B8" />
        <Px x={17} y={17} w={30} h={34} f={INK} />
        <Px x={19} y={19} w={26} h={30} f="#2E1065" />
        <Px x={21} y={21} w={22} h={8} f="#4C1D95" />
        <Px x={20} y={29} w={9} h={5} f={INK} />
        <Px x={22} y={30} w={5} h={3} f="#F43F5E" />
        <Px x={35} y={29} w={9} h={5} f={INK} />
        <Px x={37} y={30} w={5} h={3} f="#F43F5E" />
        <Px x={24} y={39} w={16} h={5} f={INK} />
        <Px x={26} y={40} w={12} h={3} f="#64748B" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" className="pixelated select-none shrink-0">
      <Px x={12} y={14} w={8} h={16} f={INK} />
      <Px x={14} y={16} w={4} h={12} f="#38BDF8" />
      <Px x={44} y={14} w={8} h={16} f={INK} />
      <Px x={46} y={16} w={4} h={12} f="#38BDF8" />
      <Px x={22} y={8} w={20} h={9} f={INK} />
      <Px x={24} y={10} w={4} h={6} f="#FEF08A" />
      <Px x={30} y={8} w={4} h={8} f="#38BDF8" />
      <Px x={36} y={10} w={4} h={6} f="#FEF08A" />
      <Px x={18} y={17} w={28} h={34} f={INK} />
      <Px x={20} y={19} w={24} h={30} f="#0284C7" />
      <Px x={22} y={21} w={20} h={22} f="#7DD3FC" />
      <Px x={23} y={29} w={6} h={5} f={INK} />
      <Px x={25} y={30} w={3} h={3} f="#FEF08A" />
      <Px x={35} y={29} w={6} h={5} f={INK} />
      <Px x={36} y={30} w={3} h={3} f="#FEF08A" />
      <Px x={27} y={38} w={10} h={3} f="#0369A1" />
    </svg>
  );
};
