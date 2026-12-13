import {
  EnemyArchetype,
  EnemyTier,
  EquipSlot,
  GameState,
  GearClassVariant,
  GearItem,
  Rarity,
  SkillElement,
} from '../types/game';
import {
  CHAPTER_TRIAL_STAGES,
  GEAR_CATALOG,
  createGearFromEntry,
  getWorldBossStats,
} from './gameData';
import { CONTINENTS, HIDDEN_CHAOS_CONTINENT, PELAGOS_CONTRACTS } from './worldMapData';

export interface CodexGearEntry {
  id: string;
  slot: EquipSlot;
  tier: number;
  rarity: Rarity;
  classVariant: GearClassVariant;
  styleVariant: number;
  name: string;
  lore: string;
  dropSource: string;
  sampleItem: GearItem;
}

export const CODEX_GEAR: CodexGearEntry[] = GEAR_CATALOG.map((entry) => ({
  id: entry.id,
  slot: entry.slot,
  tier: entry.tier,
  rarity: entry.rarity,
  classVariant: entry.classVariant,
  styleVariant: entry.styleVariant,
  name: entry.name,
  lore: entry.lore,
  dropSource: entry.dropSource,
  sampleItem: createGearFromEntry(entry),
}));

export type CodexEnemyCategory =
  | 'regular'
  | 'elite'
  | 'miniboss'
  | 'boss'
  | 'continent_boss'
  | 'overlord';

export interface CodexEnemyEntry {
  id: string;
  name: string;
  category: CodexEnemyCategory;
  tier: EnemyTier;
  archetype: EnemyArchetype;
  biome: 'meadow' | 'woods' | 'ruins' | 'shrine' | 'spire';
  element: SkillElement | 'Chaos';
  bossPortraitId?: string;
  location: string;
  factionNote?: string;
  recommendedCp: number;
  hp: number;
  atk: number;
  lore: string;
  drops: string;
  aliases: string[];
}

const stageEntries: CodexEnemyEntry[] = CHAPTER_TRIAL_STAGES.flatMap((st) => {
  const mobEntry: CodexEnemyEntry = {
    id: `stage_mob_${st.id}`,
    name: st.enemyName,
    category: 'regular',
    tier: 'regular',
    archetype: st.enemyArchetype ?? 'thrall',
    biome: st.biome,
    element: st.enemyElement ?? st.element ?? 'Blight',
    location: `${st.chapterTitle ?? `Stage ${st.code}`} · ${st.name}`,
    factionNote: 'Darkness Vanguard',
    recommendedCp: st.recommendedCp,
    hp: st.enemyHp,
    atk: st.enemyAtk,
    lore: `Rank-and-file Darkness foot soldier deployed across ${st.name} along Pelagos' contested approaches.`,
    drops: `${st.goldReward}G · Scarce Ore · Gear`,
    aliases: [st.enemyName.toLowerCase()],
  };

  const eliteEntry: CodexEnemyEntry = {
    id: `stage_elite_${st.id}`,
    name: st.eliteName ?? `${st.enemyName} Elite`,
    category: 'elite',
    tier: 'elite',
    archetype: st.eliteArchetype ?? st.enemyArchetype ?? 'corsair',
    biome: st.biome,
    element: st.eliteElement ?? st.element ?? 'Shadow',
    location: `${st.chapterTitle ?? `Stage ${st.code}`} · Wave 2–3`,
    factionNote: 'Darkness Skill-Bearer',
    recommendedCp: Math.round(st.recommendedCp * 1.05),
    hp: Math.round(st.enemyHp * 1.45),
    atk: Math.round(st.enemyAtk * 1.18),
    lore: `Trained Darkness specialist rotating an array of elemental skills in battle.`,
    drops: `${Math.round(st.goldReward * 0.9)}G · Skill Essence · Ore`,
    aliases: [(st.eliteName ?? '').toLowerCase()].filter(Boolean),
  };

  const bossTier: EnemyTier = st.bossTier ?? (st.id >= 17 ? 'boss' : 'miniboss');
  const bossEntry: CodexEnemyEntry = {
    id: `stage_boss_${st.id}`,
    name: st.bossName,
    category: bossTier,
    tier: bossTier,
    archetype: st.bossArchetype ?? (st.isGeneralBoss ? 'general' : 'siege'),
    biome: st.biome,
    element: st.bossElement ?? st.element ?? 'Ash',
    bossPortraitId:
      st.locationId === 'valenport'
        ? 'valenport_prologue'
        : st.locationId === 'reef_trade_city'
        ? 'reef_trade_city'
        : st.locationId?.startsWith('solstice')
        ? 'solstice_harbor'
        : st.locationId === 'frostcrown_spire'
        ? 'frostcrown_spire'
        : undefined,
    location: `${st.chapterTitle ?? `Stage ${st.code}`} · ${st.name}`,
    factionNote: st.isGeneralBoss
      ? 'Darkness General (1 of 8 · Demon King Host)'
      : bossTier === 'boss'
      ? 'Darkness Occupation Lieutenant'
      : 'Darkness Garrison Commander',
    recommendedCp: st.recommendedCp,
    hp: Math.round(st.enemyHp * (bossTier === 'boss' ? 2.8 : 2.35)),
    atk: Math.round(st.enemyAtk * (bossTier === 'boss' ? 1.45 : 1.32)),
    lore: st.isGeneralBoss
      ? `One of the Demon King's 8 Darkness Generals—and one of only two stationed in Pelagos—wielding layered buffs, debuffs, and an unseen Chaos tether.`
      : `Formidable Darkness commander holding ${st.name} with defensive wards and debilitating strikes.`,
    drops: `${Math.round(st.goldReward * 1.5)}G · Rare Prayer Seal · Ore · Rare Gear`,
    aliases: [st.bossName.toLowerCase(), 'pyra, harbor warlord', 'valkor, frostcrown'],
  };

  return [mobEntry, eliteEntry, bossEntry];
});

