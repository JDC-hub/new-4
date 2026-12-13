import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Wind,
} from 'lucide-react';
import {
  CombatEffect,
  CombatMode,
  ComputedStats,
  EnemyArchetype,
  EnemySkillDef,
  EnemyTier,
  GameState,
  GearItem,
  SkillDef,
  SkillElement,
  StageDef,
} from '../types/game';
import {
  ENEMY_TIER_CONFIG,
  FAMILIARS,
  HERO_CLASSES,
  PROLOGUE_LOOT_TABLE,
  SKILLS,
  STAGES,
  getChaosAgentForStage,
  getDefaultSkillsForClass,
  getElementMultiplier,
  getEnemySkillsForTarget,
  getSkillScaling,
  rollLootFromTable,
} from '../data/gameData';
import { resolveBattleScene } from '../pixel/pixelBattleScenery';
import { formatCompact } from '../utils/format';
import { sound } from '../utils/sound';
import { EnemyTierTag, FamiliarSprite, HeroSprite, MonsterSprite } from './GameArt';
import { PixelBattleScenery } from './PixelBattleScenery';
import { SkillEmblem } from './SkillEmblem';
import { ActiveSkillVfx, SkillBattleVfx } from './SkillBattleVfx';

interface FloatingText {
  id: number;
  text: string;
  isCrit?: boolean;
  isHeal?: boolean;
  isWeak?: boolean;
  xOffset: number;
  yOffset: number;
  side: 'hero' | 'enemy';
  targetUid?: string;
}

interface DangerTelegraph {
  x: number;
  y: number;
  radius: number;
  progress: number;
}

interface EnemyIntentState {
  kind: 'strike' | 'heavy' | 'skill';
  skill?: EnemySkillDef;
}

interface EncounterUnitBlueprint {
  name: string;
  tier: EnemyTier;
  archetype: EnemyArchetype;
  element: SkillElement | 'Chaos';
  hpMult: number;
  atkMult: number;
  isBossUnit?: boolean;
  isChaosIntrusion?: boolean;
  isGeneralBoss?: boolean;
}

interface ActiveEncounterWave {
  eventTag: string;
  isBossReward: boolean;
  isChaosIntrusion?: boolean;
  isGeneralBoss?: boolean;
  units: EncounterUnitBlueprint[];
}

interface BattleEnemyUnit {
  uid: string;
  name: string;
  tier: EnemyTier;
  archetype: EnemyArchetype;
  element: SkillElement | 'Chaos';
  maxHp: number;
  hp: number;
  atkMult: number;
  isBossUnit: boolean;
  isChaosIntrusion?: boolean;
  isGeneralBoss?: boolean;
  effects: CombatEffect[];
  intent: EnemyIntentState;
  chaosTetherTriggered: boolean;
  pos: { x: number; y: number };
  isHit: boolean;
  slashColor: string | null;
}

function pickNextIntentForUnit(tier: EnemyTier, element: SkillElement | 'Chaos'): EnemyIntentState {
  const pool = getEnemySkillsForTarget(element, tier);
  const skillChance =
    tier === 'overlord' || tier === 'continent_boss' || tier === 'boss'
      ? 0.82
      : tier === 'miniboss'
      ? 0.76
      : tier === 'elite'
      ? 0.68
      : 0;
  if (pool.length > 0 && Math.random() < skillChance) {
    const picked = pool[Math.floor(Math.random() * pool.length)];
    return { kind: 'skill', skill: picked };
  }
  return { kind: tier !== 'regular' && Math.random() < 0.35 ? 'heavy' : 'strike' };
}

function getBlueprintFrontPriority(bp: EncounterUnitBlueprint): number {
  const tierRank =
    bp.tier === 'overlord'
      ? 60
      : bp.tier === 'continent_boss'
      ? 55
      : bp.tier === 'boss'
      ? 50
      : bp.tier === 'miniboss'
      ? 40
      : bp.tier === 'elite'
      ? 25
      : 10;
  const roleBonus =
    bp.archetype === 'general' ||
    bp.archetype === 'harbinger' ||
    bp.archetype === 'overlord'
      ? 8
      : bp.archetype === 'siege' || bp.archetype === 'beast'
      ? 5
      : 0;
  return tierRank + roleBonus;
}

function getUnitFrontPriority(unit: BattleEnemyUnit): number {
  const tierRank =
    unit.tier === 'overlord'
      ? 60
      : unit.tier === 'continent_boss'
      ? 55
      : unit.tier === 'boss'
      ? 50
      : unit.tier === 'miniboss'
      ? 40
      : unit.tier === 'elite'
      ? 25
      : 10;
  const roleBonus =
    unit.archetype === 'general' ||
    unit.archetype === 'harbinger' ||
    unit.archetype === 'overlord'
      ? 8
      : unit.archetype === 'siege' || unit.archetype === 'beast'
      ? 5
      : 0;
  return tierRank + roleBonus;
}

/**
 * Staggered Battle Formation:
 * - 1 enemy: center
 * - 2 enemies: staggered diagonal (1 front, 1 back)
 * - 3 enemies: 1 Front Line, 2 Back Line
 * - 4 enemies: 2 Front Line, 2 Back Line
 * - 5 enemies: 2 Front Line (max 2), 3 Back Line (max 3)
 */
function getActionSpawnPos(idx: number, total: number): { x: number; y: number } {
  if (total <= 1) return { x: 75, y: 54 };
  const presets: Record<number, Array<{ x: number; y: number }>> = {
    2: [
      { x: 67, y: 44 },
      { x: 80, y: 66 },
    ],
    3: [
      { x: 66, y: 54 },
      { x: 82, y: 34 },
      { x: 82, y: 74 },
    ],
    4: [
      { x: 65, y: 40 },
      { x: 66, y: 68 },
      { x: 82, y: 33 },
      { x: 83, y: 73 },
    ],
    5: [
      { x: 64, y: 41 },
      { x: 65, y: 67 },
      { x: 82, y: 28 },
      { x: 84, y: 52 },
      { x: 82, y: 76 },
    ],
  };
  const group = presets[Math.min(5, total)] ?? presets[5];
  return group[idx] ?? { x: 75, y: 54 };
}

function buildEncounterQueue(stage: StageDef, isTrialMode: boolean): ActiveEncounterWave[] {
  const baseName = stage.enemyName;
  const baseEl = stage.enemyElement ?? stage.element ?? 'Blight';
  const baseArch = stage.enemyArchetype ?? 'thrall';
  const eliteName = stage.eliteName ?? `${baseName} Specialist`;
  const eliteEl = stage.eliteElement ?? stage.element ?? 'Shadow';
  const eliteArch = stage.eliteArchetype ?? baseArch;

  const makeRegular = (index: number, hpMult = 0.28, atkMult = 0.36): EncounterUnitBlueprint => ({
    name: index % 2 === 0 ? baseName : `${baseName} Skirmisher`,
    tier: 'regular',
    archetype: index % 2 === 0 ? baseArch : 'corsair',
    element: baseEl,
    hpMult,
    atkMult,
  });

  const makeElite = (index: number, hpMult = 0.56, atkMult = 0.72): EncounterUnitBlueprint => ({
    name: index === 0 ? eliteName : `${eliteName} Guard`,
    tier: 'elite',
    archetype: eliteArch,
    element: eliteEl,
    hpMult,
    atkMult,
  });

  if (isTrialMode) {
    const resolvedTier: EnemyTier =
      stage.enemyTier ?? stage.bossTier ?? (stage.id >= 18 ? 'boss' : 'miniboss');

    if (resolvedTier === 'regular') {
      const patrolCount = 4;
      return [
        {
          eventTag: `Patrol Squad (${patrolCount})`,
          isBossReward: false,
          units: Array.from({ length: patrolCount }, (_, i) => makeRegular(i, 0.29, 0.42)),
        },
      ];
    }

    const bossHpMult =
      resolvedTier === 'continent_boss' || resolvedTier === 'overlord'
        ? 2.45
        : resolvedTier === 'boss'
        ? 2.15
        : resolvedTier === 'miniboss'
        ? 1.82
        : 1.15;
    const bossAtkMult =
      resolvedTier === 'continent_boss' || resolvedTier === 'overlord'
        ? 1.36
        : resolvedTier === 'boss'
        ? 1.28
        : resolvedTier === 'miniboss'
        ? 1.18
        : 1.04;
    const guardCount = resolvedTier === 'continent_boss' || resolvedTier === 'overlord' ? 3 : 3;
    const bossArch = stage.bossArchetype ?? (stage.isGeneralBoss ? 'general' : baseArch);
    const bossEl = stage.bossElement ?? stage.element ?? 'Shadow';

    return [
      {
        eventTag:
          resolvedTier === 'continent_boss'
            ? 'Realm Harbinger (4)'
            : resolvedTier === 'overlord'
            ? 'Overlord Threat (4)'
            : stage.isGeneralBoss
            ? 'Darkness General (4)'
            : 'Command Squad (4)',
        isBossReward: resolvedTier !== 'elite',
        isGeneralBoss: stage.isGeneralBoss,
        units: [
          {
            name: stage.bossName,
            tier: resolvedTier,
            archetype: bossArch,
            element: bossEl,
            hpMult: bossHpMult,
            atkMult: bossAtkMult,
            isBossUnit: true,
            isGeneralBoss: stage.isGeneralBoss,
          },
          makeElite(0, 0.48, 0.56),
          ...Array.from({ length: guardCount - 1 }, (_, i) => makeRegular(i, 0.25, 0.34)),
        ],
      },
    ];
  }

  const preset = stage.wavePreset ?? 'standard';
  const earlyPrologue = stage.id <= 3;

  // WAVE 1 (Every level): Regular vanguard (3-5 enemies)
  const w1Count = earlyPrologue ? 3 : stage.id <= 12 ? 4 : Math.random() < 0.55 ? 5 : 4;
  const w1PerHp = Number((1.12 / w1Count).toFixed(2));
  const wave1: ActiveEncounterWave = {
    eventTag: `Regular Vanguard (${w1Count})`,
    isBossReward: false,
    units: Array.from({ length: w1Count }, (_, i) =>
      makeRegular(i, w1PerHp, w1Count >= 5 ? 0.36 : w1Count === 4 ? 0.4 : 0.44)
    ),
  };

  // WAVE 2:
  // - city_end: Mini-Boss (+ 2-3 escorts)
  // - standard / settlement_end: Elite + Regular mixed squad (4-5 enemies, or rare Chaos Rift Intrusion)
  let wave2: ActiveEncounterWave;
  if (preset === 'city_end') {
    const miniEscorts = 3; // 1 Mini-Boss + 1 Elite + 2 Regulars = 4 (2 Front / 2 Back)
    wave2 = {
      eventTag: `Mini-Boss Guard (${miniEscorts + 1})`,
      isBossReward: false,
      units: [
        {
          name: stage.minibossName ?? stage.bossName,
          tier: 'miniboss',
          archetype: stage.minibossArchetype ?? 'siege',
          element: stage.minibossElement ?? stage.element ?? 'Shadow',
          hpMult: 1.48,
          atkMult: 1.12,
          isBossUnit: true,
        },
        makeElite(0, 0.42, 0.5),
        ...Array.from({ length: miniEscorts - 1 }, (_, i) => makeRegular(i, 0.24, 0.32)),
      ],
    };
  } else if (stage.id >= 4 && Math.random() < 0.11) {
    const agent = getChaosAgentForStage(stage.id);
    wave2 = {
      eventTag: 'Chaos Rift Intrusion (4)',
      isBossReward: true,
      isChaosIntrusion: true,
      units: [
        {
          name: agent.name,
          tier: agent.tier,
          archetype: agent.archetype,
          element: agent.element,
          hpMult: 1.32,
          atkMult: 1.1,
          isBossUnit: true,
          isChaosIntrusion: true,
        },
        {
          name: 'Chaos Rift-Thrall',
          tier: 'regular',
          archetype: 'thrall',
          element: 'Chaos',
          hpMult: 0.26,
          atkMult: 0.34,
        },
        {
          name: 'Chaos Rift-Corsair',
          tier: 'regular',
          archetype: 'corsair',
          element: 'Chaos',
          hpMult: 0.26,
          atkMult: 0.34,
        },
        {
          name: 'Chaos Rift-Thrall',
          tier: 'regular',
          archetype: 'thrall',
          element: 'Chaos',
          hpMult: 0.26,
          atkMult: 0.34,
        },
      ],
    };
  } else {
    const eliteCount = stage.id >= 18 ? 2 : 1;
    const totalW2 = earlyPrologue ? 4 : Math.random() < 0.5 ? 5 : 4;
    const regCount = Math.max(1, totalW2 - eliteCount);
    wave2 = {
      eventTag: `Elite & Regular Mix (${totalW2})`,
      isBossReward: false,
      units: [
        ...Array.from({ length: eliteCount }, (_, i) =>
          makeElite(i, eliteCount === 2 ? 0.46 : 0.64, 0.62)
        ),
        ...Array.from({ length: regCount }, (_, i) => makeRegular(i, 0.24, 0.32)),
      ],
    };
  }

  // WAVE 3:
  // - city_end: Boss + guards (4-5 total)
  // - settlement_end: Mini-Boss + guards (4 total)
  // - standard: Elite squad (3-5 elites/escorts, led by Elite)
  let wave3: ActiveEncounterWave;
  if (preset === 'city_end') {
    const guards = stage.id >= 30 ? 4 : 3; // 5 total (2 Front / 3 Back) or 4 total (2 Front / 2 Back)
    wave3 = {
      eventTag: stage.isGeneralBoss
        ? `Darkness General (${guards + 1})`
        : `City Boss (${guards + 1})`,
      isBossReward: true,
      isGeneralBoss: stage.isGeneralBoss,
      units: [
        {
          name: stage.bossName,
          tier: 'boss',
          archetype: stage.bossArchetype ?? (stage.isGeneralBoss ? 'general' : 'siege'),
          element: stage.bossElement ?? stage.element ?? 'Ash',
          hpMult: 1.98,
          atkMult: 1.24,
          isBossUnit: true,
          isGeneralBoss: stage.isGeneralBoss,
        },
        makeElite(0, 0.44, 0.5),
        ...Array.from({ length: guards - 1 }, (_, i) => makeRegular(i, 0.22, 0.3)),
      ],
    };
  } else if (preset === 'settlement_end') {
    const guards = stage.id >= 18 ? 3 : 2; // 4 or 3 total
    wave3 = {
      eventTag: `Mini-Boss (${guards + 1})`,
      isBossReward: true,
      units: [
        {
          name: stage.minibossName ?? stage.bossName,
          tier: 'miniboss',
          archetype: stage.minibossArchetype ?? 'siege',
          element: stage.minibossElement ?? stage.element ?? 'Shadow',
          hpMult: 1.65,
          atkMult: 1.15,
          isBossUnit: true,
        },
        makeElite(0, 0.4, 0.48),
        ...Array.from({ length: guards - 1 }, (_, i) => makeRegular(i, 0.24, 0.32)),
      ],
    };
  } else {
    const eliteSquadCount = earlyPrologue ? 3 : stage.id >= 18 ? 4 : 3;
    wave3 = {
      eventTag: `Elite Squadron (${eliteSquadCount})`,
      isBossReward: true,
      units: Array.from({ length: eliteSquadCount }, (_, i) =>
        makeElite(i, Number((1.36 / eliteSquadCount).toFixed(2)), eliteSquadCount >= 4 ? 0.56 : 0.64)
      ),
    };
  }

  return [wave1, wave2, wave3];
}

