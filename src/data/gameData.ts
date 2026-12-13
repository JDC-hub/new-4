import {
  ComputedStats,
  EnemyArchetype,
  EnemySkillDef,
  EnemyTier,
  EquipSlot,
  FamiliarDef,
  GameState,
  GearClassVariant,
  GearItem,
  GearSubstat,
  GearSubstatId,
  GearUpgradeCost,
  HeroClassId,
  OutfitAppearance,
  QuestDef,
  Rarity,
  SkillDef,
  SkillElement,
  StageDef,
} from '../types/game';
import { CONTINENTS } from './worldMapData';

export const RANK_TIERS = [
  { name: 'Novice I', cap: 5, bonusMult: 1.0, badgeColor: '#64748B' },
  { name: 'Novice II', cap: 10, bonusMult: 1.03, badgeColor: '#64748B' },
  { name: 'Novice III', cap: 15, bonusMult: 1.06, badgeColor: '#475569' },
  { name: 'Adept I', cap: 20, bonusMult: 1.09, badgeColor: '#3B82F6' },
  { name: 'Adept II', cap: 25, bonusMult: 1.12, badgeColor: '#2563EB' },
  { name: 'Adept III', cap: 30, bonusMult: 1.15, badgeColor: '#1D4ED8' },
  { name: 'Vanguard I', cap: 35, bonusMult: 1.18, badgeColor: '#10B981' },
  { name: 'Vanguard II', cap: 40, bonusMult: 1.21, badgeColor: '#059669' },
  { name: 'Vanguard III', cap: 45, bonusMult: 1.24, badgeColor: '#047857' },
  { name: 'Expert I', cap: 50, bonusMult: 1.28, badgeColor: '#8B5CF6' },
  { name: 'Expert II', cap: 55, bonusMult: 1.32, badgeColor: '#7C3AED' },
  { name: 'Expert III', cap: 60, bonusMult: 1.36, badgeColor: '#6D28D9' },
  { name: 'Master I', cap: 65, bonusMult: 1.4, badgeColor: '#F59E0B' },
  { name: 'Master II', cap: 70, bonusMult: 1.44, badgeColor: '#D97706' },
  { name: 'Master III', cap: 75, bonusMult: 1.48, badgeColor: '#B45309' },
  { name: 'Grandmaster I', cap: 80, bonusMult: 1.52, badgeColor: '#F97316' },
  { name: 'Grandmaster II', cap: 85, bonusMult: 1.56, badgeColor: '#EA580C' },
  { name: 'Grandmaster III', cap: 90, bonusMult: 1.6, badgeColor: '#C2410C' },
  { name: 'Champion I', cap: 95, bonusMult: 1.65, badgeColor: '#EF4444' },
  { name: 'Champion II', cap: 100, bonusMult: 1.7, badgeColor: '#DC2626' },
  { name: 'Champion III', cap: 105, bonusMult: 1.75, badgeColor: '#B91C1C' },
  { name: 'Celestial I', cap: 110, bonusMult: 1.8, badgeColor: '#EC4899' },
  { name: 'Celestial II', cap: 115, bonusMult: 1.85, badgeColor: '#DB2777' },
  { name: 'Celestial III', cap: 120, bonusMult: 1.9, badgeColor: '#BE185D' },
];

export const ENEMY_TIER_CONFIG: Record<
  EnemyTier,
  {
    rank: number;
    label: string;
    showTag: boolean;
    badgeBg: string;
    badgeBorder: string;
    badgeText: string;
    glowHex: string;
  }
> = {
  regular: {
    rank: 1,
    label: 'Regular',
    showTag: false,
    badgeBg: 'bg-slate-800',
    badgeBorder: 'border-slate-600',
    badgeText: 'text-slate-300',
    glowHex: '#94A3B8',
  },
  elite: {
    rank: 2,
    label: 'ELITE',
    showTag: true,
    badgeBg: 'bg-emerald-950/90',
    badgeBorder: 'border-emerald-400',
    badgeText: 'text-emerald-300',
    glowHex: '#22C55E',
  },
  miniboss: {
    rank: 3,
    label: 'MINI-BOSS',
    showTag: true,
    badgeBg: 'bg-yellow-950/90',
    badgeBorder: 'border-yellow-400',
    badgeText: 'text-yellow-300',
    glowHex: '#FACC15',
  },
  boss: {
    rank: 4,
    label: 'BOSS',
    showTag: true,
    badgeBg: 'bg-orange-950/90',
    badgeBorder: 'border-orange-400',
    badgeText: 'text-orange-300',
    glowHex: '#F97316',
  },
  continent_boss: {
    rank: 5,
    label: 'CONTINENT BOSS',
    showTag: true,
    badgeBg: 'bg-red-950/90',
    badgeBorder: 'border-red-400',
    badgeText: 'text-red-300',
    glowHex: '#EF4444',
  },
  overlord: {
    rank: 6,
    label: 'OVERLORD',
    showTag: true,
    badgeBg: 'bg-purple-950/95',
    badgeBorder: 'border-fuchsia-400',
    badgeText: 'text-fuchsia-200',
    glowHex: '#C084FC',
  },
};

export const HERO_CLASSES: Record<
  HeroClassId,
  {
    id: HeroClassId;
    name: string;
    weaponType: 'Sword' | 'Staff';
    accentColor: string;
    traitPcts: { atk: number; def: number; hp: number; spd: number };
    statWeights: { atk: number; def: number; hp: number; spd: number; crit: number };
  }
> = {
  swordsman: {
    id: 'swordsman',
    name: 'Swordsman',
    weaponType: 'Sword',
    accentColor: '#EF4444',
    traitPcts: { atk: 11, def: 12, hp: 12, spd: 5 },
    statWeights: { atk: 1.11, def: 1.22, hp: 1.2, spd: 0.96, crit: 12 },
  },
  mage: {
    id: 'mage',
    name: 'Mage',
    weaponType: 'Staff',
    accentColor: '#38BDF8',
    traitPcts: { atk: 14, def: 5, hp: 5, spd: 6 },
    statWeights: { atk: 1.2, def: 0.92, hp: 0.96, spd: 1.08, crit: 14 },
  },
};

export const RARITY_ORDER: Rarity[] = [
  'common',
  'uncommon',
  'rare',
  'epic',
  'legendary',
  'mythic',
  'ancient',
  'divine',
  'unknown',
];

export const PROLOGUE_LOOT_TABLE: Rarity[] = ['common', 'uncommon', 'rare'];

export const LEGENDARY_PLUS_RARITIES: Rarity[] = [
  'legendary',
  'mythic',
  'ancient',
  'divine',
  'unknown',
];

export const RARITY_CONFIG: Record<
  Rarity,
  {
    label: string;
    ring: string;
    bg: string;
    text: string;
    hex: string;
    mult: number;
    sellGold: number;
    salvageOre: number;
    salvageRefinedOre: number;
    salvageShards: number;
  }
> = {
  common: {
    label: 'Common',
    ring: 'border-slate-400',
    bg: 'bg-slate-800/80',
    text: 'text-slate-300',
    hex: '#9CA3AF',
    mult: 1.0,
    sellGold: 8,
    salvageOre: 1,
    salvageRefinedOre: 0,
    salvageShards: 1,
  },
  uncommon: {
    label: 'Uncommon',
    ring: 'border-emerald-500',
    bg: 'bg-emerald-950/70',
    text: 'text-emerald-400',
    hex: '#22C55E',
    mult: 1.22,
    sellGold: 18,
    salvageOre: 2,
    salvageRefinedOre: 0,
    salvageShards: 2,
  },
  rare: {
    label: 'Rare',
    ring: 'border-blue-500',
    bg: 'bg-blue-950/70',
    text: 'text-blue-400',
    hex: '#3B82F6',
    mult: 1.48,
    sellGold: 40,
    salvageOre: 3,
    salvageRefinedOre: 0,
    salvageShards: 4,
  },
  epic: {
    label: 'Epic',
    ring: 'border-purple-500',
    bg: 'bg-purple-950/70',
    text: 'text-purple-400',
    hex: '#A855F7',
    mult: 1.8,
    sellGold: 90,
    salvageOre: 5,
    salvageRefinedOre: 1,
    salvageShards: 7,
  },
  legendary: {
    label: 'Legendary',
    ring: 'border-orange-500',
    bg: 'bg-orange-950/70',
    text: 'text-orange-400',
    hex: '#F97316',
    mult: 2.2,
    sellGold: 200,
    salvageOre: 8,
    salvageRefinedOre: 2,
    salvageShards: 12,
  },
  mythic: {
    label: 'Mythic',
    ring: 'border-yellow-400',
    bg: 'bg-yellow-950/70',
    text: 'text-yellow-300',
    hex: '#EAB308',
    mult: 2.68,
    sellGold: 420,
    salvageOre: 12,
    salvageRefinedOre: 3,
    salvageShards: 20,
  },
  ancient: {
    label: 'Ancient',
    ring: 'border-red-500',
    bg: 'bg-red-950/70',
    text: 'text-red-400',
    hex: '#EF4444',
    mult: 3.25,
    sellGold: 850,
    salvageOre: 18,
    salvageRefinedOre: 4,
    salvageShards: 32,
  },
  divine: {
    label: 'Divine',
    ring: 'border-white shadow-[0_0_12px_rgba(255,255,255,0.45)]',
    bg: 'bg-slate-100/15',
    text: 'text-white',
    hex: '#F8FAFC',
    mult: 3.95,
    sellGold: 1750,
    salvageOre: 26,
    salvageRefinedOre: 6,
    salvageShards: 48,
  },
  unknown: {
    label: '???',
    ring: 'rarity-rainbow-ring',
    bg: 'bg-slate-900',
    text: 'rarity-rainbow-text font-black',
    hex: '#F472B6',
    mult: 4.9,
    sellGold: 3500,
    salvageOre: 40,
    salvageRefinedOre: 9,
    salvageShards: 75,
  },
};

export const SEAL_SHARD_COST = 150;
export const SKILL_MAX_STARS = 5;