const pelagosWorldBosses: CodexEnemyEntry[] = [
  {
    id: 'boss_seadrake',
    name: 'Razorfin Matriarch',
    category: 'miniboss',
    tier: 'miniboss',
    archetype: 'beast',
    biome: 'ruins',
    element: 'Blight',
    bossPortraitId: 'outpost_dreadreef',
    location: 'Pelagos Contract · Shellcove',
    factionNote: 'Tide-Blighted Leviathan',
    recommendedCp: PELAGOS_CONTRACTS[0].recommendedCp,
    hp: getWorldBossStats(PELAGOS_CONTRACTS[0].recommendedCp).bossBattleHp,
    atk: getWorldBossStats(PELAGOS_CONTRACTS[0].recommendedCp).bossBattleAtk,
    lore: 'Blight-tainted reef drake leading coastal raids against Shellcove pearl skiffs.',
    drops: 'Gold · Star Shards · Prayer Seal · T0 Gear',
    aliases: ['razorfin matriarch', 'reef sea-drake', 'razorfin raider'],
  },
  {
    id: 'boss_outpost_ashen_fang',
    name: 'Vexar, Ashen Fang Raider',
    category: 'miniboss',
    tier: 'miniboss',
    archetype: 'corsair',
    biome: 'ruins',
    element: 'Ash',
    bossPortraitId: 'outpost_ashen_fang',
    location: 'Ashen Fang Camp · Pelagos',
    factionNote: 'Darkness Raid Captain',
    recommendedCp: 1050,
    hp: getWorldBossStats(1050).bossBattleHp,
    atk: getWorldBossStats(1050).bossBattleAtk,
    lore: 'Obsidian-armored ambush captain commanding the Darkness palisade east of Valenport.',
    drops: 'Gold · Star Shards · Prayer Seal · Outpost Liberation',
    aliases: ['vexar, ashen fang raider', 'eclipse marauder'],
  },
  {
    id: 'boss_outpost_dreadreef',
    name: 'Mordak, Tide-Reaver',
    category: 'miniboss',
    tier: 'miniboss',
    archetype: 'corsair',
    biome: 'ruins',
    element: 'Blight',
    bossPortraitId: 'outpost_dreadreef',
    location: 'Dreadreef Encampment · Pelagos',
    factionNote: 'Darkness Corsair Captain',
    recommendedCp: 2100,
    hp: getWorldBossStats(2100).bossBattleHp,
    atk: getWorldBossStats(2100).bossBattleAtk,
    lore: 'Corsair reaver holding the western sea-cliffs outside Reef Trade City.',
    drops: 'Gold · Star Shards · Prayer Seal · Outpost Liberation',
    aliases: ['mordak, tide-reaver'],
  },
  {
    id: 'boss_smugglers_cove',
    name: 'Captain Marlowe, Black-Sail',
    category: 'miniboss',
    tier: 'miniboss',
    archetype: 'corsair',
    biome: 'ruins',
    element: 'Shadow',
    bossPortraitId: 'smugglers_cove',
    location: "Smuggler's Cove · Offshore Pelagos",
    factionNote: 'Shadow Privateer',
    recommendedCp: 2300,
    hp: getWorldBossStats(2300).bossBattleHp,
    atk: getWorldBossStats(2300).bossBattleAtk,
    lore: 'Infamous black-market buccaneer stashing salvaged relics on a hidden southwestern isle.',
    drops: 'Gold · Star Shards · Prayer Seal · Black-Market T0 Gear',
    aliases: ['captain marlowe, black-sail', 'corsair cutthroat'],
  },
  {
    id: 'boss_outpost_rimeblight',
    name: 'Kaelis, Rimeblight Herald',
    category: 'miniboss',
    tier: 'miniboss',
    archetype: 'rime',
    biome: 'shrine',
    element: 'Void',
    bossPortraitId: 'outpost_rimeblight',
    location: 'Rimeblight Outpost · Alpine Pass',
    factionNote: 'Darkness Frost-Acolyte',
    recommendedCp: 3300,
    hp: getWorldBossStats(3300).bossBattleHp,
    atk: getWorldBossStats(3300).bossBattleAtk,
    lore: 'Masked frost-cult herald guarding the eastern pass beneath General Valkor’s spire.',
    drops: 'Gold · Star Shards · Prayer Seal · Outpost Liberation',
    aliases: ['kaelis, rimeblight herald'],
  },
  {
    id: 'boss_outpost_gloomwake',
    name: 'Malrik, Gloomwake Warden',
    category: 'miniboss',
    tier: 'miniboss',
    archetype: 'siege',
    biome: 'shrine',
    element: 'Shadow',
    bossPortraitId: 'outpost_gloomwake',
    location: 'Gloomwake Bastion · Eastern Hills',
    factionNote: 'Darkness Bastion Commander',
    recommendedCp: 3500,
    hp: getWorldBossStats(3500).bossBattleHp,
    atk: getWorldBossStats(3500).bossBattleAtk,
    lore: 'Abyssal watchtower commander intercepting trade convoys along the Solstice road.',
    drops: 'Gold · Star Shards · Prayer Seal · Outpost Liberation',
    aliases: ['malrik, gloomwake warden'],
  },
];