function buildWaveUnits(stage: StageDef, wave: ActiveEncounterWave): BattleEnemyUnit[] {
  const ordered = [...wave.units]
    .slice(0, 5)
    .sort((a, b) => getBlueprintFrontPriority(b) - getBlueprintFrontPriority(a));
  const total = ordered.length;
  return ordered.map((bp, idx) => {
    const maxHp = Math.max(18, Math.round(stage.enemyHp * bp.hpMult));
    return {
      uid: `en_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      name: bp.name,
      tier: bp.tier,
      archetype: bp.archetype,
      element: bp.element,
      maxHp,
      hp: maxHp,
      atkMult: bp.atkMult,
      isBossUnit: Boolean(bp.isBossUnit),
      isChaosIntrusion: bp.isChaosIntrusion,
      isGeneralBoss: bp.isGeneralBoss,
      effects: [],
      intent: pickNextIntentForUnit(bp.tier, bp.element),
      chaosTetherTriggered: false,
      pos: getActionSpawnPos(idx, total),
      isHit: false,
      slashColor: null,
    };
  });
}

function upsertEffect(list: CombatEffect[], next: CombatEffect): CombatEffect[] {
  const existing = list.find((e) => e.id === next.id);
  if (existing) {
    return list.map((e) => (e.id === next.id ? { ...next, turns: Math.max(e.turns, next.turns) } : e));
  }
  return [...list.slice(-3), next];
}

function tickEffectsList(list: CombatEffect[]): CombatEffect[] {
  return list
    .map((e) => ({ ...e, turns: e.turns - 1 }))
    .filter((e) => e.turns > 0);
}

interface BattleArenaProps {
  state: GameState;
  stats: ComputedStats;
  trialStage: StageDef | null;
  onExitTrial: () => void;
  onToggleAuto: () => void;
  onSetCombatMode: (mode: CombatMode) => void;
  onSelectStage: (stageId: number) => void;
  onVictoryRewards: (rewards: {
    gold: number;
    exp: number;
    shards: number;
    essence?: number;
    ore?: number;
    refinedOre?: number;
    wood?: number;
    stone?: number;
    seals?: number;
    isBoss: boolean;
    stageClearedId?: number;
    droppedGear?: GearItem;
    isTrial?: boolean;
    defeatedEnemyName?: string;
  }) => void;
  onKillCount: () => void;
}

export const BattleArena: React.FC<BattleArenaProps> = ({
  state,
  stats,
  trialStage,
  onExitTrial,
  onToggleAuto,
  onSetCombatMode,
  onSelectStage,
  onVictoryRewards,
  onKillCount,
}) => {
  const activeStage: StageDef =
    trialStage ?? STAGES.find((s) => s.id === state.currentStage) ?? STAGES[0];

  const [encounterPlan, setEncounterPlan] = useState<ActiveEncounterWave[]>(() =>
    buildEncounterQueue(activeStage, Boolean(trialStage))
  );
  const [waveIdx, setWaveIdx] = useState<number>(0);

  const activeWave: ActiveEncounterWave = encounterPlan[waveIdx] ?? encounterPlan[0];
  const totalWaves = encounterPlan.length;
  const isFinalWave = waveIdx >= totalWaves - 1;

  const [enemies, setEnemies] = useState<BattleEnemyUnit[]>(() =>
    buildWaveUnits(activeStage, activeWave)
  );
  const [focusedUid, setFocusedUid] = useState<string | null>(null);

  const [heroHp, setHeroHp] = useState<number>(stats.maxHp);
  const [cooldowns, setCooldowns] = useState<Record<string, number>>({});
  const [lightCharge, setLightCharge] = useState<number>(0);
  const [guarding, setGuarding] = useState<boolean>(false);
  const [turnPhase, setTurnPhase] = useState<'hero' | 'enemy'>('hero');
  const [heroEffects, setHeroEffects] = useState<CombatEffect[]>([]);

  const [heroAction, setHeroAction] = useState<'idle' | 'attack' | 'hit'>('idle');
  const [heroGlowColor, setHeroGlowColor] = useState<string | null>(null);
  const [isUltimateCast, setIsUltimateCast] = useState<boolean>(false);
  const [activeVfx, setActiveVfx] = useState<ActiveSkillVfx | null>(null);
  const [arenaShake, setArenaShake] = useState<'none' | 'hit' | 'ult'>('none');
  const [skillCallout, setSkillCallout] = useState<{ id: number; skill: SkillDef } | null>(null);
  const [enemyCallout, setEnemyCallout] = useState<{ id: number; name: string; color: string } | null>(
    null
  );
  const [ultCutIn, setUltCutIn] = useState<{ id: number; skill: SkillDef } | null>(null);
  const [popups, setPopups] = useState<FloatingText[]>([]);
  const [battleLog, setBattleLog] = useState<string>('Ready');
  const [defeated, setDefeated] = useState<boolean>(false);
  const [stagePickerOpen, setStagePickerOpen] = useState<boolean>(false);

  const [heroPos, setHeroPos] = useState<{ x: number; y: number }>({ x: 22, y: 58 });
  const [dashCd, setDashCd] = useState<number>(0);
  const [invulnUntil, setInvulnUntil] = useState<number>(0);
  const [telegraph, setTelegraph] = useState<DangerTelegraph | null>(null);

  const popupCounter = useRef(1);
  const vfxCounter = useRef(1);
  const statsRef = useRef(stats);
  statsRef.current = stats;
  const heroPosRef = useRef(heroPos);
  heroPosRef.current = heroPos;
  const enemiesRef = useRef(enemies);
  enemiesRef.current = enemies;
  const focusedUidRef = useRef(focusedUid);
  focusedUidRef.current = focusedUid;
  const heroEffectsRef = useRef(heroEffects);
  heroEffectsRef.current = heroEffects;
  const invulnRef = useRef(invulnUntil);
  invulnRef.current = invulnUntil;
  const keysPressedRef = useRef<Set<string>>(new Set());
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const victoryLockRef = useRef(false);
  const countedDeadRef = useRef<Set<string>>(new Set());

  const aliveEnemies = useMemo(() => enemies.filter((e) => e.hp > 0), [enemies]);

  const focusedEnemy = useMemo(() => {
    const matched = aliveEnemies.find((e) => e.uid === focusedUid);
    return matched ?? aliveEnemies[0] ?? enemies[0];
  }, [aliveEnemies, enemies, focusedUid]);

  const leadAttacker = useMemo(() => {
    if (aliveEnemies.length === 0) return enemies[0];
    return [...aliveEnemies].sort(
      (a, b) => ENEMY_TIER_CONFIG[b.tier].rank - ENEMY_TIER_CONFIG[a.tier].rank
    )[0];
  }, [aliveEnemies, enemies]);

  const sceneInfo = useMemo(
    () =>
      resolveBattleScene({
        continentId: activeStage.continentId ?? 'water',
        locationId: activeStage.locationId,
        biome: activeStage.biome,
        stageName: activeStage.name,
        isChaosEncounter:
          Boolean(activeWave.isChaosIntrusion) ||
          enemies.some((e) => e.tier === 'overlord' || e.isChaosIntrusion),
        isHarbinger: enemies.some((e) => e.tier === 'continent_boss'),
      }),
    [activeStage.biome, activeStage.continentId, activeStage.locationId, activeStage.name, activeWave.isChaosIntrusion, enemies]
  );

  const activeLoadout = useMemo(() => {
    const fallback = getDefaultSkillsForClass(state.heroClass);
    const elemSkills = state.equippedSkills
      .map((id) =>
        SKILLS.find((s) => s.id === id && s.classType === state.heroClass && !s.isUltimate)
      )
      .filter((s): s is SkillDef => Boolean(s))
      .slice(0, 3);
    const resolvedElems =
      elemSkills.length > 0
        ? elemSkills
        : fallback.equippedSkills
            .map((id) => SKILLS.find((s) => s.id === id))
            .filter((s): s is SkillDef => Boolean(s));
    const ult =
      SKILLS.find((s) => s.id === state.equippedUltimate && s.classType === state.heroClass) ??
      SKILLS.find((s) => s.id === fallback.equippedUltimate)!;
    return { elemSkills: resolvedElems, ult };
  }, [state.equippedSkills, state.equippedUltimate, state.heroClass]);

  const spawnWave = useCallback((stageObj: StageDef, wave: ActiveEncounterWave) => {
    const units = buildWaveUnits(stageObj, wave);
    victoryLockRef.current = false;
    countedDeadRef.current = new Set();
    setEnemies(units);
    setFocusedUid(units[0]?.uid ?? null);
    setTelegraph(null);
    setTurnPhase('hero');
  }, []);

  useEffect(() => {
    const plan = buildEncounterQueue(activeStage, Boolean(trialStage));
    setEncounterPlan(plan);
    setWaveIdx(0);
    setHeroHp(statsRef.current.maxHp);
    setHeroPos({ x: 22, y: 58 });
    setDefeated(false);
    setCooldowns({});
    setLightCharge(0);
    setGuarding(false);
    setHeroEffects([]);
    spawnWave(activeStage, plan[0]);
    setBattleLog(
      trialStage ? `${trialStage.bossName}` : `${activeStage.code} · ${activeStage.name}`
    );
  }, [activeStage, trialStage, spawnWave]);

  useEffect(() => {
    setCooldowns({});
  }, [state.combatMode]);

  useEffect(() => {
    setHeroHp((prev) => Math.min(prev, stats.maxHp));
  }, [stats.maxHp]);

  const addPopup = useCallback(
    (
      text: string,
      side: 'hero' | 'enemy',
      isCrit = false,
      isHeal = false,
      isWeak = false,
      xOffset?: number,
      yOffset?: number,
      targetUid?: string
    ) => {
      const id = popupCounter.current++;
      const resolvedX = xOffset ?? Math.round((Math.random() - 0.5) * 18);
      const resolvedY = yOffset ?? Math.round((Math.random() - 0.5) * 8);
      setPopups((prev) => [
        ...prev.slice(-14),
        { id, text, side, isCrit, isHeal, isWeak, xOffset: resolvedX, yOffset: resolvedY, targetUid },
      ]);
      window.setTimeout(() => {
        setPopups((prev) => prev.filter((p) => p.id !== id));
      }, 860);
    },
    []
  );

  const rollLootDrop = useCallback(
    (isBoss: boolean): GearItem | undefined => {
      const chance = trialStage ? 0.55 : isBoss ? 0.35 : 0.1;
      if (Math.random() > chance) return undefined;
      const slots = ['weapon', 'offhand', 'helm', 'armor', 'boots'] as const;
      const slot = slots[Math.floor(Math.random() * slots.length)];
      return rollLootFromTable(PROLOGUE_LOOT_TABLE, slot, 1, state.heroClass, 0);
    },
    [state.heroClass, trialStage]
  );

  const handleWaveCleared = useCallback(() => {
    if (victoryLockRef.current) return;
    victoryLockRef.current = true;

    const unitCount = enemiesRef.current.length;
    const packBonus = 1 + Math.min(0.22, Math.max(0, unitCount - 1) * 0.05);
    const isBossClear = Boolean(trialStage) || isFinalWave;
    const isChaosBonus = Boolean(activeWave.isChaosIntrusion);
    const hasElite = enemiesRef.current.some((e) => e.tier === 'elite');
    const bossEnemy = enemiesRef.current.find((e) => e.isBossUnit) ?? enemiesRef.current[0];

    const goldMult =
      (trialStage ? 1.8 : isBossClear ? 1.55 : isChaosBonus ? 1.25 : hasElite ? 0.9 : 0.65) *
      packBonus;
    const expMult =
      (trialStage ? 1.9 : isBossClear ? 1.55 : isChaosBonus ? 1.35 : hasElite ? 0.98 : 0.78) *
      packBonus;

    const gold = Math.round(activeStage.goldReward * goldMult);
    const exp = Math.round(activeStage.expReward * expMult);
    const shards = isBossClear
      ? Math.max(1, Math.round(activeStage.shardReward * (trialStage ? 1.2 : 0.7)))
      : isChaosBonus
      ? 3
      : Math.random() < (hasElite ? 0.55 : 0.35)
      ? 1
      : 0;
    const essence = isBossClear
      ? 2 + Math.ceil(activeStage.id * 0.7)
      : isChaosBonus
      ? 3
      : hasElite
      ? 1
      : Math.random() < 0.65
      ? 1
      : 0;
    const ore = isBossClear || isChaosBonus ? 1 : Math.random() < 0.32 ? 1 : 0;
    const refinedOre =
      (isBossClear || isChaosBonus) && activeStage.id >= 3 && Math.random() < 0.42 ? 1 : 0;
    const seals = isBossClear
      ? trialStage
        ? Math.random() < 0.25
          ? 1
          : 0
        : Math.random() < (activeStage.id >= 4 ? 0.12 : 0.08)
        ? 1
        : 0
      : isChaosBonus && Math.random() < 0.22
      ? 1
      : 0;
    const droppedGear = rollLootDrop(isBossClear || isChaosBonus);
    const wood = isBossClear ? activeStage.woodReward ?? 0 : 0;
    const stone = isBossClear ? activeStage.stoneReward ?? 0 : 0;

    onVictoryRewards({
      gold,
      exp,
      shards,
      essence,
      ore,
      refinedOre,
      wood,
      stone,
      seals,
      isBoss: isBossClear || bossEnemy?.tier === 'miniboss',
      stageClearedId: !trialStage && isFinalWave ? activeStage.id : undefined,
      droppedGear,
      isTrial: Boolean(trialStage),
      defeatedEnemyName: bossEnemy?.name,
    });

    const lootSummary = [
      `+${formatCompact(gold)}G`,
      wood > 0 ? `+${wood} Wood` : null,
      stone > 0 ? `+${stone} Stone` : null,
      ore > 0 ? `+${ore} Ore` : null,
      refinedOre > 0 ? `+${refinedOre} Ref` : null,
      `+${essence} Ess`,
      seals > 0 ? '+1 Seal' : null,
    ]
      .filter(Boolean)
      .join(' · ');

    setBattleLog(
      droppedGear
        ? `Drop: [T${droppedGear.tier}] ${droppedGear.name}${wood > 0 ? ` (+${wood}W/${stone}S)` : ore > 0 ? ` (+${ore} Ore)` : ''}`
        : lootSummary
    );

    if (trialStage) {
      sound.playUpgrade();
      onExitTrial();
      return;
    }

    if (isFinalWave) {
      const freshPlan = buildEncounterQueue(activeStage, false);
      setEncounterPlan(freshPlan);
      setWaveIdx(0);
      setHeroEffects([]);
      setHeroHp((hp) =>
        Math.min(statsRef.current.maxHp, hp + Math.round(statsRef.current.maxHp * 0.45))
      );
      spawnWave(activeStage, freshPlan[0]);
    } else {
      const nextIdx = waveIdx + 1;
      setWaveIdx(nextIdx);
      setHeroHp((hp) =>
        Math.min(statsRef.current.maxHp, hp + Math.round(statsRef.current.maxHp * 0.2))
      );
      spawnWave(activeStage, encounterPlan[nextIdx]);
    }
  }, [
    activeStage,
    activeWave.isChaosIntrusion,
    encounterPlan,
    isFinalWave,
    onExitTrial,
    onVictoryRewards,
    rollLootDrop,
    spawnWave,
    trialStage,
    waveIdx,
  ]);

  const computeHitAgainstUnit = (
    unit: BattleEnemyUnit,
    multiplier: number,
    flatBonus: number,
    element: SkillDef['element'] | undefined,
    isUltimate: boolean
  ) => {
    const s = statsRef.current;
    const weakened = heroEffectsRef.current.find((e) => e.id === 'weaken');
    const heroAtkMult = weakened ? 1 - (weakened.value ?? 20) / 100 : 1;

    const isCrit = Math.random() * 100 < s.critRate;
    const critMult = isCrit ? s.critDmg / 100 : 1;
    const elMult = element ? getElementMultiplier(element, unit.element) : 1;
    const isWeak = elMult > 1.05;

    const hasTether = unit.effects.some((e) => e.id === 'chaos_tether');
    const hasAegis = unit.effects.find((e) => e.id === 'aegis');
    const shatterTether = hasTether && (isUltimate || isWeak);

    let enemyDrMult = 1;
    if (hasAegis) enemyDrMult *= 1 - (hasAegis.value ?? 25) / 100;
    if (hasTether && !shatterTether) enemyDrMult *= 0.72;
    if (shatterTether) enemyDrMult *= 1.35;

    const variance = 0.94 + Math.random() * 0.12;
    const baseDmg = flatBonus + s.atk * heroAtkMult * multiplier;
    const dmg = Math.max(4, Math.round(baseDmg * critMult * elMult * enemyDrMult * variance));
    return { dmg, isCrit, isWeak, shatterTether };
  };

  const dealDamageToEnemies = useCallback(
    (
      multiplier: number,
      flatBonus = 0,
      color?: string,
      hits = 1,
      element?: SkillDef['element'],
      isSkill = false,
      isUltimate = false
    ) => {
      if (defeated || victoryLockRef.current) return;

      const currentAlive = enemiesRef.current.filter((e) => e.hp > 0);
      if (currentAlive.length === 0) return;

      const primary =
        currentAlive.find((e) => e.uid === focusedUidRef.current) ?? currentAlive[0];
      const vfxColor = color ?? HERO_CLASSES[state.heroClass].accentColor;
      const hitCount = Math.max(1, hits);

      // Compute damage distribution per hit with overkill bounce + cleave/AoE splash
      const unitDamageTotals = new Map<string, number>();
      const unitFlags = new Map<string, { isCrit: boolean; isWeak: boolean; shattered: boolean }>();
      const workingHp = new Map<string, number>(currentAlive.map((u) => [u.uid, u.hp]));

      const applySimHit = (
        target: BattleEnemyUnit,
        partMult: number,
        partFlat: number,
        delayMs: number,
        xOff: number,
        yOff: number
      ) => {
        const res = computeHitAgainstUnit(target, partMult, partFlat, element, isUltimate);
        const curHp = workingHp.get(target.uid) ?? 0;
        workingHp.set(target.uid, Math.max(0, curHp - res.dmg));
        unitDamageTotals.set(target.uid, (unitDamageTotals.get(target.uid) ?? 0) + res.dmg);
        const prevFlag = unitFlags.get(target.uid);
        unitFlags.set(target.uid, {
          isCrit: Boolean(prevFlag?.isCrit || res.isCrit),
          isWeak: Boolean(prevFlag?.isWeak || res.isWeak),
          shattered: Boolean(prevFlag?.shattered || res.shatterTether),
        });

        const spawn = () => {
          sound.playHit(res.isCrit);
          const prefix = res.isCrit ? 'CRIT ' : res.isWeak ? 'WEAK ' : '';
          const suffix = res.isCrit || res.isWeak ? '!' : '';
          addPopup(
            `${prefix}${formatCompact(res.dmg)}${suffix}`,
            'enemy',
            res.isCrit,
            false,
            res.isWeak,
            xOff,
            yOff,
            target.uid
          );
          if (res.shatterTether) {
            addPopup('TETHER SHATTERED!', 'enemy', true, false, false, 0, -14, target.uid);
          }
        };
        if (delayMs === 0) spawn();
        else window.setTimeout(spawn, delayMs);
      };

      const xStaggers = [-16, 16, -4, 12];

      if (isUltimate) {
        // Pure Light Ultimates strike ALL enemies on the field!
        currentAlive.forEach((unit, uIdx) => {
          const perMult = multiplier / hitCount;
          const perFlat = flatBonus / hitCount;
          for (let h = 0; h < hitCount; h++) {
            applySimHit(
              unit,
              perMult,
              perFlat,
              h * 110 + uIdx * 35,
              xStaggers[h % xStaggers.length],
              -h * 6
            );
          }
        });
      } else if (isSkill) {
        // Primary takes full multi-hit combo; if primary dies mid-combo, extra hits bounce to next alive foe!
        const perMult = multiplier / hitCount;
        const perFlat = flatBonus / hitCount;
        for (let h = 0; h < hitCount; h++) {
          const nextAlive =
            (workingHp.get(primary.uid) ?? 0) > 0
              ? primary
              : currentAlive.find((u) => (workingHp.get(u.uid) ?? 0) > 0) ?? primary;
          applySimHit(
            nextAlive,
            perMult,
            perFlat,
            h * 115,
            xStaggers[h % xStaggers.length],
            -h * 7
          );
        }
        // Cleave / Arcane shockwave splashes 45% to other alive foes so packs clear smoothly
        const others = currentAlive.filter((u) => u.uid !== primary.uid && (workingHp.get(u.uid) ?? 0) > 0);
        others.forEach((other, idx) => {
          applySimHit(other, multiplier * 0.45, flatBonus * 0.45, 90 + idx * 40, 0, -4);
        });
      } else {
        // Basic Strike hits focused enemy + cleaves/arcs 40% to 1 adjacent foe
        applySimHit(primary, multiplier, flatBonus, 0, 0, 0);
        const adjacent = currentAlive.find((u) => u.uid !== primary.uid);
        if (adjacent) {
          applySimHit(adjacent, multiplier * 0.4, 0, 75, 10, -4);
        }
      }

      const anyCrit = Array.from(unitFlags.values()).some((f) => f.isCrit);
      setHeroAction('attack');
      if (isSkill || isUltimate) {
        const vfxId = vfxCounter.current++;
        setHeroGlowColor(vfxColor);
        setIsUltimateCast(isUltimate);
        setActiveVfx({
          id: vfxId,
          color: vfxColor,
          element: element ?? 'Light',
          classType: state.heroClass,
          hits: hitCount,
          isUltimate,
          isCrit: anyCrit,
        });
        setArenaShake(isUltimate ? 'ult' : 'hit');

        window.setTimeout(() => {
          setHeroGlowColor(null);
          setIsUltimateCast(false);
        }, isUltimate ? 720 : 460);
        window.setTimeout(() => {
          setActiveVfx((cur) => (cur?.id === vfxId ? null : cur));
        }, isUltimate ? 660 : 480);
        window.setTimeout(() => {
          setArenaShake('none');
        }, isUltimate ? 420 : 250);
      } else if (anyCrit) {
        setArenaShake('hit');
        window.setTimeout(() => setArenaShake('none'), 220);
      }

      window.setTimeout(() => {
        setHeroAction('idle');
      }, isUltimate ? 440 : 240);

      // Thorns reflect from primary target if active
      const thorns = primary.effects.find((e) => e.id === 'thorns');
      const primaryTotal = unitDamageTotals.get(primary.uid) ?? 0;
      if (thorns && primaryTotal > 0) {
        const chip = Math.max(4, Math.round(primaryTotal * 0.08));
        setHeroHp((hp) => Math.max(1, hp - chip));
        addPopup(`-${chip} THORNS`, 'hero');
      }

      let allDeadAfter = false;
      const newlySlain: string[] = [];

      setEnemies((prev) => {
        const updated = prev.map((unit) => {
          const dealt = unitDamageTotals.get(unit.uid) ?? 0;
          if (dealt <= 0) return unit;

          const flag = unitFlags.get(unit.uid);
          const nextHp = Math.max(0, unit.hp - dealt);
          if (nextHp <= 0 && !countedDeadRef.current.has(unit.uid)) {
            countedDeadRef.current.add(unit.uid);
            newlySlain.push(unit.uid);
          }

          let nextEffects = unit.effects;
          if (flag?.shattered) {
            nextEffects = nextEffects.filter((e) => e.id !== 'chaos_tether');
          }

          let triggeredTether = unit.chaosTetherTriggered;
          if (
            nextHp > 0 &&
            !triggeredTether &&
            (unit.tier === 'boss' || unit.tier === 'continent_boss' || unit.tier === 'overlord') &&
            nextHp <= unit.maxHp * 0.55
          ) {
            triggeredTether = true;
            nextEffects = upsertEffect(nextEffects, {
              id: 'chaos_tether',
              name: 'Chaos Tether',
              kind: 'buff',
              turns: 3,
              value: 20,
              color: '#E879F9',
              desc: '+20% ATK & -28% DMG taken (Break with Light/Weak!)',
            });
            addPopup('CHAOS TETHER!', 'enemy', true, false, false, 0, -18, unit.uid);
          }

          return {
            ...unit,
            hp: nextHp,
            effects: nextEffects,
            chaosTetherTriggered: triggeredTether,
            isHit: true,
            slashColor: vfxColor,
          };
        });

        allDeadAfter = updated.every((u) => u.hp <= 0);
        return updated;
      });

      window.setTimeout(() => {
        setEnemies((prev) => prev.map((u) => ({ ...u, isHit: false, slashColor: null })));
      }, isUltimate ? 420 : 240);

      // Award kill counts for each newly fallen enemy in the pack
      window.setTimeout(() => {
        newlySlain.forEach(() => onKillCount());
        if (allDeadAfter) {
          handleWaveCleared();
        } else {
          // Shift focus if targeted enemy died
          setFocusedUid((cur) => {
            const curUnit = enemiesRef.current.find((u) => u.uid === cur);
            if (curUnit && curUnit.hp > 0) return cur;
            return enemiesRef.current.find((u) => u.hp > 0)?.uid ?? null;
          });
        }
      }, Math.min(260, 80 + (hitCount - 1) * 65));
    },
    [addPopup, defeated, handleWaveCleared, onKillCount, state.heroClass]
  );

  const applyEnemyTurnToHero = useCallback(
    (guardActive = false) => {
      if (defeated || victoryLockRef.current) return;
      const alive = enemiesRef.current.filter((e) => e.hp > 0);
      if (alive.length === 0) return;

      // Balanced multi-enemy action: 1 Lead Attacker uses its intent + at most 1 Flanker deals a light poke
      const sorted = [...alive].sort(
        (a, b) => ENEMY_TIER_CONFIG[b.tier].rank - ENEMY_TIER_CONFIG[a.tier].rank
      );
      const leader = sorted[0];
      const flanker = sorted.length >= 2 ? sorted[1] : null;
      const intent = leader.intent;

      const frenzy = leader.effects.find((e) => e.id === 'frenzy');
      const tether = leader.effects.find((e) => e.id === 'chaos_tether');
      const enemyAtkBuff = 1 + ((frenzy?.value ?? 0) + (tether?.value ?? 0)) / 100;

      const armorBreak = heroEffectsRef.current.find((e) => e.id === 'armor_break');
      const marked = heroEffectsRef.current.find((e) => e.id === 'marked');
      const effectiveDef =
        statsRef.current.def * (armorBreak ? 1 - (armorBreak.value ?? 25) / 100 : 1);
      const markedMult = marked ? 1 + (marked.value ?? 20) / 100 : 1;

      const actionMult =
        intent.kind === 'skill' && intent.skill
          ? intent.skill.atkMult
          : intent.kind === 'heavy'
          ? 1.32
          : 1.0;

      let leadSelfBuff: CombatEffect | null = null;
      if (intent.kind === 'skill' && intent.skill) {
        const sk = intent.skill;
        const callId = vfxCounter.current++;
        setEnemyCallout({
          id: callId,
          name: `${leader.name.split(',')[0]}: ${sk.name}`,
          color: sk.selfBuff?.color ?? sk.applyDebuff?.color ?? '#F43F5E',
        });
        window.setTimeout(() => {
          setEnemyCallout((cur) => (cur?.id === callId ? null : cur));
        }, 780);

        if (sk.selfBuff) {
          leadSelfBuff = {
            id: sk.selfBuff.id,
            name: sk.selfBuff.name,
            kind: 'buff',
            turns: sk.selfBuff.turns,
            value: sk.selfBuff.value,
            color: sk.selfBuff.color,
            desc: sk.selfBuff.desc,
          };
          addPopup(`${sk.selfBuff.name.toUpperCase()}!`, 'enemy', false, true, false, 0, -10, leader.uid);
        }

        if (sk.applyDebuff && !guardActive) {
          setHeroEffects((prev) =>
            upsertEffect(prev, {
              id: sk.applyDebuff!.id,
              name: sk.applyDebuff!.name,
              kind: 'debuff',
              turns: sk.applyDebuff!.turns,
              value: sk.applyDebuff!.value,
              color: sk.applyDebuff!.color,
              desc: sk.applyDebuff!.desc,
            })
          );
          addPopup(sk.applyDebuff.name.toUpperCase(), 'hero');
        }
      }

      const guardMult = guardActive ? 0.45 : 1;
      const mitigation = 85 / (85 + effectiveDef * 0.65);

      // Lead hit (scaled slightly if flanked so pack damage remains clearable)
      const packLeadFactor = flanker ? 0.86 : 1.0;
      const leadRaw =
        activeStage.enemyAtk * leader.atkMult * packLeadFactor * enemyAtkBuff * actionMult;
      const leadDmg = Math.max(
        3,
        Math.round(leadRaw * mitigation * markedMult * guardMult * (0.92 + Math.random() * 0.16))
      );

      // Optional single flanker chip hit
      let flankDmg = 0;
      if (flanker) {
        const flankRaw = activeStage.enemyAtk * flanker.atkMult * 0.55;
        flankDmg = Math.max(
          2,
          Math.round(flankRaw * mitigation * markedMult * guardMult * (0.9 + Math.random() * 0.2))
        );
      }

      // Tick Hero DoTs
      let dotTotal = 0;
      heroEffectsRef.current.forEach((eff) => {
        if (eff.id === 'poison' || eff.id === 'burn') {
          dotTotal += Math.max(3, Math.round((statsRef.current.maxHp * (eff.value ?? 5)) / 100));
        }
      });

      const totalIncoming = leadDmg + flankDmg + dotTotal;
      setHeroHp((prev) => {
        const next = prev - totalIncoming;
        if (next <= 0) {
          setDefeated(true);
          setBattleLog('Fallen · Revive to retry');
          return 0;
        }
        return next;
      });

      setHeroAction('hit');
      window.setTimeout(() => setHeroAction('idle'), 180);
      addPopup(guardActive ? `-${formatCompact(leadDmg)} GUARD` : `-${formatCompact(leadDmg)}`, 'hero');
      if (flankDmg > 0) {
        window.setTimeout(() => {
          addPopup(`-${formatCompact(flankDmg)}`, 'hero', false, false, false, 18, -8);
        }, 120);
      }
      if (dotTotal > 0) {
        addPopup(`-${formatCompact(dotTotal)} DOT`, 'hero', false, false, false, -14, 10);
      }

      // Apply leader buff, Regen ticks, and refresh enemy intents
      setHeroEffects((prev) => tickEffectsList(prev));
      setEnemies((prev) =>
        prev.map((unit) => {
          if (unit.hp <= 0) return unit;
          let nextEff = unit.uid === leader.uid && leadSelfBuff ? upsertEffect(unit.effects, leadSelfBuff) : unit.effects;
          let nextHp = unit.hp;
          const regenBuff = nextEff.find((e) => e.id === 'regen');
          if (regenBuff) {
            const healAmt = Math.max(5, Math.round((unit.maxHp * (regenBuff.value ?? 5)) / 100));
            nextHp = Math.min(unit.maxHp, nextHp + healAmt);
            addPopup(`+${formatCompact(healAmt)}`, 'enemy', false, true, false, 0, -10, unit.uid);
          }
          return {
            ...unit,
            hp: nextHp,
            effects: tickEffectsList(nextEff),
            intent: pickNextIntentForUnit(unit.tier, unit.element),
          };
        })
      );
    },
    [activeStage.enemyAtk, addPopup, defeated]
  );

  const advanceTurnAfterHeroAction = useCallback(
    (guardUsed = false, justCastSkillId?: string) => {
      if (state.combatMode !== 'turn_based') return;
      setTurnPhase('enemy');
      setCooldowns((prev) => {
        const next: Record<string, number> = {};
        Object.keys(prev).forEach((k) => {
          if (k === justCastSkillId) {
            next[k] = prev[k];
          } else if (prev[k] > 1) {
            next[k] = prev[k] - 1;
          }
        });
        return next;
      });

      window.setTimeout(() => {
        const stillAlive = enemiesRef.current.some((e) => e.hp > 0);
        if (!stillAlive || victoryLockRef.current) {
          setTurnPhase('hero');
          setGuarding(false);
          return;
        }
        applyEnemyTurnToHero(guardUsed);
        setGuarding(false);
        setTurnPhase('hero');
      }, 420);
    },
    [applyEnemyTurnToHero, state.combatMode]
  );

  const chargeGain = useCallback((base: number) => {
    const slowed = heroEffectsRef.current.find((e) => e.id === 'light_lock');
    const slowMult = slowed ? 1 - (slowed.value ?? 35) / 100 : 1;
    return Math.max(
      2,
      Math.round(base * (1 + (statsRef.current.lightGainBonus ?? 0) / 100) * slowMult)
    );
  }, []);

  const handleBasicStrike = useCallback(() => {
    if (defeated || (state.combatMode === 'turn_based' && turnPhase !== 'hero')) return;
    dealDamageToEnemies(0.55, 0, HERO_CLASSES[state.heroClass].accentColor, 1);
    const gain = chargeGain(12);
    setLightCharge((c) => Math.min(100, c + gain));
    setBattleLog(`Strike (+${gain}% Light)`);
    advanceTurnAfterHeroAction(false);
  }, [
    advanceTurnAfterHeroAction,
    chargeGain,
    dealDamageToEnemies,
    defeated,
    state.combatMode,
    state.heroClass,
    turnPhase,
  ]);

  const handleGuard = useCallback(() => {
    if (defeated || state.combatMode !== 'turn_based' || turnPhase !== 'hero') return;
    sound.playClick();
    setGuarding(true);
    let cleansedMsg = '';
    if (heroEffectsRef.current.length > 0) {
      const removed = heroEffectsRef.current[0];
      setHeroEffects((prev) => prev.slice(1));
      cleansedMsg = ` · Cleansed ${removed.name}`;
    }
    const gain = chargeGain(20);
    setLightCharge((c) => Math.min(100, c + gain));
    addPopup(`GUARD +${gain}% ✦`, 'hero', false, true);
    setBattleLog(`Guard (-55% DMG · +${gain}% Light${cleansedMsg})`);
    advanceTurnAfterHeroAction(true);
  }, [addPopup, advanceTurnAfterHeroAction, chargeGain, defeated, state.combatMode, turnPhase]);

  const castSkill = useCallback(
    (skill: SkillDef) => {
      if (defeated || victoryLockRef.current) return;
      if (state.combatMode === 'turn_based' && turnPhase !== 'hero') return;

      if (skill.isUltimate) {
        if (lightCharge < 100) return;
      } else if ((cooldowns[skill.id] ?? 0) > 0) {
        return;
      }

      const lv = state.skillLevels[skill.id] ?? 1;
      const rarity = state.skillRarities?.[skill.id] ?? 'common';
      const stars = state.skillStars?.[skill.id] ?? 0;
      const scaled = getSkillScaling(skill, lv, rarity, stars);
      sound.playSkill(skill.isUltimate ? 'light' : skill.classType);

      const calloutId = vfxCounter.current++;
      if (skill.isUltimate) {
        setUltCutIn({ id: calloutId, skill });
        window.setTimeout(() => {
          setUltCutIn((cur) => (cur?.id === calloutId ? null : cur));
        }, 880);
      } else {
        setSkillCallout({ id: calloutId, skill });
        window.setTimeout(() => {
          setSkillCallout((cur) => (cur?.id === calloutId ? null : cur));
        }, 780);
      }

      if (scaled.healPercent) {
        const healAmt = Math.round((statsRef.current.maxHp * scaled.healPercent) / 100);
        setHeroHp((hp) => Math.min(statsRef.current.maxHp, hp + healAmt));
        if (heroEffectsRef.current.some((e) => e.id === 'poison' || e.id === 'burn')) {
          setHeroEffects((prev) => prev.filter((e) => e.id !== 'poison' && e.id !== 'burn'));
          addPopup(`+${formatCompact(healAmt)} CLEANSE`, 'hero', false, true);
        } else {
          addPopup(`+${formatCompact(healAmt)}`, 'hero', false, true);
        }
      }

      dealDamageToEnemies(
        scaled.atkPercent / 100,
        scaled.flatAtk,
        skill.color,
        skill.hits,
        skill.element,
        true,
        skill.isUltimate
      );

      if (skill.isUltimate) {
        setLightCharge(0);
      } else {
        const cdVal =
          state.combatMode === 'turn_based'
            ? skill.cooldownTurns
            : skill.cooldownTurns * 3;
        setCooldowns((prev) => ({ ...prev, [skill.id]: cdVal }));
        setLightCharge((c) => Math.min(100, c + chargeGain(15)));
      }

      setBattleLog(skill.name);
      advanceTurnAfterHeroAction(false, skill.isUltimate ? undefined : skill.id);
    },
    [
      addPopup,
      advanceTurnAfterHeroAction,
      chargeGain,
      cooldowns,
      dealDamageToEnemies,
      defeated,
      lightCharge,
      state.combatMode,
      state.skillLevels,
      state.skillRarities,
      state.skillStars,
      turnPhase,
    ]
  );

  const triggerDash = useCallback(() => {
    if (defeated || state.combatMode !== 'action' || dashCd > 0) return;
    sound.playClick();
    setDashCd(1.8);
    setInvulnUntil(Date.now() + 450);
    if (heroEffectsRef.current.length > 0) {
      setHeroEffects((prev) => prev.slice(1));
    }
    const cur = heroPosRef.current;
    const focus =
      enemiesRef.current.find((e) => e.uid === focusedUidRef.current && e.hp > 0) ??
      enemiesRef.current.find((e) => e.hp > 0);
    const tx = telegraph ? telegraph.x : focus?.pos.x ?? 76;
    const ty = telegraph ? telegraph.y : focus?.pos.y ?? 54;
    const dx = cur.x - tx;
    const dy = cur.y - ty;
    const len = Math.max(0.01, Math.hypot(dx, dy));
    setHeroPos({
      x: Math.max(10, Math.min(90, cur.x + (dx / len) * 20)),
      y: Math.max(22, Math.min(82, cur.y + (dy / len) * 20)),
    });
    addPopup('DASH', 'hero', false, true);
  }, [addPopup, dashCd, defeated, state.combatMode, telegraph]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
      keysPressedRef.current.add(e.key.toLowerCase());
      if (e.key === ' ' && state.combatMode === 'action') {
        e.preventDefault();
        triggerDash();
        return;
      }
      if (e.key === '1' || e.key === '2' || e.key === '3') {
        const sk = activeLoadout.elemSkills[Number(e.key) - 1];
        if (sk) castSkill(sk);
      } else if (e.key === '4') {
        castSkill(activeLoadout.ult);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [activeLoadout, castSkill, state.combatMode, triggerDash]);

  useEffect(() => {
    if (state.combatMode !== 'turn_based' || !state.autoBattle || defeated || turnPhase !== 'hero') {
      return;
    }
    const timer = window.setTimeout(() => {
      if (lightCharge >= 100) {
        castSkill(activeLoadout.ult);
        return;
      }
      const ready = activeLoadout.elemSkills.find((s) => (cooldowns[s.id] ?? 0) <= 0);
      if (ready) {
        castSkill(ready);
      } else {
        handleBasicStrike();
      }
    }, 640);
    return () => window.clearTimeout(timer);
  }, [
    activeLoadout,
    castSkill,
    cooldowns,
    defeated,
    handleBasicStrike,
    lightCharge,
    state.autoBattle,
    state.combatMode,
    turnPhase,
  ]);

  useEffect(() => {
    if (state.combatMode !== 'action' || defeated) return;

    let atkTimer = 0;
    let enemyActionTimer = 0;
    let meleeTimer = 0;
    let activeTele: DangerTelegraph | null = null;
    let lastTime = performance.now();

    const interval = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.12, (now - lastTime) / 1000);
      lastTime = now;

      setDashCd((d) => (d > 0 ? Math.max(0, Number((d - dt).toFixed(2))) : 0));
      setCooldowns((prev) => {
        const next: Record<string, number> = {};
        let changed = false;
        Object.keys(prev).forEach((k) => {
          if (prev[k] > 0) {
            next[k] = Math.max(0, Number((prev[k] - dt).toFixed(2)));
            changed = true;
          }
        });
        return changed ? next : prev;
      });

      let vx = 0;
      let vy = 0;
      const keys = keysPressedRef.current;
      if (keys.has('w') || keys.has('arrowup')) vy -= 1;
      if (keys.has('s') || keys.has('arrowdown')) vy += 1;
      if (keys.has('a') || keys.has('arrowleft')) vx -= 1;
      if (keys.has('d') || keys.has('arrowright')) vx += 1;

      if (vx !== 0 || vy !== 0) {
        const len = Math.hypot(vx, vy);
        setHeroPos((p) => ({
          x: Math.max(10, Math.min(90, p.x + (vx / len) * 34 * dt)),
          y: Math.max(22, Math.min(82, p.y + (vy / len) * 34 * dt)),
        }));
      } else if (state.autoBattle && activeTele) {
        const hp = heroPosRef.current;
        const distToTele = Math.hypot(hp.x - activeTele.x, hp.y - activeTele.y);
        if (distToTele < activeTele.radius + 3) {
          const dx = hp.x - activeTele.x;
          const dy = hp.y - activeTele.y;
          const len = Math.max(0.01, Math.hypot(dx, dy));
          setHeroPos((p) => ({
            x: Math.max(10, Math.min(90, p.x + (dx / len) * 14 * dt)),
            y: Math.max(22, Math.min(82, p.y + (dy / len) * 14 * dt)),
          }));
        }
      }

      const hpNow = heroPosRef.current;
      const currentAlive = enemiesRef.current.filter((e) => e.hp > 0);
      if (currentAlive.length > 0 && !victoryLockRef.current) {
        // Gentle spread chase so multi-enemy packs stay staggered and legible
        let minDist = 999;
        const midIdx = (currentAlive.length - 1) / 2;
        setEnemies((prev) =>
          prev.map((unit) => {
            if (unit.hp <= 0) return unit;
            const aliveIdx = currentAlive.findIndex((a) => a.uid === unit.uid);
            const targetY = Math.max(26, Math.min(78, hpNow.y + (aliveIdx - midIdx) * 11));
            const targetX = hpNow.x + (unit.isBossUnit ? 18 : 14 + (aliveIdx % 2) * 8);
            const dx = targetX - unit.pos.x;
            const dy = targetY - unit.pos.y;
            const d = Math.hypot(dx, dy);
            const dHero = Math.hypot(hpNow.x - unit.pos.x, hpNow.y - unit.pos.y);
            if (dHero < minDist) minDist = dHero;
            if (d < 4) return unit;
            const spd = unit.isBossUnit ? 14 : 11;
            return {
              ...unit,
              pos: {
                x: Math.max(16, Math.min(88, unit.pos.x + (dx / d) * spd * dt)),
                y: Math.max(24, Math.min(80, unit.pos.y + (dy / d) * spd * dt)),
              },
            };
          })
        );

        if (minDist <= 23) {
          meleeTimer += dt;
          if (meleeTimer >= 2.35) {
            meleeTimer = 0;
            if (Date.now() >= invulnRef.current) {
              applyEnemyTurnToHero(false);
            }
          }
        }
      }

      const atkInterval = Math.max(0.55, 1.35 - statsRef.current.spd * 0.0022);
      atkTimer += dt;
      if (atkTimer >= atkInterval && currentAlive.length > 0 && !victoryLockRef.current) {
        atkTimer = 0;
        if (state.autoBattle) {
          if (lightCharge >= 100) {
            castSkill(activeLoadout.ult);
          } else {
            const ready = activeLoadout.elemSkills.find((s) => (cooldowns[s.id] ?? 0) <= 0);
            if (ready) castSkill(ready);
            else {
              dealDamageToEnemies(0.55, 0, HERO_CLASSES[state.heroClass].accentColor, 1);
              setLightCharge((c) => Math.min(100, c + chargeGain(10)));
            }
          }
        } else {
          dealDamageToEnemies(0.55, 0, HERO_CLASSES[state.heroClass].accentColor, 1);
          setLightCharge((c) => Math.min(100, c + chargeGain(10)));
        }
      }

      const hasBossInWave = currentAlive.some((e) => e.tier !== 'regular');
      if (!activeTele && currentAlive.length > 0) {
        enemyActionTimer += dt;
        if (enemyActionTimer >= 2.0) {
          enemyActionTimer = 0;
          activeTele = {
            x: hpNow.x,
            y: hpNow.y,
            radius: hasBossInWave ? 17 : 13,
            progress: 0,
          };
          setTelegraph({ ...activeTele });
        }
      } else if (activeTele) {
        activeTele = { ...activeTele, progress: activeTele.progress + dt / 1.1 };
        if (activeTele.progress >= 1) {
          const d = Math.hypot(heroPosRef.current.x - activeTele.x, heroPosRef.current.y - activeTele.y);
          const isDodged = Date.now() < invulnRef.current || d > activeTele.radius;
          if (isDodged) {
            addPopup('DODGE!', 'hero', false, true);
          } else {
            applyEnemyTurnToHero(false);
          }
          activeTele = null;
          setTelegraph(null);
        } else {
          setTelegraph({ ...activeTele });
        }
      }
    }, 60);

    return () => window.clearInterval(interval);
  }, [
    activeLoadout,
    addPopup,
    applyEnemyTurnToHero,
    castSkill,
    chargeGain,
    cooldowns,
    dealDamageToEnemies,
    defeated,
    lightCharge,
    state.autoBattle,
    state.combatMode,
    state.heroClass,
  ]);

  const handleArenaFloorClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (state.combatMode !== 'action' || defeated || !arenaRef.current) return;
    const rect = arenaRef.current.getBoundingClientRect();
    const xPct = Math.max(10, Math.min(90, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(22, Math.min(82, ((e.clientY - rect.top) / rect.height) * 100));
    setHeroPos({ x: xPct, y: yPct });
  };

  const handleRevive = () => {
    const plan = buildEncounterQueue(activeStage, Boolean(trialStage));
    setEncounterPlan(plan);
    setWaveIdx(0);
    setHeroHp(stats.maxHp);
    setDefeated(false);
    setGuarding(false);
    setHeroEffects([]);
    spawnWave(activeStage, plan[0]);
    setBattleLog('Restored');
  };

  const heroHpPct = Math.max(0, Math.min(100, (heroHp / stats.maxHp) * 100));
  const activeFamiliar =
    state.familiarUnlocked && state.activeFamiliarId
      ? FAMILIARS.find((f) => f.id === state.activeFamiliarId) ?? null
      : null;
  const isTurnReady = state.combatMode === 'turn_based' && turnPhase === 'hero' && !defeated;

  const leadIntent = leadAttacker?.intent ?? { kind: 'strike' as const };
  const intentText =
    leadIntent.kind === 'skill' && leadIntent.skill
      ? `${leadIntent.skill.name}${
          leadIntent.skill.applyDebuff
            ? ` (${leadIntent.skill.applyDebuff.name})`
            : leadIntent.skill.selfBuff
            ? ` (${leadIntent.skill.selfBuff.name})`
            : ''
        }`
      : leadIntent.kind === 'heavy'
      ? 'Heavy Strike'
      : 'Strike';

  const topHeaderTier = leadAttacker?.tier ?? 'regular';
  const showGeneralBadge = enemies.some((e) => e.isGeneralBoss);

  // Split alive enemies into staggered Turn-Based rows:
  // Max 2 Front Line (Boss / Mini-Boss / Siege / Beast priority) & Max 3 Back Line
  const sortedAliveEnemies = useMemo(
    () => [...aliveEnemies].sort((a, b) => getUnitFrontPriority(b) - getUnitFrontPriority(a)),
    [aliveEnemies]
  );
  const frontLimit =
    sortedAliveEnemies.length <= 2
      ? sortedAliveEnemies.length
      : sortedAliveEnemies.length === 3
      ? 1
      : 2;
  const frontRowEnemies = sortedAliveEnemies.slice(0, frontLimit);
  const backRowEnemies = sortedAliveEnemies.slice(frontLimit, frontLimit + 3);

  const storyChapters = useMemo(() => {
    const groups: Array<{
      chapterTitle: string;
      actLabel: string;
      name: string;
      stages: StageDef[];
    }> = [];
    STAGES.forEach((st) => {
      const title = st.chapterTitle ?? st.code;
      const existing = groups.find((g) => g.chapterTitle === title);
      if (existing) {
        existing.stages.push(st);
      } else {
        groups.push({
          chapterTitle: title,
          actLabel: st.actLabel ?? 'Act 1 · Pelagos',
          name: st.name,
          stages: [st],
        });
      }
    });
    return groups;
  }, []);

  const renderTurnUnitCard = (unit: BattleEnemyUnit) => {
    const isFocused = focusedEnemy?.uid === unit.uid;
    const hpPct = Math.max(0, Math.min(100, (unit.hp / unit.maxHp) * 100));
    const count = aliveEnemies.length;
    const spriteSize =
      count === 1
        ? unit.isBossUnit
          ? 122
          : 102
        : count <= 3
        ? unit.isBossUnit
          ? 80
          : 64
        : count === 4
        ? unit.isBossUnit
          ? 68
          : 54
        : unit.isBossUnit
        ? 64
        : 48;

    return (
      <button
        key={unit.uid}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setFocusedUid(unit.uid);
        }}
        className={`relative flex flex-col items-center group focus-visible:outline-none transition-transform ${
          isFocused ? 'scale-[1.04]' : 'opacity-90 hover:opacity-100'
        }`}
        title={`Target ${unit.name} (${unit.element})`}
      >
        {/* Per-unit Damage Popups */}
        <div className="absolute -top-8 left-1/2 -translate-x-1/2 pointer-events-none z-30 flex flex-col items-center">
          {popups
            .filter((p) => p.side === 'enemy' && p.targetUid === unit.uid)
            .map((p) => (
              <div
                key={p.id}
                style={{ transform: `translate(${p.xOffset}px, ${p.yOffset}px)` }}
              >
                <span
                  className={`animate-damage-pop pixel-dmg-text block font-extrabold whitespace-nowrap ${
                    p.isCrit
                      ? 'text-amber-300 text-base sm:text-lg'
                      : p.isWeak
                      ? 'text-cyan-300 text-xs sm:text-sm'
                      : 'text-white text-xs sm:text-sm'
                  }`}
                >
                  {p.text}
                </span>
              </div>
            ))}
        </div>

        {/* Slash VFX on hit */}
        {unit.slashColor && !activeVfx && (
          <svg
            width={Math.round(spriteSize * 0.8)}
            height={Math.round(spriteSize * 0.8)}
            viewBox="0 0 16 16"
            shapeRendering="crispEdges"
            className="pixelated absolute inset-0 m-auto pointer-events-none z-20 animate-slash"
            style={{ filter: `drop-shadow(0 0 8px ${unit.slashColor})` }}
          >
            <rect x="11" y="2" width="3" height="3" fill={unit.slashColor} />
            <rect x="8" y="5" width="4" height="3" fill="#FFFFFF" />
            <rect x="5" y="8" width="4" height="3" fill={unit.slashColor} />
            <rect x="2" y="11" width="4" height="3" fill={unit.slashColor} />
          </svg>
        )}

        {/* Focus Reticle */}
        {isFocused && aliveEnemies.length > 1 && (
          <span
            aria-hidden="true"
            className="absolute -top-2 right-0 z-20 text-amber-300 drop-shadow"
          >
            <Crosshair className="w-3.5 h-3.5" />
          </span>
        )}

        <MonsterSprite
          biome={activeStage.biome}
          isBoss={unit.isBossUnit || unit.tier !== 'regular'}
          tier={unit.tier}
          archetype={unit.archetype}
          element={unit.element}
          isHit={unit.isHit}
          hitColor={unit.slashColor}
          size={spriteSize}
        />

        <div className={count >= 4 ? 'w-20 sm:w-24 mt-0.5' : count >= 2 ? 'w-24 sm:w-28 mt-0.5' : 'w-40 mt-1'}>
          <div className="flex justify-between items-center text-[9px] sm:text-[10px] font-bold text-slate-100 font-mono-num gap-1 drop-shadow">
            <span className="truncate">{unit.name.split(',')[0]}</span>
            <span>{formatCompact(unit.hp)}</span>
          </div>
          <div
            className={`h-2 rounded-xs bg-[#0B0E14] border p-[1px] overflow-hidden ${
              isFocused ? 'border-amber-400' : 'border-slate-700'
            }`}
          >
            <div
              className={`h-full transition-all duration-200 ${
                unit.tier === 'overlord'
                  ? 'bg-fuchsia-500'
                  : unit.tier === 'boss' || unit.tier === 'continent_boss'
                  ? 'bg-orange-500'
                  : unit.tier === 'miniboss'
                  ? 'bg-amber-400'
                  : unit.tier === 'elite'
                  ? 'bg-emerald-400'
                  : 'bg-rose-500'
              }`}
              style={{ width: `${hpPct}%` }}
            />
          </div>
          {unit.effects.length > 0 && (
            <div className="mt-0.5 flex flex-wrap justify-end gap-0.5">
              {unit.effects.map((ef) => (
                <span
                  key={ef.id}
                  title={ef.desc}
                  className="px-1 py-0.5 rounded bg-[#0B0E14]/90 border text-[8px] font-bold font-mono-num"
                  style={{ borderColor: ef.color, color: ef.color }}
                >
                  {ef.name} {ef.turns}T
                </span>
              ))}
            </div>
          )}
        </div>
      </button>
    );
  };

  return (
    <div className="flex flex-col bg-[#1B202C] rounded-2xl border-2 border-[#0B0E14] pixel-panel overflow-hidden">
      {/* Header Bar with Continent & Location + Combat Mode Switch */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[#10141C] border-b border-slate-800 text-white flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          {trialStage ? (
            <button
              type="button"
              onClick={onExitTrial}
              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold whitespace-nowrap"
            >
              Exit
            </button>
          ) : (
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={state.currentStage <= 1}
                onClick={() => onSelectStage(state.currentStage - 1)}
                className="w-7 h-7 rounded-lg bg-[#1D2330] border border-slate-700 hover:border-slate-500 disabled:opacity-35 flex items-center justify-center"
                aria-label="Previous stage"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={state.currentStage >= state.highestStage}
                onClick={() => onSelectStage(state.currentStage + 1)}
                className="w-7 h-7 rounded-lg bg-[#1D2330] border border-slate-700 hover:border-slate-500 disabled:opacity-35 flex items-center justify-center"
                aria-label="Next stage"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="relative min-w-0">
            {trialStage ? (
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-bold truncate font-pixel text-white">
                  {trialStage.code} - {trialStage.name}
                </div>
                <div className="text-[10px] text-slate-400 font-mono-num truncate">
                  {trialStage.chapterTitle ?? sceneInfo.locationLabel} · {trialStage.bossName} · {activeWave.eventTag}
                </div>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setStagePickerOpen((prev) => !prev)}
                  className="text-left group flex items-center gap-1.5 min-w-0 focus-visible:outline-none"
                  title="Select chapter or level"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 text-xs sm:text-sm font-bold truncate font-pixel text-white group-hover:text-amber-200 transition-colors">
                      <span className="truncate">
                        {activeStage.code} - {activeStage.name}
                      </span>
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono-num truncate">
                      {activeStage.chapterTitle ?? sceneInfo.locationLabel} · Wave {waveIdx + 1}/{totalWaves} ·{' '}
                      {activeWave.eventTag}
                    </div>
                  </div>
                </button>

                {stagePickerOpen && (
                  <div className="absolute left-0 top-full mt-2 z-40 w-[300px] sm:w-[360px] max-h-[340px] overflow-y-auto rounded-xl bg-[#111622] border-2 border-slate-700 shadow-2xl p-2.5 space-y-2.5">
                    {storyChapters.map((ch) => {
                      const isCurrentChapter = ch.stages.some((s) => s.id === activeStage.id);
                      const firstUnlocked = ch.stages.some((s) => s.id <= state.highestStage);
                      return (
                        <div
                          key={ch.chapterTitle}
                          className={`rounded-lg p-2 border ${
                            isCurrentChapter
                              ? 'bg-[#1D2537] border-amber-400/60'
                              : 'bg-[#171C28] border-slate-800'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span className="text-[10px] font-bold text-amber-200 font-pixel">
                              {ch.chapterTitle}
                            </span>
                            <span className="text-[10px] text-slate-400 truncate">
                              {ch.name}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {ch.stages.map((st) => {
                              const unlocked = st.id <= state.highestStage;
                              const isCurrent = st.id === activeStage.id;
                              return (
                                <button
                                  key={st.id}
                                  type="button"
                                  disabled={!unlocked}
                                  onClick={() => {
                                    onSelectStage(st.id);
                                    setStagePickerOpen(false);
                                  }}
                                  className={`px-2 py-1 rounded text-[10px] font-mono-num font-bold transition-colors ${
                                    isCurrent
                                      ? 'bg-amber-400 text-[#0B0E14]'
                                      : unlocked
                                      ? 'bg-[#252D40] text-slate-100 hover:bg-sky-600'
                                      : 'bg-[#0F131C] text-slate-600 cursor-not-allowed'
                                  }`}
                                >
                                  {st.code}
                                  {!firstUnlocked && st.levelInChapter === 1 ? ' 🔒' : ''}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Mode Toggle + Auto */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center p-0.5 rounded-lg bg-[#1B202C] border border-slate-700">
            <button
              type="button"
              onClick={() => onSetCombatMode('turn_based')}
              className={`px-2 py-1 rounded-md text-[10px] font-extrabold whitespace-nowrap transition-colors ${
                state.combatMode === 'turn_based'
                  ? 'bg-sky-500 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Turn-Based
            </button>
            <button
              type="button"
              onClick={() => onSetCombatMode('action')}
              className={`px-2 py-1 rounded-md text-[10px] font-extrabold whitespace-nowrap transition-colors ${
                state.combatMode === 'action'
                  ? 'bg-amber-400 text-[#0B0E14]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Action
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleAuto}
            className={`pixel-btn flex items-center gap-1 px-2.5 py-1.5 rounded-lg border-2 border-[#0B0E14] text-[11px] font-extrabold whitespace-nowrap ${
              state.autoBattle
                ? 'bg-[#B9D86A] text-[#0B0E14]'
                : 'bg-[#252B3B] text-white hover:bg-[#2F374B]'
            }`}
          >
            {state.autoBattle ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>AUTO</span>
          </button>
        </div>
      </div>

      {/* Combat Canvas with Pixel Continent & Location Scenery */}
      <div
        ref={arenaRef}
        onClick={handleArenaFloorClick}
        className={`relative h-[305px] sm:h-[330px] bg-[#0B0E14] p-3.5 sm:p-4 flex flex-col justify-between overflow-hidden ${
          state.combatMode === 'action' ? 'cursor-crosshair' : ''
        } ${
          arenaShake === 'ult'
            ? 'animate-arena-mega-shake'
            : arenaShake === 'hit'
            ? 'animate-arena-shake'
            : ''
        }`}
      >
        <PixelBattleScenery
          theme={sceneInfo.theme}
          chaosRiftOverlay={sceneInfo.chaosRiftOverlay}
        />

        {/* Spotlight Dim during Ultimate Cut-In */}
        {ultCutIn && (
          <div className="absolute inset-0 bg-[#050811]/60 pointer-events-none z-25 transition-opacity" />
        )}

        <div className="relative z-20 flex items-center justify-between gap-2 pointer-events-none flex-wrap">
          <div className="text-[11px] font-mono-num font-bold text-slate-100 drop-shadow">
            {state.combatMode === 'turn_based'
              ? turnPhase === 'hero'
                ? `Your Turn · ${aliveEnemies.length} Foe${aliveEnemies.length === 1 ? '' : 's'}`
                : 'Enemy Turn'
              : `Move: WASD/Tap · Space: Dash · ${aliveEnemies.length} Left`}
          </div>
          <div className="flex items-center gap-1.5">
            <EnemyTierTag tier={topHeaderTier} />
            {showGeneralBadge && (
              <span className="px-1.5 py-0.5 rounded bg-rose-950/90 border border-rose-500/60 text-rose-200 text-[9px] font-extrabold font-pixel">
                GENERAL
              </span>
            )}
          </div>
          {state.combatMode === 'turn_based' && (
            <div className="text-[10px] font-bold font-mono-num text-amber-200 truncate max-w-[185px] drop-shadow">
              Intent: {intentText}
              {aliveEnemies.length >= 2 ? ' (+Flank)' : ''}
            </div>
          )}
        </div>

        {/* Enemy Skill Callout */}
        {enemyCallout && !ultCutIn && (
          <div
            key={enemyCallout.id}
            className="absolute top-12 right-4 z-30 pointer-events-none"
          >
            <div
              className="animate-skill-callout px-2.5 py-1 rounded-lg bg-[#0B0E14]/90 border text-[11px] font-extrabold uppercase tracking-wide whitespace-nowrap shadow-lg"
              style={{ borderColor: enemyCallout.color, color: enemyCallout.color }}
            >
              ⚡ {enemyCallout.name}
            </div>
          </div>
        )}

        {/* Standard Skill Callout Pop-up */}
        {skillCallout && !ultCutIn && (
          <div
            key={skillCallout.id}
            className="absolute top-10 left-1/2 -translate-x-1/2 z-30 pointer-events-none"
          >
            <div
              className="animate-skill-callout px-3 py-1.5 rounded-xl bg-[#0B0E14]/90 border-2 flex items-center gap-2 shadow-xl whitespace-nowrap"
              style={{
                borderColor: skillCallout.skill.color,
                boxShadow: `0 0 16px ${skillCallout.skill.color}88`,
              }}
            >
              <SkillEmblem
                skill={skillCallout.skill}
                size={22}
                rarity={state.skillRarities?.[skillCallout.skill.id] ?? 'common'}
                stars={state.skillStars?.[skillCallout.skill.id] ?? 0}
              />
              <span
                className="pixel-dmg-text text-xs sm:text-sm font-extrabold uppercase tracking-wide"
                style={{ color: skillCallout.skill.color }}
              >
                {skillCallout.skill.name}
              </span>
            </div>
          </div>
        )}

        {/* SAO-Style Ultimate Cut-In Banner */}
        {ultCutIn && (
          <div
            key={ultCutIn.id}
            className="absolute inset-x-0 top-1/2 -translate-y-1/2 z-35 pointer-events-none px-2"
          >
            <div
              className="animate-ult-cutin relative overflow-hidden rounded-xl border-y-4 border-x-2 py-2 px-4 flex items-center justify-between gap-3 bg-[#080C17]/95"
              style={{
                borderColor: ultCutIn.skill.color,
                boxShadow: `0 0 28px ${ultCutIn.skill.color}`,
              }}
            >
              <div
                className="absolute inset-0 opacity-25 animate-speed-lines"
                style={{
                  backgroundImage: `repeating-linear-gradient(90deg, transparent 0px, transparent 18px, ${ultCutIn.skill.color} 18px, ${ultCutIn.skill.color} 22px)`,
                }}
              />
              <div className="relative z-10 flex items-center gap-3 min-w-0">
                <div className="shrink-0 -my-3">
                  <HeroSprite
                    heroClass={state.heroClass}
                    outfitId={state.outfitId}
                    equipped={state.equipped}
                    action="attack"
                    skillGlowColor={ultCutIn.skill.color}
                    isUltimateCast
                    size={68}
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-[9px] sm:text-[10px] font-pixel font-extrabold text-amber-200 tracking-widest uppercase">
                    ✦ Light Ultimate ✦
                  </div>
                  <div className="pixel-dmg-text text-base sm:text-xl font-extrabold text-white truncate">
                    {ultCutIn.skill.name.toUpperCase()}
                  </div>
                </div>
              </div>
              <div className="relative z-10 shrink-0">
                <SkillEmblem
                  skill={ultCutIn.skill}
                  size={42}
                  rarity={state.skillRarities?.[ultCutIn.skill.id] ?? 'common'}
                  stars={state.skillStars?.[ultCutIn.skill.id] ?? 0}
                />
              </div>
            </div>
          </div>
        )}

        {/* OA Skill VFX Overlay */}
        {activeVfx && (
          <SkillBattleVfx
            vfx={activeVfx}
            heroAnchor={state.combatMode === 'action' ? heroPos : { x: 22, y: 58 }}
            enemyAnchor={
              state.combatMode === 'action'
                ? focusedEnemy?.pos ?? { x: 76, y: 52 }
                : { x: 74, y: 52 }
            }
          />
        )}

        {/* Fighters Stage */}
        {state.combatMode === 'action' ? (
          <div className="relative flex-1 w-full z-10">
            {telegraph && (
              <div
                className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-rose-500 bg-rose-500/20 pointer-events-none flex items-center justify-center"
                style={{
                  left: `${telegraph.x}%`,
                  top: `${telegraph.y}%`,
                  width: `${telegraph.radius * 2}%`,
                  aspectRatio: '1 / 1',
                }}
              >
                <div
                  className="rounded-full bg-rose-500/35"
                  style={{
                    width: `${Math.min(100, telegraph.progress * 100)}%`,
                    height: `${Math.min(100, telegraph.progress * 100)}%`,
                  }}
                />
              </div>
            )}

            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-75 pointer-events-none flex flex-col items-center"
              style={{ left: `${heroPos.x}%`, top: `${heroPos.y}%` }}
            >
              {popups
                .filter((p) => p.side === 'hero')
                .map((p) => (
                  <div
                    key={p.id}
                    className="pointer-events-none"
                    style={{ transform: `translate(${p.xOffset}px, ${p.yOffset}px)` }}
                  >
                    <span
                      className={`animate-damage-pop pixel-dmg-text block font-extrabold text-xs sm:text-sm whitespace-nowrap ${
                        p.isHeal ? 'text-emerald-300' : 'text-rose-400'
                      }`}
                    >
                      {p.text}
                    </span>
                  </div>
                ))}
              <HeroSprite
                heroClass={state.heroClass}
                outfitId={state.outfitId}
                equipped={state.equipped}
                action={heroAction}
                skillGlowColor={heroGlowColor}
                isUltimateCast={isUltimateCast}
                size={84}
              />
            </div>

            {aliveEnemies.map((unit) => {
              const isFocused = focusedEnemy?.uid === unit.uid;
              const uHpPct = Math.max(0, Math.min(100, (unit.hp / unit.maxHp) * 100));
              const size = unit.isBossUnit ? 88 : aliveEnemies.length >= 4 ? 56 : 68;
              return (
                <button
                  key={unit.uid}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFocusedUid(unit.uid);
                  }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-100 flex flex-col items-center focus-visible:outline-none"
                  style={{ left: `${unit.pos.x}%`, top: `${unit.pos.y}%` }}
                >
                  {popups
                    .filter((p) => p.side === 'enemy' && p.targetUid === unit.uid)
                    .map((p) => (
                      <div
                        key={p.id}
                        className="pointer-events-none"
                        style={{ transform: `translate(${p.xOffset}px, ${p.yOffset}px)` }}
                      >
                        <span
                          className={`animate-damage-pop pixel-dmg-text block font-extrabold whitespace-nowrap ${
                            p.isCrit
                              ? 'text-amber-300 text-sm sm:text-base'
                              : p.isWeak
                              ? 'text-cyan-300 text-xs sm:text-sm'
                              : 'text-white text-xs'
                          }`}
                        >
                          {p.text}
                        </span>
                      </div>
                    ))}
                  <MonsterSprite
                    biome={activeStage.biome}
                    isBoss={unit.isBossUnit || unit.tier !== 'regular'}
                    tier={unit.tier}
                    archetype={unit.archetype}
                    element={unit.element}
                    isHit={unit.isHit}
                    hitColor={unit.slashColor}
                    size={size}
                  />
                  <div
                    className={`w-12 h-1.5 rounded-xs bg-[#0B0E14] border overflow-hidden ${
                      isFocused ? 'border-amber-300' : 'border-slate-700'
                    }`}
                  >
                    <div className="h-full bg-rose-500 transition-all" style={{ width: `${uHpPct}%` }} />
                  </div>
                </button>
              );
            })}

            <div className="absolute bottom-0 inset-x-0 flex justify-between items-end px-2 z-20 pointer-events-none gap-2">
              <div className="w-36">
                {heroEffects.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-1">
                    {heroEffects.map((ef) => (
                      <span
                        key={ef.id}
                        className="px-1 py-0.5 rounded bg-[#0B0E14]/90 border text-[8px] font-bold font-mono-num"
                        style={{ borderColor: ef.color, color: ef.color }}
                      >
                        {ef.name} {ef.turns}T
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex justify-between text-[10px] font-bold text-white font-mono-num drop-shadow">
                  <span>{state.heroName}</span>
                  <span>{formatCompact(heroHp)}</span>
                </div>
                <div className="h-2 rounded-xs bg-[#0B0E14] border border-slate-700 overflow-hidden">
                  <div className="h-full bg-emerald-400 transition-all" style={{ width: `${heroHpPct}%` }} />
                </div>
              </div>

              {focusedEnemy && (
                <div className="w-44">
                  {focusedEnemy.effects.length > 0 && (
                    <div className="flex flex-wrap justify-end gap-1 mb-1">
                      {focusedEnemy.effects.map((ef) => (
                        <span
                          key={ef.id}
                          className="px-1 py-0.5 rounded bg-[#0B0E14]/90 border text-[8px] font-bold font-mono-num"
                          style={{ borderColor: ef.color, color: ef.color }}
                        >
                          {ef.name} {ef.turns}T
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="flex justify-between text-[10px] font-bold text-white font-mono-num drop-shadow">
                    <span className="truncate max-w-[105px]">{focusedEnemy.name}</span>
                    <span>{formatCompact(focusedEnemy.hp)}</span>
                  </div>
                  <div className="h-2 rounded-xs bg-[#0B0E14] border border-slate-700 overflow-hidden">
                    <div
                      className="h-full bg-rose-500 transition-all"
                      style={{
                        width: `${Math.max(0, Math.min(100, (focusedEnemy.hp / focusedEnemy.maxHp) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="relative z-10 flex items-end justify-between px-1 sm:px-4 my-auto gap-2">
            {/* Hero Side */}
            <div className="relative flex flex-col items-center shrink-0">
              <div className="absolute -top-8 left-1/2 -translate-x-1/2 pointer-events-none z-30 flex flex-col items-center">
                {popups
                  .filter((p) => p.side === 'hero')
                  .map((p) => (
                    <div
                      key={p.id}
                      style={{ transform: `translate(${p.xOffset}px, ${p.yOffset}px)` }}
                    >
                      <span
                        className={`animate-damage-pop pixel-dmg-text block font-extrabold text-sm whitespace-nowrap ${
                          p.isHeal ? 'text-emerald-300' : 'text-rose-400'
                        }`}
                      >
                        {p.text}
                      </span>
                    </div>
                  ))}
              </div>

              <div className="flex items-end">
                {activeFamiliar && (
                  <div className="-mr-5 mb-1">
                    <FamiliarSprite familiarId={activeFamiliar.id} size={48} />
                  </div>
                )}
                <HeroSprite
                  heroClass={state.heroClass}
                  outfitId={state.outfitId}
                  equipped={state.equipped}
                  action={heroAction}
                  skillGlowColor={heroGlowColor}
                  isUltimateCast={isUltimateCast}
                  size={112}
                />
              </div>

              <div className="w-32 sm:w-36 mt-1">
                <div className="flex justify-between text-[10px] font-bold text-slate-100 font-mono-num drop-shadow">
                  <span>{state.heroName}{guarding ? ' 🛡' : ''}</span>
                  <span>{formatCompact(heroHp)}</span>
                </div>
                <div className="h-2.5 rounded-xs bg-[#0B0E14] border border-slate-700 p-[1px] overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-200"
                    style={{ width: `${heroHpPct}%` }}
                  />
                </div>
                {heroEffects.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {heroEffects.map((ef) => (
                      <span
                        key={ef.id}
                        title={ef.desc}
                        className="px-1 py-0.5 rounded bg-[#0B0E14]/90 border text-[8px] font-bold font-mono-num"
                        style={{ borderColor: ef.color, color: ef.color }}
                      >
                        {ef.name} {ef.turns}T
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Enemy Pack Formation: Staggered 2-Row (Max 3 Back Line, Max 2 Front Line) */}
            <div className="flex flex-col items-end justify-end gap-1 flex-1 min-w-0">
              {backRowEnemies.length > 0 && (
                <div className="flex items-end justify-center gap-2 sm:gap-3.5 pl-4 sm:pl-10 pr-1 -mb-1 opacity-95">
                  {backRowEnemies.map(renderTurnUnitCard)}
                </div>
              )}
              <div className="flex items-end justify-center gap-2.5 sm:gap-4 pr-3 sm:pr-8 relative z-10">
                {frontRowEnemies.map(renderTurnUnitCard)}
              </div>
            </div>
          </div>
        )}

        {defeated && (
          <div className="absolute inset-0 z-30 bg-[#0B0E14]/85 flex flex-col items-center justify-center p-4 text-white text-center">
            <div className="text-base font-extrabold font-pixel text-rose-400">Defeated</div>
            <button
              type="button"
              onClick={handleRevive}
              className="pixel-btn mt-3 flex items-center gap-2 px-4 py-2 rounded-xl bg-[#B9D86A] border-2 border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Revive</span>
            </button>
          </div>
        )}
      </div>

      {/* Mode Controls Strip + Light Meter */}
      <div className="px-3.5 py-2 bg-[#141822] border-t border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span className="text-xs font-medium text-slate-300 truncate">{battleLog}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[10px] font-bold font-mono-num text-yellow-300">
            Light {lightCharge}%
          </span>
          {state.combatMode === 'turn_based' ? (
            <>
              <button
                type="button"
                disabled={!isTurnReady}
                onClick={handleBasicStrike}
                className="px-2.5 py-1 rounded-lg bg-[#252B3B] border border-slate-600 hover:border-amber-300 text-xs font-extrabold text-white flex items-center gap-1 disabled:opacity-40"
              >
                <Swords className="w-3.5 h-3.5 text-amber-300" />
                <span>Strike</span>
              </button>
              <button
                type="button"
                disabled={!isTurnReady}
                onClick={handleGuard}
                className="px-2.5 py-1 rounded-lg bg-[#252B3B] border border-slate-600 hover:border-sky-300 text-xs font-extrabold text-white flex items-center gap-1 disabled:opacity-40"
              >
                <Shield className="w-3.5 h-3.5 text-sky-300" />
                <span>Guard</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={dashCd > 0 || defeated}
              onClick={triggerDash}
              className="px-2.5 py-1 rounded-lg bg-sky-500 text-white text-xs font-extrabold flex items-center gap-1 disabled:opacity-40"
            >
              <Wind className="w-3.5 h-3.5" />
              <span>{dashCd > 0 ? `${dashCd.toFixed(1)}s` : 'Dash'}</span>
            </button>
          )}
        </div>
      </div>

      {/* 3 Elemental Skills + 1 Pure Light Class Ultimate */}
      <div className="p-3 bg-[#1B202C] border-t border-slate-800 grid grid-cols-4 gap-2">
        {[0, 1, 2].map((index) => {
          const skill = activeLoadout.elemSkills[index];
          if (!skill) {
            return (
              <div
                key={`empty_${index}`}
                className="relative flex flex-col items-center justify-center p-2 rounded-xl border-2 border-dashed border-slate-700 bg-[#131722]/70 opacity-75"
              >
                <span className="absolute top-1 left-1.5 text-[10px] font-bold text-slate-500 font-mono-num">
                  {index + 1}
                </span>
                <Lock className="w-4 h-4 text-slate-500 mb-1" />
                <span className="text-[10px] font-bold text-slate-500 text-center">Pray</span>
              </div>
            );
          }

          const cd = cooldowns[skill.id] ?? 0;
          const lv = state.skillLevels[skill.id] ?? 1;
          const rarity = state.skillRarities?.[skill.id] ?? 'common';
          const stars = state.skillStars?.[skill.id] ?? 0;
          const scaled = getSkillScaling(skill, lv, rarity, stars);
          const cdLabel =
            state.combatMode === 'turn_based'
              ? `${skill.cooldownTurns}T`
              : `${skill.cooldownTurns * 3}s`;
          const ready = cd <= 0 && !defeated && (state.combatMode === 'action' || turnPhase === 'hero');

          return (
            <button
              key={skill.id}
              type="button"
              onClick={() => castSkill(skill)}
              disabled={!ready}
              title={`${skill.name} · ${scaled.flatAtk} + ${scaled.atkPercent}% ATK · ${cdLabel} CD`}
              className={`pixel-btn relative flex flex-col items-center justify-center p-2 rounded-xl border-2 transition-all ${
                ready
                  ? 'bg-[#252B3B] border-[#0B0E14] hover:border-slate-500'
                  : 'bg-[#141822] border-[#0B0E14] opacity-65 cursor-not-allowed'
              }`}
            >
              <span className="absolute top-1 left-1.5 text-[10px] font-bold text-slate-400 font-mono-num">
                {index + 1}
              </span>
              <span className="absolute top-1 right-1.5 text-[9px] font-bold text-slate-400 font-mono-num">
                {cdLabel}
              </span>
              <SkillEmblem
                skill={skill}
                size={42}
                level={lv}
                rarity={rarity}
                stars={stars}
              />
              <span className="mt-1 text-[10px] font-bold text-slate-100 leading-tight text-center line-clamp-1">
                {skill.name}
              </span>
              {cd > 0 && (
                <div className="absolute inset-0 rounded-xl bg-[#0B0E14]/80 flex items-center justify-center text-amber-300 font-mono-num font-extrabold text-sm">
                  {state.combatMode === 'turn_based' ? `${Math.ceil(cd)}T` : `${Math.ceil(cd)}s`}
                </div>
              )}
            </button>
          );
        })}

        {/* Pure Light Class Ultimate (Slot 4) */}
        {(() => {
          const ult = activeLoadout.ult;
          const ultReady =
            lightCharge >= 100 &&
            !defeated &&
            (state.combatMode === 'action' || turnPhase === 'hero');
          return (
            <button
              key={ult.id}
              type="button"
              onClick={() => castSkill(ult)}
              disabled={!ultReady}
              className={`pixel-btn relative flex flex-col items-center justify-center p-2 rounded-xl border-2 transition-all ${
                ultReady
                  ? 'bg-[#2D2514] border-yellow-400 hover:brightness-110'
                  : 'bg-[#141822] border-[#0B0E14] opacity-75 cursor-not-allowed'
              }`}
            >
              <span className="absolute top-1 left-1.5 text-[10px] font-bold text-yellow-300 font-mono-num">
                4
              </span>
              <SkillEmblem
                skill={ult}
                size={42}
                level={state.skillLevels[ult.id] ?? 1}
                rarity={state.skillRarities?.[ult.id] ?? 'common'}
                stars={state.skillStars?.[ult.id] ?? 0}
              />
              <span className="mt-1 text-[10px] font-bold text-yellow-200 leading-tight text-center line-clamp-1">
                {ult.name}
              </span>
              {lightCharge < 100 && (
                <div className="absolute inset-0 rounded-xl bg-[#0B0E14]/75 flex items-center justify-center text-yellow-300 font-mono-num font-extrabold text-xs">
                  {lightCharge}%
                </div>
              )}
            </button>
          );
        })()}
      </div>
    </div>
  );
};