export const SKILLS: SkillDef[] = [
  // --- SWORDSMAN: LIGHT (PROLOGUE ENABLED) ---
  {
    id: 'sw_earth_cleave',
    name: 'Bastion Cleave',
    classType: 'swordsman',
    origin: 'Light',
    element: 'Earth',
    cooldownTurns: 3,
    flatAtk: 60,
    atkPercent: 118,
    hits: 1,
    color: '#D97706',
    unlockCostShards: 5,
  },
  {
    id: 'sw_fire_edge',
    name: 'Cinder Edge',
    classType: 'swordsman',
    origin: 'Light',
    element: 'Fire',
    cooldownTurns: 2,
    flatAtk: 52,
    atkPercent: 110,
    hits: 2,
    color: '#F97316',
    unlockCostShards: 0,
  },
  {
    id: 'sw_water_surge',
    name: 'Tidecutter',
    classType: 'swordsman',
    origin: 'Light',
    element: 'Water',
    cooldownTurns: 3,
    flatAtk: 46,
    atkPercent: 98,
    healPercent: 6,
    hits: 1,
    color: '#0EA5E9',
    unlockCostShards: 5,
  },
  {
    id: 'sw_air_flurry',
    name: 'Gale Flurry',
    classType: 'swordsman',
    origin: 'Light',
    element: 'Air',
    cooldownTurns: 3,
    flatAtk: 56,
    atkPercent: 122,
    hits: 3,
    color: '#10B981',
    unlockCostShards: 5,
  },
  // --- SWORDSMAN: PURE LIGHT ULTIMATE ---
  {
    id: 'sw_light_ult',
    name: 'Dawnbreaker',
    classType: 'swordsman',
    origin: 'Light',
    element: 'Light',
    isUltimate: true,
    cooldownTurns: 4,
    flatAtk: 82,
    atkPercent: 155,
    hits: 3,
    color: '#FACC15',
    unlockCostShards: 0,
  },

  // --- SWORDSMAN: DARK (PROLOGUE LOCKED) ---
  {
    id: 'sw_blight_rend',
    name: 'Venom Rend',
    classType: 'swordsman',
    origin: 'Dark',
    element: 'Blight',
    cooldownTurns: 3,
    flatAtk: 58,
    atkPercent: 120,
    hits: 2,
    color: '#84CC16',
    unlockCostShards: 12,
  },
  {
    id: 'sw_shadow_strike',
    name: 'Phantom Cut',
    classType: 'swordsman',
    origin: 'Dark',
    element: 'Shadow',
    cooldownTurns: 2,
    flatAtk: 54,
    atkPercent: 116,
    hits: 2,
    color: '#6366F1',
    unlockCostShards: 12,
  },
  {
    id: 'sw_ash_exec',
    name: 'Cinderbrand',
    classType: 'swordsman',
    origin: 'Dark',
    element: 'Ash',
    cooldownTurns: 3,
    flatAtk: 64,
    atkPercent: 124,
    hits: 1,
    color: '#DC2626',
    unlockCostShards: 12,
  },
  {
    id: 'sw_void_sever',
    name: 'Rift Sever',
    classType: 'swordsman',
    origin: 'Dark',
    element: 'Void',
    cooldownTurns: 4,
    flatAtk: 68,
    atkPercent: 136,
    hits: 3,
    color: '#A855F7',
    unlockCostShards: 12,
  },

  // --- MAGE: LIGHT (PROLOGUE ENABLED) ---
  {
    id: 'mg_earth_spire',
    name: 'Monolith Spire',
    classType: 'mage',
    origin: 'Light',
    element: 'Earth',
    cooldownTurns: 3,
    flatAtk: 60,
    atkPercent: 116,
    hits: 2,
    color: '#D97706',
    unlockCostShards: 5,
  },
  {
    id: 'mg_fire_orb',
    name: 'Solar Pyre',
    classType: 'mage',
    origin: 'Light',
    element: 'Fire',
    cooldownTurns: 2,
    flatAtk: 52,
    atkPercent: 110,
    hits: 1,
    color: '#F97316',
    unlockCostShards: 0,
  },
  {
    id: 'mg_water_lance',
    name: 'Glacial Lance',
    classType: 'mage',
    origin: 'Light',
    element: 'Water',
    cooldownTurns: 3,
    flatAtk: 46,
    atkPercent: 96,
    healPercent: 6,
    hits: 2,
    color: '#0EA5E9',
    unlockCostShards: 5,
  },
  {
    id: 'mg_air_vortex',
    name: 'Tempest Vortex',
    classType: 'mage',
    origin: 'Light',
    element: 'Air',
    cooldownTurns: 3,
    flatAtk: 56,
    atkPercent: 122,
    hits: 3,
    color: '#10B981',
    unlockCostShards: 5,
  },
  // --- MAGE: PURE LIGHT ULTIMATE ---
  {
    id: 'mg_light_ult',
    name: 'Astral Nova',
    classType: 'mage',
    origin: 'Light',
    element: 'Light',
    isUltimate: true,
    cooldownTurns: 4,
    flatAtk: 78,
    atkPercent: 150,
    healPercent: 5,
    hits: 3,
    color: '#FACC15',
    unlockCostShards: 0,
  },

  // --- MAGE: DARK (PROLOGUE LOCKED) ---
  {
    id: 'mg_blight_bloom',
    name: 'Miasma Bloom',
    classType: 'mage',
    origin: 'Dark',
    element: 'Blight',
    cooldownTurns: 3,
    flatAtk: 58,
    atkPercent: 120,
    hits: 3,
    color: '#84CC16',
    unlockCostShards: 12,
  },
  {
    id: 'mg_shadow_grasp',
    name: 'Eclipse Grasp',
    classType: 'mage',
    origin: 'Dark',
    element: 'Shadow',
    cooldownTurns: 2,
    flatAtk: 54,
    atkPercent: 116,
    hits: 2,
    color: '#6366F1',
    unlockCostShards: 12,
  },
  {
    id: 'mg_ash_rain',
    name: 'Ashen Rain',
    classType: 'mage',
    origin: 'Dark',
    element: 'Ash',
    cooldownTurns: 3,
    flatAtk: 64,
    atkPercent: 124,
    hits: 3,
    color: '#DC2626',
    unlockCostShards: 12,
  },
  {
    id: 'mg_void_collapse',
    name: 'Singularity',
    classType: 'mage',
    origin: 'Dark',
    element: 'Void',
    cooldownTurns: 4,
    flatAtk: 68,
    atkPercent: 138,
    hits: 3,
    color: '#A855F7',
    unlockCostShards: 12,
  },
];

const STAR_SHARD_COSTS_BY_RARITY = [1, 2, 2, 3, 4, 5, 6, 8, 10];
const ASCEND_SHARD_COSTS_BY_RARITY = [2, 3, 4, 5, 6, 8, 10, 12, 0];

export function getNextSkillRarity(currentRarity: Rarity): Rarity | null {
  const idx = RARITY_ORDER.indexOf(currentRarity);
  if (idx < 0 || idx >= RARITY_ORDER.length - 1) return null;
  return RARITY_ORDER[idx + 1];
}

export function getSkillStarShardCost(currentRarity: Rarity): number {
  const idx = Math.max(0, RARITY_ORDER.indexOf(currentRarity));
  return STAR_SHARD_COSTS_BY_RARITY[idx] ?? 10;
}

export function getSkillAscendShardCost(currentRarity: Rarity): number {
  const idx = Math.max(0, RARITY_ORDER.indexOf(currentRarity));
  return ASCEND_SHARD_COSTS_BY_RARITY[idx] ?? 0;
}

export function getSkillAscensionMultiplier(
  rarity: Rarity = 'common',
  stars = 0
): number {
  const rarityIdx = Math.max(0, RARITY_ORDER.indexOf(rarity));
  const clampedStars = Math.max(0, Math.min(SKILL_MAX_STARS, stars));
  // +5% per star (+25% across 5★) +11% per promotion (0.25 + 0.11 = +36% per rarity tier, up to 4.13x at ??? 5★)
  return 1 + rarityIdx * 0.36 + clampedStars * 0.05;
}

export function getSkillScaling(
  skill: Pick<SkillDef, 'flatAtk' | 'atkPercent' | 'healPercent'>,
  level = 1,
  rarity: Rarity = 'common',
  stars = 0
): { flatAtk: number; atkPercent: number; healPercent?: number } {
  const lv = Math.max(1, level);
  const levelMult = 1 + (lv - 1) * 0.05;
  const ascendMult = getSkillAscensionMultiplier(rarity, stars);
  const totalMult = levelMult * ascendMult;

  const rarityIdx = Math.max(0, RARITY_ORDER.indexOf(rarity));
  const clampedStars = Math.max(0, Math.min(SKILL_MAX_STARS, stars));
  const healMult = 1 + rarityIdx * 0.22 + clampedStars * 0.03;

  return {
    flatAtk: Math.round(skill.flatAtk * totalMult),
    atkPercent: Math.round(skill.atkPercent * totalMult),
    healPercent: skill.healPercent
      ? Number((skill.healPercent * healMult).toFixed(1))
      : undefined,
  };
}

export function getSkillUpgradeEssenceCost(currentLevel: number): number {
  return 10 + (currentLevel - 1) * 8;
}

export function getSkillUpgradeGoldCost(currentLevel: number): number {
  return 35 + (currentLevel - 1) * 30;
}

export function getDefaultSkillsForClass(heroClass: HeroClassId): {
  equippedSkills: string[];
  equippedUltimate: string;
} {
  if (heroClass === 'swordsman') {
    return {
      equippedSkills: ['sw_fire_edge'],
      equippedUltimate: 'sw_light_ult',
    };
  }
  return {
    equippedSkills: ['mg_fire_orb'],
    equippedUltimate: 'mg_light_ult',
  };
}

export function getElementMultiplier(
  skillElement: SkillElement,
  targetElement?: SkillElement | 'Chaos'
): number {
  if (!targetElement) return 1;
  if (skillElement === 'Light') {
    if (targetElement === 'Chaos') return 1.3;
    return targetElement === 'Blight' ||
      targetElement === 'Shadow' ||
      targetElement === 'Ash' ||
      targetElement === 'Void'
      ? 1.25
      : 1.1;
  }
  if (skillElement === 'Earth' && targetElement === 'Water') return 1.25;
  if (skillElement === 'Water' && (targetElement === 'Fire' || targetElement === 'Ash')) return 1.25;
  if (skillElement === 'Fire' && (targetElement === 'Air' || targetElement === 'Blight')) return 1.25;
  if (skillElement === 'Air' && (targetElement === 'Earth' || targetElement === 'Shadow')) return 1.25;
  if (skillElement === 'Earth' && targetElement === 'Void') return 1.2;
  if (skillElement === 'Fire' && targetElement === 'Water') return 0.9;
  return 1;
}

export const FAMILIARS: FamiliarDef[] = [
  {
    id: 'lumihorn',
    name: 'Lumihorn',
    title: 'Twilight Spirit',
    element: 'Astral',
    atkBonusPct: 12,
    defBonusPct: 6,
    hpBonusPct: 8,
    spdBonusPct: 14,
    critBonusPct: 4,
    bubbleText: 'Ready!',
    primaryColor: '#A78BFA',
    accentColor: '#DDD6FE',
  },
  {
    id: 'emberkit',
    name: 'Emberkit',
    title: 'Sunflare Lynx',
    element: 'Ember',
    atkBonusPct: 18,
    defBonusPct: 4,
    hpBonusPct: 6,
    spdBonusPct: 8,
    critBonusPct: 8,
    bubbleText: 'Fierce!',
    primaryColor: '#F97316',
    accentColor: '#FED7AA',
  },
  {
    id: 'mossbear',
    name: 'Bramblecub',
    title: 'Meadow Guardian',
    element: 'Verdant',
    atkBonusPct: 6,
    defBonusPct: 20,
    hpBonusPct: 22,
    spdBonusPct: 4,
    critBonusPct: 2,
    bubbleText: 'Guard!',
    primaryColor: '#22C55E',
    accentColor: '#BBF7D0',
  },
  {
    id: 'zephyrowl',
    name: 'Aeroowl',
    title: 'Skycrest Sage',
    element: 'Gale',
    atkBonusPct: 10,
    defBonusPct: 10,
    hpBonusPct: 10,
    spdBonusPct: 22,
    critBonusPct: 6,
    bubbleText: 'Swift!',
    primaryColor: '#38BDF8',
    accentColor: '#BAE6FD',
  },
];

export const OUTFITS: OutfitAppearance[] = [
  {
    id: 'blossom_noble',
    name: 'Venetian Noble',
    hairColor: '#F3F4F6',
    cloakColor: '#B91C1C',
    tunicColor: '#1E293B',
    accessory: 'blossom',
    earStyle: 'fox',
  },
  {
    id: 'azure_scholar',
    name: 'Azure Scholar',
    hairColor: '#E0F2FE',
    cloakColor: '#2563EB',
    tunicColor: '#1E293B',
    accessory: 'ribbon',
    earStyle: 'human',
  },
  {
    id: 'suncrest_royal',
    name: 'Doge Royal',
    hairColor: '#FEF3C7',
    cloakColor: '#D97706',
    tunicColor: '#312E81',
    accessory: 'crown',
    earStyle: 'fox',
  },
  {
    id: 'verdant_ranger',
    name: 'Sea Strider',
    hairColor: '#D1FAE5',
    cloakColor: '#15803D',
    tunicColor: '#292524',
    accessory: 'feather',
    earStyle: 'human',
  },
];

interface ChapterBlueprint {
  actLabel: string;
  chapterTitle: string;
  chapterNum: number;
  name: string;
  continentId: string;
  locationId: string;
  biome: 'meadow' | 'woods' | 'ruins' | 'shrine' | 'spire';
  element: SkillElement;
  chapterKind: 'settlement' | 'city';
  levels: number;
  cpStart: number;
  cpEnd: number;
  enemyName: string;
  enemyElement: SkillElement;
  enemyArchetype: EnemyArchetype;
  eliteName: string;
  eliteElement: SkillElement;
  eliteArchetype: EnemyArchetype;
  minibossName: string;
  minibossElement: SkillElement;
  minibossArchetype: EnemyArchetype;
  bossName: string;
  bossElement: SkillElement;
  bossArchetype: EnemyArchetype;
  isGeneralBoss?: boolean;
  liberateOnClearId?: string;
}