const harbingersAndOverlords: CodexEnemyEntry[] = [
  {
    id: 'harbinger_water',
    name: `${CONTINENTS[0].harbingerName}, The Drowned Siren`,
    category: 'continent_boss',
    tier: 'continent_boss',
    archetype: 'harbinger',
    biome: CONTINENTS[0].biome,
    element: 'Water',
    bossPortraitId: 'water',
    location: 'Pelagos · Maritime Dominion',
    factionNote: 'Pelagos Continent Boss',
    recommendedCp: CONTINENTS[0].recommendedCp,
    hp: getWorldBossStats(CONTINENTS[0].recommendedCp).bossBattleHp,
    atk: getWorldBossStats(CONTINENTS[0].recommendedCp).bossBattleAtk,
    lore: 'The sovereign Tide Harbinger whose abyssal song binds the storms of Pelagos—driven to fury by an unseen Chaos tether.',
    drops: 'Pelagos Reclamation · Prayer Seal · Star Shards · T0 Rare Gear',
    aliases: ['thalassa, the drowned siren', 'thalassa'],
  },
  {
    id: 'overlord_chaos_agent',
    name: 'Agent of Chaos · Rift-Mask Emissary',
    category: 'overlord',
    tier: 'overlord',
    archetype: 'overlord',
    biome: 'spire',
    element: 'Chaos',
    location: 'Dynamic Rift Intrusion · Pelagos & Beyond',
    factionNote: 'Chaos God Envoy (Manipulator of Darkness)',
    recommendedCp: 1650,
    hp: 980,
    atk: 68,
    lore: 'A masked envoy of the Chaos Gods who slips through battlefield rifts, covertly pulling the strings of the Demon King’s Generals.',
    drops: 'Guaranteed Star Shards · Skill Essence · High Prayer Seal Chance',
    aliases: ['agent of chaos', 'malakor, agent of chaos', 'vespera, rift-mask emissary', 'nihil, voice of the eclipse'],
  },
  {
    id: 'overlord_demon_king',
    name: 'The Demon King · Sovereign of Darkness',
    category: 'overlord',
    tier: 'overlord',
    archetype: 'general',
    biome: 'spire',
    element: 'Void',
    location: 'Obsidian Throne (Commanding 8 Generals)',
    factionNote: 'Master of the 8 Darkness Generals',
    recommendedCp: 32000,
    hp: getWorldBossStats(32000).bossBattleHp,
    atk: getWorldBossStats(32000).bossBattleAtk,
    lore: 'Supreme warlord of Darkness commanding eight Elemental Generals across the world—unwittingly steered from the shadows by the Chaos Gods.',
    drops: 'Endgame Chronicle · Relic Spoils',
    aliases: ['the demon king', 'demon king'],
  },
  {
    id: 'harbinger_chaos',
    name: HIDDEN_CHAOS_CONTINENT.harbingerName,
    category: 'overlord',
    tier: 'overlord',
    archetype: 'overlord',
    biome: HIDDEN_CHAOS_CONTINENT.biome,
    element: 'Chaos',
    bossPortraitId: 'chaos',
    location: HIDDEN_CHAOS_CONTINENT.name,
    factionNote: 'True Puppetmasters of the Eclipse',
    recommendedCp: HIDDEN_CHAOS_CONTINENT.recommendedCp,
    hp: getWorldBossStats(HIDDEN_CHAOS_CONTINENT.recommendedCp).bossBattleHp,
    atk: getWorldBossStats(HIDDEN_CHAOS_CONTINENT.recommendedCp).bossBattleAtk,
    lore: HIDDEN_CHAOS_CONTINENT.lore,
    drops: 'Eclipse Throne Triumph · Endgame Relics',
    aliases: ['the chaos gods', 'architects of the eclipse'],
  },
];