const CHAPTER_BLUEPRINTS: ChapterBlueprint[] = [
  // ==================== PROLOGUE (VALENPORT) ====================
  {
    actLabel: 'Prologue',
    chapterTitle: 'Prologue I',
    chapterNum: 1,
    name: 'Valenport Inner Circle',
    continentId: 'water',
    locationId: 'valenport_inner',
    biome: 'meadow',
    element: 'Blight',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 180,
    cpEnd: 240,
    enemyName: 'Blight-Creep Thrall',
    enemyElement: 'Blight',
    enemyArchetype: 'thrall',
    eliteName: 'Rotten Pikebearer',
    eliteElement: 'Blight',
    eliteArchetype: 'thrall',
    minibossName: 'Gutter-Mire Captain',
    minibossElement: 'Blight',
    minibossArchetype: 'beast',
    bossName: 'Gutter-Mire Captain',
    bossElement: 'Blight',
    bossArchetype: 'beast',
  },
  {
    actLabel: 'Prologue',
    chapterTitle: 'Prologue II',
    chapterNum: 2,
    name: 'Valenport Market',
    continentId: 'water',
    locationId: 'valenport_market',
    biome: 'meadow',
    element: 'Shadow',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 270,
    cpEnd: 340,
    enemyName: 'Black-Sail Looter',
    enemyElement: 'Shadow',
    enemyArchetype: 'corsair',
    eliteName: 'Bazaar Shade-Cut',
    eliteElement: 'Shadow',
    eliteArchetype: 'corsair',
    minibossName: 'Broker-Bane Vex',
    minibossElement: 'Shadow',
    minibossArchetype: 'corsair',
    bossName: 'Broker-Bane Vex',
    bossElement: 'Shadow',
    bossArchetype: 'corsair',
  },
  {
    actLabel: 'Prologue',
    chapterTitle: 'Prologue III',
    chapterNum: 3,
    name: 'Valenport Courtyard',
    continentId: 'water',
    locationId: 'valenport_courtyard',
    biome: 'meadow',
    element: 'Blight',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 360,
    cpEnd: 430,
    enemyName: 'Bell-Square Cultist',
    enemyElement: 'Blight',
    enemyArchetype: 'thrall',
    eliteName: 'Cloister Husk-Guard',
    eliteElement: 'Blight',
    eliteArchetype: 'siege',
    minibossName: 'Krag, Mire-Shell Juggernaut',
    minibossElement: 'Blight',
    minibossArchetype: 'beast',
    bossName: 'Krag, Mire-Shell Juggernaut',
    bossElement: 'Blight',
    bossArchetype: 'beast',
  },
  {
    actLabel: 'Prologue',
    chapterTitle: 'Prologue IV',
    chapterNum: 4,
    name: 'Valenport Outskirts',
    continentId: 'water',
    locationId: 'aqueduct_steps',
    biome: 'woods',
    element: 'Ash',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 455,
    cpEnd: 525,
    enemyName: 'Aqueduct Scout',
    enemyElement: 'Shadow',
    enemyArchetype: 'corsair',
    eliteName: 'Aqueduct Sapper',
    eliteElement: 'Ash',
    eliteArchetype: 'siege',
    minibossName: 'Cinder-Sapper Borne',
    minibossElement: 'Ash',
    minibossArchetype: 'siege',
    bossName: 'Cinder-Sapper Borne',
    bossElement: 'Ash',
    bossArchetype: 'siege',
  },
  {
    actLabel: 'Prologue',
    chapterTitle: 'Prologue V',
    chapterNum: 5,
    name: 'Valenport Port',
    continentId: 'water',
    locationId: 'valenport',
    biome: 'ruins',
    element: 'Ash',
    chapterKind: 'city',
    levels: 5,
    cpStart: 545,
    cpEnd: 680,
    enemyName: 'Black-Sail Corsair',
    enemyElement: 'Shadow',
    enemyArchetype: 'corsair',
    eliteName: 'Iron-Prow Enforcer',
    eliteElement: 'Ash',
    eliteArchetype: 'siege',
    minibossName: 'HarborChain Marauder',
    minibossElement: 'Shadow',
    minibossArchetype: 'corsair',
    bossName: 'Siegebreaker Vorn',
    bossElement: 'Ash',
    bossArchetype: 'siege',
    liberateOnClearId: 'valenport_prologue',
  },

  // ==================== ACT 1 · PELAGOS (I - XIII) ====================
  {
    actLabel: 'Act 1 · Pelagos',
    chapterTitle: 'Pelagos I',
    chapterNum: 1,
    name: 'Mistwatch',
    continentId: 'water',
    locationId: 'mistwatch',
    biome: 'woods',
    element: 'Shadow',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 730,
    cpEnd: 880,
    enemyName: 'Mistwatch Shade',
    enemyElement: 'Shadow',
    enemyArchetype: 'corsair',
    eliteName: 'Duskblade Duelist',
    eliteElement: 'Shadow',
    eliteArchetype: 'corsair',
    minibossName: 'Gloomstalker Captain',
    minibossElement: 'Shadow',
    minibossArchetype: 'corsair',
    bossName: 'Gloomstalker Captain',
    bossElement: 'Shadow',
    bossArchetype: 'corsair',
    liberateOnClearId: 'mistwatch',
  },
  {
    actLabel: 'Act 1 · Pelagos',
    chapterTitle: 'Pelagos II',
    chapterNum: 2,
    name: 'Shellcove',
    continentId: 'water',
    locationId: 'shellcove',
    biome: 'ruins',
    element: 'Blight',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 930,
    cpEnd: 1080,
    enemyName: 'Reef Sea-Drake',
    enemyElement: 'Blight',
    enemyArchetype: 'beast',
    eliteName: 'Coral-Spine Lurker',
    eliteElement: 'Blight',
    eliteArchetype: 'beast',
    minibossName: 'Razorfin Raider',
    minibossElement: 'Blight',
    minibossArchetype: 'beast',
    bossName: 'Razorfin Raider',
    bossElement: 'Blight',
    bossArchetype: 'beast',
    liberateOnClearId: 'shellcove',
  },
  {
    actLabel: 'Act 1 · Pelagos',
    chapterTitle: 'Pelagos III',
    chapterNum: 3,
    name: 'Tidehollow',
    continentId: 'water',
    locationId: 'tidehollow',
    biome: 'woods',
    element: 'Void',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 1140,
    cpEnd: 1320,
    enemyName: 'Fjord Hollow-Shade',
    enemyElement: 'Shadow',
    enemyArchetype: 'thrall',
    eliteName: 'Rime-Mist Haunt',
    eliteElement: 'Void',
    eliteArchetype: 'rime',
    minibossName: 'Fjord Shadow-Wraith',
    minibossElement: 'Void',
    minibossArchetype: 'rime',
    bossName: 'Fjord Shadow-Wraith',
    bossElement: 'Void',
    bossArchetype: 'rime',
    liberateOnClearId: 'tidehollow',
  },
  {
    actLabel: 'Act 1 · Pelagos',
    chapterTitle: 'Pelagos IV',
    chapterNum: 4,
    name: 'Reef Trade City - Outskirts',
    continentId: 'water',
    locationId: 'reef_trade_city',
    biome: 'ruins',
    element: 'Blight',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 1400,
    cpEnd: 1580,
    enemyName: 'Abyssal Diver',
    enemyElement: 'Blight',
    enemyArchetype: 'thrall',
    eliteName: 'Venom-Tide Oracle',
    eliteElement: 'Blight',
    eliteArchetype: 'thrall',
    minibossName: 'Dreadfin Sentinel',
    minibossElement: 'Blight',
    minibossArchetype: 'beast',
    bossName: 'Dreadfin Sentinel',
    bossElement: 'Blight',
    bossArchetype: 'beast',
  },
  {
    actLabel: 'Act 1 · Pelagos',
    chapterTitle: 'Pelagos V',
    chapterNum: 5,
    name: 'Reef Trade City - Cityscape',
    continentId: 'water',
    locationId: 'reef_trade_city',
    biome: 'ruins',
    element: 'Blight',
    chapterKind: 'city',
    levels: 5,
    cpStart: 1640,
    cpEnd: 1960,
    enemyName: 'Lagoon Corsair',
    enemyElement: 'Shadow',
    enemyArchetype: 'corsair',
    eliteName: 'Pearl-Vault Enforcer',
    eliteElement: 'Blight',
    eliteArchetype: 'siege',
    minibossName: 'Mordak, Tide-Reaver',
    minibossElement: 'Blight',
    minibossArchetype: 'corsair',
    bossName: 'Vaelor, Reef Occupier',
    bossElement: 'Blight',
    bossArchetype: 'corsair',
    liberateOnClearId: 'reef_trade_city',
  },
  {
    actLabel: 'Act 1 · Pelagos',
    chapterTitle: 'Pelagos VI',
    chapterNum: 6,
    name: 'Reedford',
    continentId: 'water',
    locationId: 'reedford',
    biome: 'meadow',
    element: 'Ash',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 2020,
    cpEnd: 2180,
    enemyName: 'Fordland Marauder',
    enemyElement: 'Shadow',
    enemyArchetype: 'siege',
    eliteName: 'Causeway Halberdier',
    eliteElement: 'Ash',
    eliteArchetype: 'siege',
    minibossName: 'Bridgebreaker Orc',
    minibossElement: 'Ash',
    minibossArchetype: 'siege',
    bossName: 'Bridgebreaker Orc',
    bossElement: 'Ash',
    bossArchetype: 'siege',
    liberateOnClearId: 'reedford',
  },
  {
    actLabel: 'Act 1 · Pelagos',
    chapterTitle: 'Pelagos VII',
    chapterNum: 7,
    name: 'Frostveil Outpost',
    continentId: 'water',
    locationId: 'frostveil_outpost',
    biome: 'spire',
    element: 'Void',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 2240,
    cpEnd: 2400,
    enemyName: 'Frostveil Sentry',
    enemyElement: 'Void',
    enemyArchetype: 'rime',
    eliteName: 'Frostveil Spellblade',
    eliteElement: 'Void',
    eliteArchetype: 'rime',
    minibossName: 'Rime-Shade Brute',
    minibossElement: 'Void',
    minibossArchetype: 'rime',
    bossName: 'Rime-Shade Brute',
    bossElement: 'Void',
    bossArchetype: 'rime',
    liberateOnClearId: 'frostveil_outpost',
  },
  {
    actLabel: 'Act 1 · Pelagos',
    chapterTitle: 'Pelagos VIII',
    chapterNum: 8,
    name: 'Lumenbrook',
    continentId: 'water',
    locationId: 'lumenbrook',
    biome: 'meadow',
    element: 'Shadow',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 2460,
    cpEnd: 2620,
    enemyName: 'Hollow-Field Stalker',
    enemyElement: 'Shadow',
    enemyArchetype: 'beast',
    eliteName: 'Void-Howl Prowler',
    eliteElement: 'Void',
    eliteArchetype: 'beast',
    minibossName: 'Blight-Hound Alpha',
    minibossElement: 'Shadow',
    minibossArchetype: 'beast',
    bossName: 'Blight-Hound Alpha',
    bossElement: 'Shadow',
    bossArchetype: 'beast',
    liberateOnClearId: 'lumenbrook',
  },
  {
    actLabel: 'Act 1 · Pelagos',
    chapterTitle: 'Pelagos IX',
    chapterNum: 9,
    name: 'Amberfin Pier',
    continentId: 'water',
    locationId: 'amberfin_pier',
    biome: 'ruins',
    element: 'Shadow',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 2680,
    cpEnd: 2840,
    enemyName: 'Black-Sail Deckhand',
    enemyElement: 'Shadow',
    enemyArchetype: 'corsair',
    eliteName: 'Harbor Cutthroat',
    eliteElement: 'Shadow',
    eliteArchetype: 'corsair',
    minibossName: 'Dusk-Corsair Mate',
    minibossElement: 'Shadow',
    minibossArchetype: 'corsair',
    bossName: 'Dusk-Corsair Mate',
    bossElement: 'Shadow',
    bossArchetype: 'corsair',
    liberateOnClearId: 'amberfin_pier',
  },
  {
    actLabel: 'Act 1 · Pelagos',
    chapterTitle: 'Pelagos X',
    chapterNum: 10,
    name: 'Saltwind Reach',
    continentId: 'water',
    locationId: 'saltwind_reach',
    biome: 'shrine',
    element: 'Ash',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 2900,
    cpEnd: 3060,
    enemyName: 'Cliffside Ash-Raider',
    enemyElement: 'Ash',
    enemyArchetype: 'corsair',
    eliteName: 'Brine-Flame Arbalist',
    eliteElement: 'Ash',
    eliteArchetype: 'siege',
    minibossName: 'Salt-Ash Reaver',
    minibossElement: 'Ash',
    minibossArchetype: 'corsair',
    bossName: 'Salt-Ash Reaver',
    bossElement: 'Ash',
    bossArchetype: 'corsair',
    liberateOnClearId: 'saltwind_reach',
  },
  {
    actLabel: 'Act 1 · Pelagos',
    chapterTitle: 'Pelagos XI',
    chapterNum: 11,
    name: 'Solstice Harbor - Pier',
    continentId: 'water',
    locationId: 'solstice_pier',
    biome: 'shrine',
    element: 'Ash',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 3120,
    cpEnd: 3260,
    enemyName: 'Pyre-Oath Marine',
    enemyElement: 'Ash',
    enemyArchetype: 'corsair',
    eliteName: 'Sea-Wall Bombardier',
    eliteElement: 'Ash',
    eliteArchetype: 'siege',
    minibossName: 'Slag-Dock Boatswain',
    minibossElement: 'Ash',
    minibossArchetype: 'siege',
    bossName: 'Slag-Dock Boatswain',
    bossElement: 'Ash',
    bossArchetype: 'siege',
  },
  {
    actLabel: 'Act 1 · Pelagos',
    chapterTitle: 'Pelagos XII',
    chapterNum: 12,
    name: 'Solstice Harbor - Suburbs',
    continentId: 'water',
    locationId: 'solstice_suburbs',
    biome: 'shrine',
    element: 'Ash',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 3320,
    cpEnd: 3460,
    enemyName: 'Ashen Garrison Trooper',
    enemyElement: 'Ash',
    enemyArchetype: 'siege',
    eliteName: 'Cinder-Brand Pyromancer',
    eliteElement: 'Ash',
    eliteArchetype: 'thrall',
    minibossName: 'Slag-Iron Quartermaster',
    minibossElement: 'Ash',
    minibossArchetype: 'siege',
    bossName: 'Slag-Iron Quartermaster',
    bossElement: 'Ash',
    bossArchetype: 'siege',
  },
  {
    actLabel: 'Act 1 · Pelagos',
    chapterTitle: 'Pelagos XIII',
    chapterNum: 13,
    name: 'Solstice Harbor - City Hall',
    continentId: 'water',
    locationId: 'solstice_city_hall',
    biome: 'shrine',
    element: 'Ash',
    chapterKind: 'city',
    levels: 5,
    cpStart: 3520,
    cpEnd: 3850,
    enemyName: 'Cinder-Guard Halberdier',
    enemyElement: 'Ash',
    enemyArchetype: 'siege',
    eliteName: 'Arsenal War-Smith',
    eliteElement: 'Ash',
    eliteArchetype: 'siege',
    minibossName: 'Vexar, Solstice Vanguard',
    minibossElement: 'Ash',
    minibossArchetype: 'siege',
    bossName: 'Pyra, Cinder Warlord',
    bossElement: 'Ash',
    bossArchetype: 'general',
    isGeneralBoss: true,
    liberateOnClearId: 'solstice_harbor',
  },
];

let nextStageAutoId = 1;

export const STAGES: StageDef[] = CHAPTER_BLUEPRINTS.flatMap((ch) => {
  return Array.from({ length: ch.levels }, (_, idx) => {
    const id = nextStageAutoId++;
    const levelInChapter = idx + 1;
    const isFinalLevel = levelInChapter === ch.levels;
    const t = ch.levels > 1 ? idx / (ch.levels - 1) : 1;
    const cp = Math.round(ch.cpStart + (ch.cpEnd - ch.cpStart) * t);
    const wavePreset: StageDef['wavePreset'] = !isFinalLevel
      ? 'standard'
      : ch.chapterKind === 'city'
      ? 'city_end'
      : 'settlement_end';
    const isCityBoss = wavePreset === 'city_end';

    // Balanced baseline mob stats calibrated to hero CP curve
    const enemyHp = Math.max(72, Math.round(cp * (0.36 + (id / 60) * 0.24)));
    const enemyAtk = Math.max(10, Math.round(cp * (0.041 - (id / 60) * 0.004)));

    return {
      id,
      code: `${ch.chapterNum}-${levelInChapter}`,
      name: ch.name,
      actLabel: ch.actLabel,
      chapterTitle: ch.chapterTitle,
      levelInChapter,
      chapterTotalLevels: ch.levels,
      chapterKind: ch.chapterKind,
      wavePreset,
      liberateOnClearId: isFinalLevel ? ch.liberateOnClearId : undefined,
      continentId: ch.continentId,
      locationId: ch.locationId,
      biome: ch.biome,
      element: ch.element,
      recommendedCp: cp,
      enemyName: ch.enemyName,
      enemyElement: ch.enemyElement,
      enemyArchetype: ch.enemyArchetype,
      eliteName: ch.eliteName,
      eliteElement: ch.eliteElement,
      eliteArchetype: ch.eliteArchetype,
      minibossName: ch.minibossName,
      minibossElement: ch.minibossElement,
      minibossArchetype: ch.minibossArchetype,
      bossName: isCityBoss ? ch.bossName : ch.minibossName,
      bossElement: isCityBoss ? ch.bossElement : ch.minibossElement,
      bossTier: isCityBoss ? 'boss' : 'miniboss',
      bossArchetype: isCityBoss ? ch.bossArchetype : ch.minibossArchetype,
      isGeneralBoss: isCityBoss && Boolean(ch.isGeneralBoss),
      enemyHp,
      enemyAtk,
      goldReward: Math.max(14, Math.round(cp * 0.048)),
      expReward: Math.max(22, Math.round(cp * 0.072)),
      shardReward: isCityBoss ? (id >= 50 ? 12 : 8) : isFinalLevel ? 5 : 3,
    };
  });
});

export const FROSTCROWN_TRIAL_STAGE: StageDef = {
  id: 98,
  code: 'SPIRE',
  name: 'Frostcrown Spire',
  actLabel: 'Act 1 · Pelagos',
  chapterTitle: 'Frostcrown Citadel',
  continentId: 'water',
  locationId: 'frostcrown_spire',
  biome: 'spire',
  element: 'Void',
  recommendedCp: 4100,
  liberateOnClearId: 'frostcrown_spire',
  enemyName: 'Rime-Bound Sentinel',
  enemyElement: 'Void',
  enemyArchetype: 'rime',
  eliteName: 'Frostveil Spellblade',
  eliteElement: 'Void',
  eliteArchetype: 'rime',
  minibossName: 'Rime-Shade Brute',
  minibossElement: 'Void',
  minibossArchetype: 'rime',
  bossName: 'Valkor, Void-Warden',
  bossElement: 'Void',
  bossTier: 'boss',
  bossArchetype: 'general',
  isGeneralBoss: true,
  enemyHp: 2850,
  enemyAtk: 155,
  goldReward: 210,
  expReward: 320,
  shardReward: 15,
  woodReward: 10,
  stoneReward: 10,
};

export const DUNGEON_STAGES: StageDef[] = [
  {
    id: 91,
    code: 'DNG-1',
    name: 'Timberwatch Vault',
    actLabel: 'Dungeon · Pelagos',
    chapterTitle: 'Timberwatch Vault',
    continentId: 'water',
    locationId: 'valenport',
    biome: 'forest',
    element: 'Blight',
    recommendedCp: 450,
    wavePreset: 'city_boss',
    enemyName: 'Blight-Bark Stalker',
    enemyElement: 'Blight',
    enemyArchetype: 'beast',
    eliteName: 'Moss-Golem Guard',
    eliteElement: 'Blight',
    eliteArchetype: 'orc',
    minibossName: 'Hollow-Oak Brute',
    minibossElement: 'Blight',
    minibossArchetype: 'orc',
    bossName: 'Gnarled Warden',
    bossElement: 'Blight',
    bossTier: 'boss',
    bossArchetype: 'orc',
    enemyHp: 420,
    enemyAtk: 26,
    goldReward: 48,
    expReward: 64,
    shardReward: 4,
    woodReward: 3,
    stoneReward: 3,
  },
  {
    id: 92,
    code: 'DNG-2',
    name: 'Driftwood Crypt',
    actLabel: 'Dungeon · Pelagos',
    chapterTitle: 'Driftwood Crypt',
    continentId: 'water',
    locationId: 'mistwatch',
    biome: 'crypt',
    element: 'Abyss',
    recommendedCp: 1200,
    wavePreset: 'city_boss',
    enemyName: 'Drowned Quarryman',
    enemyElement: 'Abyss',
    enemyArchetype: 'wraith',
    eliteName: 'Silt-Stone Sentinel',
    eliteElement: 'Abyss',
    eliteArchetype: 'raider',
    minibossName: 'Brine-Vault Colossus',
    minibossElement: 'Abyss',
    minibossArchetype: 'orc',
    bossName: 'Vespera of the Locks',
    bossElement: 'Abyss',
    bossTier: 'boss',
    bossArchetype: 'wraith',
    enemyHp: 940,
    enemyAtk: 56,
    goldReward: 86,
    expReward: 120,
    shardReward: 6,
    woodReward: 5,
    stoneReward: 5,
  },
  {
    id: 93,
    code: 'DNG-3',
    name: 'Basalt Tide-Cavern',
    actLabel: 'Dungeon · Pelagos',
    chapterTitle: 'Basalt Tide-Cavern',
    continentId: 'water',
    locationId: 'reedford',
    biome: 'coastal',
    element: 'Ember',
    recommendedCp: 2400,
    wavePreset: 'city_boss',
    enemyName: 'Basalt Cinder-Mite',
    enemyElement: 'Ember',
    enemyArchetype: 'drake',
    eliteName: 'Quarry Forge-Raider',
    eliteElement: 'Ember',
    eliteArchetype: 'raider',
    minibossName: 'Granite-Jaw Drake',
    minibossElement: 'Ember',
    minibossArchetype: 'drake',
    bossName: 'Cinder-Kiln Overseer',
    bossElement: 'Ember',
    bossTier: 'boss',
    bossArchetype: 'orc',
    enemyHp: 1760,
    enemyAtk: 102,
    goldReward: 145,
    expReward: 210,
    shardReward: 9,
    woodReward: 7,
    stoneReward: 7,
  },
  FROSTCROWN_TRIAL_STAGE,
];

export const CHAPTER_TRIAL_STAGES: StageDef[] = [
  ...STAGES.filter((st) => st.wavePreset !== 'standard'),
  FROSTCROWN_TRIAL_STAGE,
];