export const CODEX_ENEMIES: CodexEnemyEntry[] = [
  ...stageEntries,
  ...pelagosWorldBosses,
  ...harbingersAndOverlords,
];

export function resolveGearCodexTokens(item: GearItem): string[] {
  const byName = GEAR_CATALOG.find(
    (entry) => entry.id === item.templateId || entry.name === item.name
  );
  return byName ? [byName.id] : [item.templateId];
}

export function collectDiscoveredGearTokens(state: GameState): Set<string> {
  const set = new Set<string>(state.codexGear ?? []);
  (Object.values(state.equipped) as Array<GearItem | null>).forEach((item) => {
    if (item) {
      resolveGearCodexTokens(item).forEach((tok) => set.add(tok));
    }
  });
  state.inventory.forEach((item) => {
    resolveGearCodexTokens(item).forEach((tok) => set.add(tok));
  });
  return set;
}

export function resolveEnemyCodexIds(name: string): string[] {
  const norm = name.trim().toLowerCase();
  if (!norm) return [];
  return CODEX_ENEMIES.filter(
    (e) => e.name.toLowerCase() === norm || e.aliases.some((a) => norm.includes(a))
  ).map((e) => e.id);
}

export function collectDiscoveredEnemyIds(state: GameState): Set<string> {
  const set = new Set<string>(state.codexEnemies ?? []);

  CHAPTER_TRIAL_STAGES.forEach((st) => {
    if (st.id <= 60) {
      if (st.id <= state.currentStage || st.id < state.highestStage) {
        set.add(`stage_mob_${st.id}`);
      }
      if (st.id < state.highestStage) {
        set.add(`stage_elite_${st.id}`);
        set.add(`stage_boss_${st.id}`);
      }
    }
  });

  if (state.liberatedNodes.includes('valenport_prologue')) set.add('stage_boss_17');
  if (state.liberatedNodes.includes('reef_trade_city')) set.add('stage_boss_34');
  if (state.liberatedNodes.includes('solstice_harbor')) set.add('stage_boss_60');
  if (
    state.liberatedNodes.includes('frostcrown_spire') ||
    state.completedContracts.includes('contract_frostcrown')
  ) {
    set.add('stage_boss_98');
  }
  if (state.completedContracts.includes('contract_seadrakes')) set.add('boss_seadrake');
  if (
    state.clearedOutposts.includes('outpost_ashen_fang') ||
    state.completedContracts.includes('contract_ashenfang')
  ) {
    set.add('boss_outpost_ashen_fang');
  }
  if (state.clearedOutposts.includes('outpost_dreadreef')) set.add('boss_outpost_dreadreef');
  if (state.clearedOutposts.includes('outpost_rimeblight')) set.add('boss_outpost_rimeblight');
  if (state.clearedOutposts.includes('outpost_gloomwake')) set.add('boss_outpost_gloomwake');
  if (state.reclaimedContinents.includes('water')) set.add('harbinger_water');
  if (state.reclaimedContinents.includes('chaos')) set.add('harbinger_chaos');

  return set;
}