export const ENEMY_SKILLS_BY_ELEMENT: Record<string, EnemySkillDef[]> = {
  Blight: [
    {
      id: 'en_blight_spit',
      name: 'Mire Spittle',
      element: 'Blight',
      atkMult: 1.05,
      applyDebuff: {
        id: 'poison',
        name: 'Poison',
        turns: 3,
        value: 5,
        color: '#84CC16',
        desc: '5% max HP damage per turn',
      },
    },
    {
      id: 'en_blight_barrage',
      name: 'Barnacle Volley',
      element: 'Blight',
      atkMult: 1.15,
      hits: 2,
    },
    {
      id: 'en_blight_crush',
      name: 'Abyssal Crush',
      element: 'Blight',
      atkMult: 1.25,
      isHeavy: true,
      applyDebuff: {
        id: 'armor_break',
        name: 'Armor Break',
        turns: 2,
        value: 25,
        color: '#F59E0B',
        desc: '-25% DEF',
      },
    },
    {
      id: 'en_blight_shell',
      name: 'Tide-Carapace',
      element: 'Blight',
      atkMult: 0.9,
      selfBuff: {
        id: 'aegis',
        name: 'Aegis',
        turns: 2,
        value: 25,
        color: '#38BDF8',
        desc: '-25% damage taken',
      },
    },
  ],
  Shadow: [
    {
      id: 'en_shadow_cut',
      name: 'Eclipse Slash',
      element: 'Shadow',
      atkMult: 1.12,
      hits: 2,
    },
    {
      id: 'en_shadow_mark',
      name: 'Nightfall Mark',
      element: 'Shadow',
      atkMult: 1.0,
      applyDebuff: {
        id: 'marked',
        name: 'Marked',
        turns: 2,
        value: 20,
        color: '#A855F7',
        desc: '+20% damage taken',
      },
    },
    {
      id: 'en_shadow_veil',
      name: 'Umbral Surge',
      element: 'Shadow',
      atkMult: 0.95,
      selfBuff: {
        id: 'frenzy',
        name: 'Frenzy',
        turns: 2,
        value: 22,
        color: '#F43F5E',
        desc: '+22% ATK',
      },
    },
    {
      id: 'en_shadow_drain',
      name: 'Gloom Siphon',
      element: 'Shadow',
      atkMult: 1.22,
      isHeavy: true,
      applyDebuff: {
        id: 'weaken',
        name: 'Weaken',
        turns: 2,
        value: 20,
        color: '#6366F1',
        desc: '-20% Hero ATK',
      },
    },
  ],
  Ash: [
    {
      id: 'en_ash_brand',
      name: 'Cinderbrand',
      element: 'Ash',
      atkMult: 1.1,
      applyDebuff: {
        id: 'burn',
        name: 'Burn',
        turns: 3,
        value: 6,
        color: '#F97316',
        desc: '6% max HP burn per turn',
      },
    },
    {
      id: 'en_ash_mortar',
      name: 'Slag Mortar',
      element: 'Ash',
      atkMult: 1.28,
      isHeavy: true,
      applyDebuff: {
        id: 'armor_break',
        name: 'Armor Break',
        turns: 2,
        value: 25,
        color: '#F59E0B',
        desc: '-25% DEF',
      },
    },
    {
      id: 'en_ash_spikes',
      name: 'Cinderplate',
      element: 'Ash',
      atkMult: 0.95,
      selfBuff: {
        id: 'thorns',
        name: 'Thorns',
        turns: 2,
        value: 12,
        color: '#FB7185',
        desc: 'Reflects chip damage',
      },
    },
    {
      id: 'en_ash_flurry',
      name: 'Ember Cleave',
      element: 'Ash',
      atkMult: 1.18,
      hits: 2,
    },
  ],
  Void: [
    {
      id: 'en_void_lance',
      name: 'Rime-Void Lance',
      element: 'Void',
      atkMult: 1.16,
      hits: 2,
    },
    {
      id: 'en_void_lock',
      name: 'Null Stasis',
      element: 'Void',
      atkMult: 1.0,
      applyDebuff: {
        id: 'light_lock',
        name: 'Slowed',
        turns: 2,
        value: 40,
        color: '#818CF8',
        desc: '-40% Light Charge gain',
      },
    },
    {
      id: 'en_void_regen',
      name: 'Glacial Bastion',
      element: 'Void',
      atkMult: 0.92,
      selfBuff: {
        id: 'regen',
        name: 'Regen',
        turns: 3,
        value: 5,
        color: '#34D399',
        desc: 'Restores 5% HP/turn',
      },
    },
    {
      id: 'en_void_collapse',
      name: 'Frostcrown Rupture',
      element: 'Void',
      atkMult: 1.32,
      isHeavy: true,
      applyDebuff: {
        id: 'marked',
        name: 'Marked',
        turns: 2,
        value: 25,
        color: '#C084FC',
        desc: '+25% damage taken',
      },
    },
  ],
  Water: [
    {
      id: 'en_water_dirge',
      name: 'Abyssal Dirge',
      element: 'Water',
      atkMult: 1.15,
      applyDebuff: {
        id: 'weaken',
        name: 'Weaken',
        turns: 2,
        value: 20,
        color: '#38BDF8',
        desc: '-20% Hero ATK',
      },
    },
    {
      id: 'en_water_surge',
      name: 'Tidal Undertow',
      element: 'Water',
      atkMult: 1.28,
      isHeavy: true,
      applyDebuff: {
        id: 'light_lock',
        name: 'Undertow',
        turns: 2,
        value: 35,
        color: '#0EA5E9',
        desc: '-35% Light Charge gain',
      },
    },
    {
      id: 'en_water_ward',
      name: 'Siren Tide-Veil',
      element: 'Water',
      atkMult: 0.95,
      selfBuff: {
        id: 'regen',
        name: 'Tide Mend',
        turns: 3,
        value: 5,
        color: '#38BDF8',
        desc: 'Restores 5% HP/turn',
      },
    },
  ],
  Chaos: [
    {
      id: 'en_chaos_rift',
      name: 'Eclipse Fracture',
      element: 'Chaos',
      atkMult: 1.25,
      hits: 2,
      applyDebuff: {
        id: 'marked',
        name: 'Rift Scar',
        turns: 2,
        value: 25,
        color: '#E879F9',
        desc: '+25% damage taken',
      },
    },
    {
      id: 'en_chaos_tether',
      name: 'Chaos Marionette',
      element: 'Chaos',
      atkMult: 1.08,
      selfBuff: {
        id: 'frenzy',
        name: 'Chaos Surge',
        turns: 3,
        value: 25,
        color: '#EC4899',
        desc: '+25% ATK',
      },
    },
    {
      id: 'en_chaos_decree',
      name: 'God-Seed Collapse',
      element: 'Chaos',
      atkMult: 1.38,
      isHeavy: true,
      applyDebuff: {
        id: 'armor_break',
        name: 'Shattered Guard',
        turns: 2,
        value: 30,
        color: '#F43F5E',
        desc: '-30% DEF',
      },
    },
  ],
};

export function getEnemySkillsForTarget(
  element: SkillElement | 'Chaos',
  tier: EnemyTier
): EnemySkillDef[] {
  const pool = ENEMY_SKILLS_BY_ELEMENT[element] ?? ENEMY_SKILLS_BY_ELEMENT.Shadow;
  if (tier === 'regular') return [];
  if (tier === 'elite') {
    // Elite enemies rotate across 3-4 varied element-matched skills
    return pool;
  }
  // Mini-boss, Boss, Continent Boss, Overlord also weave Chaos or secondary debuff skills
  const chaosExtra = ENEMY_SKILLS_BY_ELEMENT.Chaos[0];
  return tier === 'miniboss' ? pool : [...pool, chaosExtra];
}

export function getChaosAgentForStage(stageId: number): {
  name: string;
  tier: EnemyTier;
  archetype: EnemyArchetype;
  element: 'Chaos';
} {
  const agents = [
    'Malakor, Agent of Chaos',
    'Vespera, Rift-Mask Emissary',
    'Nihil, Voice of the Eclipse',
  ];
  return {
    name: agents[stageId % agents.length],
    tier: 'overlord',
    archetype: 'overlord',
    element: 'Chaos',
  };
}

export const QUESTS: QuestDef[] = [
  {
    id: 'q_slime_10',
    title: 'Clear 10 Enemies',
    target: 10,
    metric: 'kills',
    rewardGold: 45,
    rewardShards: 4,
    rewardEssence: 6,
    rewardOre: 2,
    rewardExp: 55,
  },
  {
    id: 'q_enhance_5',
    title: 'Upgrade Slots ×5',
    target: 5,
    metric: 'enhances',
    rewardGold: 70,
    rewardShards: 5,
    rewardEssence: 8,
    rewardOre: 2,
    rewardExp: 85,
  },
  {
    id: 'q_stage_2',
    title: 'Clear Stage 1-2',
    target: 3,
    metric: 'stage',
    rewardGold: 110,
    rewardShards: 7,
    rewardEssence: 10,
    rewardOre: 3,
    rewardSeals: 1,
    rewardExp: 130,
  },
  {
    id: 'q_prayer_3',
    title: 'Pray at Altar ×3',
    target: 3,
    metric: 'prayers',
    rewardGold: 60,
    rewardShards: 5,
    rewardEssence: 8,
    rewardOre: 2,
    rewardExp: 75,
  },
  {
    id: 'q_boss_5',
    title: 'Defeat 15 Bosses',
    target: 15,
    metric: 'bosses',
    rewardGold: 260,
    rewardShards: 18,
    rewardEssence: 20,
    rewardOre: 5,
    rewardSeals: 2,
    rewardExp: 320,
  },
];

export interface GearCatalogEntry {
  id: string;
  name: string;
  slot: EquipSlot;
  tier: number; // 0 = Prologue T0, 1 = Chapter 1 T1
  rarity: Rarity;
  classVariant: GearClassVariant;
  styleVariant: number;
  baseAtk: number;
  baseDef: number;
  baseHp: number;
  baseSpd: number;
  lore: string;
  dropSource: string;
}

export const GEAR_CATALOG: GearCatalogEntry[] = [
  // ==================== T0 · PROLOGUE (PELAGOS) ====================
  // WEAPONS (T0)
  {
    id: 't0_wpn_traveler',
    name: 'Traveler Armament',
    slot: 'weapon',
    tier: 0,
    rarity: 'common',
    classVariant: 'neutral',
    styleVariant: 2,
    baseAtk: 24,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 10,
    lore: 'A balanced iron-forged halberd-blade issued to crossroads scouts patrolling Valenport walls.',
    dropSource: 'Prologue · Stages 1-1 to 3-1 & Smithy',
  },
  {
    id: 't0_wpn_halberd',
    name: 'Quayside Halberd',
    slot: 'weapon',
    tier: 0,
    rarity: 'uncommon',
    classVariant: 'neutral',
    styleVariant: 3,
    baseAtk: 31,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 12,
    lore: 'Bronze-collared dockside polearm tempered to break corsair boarding pikes.',
    dropSource: 'Prologue · Stage Clears, Outposts & Smithy',
  },
  {
    id: 't0_wpn_broadsword',
    name: 'Venetian Broadsword',
    slot: 'weapon',
    tier: 0,
    rarity: 'rare',
    classVariant: 'swordsman',
    styleVariant: 1,
    baseAtk: 40,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 14,
    lore: 'Forged in Valenport shipyards, its crimson fuller slices cleanly through salt-soaked corsair mail.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },
  {
    id: 't0_wpn_sunruby',
    name: 'Sun-Ruby Staff',
    slot: 'weapon',
    tier: 0,
    rarity: 'rare',
    classVariant: 'mage',
    styleVariant: 0,
    baseAtk: 44,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 16,
    lore: 'A gilded ashwood stave crowned with a cut sun-ruby that focuses radiant Light spells.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },

  // OFFHANDS (T0)
  {
    id: 't0_off_buckler',
    name: 'Harbor Buckler',
    slot: 'offhand',
    tier: 0,
    rarity: 'common',
    classVariant: 'neutral',
    styleVariant: 2,
    baseAtk: 10,
    baseDef: 14,
    baseHp: 0,
    baseSpd: 0,
    lore: 'Riveted oak and harbor-iron targe carried by Pelagos dockwardens against coastal raids.',
    dropSource: 'Prologue · Stages 1-1 to 3-1 & Smithy',
  },
  {
    id: 't0_off_targe',
    name: 'Tidewatch Targe',
    slot: 'offhand',
    tier: 0,
    rarity: 'uncommon',
    classVariant: 'neutral',
    styleVariant: 3,
    baseAtk: 13,
    baseDef: 18,
    baseHp: 0,
    baseSpd: 0,
    lore: 'Banded steel-rimmed shield painted in turquoise sea-beacon stripes.',
    dropSource: 'Prologue · Stage Clears, Outposts & Smithy',
  },
  {
    id: 't0_off_aegis',
    name: 'Aegis Kite Shield',
    slot: 'offhand',
    tier: 0,
    rarity: 'rare',
    classVariant: 'swordsman',
    styleVariant: 1,
    baseAtk: 16,
    baseDef: 24,
    baseHp: 0,
    baseSpd: 0,
    lore: 'Towering kite shield emblazoned with the Vanguard crest, built to weather siegebreaker blows.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },
  {
    id: 't0_off_grimoire',
    name: 'Sapphire Grimoire',
    slot: 'offhand',
    tier: 0,
    rarity: 'rare',
    classVariant: 'mage',
    styleVariant: 0,
    baseAtk: 20,
    baseDef: 20,
    baseHp: 0,
    baseSpd: 0,
    lore: 'Azure-bound spellcodex inscribed with First Tide runes that orbit its wielder in battle.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },

  // HELMS (T0)
  {
    id: 't0_hlm_hood',
    name: 'Sailor Hood',
    slot: 'helm',
    tier: 0,
    rarity: 'common',
    classVariant: 'neutral',
    styleVariant: 2,
    baseAtk: 0,
    baseDef: 12,
    baseHp: 85,
    baseSpd: 0,
    lore: 'Sturdy storm-cloth hood and leather cowl favored along Mistwatch cliffs and Valenport quays.',
    dropSource: 'Prologue · Stages 1-1 to 3-1 & Smithy',
  },
  {
    id: 't0_hlm_sallet',
    name: 'Aqueduct Sallet',
    slot: 'helm',
    tier: 0,
    rarity: 'uncommon',
    classVariant: 'neutral',
    styleVariant: 3,
    baseAtk: 0,
    baseDef: 16,
    baseHp: 110,
    baseSpd: 0,
    lore: 'Open-faced bridge guard sallet brushed with salt-resistant brass.',
    dropSource: 'Prologue · Stage Clears, Outposts & Smithy',
  },
  {
    id: 't0_hlm_visor',
    name: 'Vanguard Visor',
    slot: 'helm',
    tier: 0,
    rarity: 'rare',
    classVariant: 'swordsman',
    styleVariant: 1,
    baseAtk: 0,
    baseDef: 21,
    baseHp: 145,
    baseSpd: 0,
    lore: 'Plumed steel bascinet with an angular brow guard forged for front-line vanguard captains.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },
  {
    id: 't0_hlm_circlet',
    name: 'Skywing Circlet',
    slot: 'helm',
    tier: 0,
    rarity: 'rare',
    classVariant: 'mage',
    styleVariant: 0,
    baseAtk: 0,
    baseDef: 18,
    baseHp: 128,
    baseSpd: 0,
    lore: 'Winged silver circlet set with a sky-gem that sharpens arcane clarity during long sieges.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },

  // ARMOR (T0)
  {
    id: 't0_arm_doublet',
    name: 'Linen Doublet',
    slot: 'armor',
    tier: 0,
    rarity: 'common',
    classVariant: 'neutral',
    styleVariant: 2,
    baseAtk: 0,
    baseDef: 22,
    baseHp: 140,
    baseSpd: 0,
    lore: 'Layered quilted linen reinforced with brass buckles for agile travel between settlements.',
    dropSource: 'Prologue · Stages 1-1 to 3-1 & Smithy',
  },
  {
    id: 't0_arm_jerkin',
    name: 'Vanguard Jerkin',
    slot: 'armor',
    tier: 0,
    rarity: 'uncommon',
    classVariant: 'neutral',
    styleVariant: 3,
    baseAtk: 0,
    baseDef: 28,
    baseHp: 180,
    baseSpd: 0,
    lore: 'Studded sea-leather vest lined with chain links to blunt stray blades.',
    dropSource: 'Prologue · Stage Clears, Outposts & Smithy',
  },
  {
    id: 't0_arm_brigandine',
    name: 'Noble Brigandine',
    slot: 'armor',
    tier: 0,
    rarity: 'rare',
    classVariant: 'swordsman',
    styleVariant: 1,
    baseAtk: 0,
    baseDef: 38,
    baseHp: 238,
    baseSpd: 0,
    lore: 'Articulated silver brigandine worn over a crimson surcoat by defenders of the Golden Horn.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },
  {
    id: 't0_arm_robe',
    name: 'Cloudweaver Robe',
    slot: 'armor',
    tier: 0,
    rarity: 'rare',
    classVariant: 'mage',
    styleVariant: 0,
    baseAtk: 0,
    baseDef: 32,
    baseHp: 208,
    baseSpd: 0,
    lore: 'Silk-woven mantle threaded with astral filaments that deflect incoming elemental strikes.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },

  // BOOTS (T0)
  {
    id: 't0_bts_dock',
    name: 'Dock Boots',
    slot: 'boots',
    tier: 0,
    rarity: 'common',
    classVariant: 'neutral',
    styleVariant: 2,
    baseAtk: 0,
    baseDef: 0,
    baseHp: 65,
    baseSpd: 22,
    lore: 'Tar-sealed leather boots made to keep footing steady on slick harbor flagstones.',
    dropSource: 'Prologue · Stages 1-1 to 3-1 & Smithy',
  },
  {
    id: 't0_bts_cobble',
    name: 'Cobble Striders',
    slot: 'boots',
    tier: 0,
    rarity: 'uncommon',
    classVariant: 'neutral',
    styleVariant: 3,
    baseAtk: 0,
    baseDef: 0,
    baseHp: 84,
    baseSpd: 28,
    lore: 'Supple calfskin courier boots reinforced at heel and toe for swift marches.',
    dropSource: 'Prologue · Stage Clears, Outposts & Smithy',
  },
  {
    id: 't0_bts_greaves',
    name: 'Meadow Greaves',
    slot: 'boots',
    tier: 0,
    rarity: 'rare',
    classVariant: 'swordsman',
    styleVariant: 1,
    baseAtk: 0,
    baseDef: 0,
    baseHp: 110,
    baseSpd: 33,
    lore: 'Iron-shod greaves padded for rapid charges across broken bridges and stone courtyards.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },
  {
    id: 't0_bts_cobalt',
    name: 'Cobalt Striders',
    slot: 'boots',
    tier: 0,
    rarity: 'rare',
    classVariant: 'mage',
    styleVariant: 0,
    baseAtk: 0,
    baseDef: 0,
    baseHp: 96,
    baseSpd: 37,
    lore: 'Feather-trimmed cobalt boots enchanted with a gentle gale step for swift spellcasting.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },

  // ==================== T1 · CHAPTER 1 ====================
  // WEAPONS (T1)
  {
    id: 't1_wpn_cutlass',
    name: 'Tempest Cutlass',
    slot: 'weapon',
    tier: 1,
    rarity: 'rare',
    classVariant: 'neutral',
    styleVariant: 4,
    baseAtk: 56,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 18,
    lore: 'Curved sea-steel saber forged for Chapter 1 maritime expeditions beyond Pelagos.',
    dropSource: 'Chapter 1 · Open Sea Expeditions',
  },
  {
    id: 't1_wpn_claymore',
    name: 'Solstice Claymore',
    slot: 'weapon',
    tier: 1,
    rarity: 'epic',
    classVariant: 'swordsman',
    styleVariant: 5,
    baseAtk: 74,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 20,
    lore: 'Two-handed solar blade whose tempered fuller hums with ember heat on every cleave.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },
  {
    id: 't1_wpn_astralrod',
    name: 'Astral Spire Scepter',
    slot: 'weapon',
    tier: 1,
    rarity: 'epic',
    classVariant: 'mage',
    styleVariant: 6,
    baseAtk: 82,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 24,
    lore: 'Crystalline frost-and-starlight rod channeling high-tier elemental invocations.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },
  {
    id: 't1_wpn_dawnblade',
    name: 'Sovereign Dawnblade',
    slot: 'weapon',
    tier: 1,
    rarity: 'legendary',
    classVariant: 'swordsman',
    styleVariant: 7,
    baseAtk: 98,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 24,
    lore: 'Ancient sunlit greatsword carrying dormant Vanguard blessings and a bonus substat seal.',
    dropSource: 'Chapter 1 · Harbinger Vault',
  },
  {
    id: 't1_wpn_celestia',
    name: 'Celestial Starwand',
    slot: 'weapon',
    tier: 1,
    rarity: 'legendary',
    classVariant: 'mage',
    styleVariant: 8,
    baseAtk: 108,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 28,
    lore: 'Astral-forged conduit crowned with a twin-halo star core, awakening bonus substats.',
    dropSource: 'Chapter 1 · Harbinger Vault',
  },

  // OFFHANDS (T1)
  {
    id: 't1_off_coral',
    name: 'Coral Bulwark',
    slot: 'offhand',
    tier: 1,
    rarity: 'rare',
    classVariant: 'neutral',
    styleVariant: 4,
    baseAtk: 22,
    baseDef: 30,
    baseHp: 0,
    baseSpd: 0,
    lore: 'Calcified deep-reef shield stronger than iron yet light enough for agile parries.',
    dropSource: 'Chapter 1 · Open Sea Expeditions',
  },
  {
    id: 't1_off_lionwall',
    name: 'Lioncrest Tower Shield',
    slot: 'offhand',
    tier: 1,
    rarity: 'epic',
    classVariant: 'swordsman',
    styleVariant: 5,
    baseAtk: 28,
    baseDef: 42,
    baseHp: 0,
    baseSpd: 0,
    lore: 'Gilded fortress shield cast for vanguard champions holding Chapter 1 breaches.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },
  {
    id: 't1_off_starcodex',
    name: "Siren's Star-Codex",
    slot: 'offhand',
    tier: 1,
    rarity: 'epic',
    classVariant: 'mage',
    styleVariant: 6,
    baseAtk: 36,
    baseDef: 34,
    baseHp: 0,
    baseSpd: 0,
    lore: 'Floating obsidian-and-sapphire tome bound with tide-silver clasps.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },

  // HELMS (T1)
  {
    id: 't1_hlm_galecrest',
    name: 'Gale-Crest Helm',
    slot: 'helm',
    tier: 1,
    rarity: 'rare',
    classVariant: 'neutral',
    styleVariant: 4,
    baseAtk: 0,
    baseDef: 26,
    baseHp: 175,
    baseSpd: 0,
    lore: 'Aerodynamic steel helm worn by Chapter 1 sky-scouts crossing storm ridges.',
    dropSource: 'Chapter 1 · Open Sea Expeditions',
  },
  {
    id: 't1_hlm_crimson',
    name: 'Crimson Plate Helm',
    slot: 'helm',
    tier: 1,
    rarity: 'epic',
    classVariant: 'swordsman',
    styleVariant: 5,
    baseAtk: 0,
    baseDef: 36,
    baseHp: 235,
    baseSpd: 0,
    lore: 'Horned scarlet-lacquered greathelm forged for frontline vanguard knights.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },
  {
    id: 't1_hlm_diadem',
    name: 'Starlight Diadem',
    slot: 'helm',
    tier: 1,
    rarity: 'epic',
    classVariant: 'mage',
    styleVariant: 6,
    baseAtk: 0,
    baseDef: 30,
    baseHp: 205,
    baseSpd: 0,
    lore: 'Filigree platinum crown set with twin astral prisms to amplify mana flow.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },

  // ARMOR (T1)
  {
    id: 't1_arm_reefscale',
    name: 'Reefscale Hauberk',
    slot: 'armor',
    tier: 1,
    rarity: 'rare',
    classVariant: 'neutral',
    styleVariant: 4,
    baseAtk: 0,
    baseDef: 46,
    baseHp: 285,
    baseSpd: 0,
    lore: 'Overlapping sea-drake scale coat shrugging off arrows and cold salt.',
    dropSource: 'Chapter 1 · Open Sea Expeditions',
  },
  {
    id: 't1_arm_solstice',
    name: 'Solstice Plate Mail',
    slot: 'armor',
    tier: 1,
    rarity: 'epic',
    classVariant: 'swordsman',
    styleVariant: 5,
    baseAtk: 0,
    baseDef: 64,
    baseHp: 385,
    baseSpd: 0,
    lore: 'Sun-etched chestplate with reinforced pauldrons built for fortress assaults.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },
  {
    id: 't1_arm_astral',
    name: 'Astral Vestments',
    slot: 'armor',
    tier: 1,
    rarity: 'epic',
    classVariant: 'mage',
    styleVariant: 6,
    baseAtk: 0,
    baseDef: 52,
    baseHp: 330,
    baseSpd: 0,
    lore: 'Layered midnight-silk vestments woven with shimmering constellation wards.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },

  // BOOTS (T1)
  {
    id: 't1_bts_windrunner',
    name: 'Windrunner Boots',
    slot: 'boots',
    tier: 1,
    rarity: 'rare',
    classVariant: 'neutral',
    styleVariant: 4,
    baseAtk: 0,
    baseDef: 0,
    baseHp: 135,
    baseSpd: 42,
    lore: 'Wing-stitched frontier boots crafted for swift flank maneuvers.',
    dropSource: 'Chapter 1 · Open Sea Expeditions',
  },
  {
    id: 't1_bts_sabatons',
    name: 'Titan Sabatons',
    slot: 'boots',
    tier: 1,
    rarity: 'epic',
    classVariant: 'swordsman',
    styleVariant: 5,
    baseAtk: 0,
    baseDef: 0,
    baseHp: 180,
    baseSpd: 48,
    lore: 'Articulated war-greaves with golden knee-cops that anchor devastating charges.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },
  {
    id: 't1_bts_starstep',
    name: 'Starstep Slippers',
    slot: 'boots',
    tier: 1,
    rarity: 'epic',
    classVariant: 'mage',
    styleVariant: 6,
    baseAtk: 0,
    baseDef: 0,
    baseHp: 155,
    baseSpd: 56,
    lore: 'Weightless indigo boots inlaid with silver stardust that glide across any terrain.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },
];

const SUBSTAT_POOL: { id: GearSubstatId; label: string; min: number; max: number }[] = [
  { id: 'critRate', label: 'Crit Rate', min: 3, max: 6 },
  { id: 'critDmg', label: 'Crit DMG', min: 8, max: 18 },
  { id: 'lightGain', label: 'Light Gain', min: 6, max: 14 },
];

function rollSubstats(rarity: Rarity): GearSubstat[] | undefined {
  if (!LEGENDARY_PLUS_RARITIES.includes(rarity)) return undefined;
  const count =
    rarity === 'legendary'
      ? 1
      : rarity === 'mythic' || rarity === 'ancient'
      ? 2
      : 3;
  const rarScale =
    rarity === 'unknown'
      ? 1.8
      : rarity === 'divine'
      ? 1.5
      : rarity === 'ancient'
      ? 1.3
      : rarity === 'mythic'
      ? 1.15
      : 1;
  const shuffled = [...SUBSTAT_POOL].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count).map((entry) => {
    const val = Math.round(
      (entry.min + Math.random() * (entry.max - entry.min)) * rarScale
    );
    return { id: entry.id, label: entry.label, value: val };
  });
}

export function createGearFromEntry(entry: GearCatalogEntry): GearItem {
  return {
    uid: `${entry.id}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    templateId: entry.id,
    name: entry.name,
    slot: entry.slot,
    tier: entry.tier,
    rarity: entry.rarity,
    classVariant: entry.classVariant,
    baseAtk: entry.baseAtk,
    baseDef: entry.baseDef,
    baseHp: entry.baseHp,
    baseSpd: entry.baseSpd,
    substats: rollSubstats(entry.rarity),
    styleVariant: entry.styleVariant,
  };
}

export function createGearItem(
  slot: EquipSlot,
  rarity: Rarity,
  _enhanceLevel = 1,
  classVariant: GearClassVariant = 'neutral',
  tier = 0
): GearItem {
  const match =
    GEAR_CATALOG.find(
      (e) =>
        e.tier === tier &&
        e.slot === slot &&
        e.rarity === rarity &&
        e.classVariant === classVariant
    ) ??
    GEAR_CATALOG.find(
      (e) => e.tier === tier && e.slot === slot && e.rarity === rarity
    ) ??
    GEAR_CATALOG.find((e) => e.slot === slot)!;

  return createGearFromEntry(match);
}

/**
 * Each catalog item has its own fixed Tier (T0 Prologue, T1 Chapter 1...) and Rarity.
 * Rolls a rarity from the given loot table and selects a matching unique item.
 */
export function rollLootFromTable(
  lootTable: Rarity[],
  slot: EquipSlot,
  _enhanceLevel = 1,
  preferredClass?: HeroClassId,
  tier = 0
): GearItem {
  const idxRoll = Math.random();
  let rarity = lootTable[0];
  if (lootTable.length === 3) {
    rarity = idxRoll > 0.8 ? lootTable[2] : idxRoll > 0.44 ? lootTable[1] : lootTable[0];
  } else if (lootTable.length >= 4) {
    const t = Math.floor(Math.pow(idxRoll, 1.45) * lootTable.length);
    rarity = lootTable[Math.min(lootTable.length - 1, t)];
  } else if (lootTable.length === 2) {
    rarity = idxRoll > 0.68 ? lootTable[1] : lootTable[0];
  }

  const candidates = GEAR_CATALOG.filter(
    (e) => e.tier === tier && e.slot === slot && e.rarity === rarity
  );
  if (candidates.length === 0) {
    return createGearItem(slot, rarity, 1, preferredClass ?? 'neutral', tier);
  }
  if (candidates.length === 1) {
    return createGearFromEntry(candidates[0]);
  }
  if (preferredClass && Math.random() < 0.65) {
    const classMatch = candidates.find((c) => c.classVariant === preferredClass);
    if (classMatch) return createGearFromEntry(classMatch);
  }
  return createGearFromEntry(candidates[Math.floor(Math.random() * candidates.length)]);
}

export function canEquipGear(item: GearItem, heroClass: HeroClassId): boolean {
  return item.classVariant === 'neutral' || item.classVariant === heroClass;
}

export function getGearStats(item: GearItem, slotLevel = 1) {
  const scale = 1 + Math.max(0, slotLevel - 1) * 0.09;
  return {
    atk: item.baseAtk > 0 ? Math.round(item.baseAtk * scale) : 0,
    def: item.baseDef > 0 ? Math.round(item.baseDef * scale) : 0,
    hp: item.baseHp > 0 ? Math.round(item.baseHp * scale) : 0,
    spd: item.baseSpd > 0 ? Math.round(item.baseSpd * scale) : 0,
  };
}

export function getGearPower(item: GearItem, activeClass: HeroClassId): number {
  if (!canEquipGear(item, activeClass)) return -1;
  const s = getGearStats(item, 1);
  const w = HERO_CLASSES[activeClass]?.statWeights ?? HERO_CLASSES.mage.statWeights;
  const matchBonus = item.classVariant === activeClass ? 1.08 : 1;
  const subBonus = (item.substats ?? []).reduce((sum, sub) => {
    if (sub.id === 'critRate') return sum + sub.value * 4.5;
    if (sub.id === 'critDmg') return sum + sub.value * 1.6;
    return sum + sub.value * 1.8;
  }, 0);
  return (
    (s.atk * w.atk * 3.1 +
      s.def * w.def * 2.4 +
      s.hp * w.hp * 0.48 +
      s.spd * w.spd * 1.8) *
      matchBonus +
    subBonus
  );
}

export function autoEquipBestGear(state: GameState): {
  nextState: GameState;
  changedCount: number;
} {
  const slots: EquipSlot[] = ['weapon', 'offhand', 'helm', 'armor', 'boots'];
  const nextEquipped = { ...state.equipped };
  let pool = [...state.inventory];
  let changedCount = 0;

  slots.forEach((slot) => {
    const current = nextEquipped[slot];
    const candidates = pool.filter(
      (g) => g.slot === slot && canEquipGear(g, state.heroClass)
    );
    if (candidates.length === 0) return;

    let best: GearItem | null = current && canEquipGear(current, state.heroClass) ? current : null;
    let bestScore = best ? getGearPower(best, state.heroClass) : 0;

    candidates.forEach((cand) => {
      const score = getGearPower(cand, state.heroClass);
      if (score > bestScore + 0.5) {
        best = cand;
        bestScore = score;
      }
    });

    if (best && (!current || best.uid !== current.uid)) {
      changedCount += 1;
      pool = pool.filter((g) => g.uid !== best!.uid);
      if (current) {
        pool.unshift(current);
      }
      nextEquipped[slot] = best;
    }
  });

  if (changedCount === 0) {
    return { nextState: state, changedCount: 0 };
  }

  return {
    changedCount,
    nextState: {
      ...state,
      equipped: nextEquipped,
      inventory: pool.slice(0, 40),
    },
  };
}

export function getSkillCombatScore(
  skill: SkillDef,
  level = 1,
  rarity: Rarity = 'common',
  stars = 0
): number {
  const scaled = getSkillScaling(skill, level, rarity, stars);
  const dmgScore = scaled.flatAtk * 1.45 + scaled.atkPercent * 2.15;
  const hitMult = 1 + Math.max(0, skill.hits - 1) * 0.06;
  const healScore = (scaled.healPercent ?? 0) * 1.6;
  const cdDiv = Math.max(1, skill.cooldownTurns * 0.35 + 0.65);
  return (dmgScore * hitMult + healScore) / cdDiv;
}

export function autoEquipBestSkills(state: GameState): {
  nextState: GameState;
  changed: boolean;
} {
  const unlockedLight = SKILLS.filter(
    (s) =>
      s.origin === 'Light' &&
      s.classType === state.heroClass &&
      state.unlockedSkills.includes(s.id)
  );

  const rankedElem = unlockedLight
    .filter((s) => !s.isUltimate)
    .sort((a, b) => {
      const scoreB = getSkillCombatScore(
        b,
        state.skillLevels?.[b.id] ?? 1,
        state.skillRarities?.[b.id] ?? 'common',
        state.skillStars?.[b.id] ?? 0
      );
      const scoreA = getSkillCombatScore(
        a,
        state.skillLevels?.[a.id] ?? 1,
        state.skillRarities?.[a.id] ?? 'common',
        state.skillStars?.[a.id] ?? 0
      );
      return scoreB - scoreA;
    });

  const bestElemIds = rankedElem.slice(0, 3).map((s) => s.id);
  const rankedUlt = unlockedLight
    .filter((s) => s.isUltimate)
    .sort((a, b) => {
      const scoreB = getSkillCombatScore(
        b,
        state.skillLevels?.[b.id] ?? 1,
        state.skillRarities?.[b.id] ?? 'common',
        state.skillStars?.[b.id] ?? 0
      );
      const scoreA = getSkillCombatScore(
        a,
        state.skillLevels?.[a.id] ?? 1,
        state.skillRarities?.[a.id] ?? 'common',
        state.skillStars?.[a.id] ?? 0
      );
      return scoreB - scoreA;
    });

  const bestUltId = rankedUlt[0]?.id ?? state.equippedUltimate;
  const elemSame =
    bestElemIds.length === state.equippedSkills.length &&
    bestElemIds.every((id, idx) => state.equippedSkills[idx] === id);
  const ultSame = bestUltId === state.equippedUltimate;

  if (elemSame && ultSame) {
    return { nextState: state, changed: false };
  }

  return {
    changed: true,
    nextState: {
      ...state,
      equippedSkills: bestElemIds,
      equippedUltimate: bestUltId,
    },
  };
}

/**
 * Slot upgrades apply to the Gear Slot itself (persisting across all gear swaps)
 * and consume scarce Ore (plus Refined Ore every 5th slot level).
 */
export function getSlotUpgradeCost(slotLevel: number): GearUpgradeCost {
  const nextLv = slotLevel + 1;
  const isMilestone5 = nextLv % 5 === 0;

  const gold = 30 + slotLevel * 25;
  const ore = Math.max(2, 1 + slotLevel * 2);
  const refinedOre = isMilestone5 ? Math.max(1, Math.floor(nextLv / 5)) : 0;

  return {
    gold,
    ore,
    refinedOre,
    astralOre: 0,
    isMilestone5,
  };
}

export function canAffordGearUpgrade(
  cost: GearUpgradeCost,
  materials: GameState['materials'],
  gold = Infinity
): boolean {
  return (
    gold >= cost.gold &&
    materials.ore >= cost.ore &&
    materials.refinedOre >= cost.refinedOre &&
    materials.astralOre >= cost.astralOre
  );
}

export function getExpForNextLevel(level: number): number {
  return Math.round(120 * Math.pow(1.24, level - 1));
}

export function computeHeroStats(state: GameState): ComputedStats {
  const cls = HERO_CLASSES[state.heroClass] ?? HERO_CLASSES.mage;
  const rank = RANK_TIERS[Math.min(state.rankIndex, RANK_TIERS.length - 1)];

  const activeFam =
    state.familiarUnlocked && state.activeFamiliarId
      ? FAMILIARS.find((f) => f.id === state.activeFamiliarId) ?? null
      : null;
  const famLv = activeFam ? state.ownedFamiliars[activeFam.id] ?? 1 : 0;
  const famScale = activeFam ? 1 + (famLv - 1) * 0.12 : 0;

  let rawAtk = 20 + (state.level - 1) * 4;
  let rawDef = 10 + (state.level - 1) * 2;
  let rawHp = 150 + (state.level - 1) * 22;
  let rawSpd = 45 + (state.level - 1) * 2;
  let subCritRate = 0;
  let subCritDmg = 0;
  let subLightGain = 0;

  (Object.keys(state.equipped) as EquipSlot[]).forEach((slot) => {
    const item = state.equipped[slot];
    if (!item) return;
    const slotLv = state.slotLevels?.[slot] ?? 1;
    const g = getGearStats(item, slotLv);
    const matchBonus = item.classVariant === state.heroClass ? 1.08 : 1;
    rawAtk += g.atk * matchBonus;
    rawDef += g.def * matchBonus;
    rawHp += g.hp * matchBonus;
    rawSpd += g.spd * matchBonus;
    item.substats?.forEach((sub) => {
      if (sub.id === 'critRate') subCritRate += sub.value;
      else if (sub.id === 'critDmg') subCritDmg += sub.value;
      else if (sub.id === 'lightGain') subLightGain += sub.value;
    });
  });

  const famAtkMult = activeFam ? 1 + (activeFam.atkBonusPct * famScale) / 100 : 1;
  const famDefMult = activeFam ? 1 + (activeFam.defBonusPct * famScale) / 100 : 1;
  const famHpMult = activeFam ? 1 + (activeFam.hpBonusPct * famScale) / 100 : 1;
  const famSpdMult = activeFam ? 1 + (activeFam.spdBonusPct * famScale) / 100 : 1;
  const famCrit = activeFam ? activeFam.critBonusPct * famScale * 0.5 : 0;

  const atk = Math.round(rawAtk * cls.statWeights.atk * rank.bonusMult * famAtkMult);
  const def = Math.round(rawDef * cls.statWeights.def * rank.bonusMult * famDefMult);
  const maxHp = Math.round(rawHp * cls.statWeights.hp * rank.bonusMult * famHpMult);
  const spd = Math.round(rawSpd * cls.statWeights.spd * rank.bonusMult * famSpdMult);
  const critRate = Math.min(65, Math.round(cls.statWeights.crit + subCritRate + famCrit));
  const critDmg = 150 + Math.round(state.rankIndex * 2.5) + subCritDmg;

  const critFactor = 1 + (critRate / 100) * ((critDmg - 100) / 100);
  const lightFactor = 1 + subLightGain / 400;

  let skillPower = 0;
  const countedElem = state.equippedSkills.slice(0, 3);
  countedElem.forEach((id) => {
    const sk = SKILLS.find((s) => s.id === id && s.classType === state.heroClass && !s.isUltimate);
    if (!sk) return;
    const lv = Math.max(1, state.skillLevels?.[id] ?? 1);
    const rar = state.skillRarities?.[id] ?? 'common';
    const stars = state.skillStars?.[id] ?? 0;
    const mult = getSkillAscensionMultiplier(rar, stars) * (1 + (lv - 1) * 0.05);
    skillPower += Math.round(24 * mult);
  });
  const ultSkill = SKILLS.find(
    (s) => s.id === state.equippedUltimate && s.classType === state.heroClass && s.isUltimate
  );
  if (ultSkill) {
    const lv = Math.max(1, state.skillLevels?.[ultSkill.id] ?? 1);
    const rar = state.skillRarities?.[ultSkill.id] ?? 'common';
    const stars = state.skillStars?.[ultSkill.id] ?? 0;
    const mult = getSkillAscensionMultiplier(rar, stars) * (1 + (lv - 1) * 0.05);
    skillPower += Math.round(36 * mult);
  }

  const combatPower = Math.round(
    atk * 3.1 * critFactor * lightFactor +
      def * 2.4 +
      maxHp * 0.48 +
      spd * 1.8 +
      skillPower
  );

  return {
    atk,
    def,
    maxHp,
    spd,
    critRate,
    critDmg,
    lightGainBonus: subLightGain,
    combatPower,
  };
}

export function getWorldBossStats(recommendedCp: number): {
  enemyHp: number;
  enemyAtk: number;
  bossBattleHp: number;
  bossBattleAtk: number;
} {
  const enemyHp = Math.max(160, Math.round(recommendedCp * 0.42));
  const enemyAtk = Math.max(18, Math.round(recommendedCp * 0.036));
  return {
    enemyHp,
    enemyAtk,
    bossBattleHp: Math.round(enemyHp * 3.0),
    bossBattleAtk: Math.round(enemyAtk * 1.45),
  };
}

export const MAX_HUB_UPGRADE_LEVEL = 5;

export type UpgradeableHubTier = 'capital' | 'city' | 'settlement';

export function isUpgradeableHubTier(tier: string): tier is UpgradeableHubTier {
  return tier === 'capital' || tier === 'city' || tier === 'settlement';
}

export function isHubConquered(
  settlementId: string,
  tier: string,
  state: Pick<GameState, 'liberatedNodes' | 'reclaimedContinents'>
): boolean {
  if (!isUpgradeableHubTier(tier)) return false;
  if (state.reclaimedContinents.includes('water')) return true;
  if (settlementId === 'valenport') {
    return state.liberatedNodes.includes('valenport_prologue');
  }
  return state.liberatedNodes.includes(settlementId);
}

/**
 * Intentionally very small fixed passive income per conquered hub (since many exist across continents).
 */
export function getHubWagonRates(
  tier: UpgradeableHubTier,
  level: number
): { goldPerMin: number; expPerMin: number } {
  const lv = Math.max(1, Math.min(MAX_HUB_UPGRADE_LEVEL, Math.round(level)));
  if (tier === 'capital') {
    return { goldPerMin: lv * 2, expPerMin: 1 + lv * 2 };
  }
  if (tier === 'city') {
    return { goldPerMin: lv * 2, expPerMin: lv * 2 };
  }
  return { goldPerMin: lv, expPerMin: lv };
}

export function getHubUpgradeCost(
  tier: UpgradeableHubTier,
  currentLevel: number
): { gold: number; wood: number; stone: number } {
  const lv = Math.max(1, Math.round(currentLevel));
  if (tier === 'settlement') {
    return { gold: 55 * lv, wood: 2 * lv, stone: 2 * lv };
  }
  return { gold: 85 * lv, wood: 3 * lv, stone: 3 * lv };
}

export interface ConqueredHubSummary {
  id: string;
  name: string;
  tier: UpgradeableHubTier;
  level: number;
  goldPerMin: number;
  expPerMin: number;
  nextCost: { gold: number; wood: number; stone: number } | null;
}

export interface WagonIncomeSummary {
  elapsedMinutes: number;
  effectiveMinutes: number;
  baseGoldPerMin: number;
  baseExpPerMin: number;
  territoryGoldPerMin: number;
  territoryExpPerMin: number;
  totalGoldPerMin: number;
  totalExpPerMin: number;
  pendingGold: number;
  pendingExp: number;
  pendingOre: number;
  pendingEssence: number;
  pendingShards: number;
  conqueredHubs: ConqueredHubSummary[];
}

export function getWagonIncomeSummary(
  state: GameState,
  nowMs = Date.now()
): WagonIncomeSummary {
  const elapsedSec = Math.max(
    0,
    Math.min(8 * 3600, Math.floor((nowMs - state.lastIdleCollectAt) / 1000))
  );
  const elapsedMinutes = elapsedSec / 60;
  const effectiveMinutes = elapsedMinutes;
  const baseGoldPerMin = 2 + state.highestStage * 2;
  const baseExpPerMin = 3 + state.highestStage * 2;

  let territoryGoldPerMin = 0;
  let territoryExpPerMin = 0;
  const conqueredHubs: ConqueredHubSummary[] = [];

  for (const continent of CONTINENTS) {
    for (const hub of continent.settlements) {
      if (!isUpgradeableHubTier(hub.tier)) continue;
      if (!isHubConquered(hub.id, hub.tier, state)) continue;
      const level = Math.max(
        1,
        Math.min(MAX_HUB_UPGRADE_LEVEL, state.settlementLevels?.[hub.id] ?? 1)
      );
      const rates = getHubWagonRates(hub.tier, level);
      territoryGoldPerMin += rates.goldPerMin;
      territoryExpPerMin += rates.expPerMin;
      conqueredHubs.push({
        id: hub.id,
        name: hub.name,
        tier: hub.tier,
        level,
        goldPerMin: rates.goldPerMin,
        expPerMin: rates.expPerMin,
        nextCost:
          level < MAX_HUB_UPGRADE_LEVEL ? getHubUpgradeCost(hub.tier, level) : null,
      });
    }
  }

  const totalGoldPerMin = baseGoldPerMin + territoryGoldPerMin;
  const totalExpPerMin = baseExpPerMin + territoryExpPerMin;

  return {
    elapsedMinutes,
    effectiveMinutes,
    baseGoldPerMin,
    baseExpPerMin,
    territoryGoldPerMin,
    territoryExpPerMin,
    totalGoldPerMin,
    totalExpPerMin,
    pendingGold: Math.floor(effectiveMinutes * totalGoldPerMin),
    pendingExp: Math.floor(effectiveMinutes * totalExpPerMin),
    pendingOre: Math.min(5, Math.floor(elapsedSec / 600)),
    pendingEssence: Math.min(5, Math.floor(elapsedSec / 720)),
    pendingShards: Math.min(2, Math.floor(elapsedSec / 3600)),
    conqueredHubs,
  };
}

export function createInitialState(): GameState {
  const initialClass: HeroClassId = 'mage';
  const defaults = getDefaultSkillsForClass(initialClass);

  return {
    heroName: 'Aiden',
    heroClass: initialClass,
    level: 1,
    exp: 0,
    rankIndex: 0,
    gold: 40,
    starShards: 10,
    prayerSeals: 1,
    skillEssence: 4,
    prayersToday: 0,
    prayerPity: 0,
    prayerFocusClass: initialClass,
    energy: 300,
    classBadges: {
      swordsman: 0,
      mage: 0,
    },
    materials: {
      ore: 1,
      refinedOre: 0,
      astralOre: 0,
      wood: 0,
      stone: 0,
    },
    settlementLevels: {},
    slotLevels: {
      weapon: 1,
      offhand: 1,
      helm: 1,
      armor: 1,
      boots: 1,
    },
    equipped: {
      weapon: null,
      offhand: null,
      helm: null,
      armor: null,
      boots: null,
    },
    inventory: [],
    equippedSkills: defaults.equippedSkills,
    equippedUltimate: defaults.equippedUltimate,
    skillLevels: {
      mg_fire_orb: 1,
      mg_light_ult: 1,
      sw_fire_edge: 1,
      sw_light_ult: 1,
    },
    skillShards: {},
    skillRarities: {
      mg_fire_orb: 'common',
      mg_light_ult: 'common',
      sw_fire_edge: 'common',
      sw_light_ult: 'common',
    },
    skillStars: {
      mg_fire_orb: 0,
      mg_light_ult: 0,
      sw_fire_edge: 0,
      sw_light_ult: 0,
    },
    unlockedSkills: [
      'mg_fire_orb',
      'mg_light_ult',
      'sw_fire_edge',
      'sw_light_ult',
    ],
    familiarUnlocked: false,
    activeFamiliarId: null,
    ownedFamiliars: {},
    outfitId: 'blossom_noble',
    currentStage: 1,
    highestStage: 1,
    currentContinentId: 'water',
    reclaimedContinents: [],
    activatedShrines: [],
    salvagedNodes: {},
    completedContracts: [],
    clearedOutposts: [],
    liberatedNodes: [],
    discoveredLore: [],
    localeExplored: {},
    smugglerUnlocked: false,
    combatMode: 'turn_based',
    autoBattle: false,
    soundEnabled: true,
    lastIdleCollectAt: Date.now(),
    claimedQuests: [],
    statsTracker: {
      kills: 0,
      enhances: 0,
      prayers: 0,
      bosses: 0,
    },
    codexGear: [],
    codexEnemies: [],
    rankTierVersion: 2,
  };
}
