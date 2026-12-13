import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CharacterDrawer,
  CombatMode,
  ContinentDef,
  EquipSlot,
  GameState,
  GearItem,
  HeroClassId,
  MaterialBag,
  NavTab,
  Rarity,
  SettlementDef,
  StageDef,
} from './types/game';
import {
  FAMILIARS,
  GEAR_CATALOG,
  MAX_HUB_UPGRADE_LEVEL,
  PROLOGUE_LOOT_TABLE,
  QUESTS,
  RARITY_CONFIG,
  RARITY_ORDER,
  RANK_TIERS,
  SEAL_SHARD_COST,
  SKILLS,
  SKILL_MAX_STARS,
  STAGES,
  autoEquipBestGear,
  autoEquipBestSkills,
  canAffordGearUpgrade,
  canEquipGear,
  computeHeroStats,
  createInitialState,
  getDefaultSkillsForClass,
  getExpForNextLevel,
  getHubUpgradeCost,
  getNextSkillRarity,
  getSkillAscendShardCost,
  getSkillStarShardCost,
  getSlotUpgradeCost,
  getSkillUpgradeEssenceCost,
  getSkillUpgradeGoldCost,
  getWorldBossStats,
  isHubConquered,
  isUpgradeableHubTier,
  rollLootFromTable,
} from './data/gameData';
import {
  CONTINENTS,
  HIDDEN_CHAOS_CONTINENT,
  PelagosContractDef,
} from './data/worldMapData';
import { sound } from './utils/sound';
import { CharacterStage } from './components/CharacterStage';
import { BottomDock } from './components/BottomDock';
import { BattleArena } from './components/BattleArena';
import { PrayerRewardItem, SanctuaryView } from './components/SanctuaryView';
import { SettlementView } from './components/SettlementView';
import { QuestsView } from './components/QuestsView';
import { TrialsView } from './components/TrialsView';
import { CodexView } from './components/CodexView';
import { resolveEnemyCodexIds, resolveGearCodexTokens } from './data/codexData';
import { WorldMap3D } from './components/WorldMap3D';
import { LocaleMapView } from './components/LocaleMapView';
import { ResourceHeaderBar } from './components/ResourceHeaderBar';
import {
  ClassModal,
  EquipmentModal,
  FamiliarModal,
  OutfitModal,
  ProfileModal,
  SkillModal,
  StatsModal,
} from './components/Modals';

const SAVE_KEY = 'sword_x_staff_save_v3';

function migrateRarity(raw?: string): Rarity {
  if (raw && RARITY_ORDER.includes(raw as Rarity)) {
    return raw as Rarity;
  }
  return 'common';
}

function migrateGear(item: GearItem | null | undefined): GearItem | null {
  if (!item) return null;
  const catalogMatch = GEAR_CATALOG.find(
    (e) => e.id === item.templateId || e.name === item.name
  );
  const { enhanceLevel: _legacyEnh, ...rest } = item;
  return {
    ...rest,
    tier: typeof item.tier === 'number' ? item.tier : catalogMatch?.tier ?? 0,
    rarity: catalogMatch?.rarity ?? migrateRarity(item.rarity),
    classVariant: catalogMatch?.classVariant ?? item.classVariant ?? 'neutral',
  };
}

function loadSavedState(): GameState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<GameState>;
    const base = createInitialState();
    const rawClass = parsed.heroClass as string | undefined;

    let heroClass: HeroClassId = base.heroClass;
    if (rawClass === 'swordsman' || rawClass === 'bladewarden') {
      heroClass = 'swordsman';
    } else if (
      rawClass === 'mage' ||
      rawClass === 'sorcerer' ||
      rawClass === 'spellblade'
    ) {
      heroClass = 'mage';
    }

    const classDefaults = getDefaultSkillsForClass(heroClass);
    const mergedUnlocked = Array.from(
      new Set([...(base.unlockedSkills ?? []), ...(parsed.unlockedSkills ?? [])])
    ).filter((id) => SKILLS.some((s) => s.id === id && s.origin === 'Light'));

    const validEquippedSkills = (parsed.equippedSkills ?? []).filter((id) =>
      SKILLS.some(
        (s) =>
          s.id === id &&
          s.classType === heroClass &&
          s.origin === 'Light' &&
          !s.isUltimate &&
          mergedUnlocked.includes(id)
      )
    );

    const equippedRaw = { ...base.equipped, ...(parsed.equipped ?? {}) };
    const equipped: Record<EquipSlot, GearItem | null> = {
      weapon: migrateGear(equippedRaw.weapon),
      offhand: migrateGear(equippedRaw.offhand),
      helm: migrateGear(equippedRaw.helm),
      armor: migrateGear(equippedRaw.armor),
      boots: migrateGear(equippedRaw.boots),
    };

    const inventory = Array.isArray(parsed.inventory)
      ? parsed.inventory.map(migrateGear).filter((g): g is GearItem => Boolean(g))
      : base.inventory;

    const slotLevels: Record<EquipSlot, number> = {
      weapon: Math.max(
        1,
        parsed.slotLevels?.weapon ?? equippedRaw.weapon?.enhanceLevel ?? base.slotLevels.weapon
      ),
      offhand: Math.max(
        1,
        parsed.slotLevels?.offhand ?? equippedRaw.offhand?.enhanceLevel ?? base.slotLevels.offhand
      ),
      helm: Math.max(
        1,
        parsed.slotLevels?.helm ?? equippedRaw.helm?.enhanceLevel ?? base.slotLevels.helm
      ),
      armor: Math.max(
        1,
        parsed.slotLevels?.armor ?? equippedRaw.armor?.enhanceLevel ?? base.slotLevels.armor
      ),
      boots: Math.max(
        1,
        parsed.slotLevels?.boots ?? equippedRaw.boots?.enhanceLevel ?? base.slotLevels.boots
      ),
    };

    return {
      ...base,
      ...parsed,
      heroClass,
      energy:
        typeof parsed.energy === 'number'
          ? Math.max(0, Math.min(300, parsed.energy))
          : base.energy,
      prayerSeals: typeof parsed.prayerSeals === 'number' ? parsed.prayerSeals : base.prayerSeals,
      skillEssence:
        typeof parsed.skillEssence === 'number' ? parsed.skillEssence : base.skillEssence,
      prayersToday: typeof parsed.prayersToday === 'number' ? parsed.prayersToday : base.prayersToday,
      prayerPity: typeof parsed.prayerPity === 'number' ? parsed.prayerPity : base.prayerPity,
      prayerFocusClass:
        parsed.prayerFocusClass === 'swordsman' || parsed.prayerFocusClass === 'mage'
          ? parsed.prayerFocusClass
          : heroClass,
      classBadges: { ...base.classBadges, ...(parsed.classBadges ?? {}) },
      materials: {
        ore: parsed.materials?.ore ?? base.materials.ore,
        refinedOre: parsed.materials?.refinedOre ?? base.materials.refinedOre,
        astralOre: parsed.materials?.astralOre ?? base.materials.astralOre,
        wood: parsed.materials?.wood ?? base.materials.wood,
        stone: parsed.materials?.stone ?? base.materials.stone,
      },
      settlementLevels:
        parsed.settlementLevels && typeof parsed.settlementLevels === 'object'
          ? parsed.settlementLevels
          : base.settlementLevels,
      slotLevels,
      equipped,
      inventory,
      unlockedSkills: mergedUnlocked,
      equippedSkills:
        validEquippedSkills.length > 0 ? validEquippedSkills.slice(0, 3) : classDefaults.equippedSkills,
      equippedUltimate: classDefaults.equippedUltimate,
      skillShards: { ...base.skillShards, ...(parsed.skillShards ?? {}) },
      skillRarities: (() => {
        const out: Record<string, Rarity> = { ...base.skillRarities };
        if (parsed.skillRarities && typeof parsed.skillRarities === 'object') {
          Object.entries(parsed.skillRarities).forEach(([k, v]) => {
            out[k] = migrateRarity(v as string);
          });
        }
        return out;
      })(),
      skillStars: (() => {
        const out: Record<string, number> = { ...base.skillStars };
        if (parsed.skillStars && typeof parsed.skillStars === 'object') {
          Object.entries(parsed.skillStars).forEach(([k, v]) => {
            if (typeof v === 'number') {
              out[k] = Math.max(0, Math.min(SKILL_MAX_STARS, Math.floor(v)));
            }
          });
        }
        return out;
      })(),
      skillLevels: { ...base.skillLevels, ...(parsed.skillLevels ?? {}) },
      familiarUnlocked: Boolean(parsed.familiarUnlocked ?? base.familiarUnlocked),
      activeFamiliarId: parsed.activeFamiliarId ?? base.activeFamiliarId,
      ownedFamiliars: { ...base.ownedFamiliars, ...(parsed.ownedFamiliars ?? {}) },
      combatMode: parsed.combatMode === 'action' ? 'action' : 'turn_based',
      statsTracker: {
        kills: parsed.statsTracker?.kills ?? base.statsTracker.kills,
        enhances: parsed.statsTracker?.enhances ?? base.statsTracker.enhances,
        prayers: parsed.statsTracker?.prayers ?? base.statsTracker.prayers,
        bosses: parsed.statsTracker?.bosses ?? base.statsTracker.bosses,
      },
      reclaimedContinents: (parsed.reclaimedContinents ?? base.reclaimedContinents).filter(
        (id) => id !== 'nexus'
      ),
      activatedShrines: Array.isArray(parsed.activatedShrines)
        ? parsed.activatedShrines
        : base.activatedShrines,
      salvagedNodes:
        parsed.salvagedNodes && typeof parsed.salvagedNodes === 'object'
          ? parsed.salvagedNodes
          : base.salvagedNodes,
      completedContracts: Array.isArray(parsed.completedContracts)
        ? parsed.completedContracts
        : base.completedContracts,
      clearedOutposts: Array.isArray(parsed.clearedOutposts)
        ? parsed.clearedOutposts
        : base.clearedOutposts,
      liberatedNodes: Array.isArray(parsed.liberatedNodes)
        ? parsed.liberatedNodes
        : base.liberatedNodes,
      discoveredLore: Array.isArray(parsed.discoveredLore)
        ? parsed.discoveredLore
        : base.discoveredLore,
      localeExplored:
        parsed.localeExplored && typeof parsed.localeExplored === 'object'
          ? parsed.localeExplored
          : base.localeExplored,
      smugglerUnlocked: Boolean(parsed.smugglerUnlocked ?? base.smugglerUnlocked),
      currentContinentId:
        parsed.currentContinentId && CONTINENTS.some((c) => c.id === parsed.currentContinentId)
          ? parsed.currentContinentId
          : base.currentContinentId,
      rankIndex: (() => {
        const savedLv = Math.max(1, Number(parsed.level ?? base.level));
        if (parsed.rankTierVersion === 2 && typeof parsed.rankIndex === 'number') {
          return Math.max(0, Math.min(RANK_TIERS.length - 1, Math.floor(parsed.rankIndex)));
        }
        return Math.max(0, Math.min(RANK_TIERS.length - 1, Math.floor((savedLv - 1) / 5)));
      })(),
      rankTierVersion: 2,
      codexGear: Array.isArray(parsed.codexGear) ? parsed.codexGear : base.codexGear,
      codexEnemies: Array.isArray(parsed.codexEnemies) ? parsed.codexEnemies : base.codexEnemies,
    };
  } catch {
    return createInitialState();
  }
}

interface ActiveEncounter extends StageDef {
  continentId?: string;
  encounterLabel?: string;
  contractId?: string;
  outpostId?: string;
  liberateNodeId?: string;
}

export default function App() {
  const [state, setState] = useState<GameState>(loadSavedState);
  const [activeTab, setActiveTab] = useState<NavTab>('settlement');
  const [activeLocale, setActiveLocale] = useState<SettlementDef | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<EquipSlot | null>(null);
  const [drawer, setDrawer] = useState<CharacterDrawer>('none');
  const [showProfile, setShowProfile] = useState(false);
  const [trialStage, setTrialStage] = useState<ActiveEncounter | null>(null);
  const [mapExpanded, setMapExpanded] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    sound.enabled = state.soundEnabled;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2500);
  }, []);

  const stats = useMemo(() => computeHeroStats(state), [state]);

  const applyExpAndRewards = useCallback(
    (prev: GameState, addGold: number, addExp: number, addShards: number): GameState => {
      const rank = RANK_TIERS[Math.min(prev.rankIndex, RANK_TIERS.length - 1)];
      const shrineMult = 1 + (prev.activatedShrines?.length ?? 0) * 0.05;
      const scaledGold = Math.round(addGold * shrineMult);
      const scaledExp = Math.round(addExp * shrineMult);

      let lv = prev.level;
      let exp = prev.exp + scaledExp;

      while (lv < rank.cap) {
        const needed = getExpForNextLevel(lv);
        if (exp >= needed) {
          exp -= needed;
          lv += 1;
        } else {
          break;
        }
      }

      if (lv >= rank.cap) {
        exp = Math.min(exp, getExpForNextLevel(lv));
      }

      return {
        ...prev,
        gold: prev.gold + scaledGold,
        starShards: prev.starShards + addShards,
        level: lv,
        exp,
      };
    },
    []
  );

  const handleVictoryRewards = useCallback(
    (rewards: {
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
    }) => {
      const defeatedContinentId = trialStage?.continentId;
      const completedContractId = trialStage?.contractId;
      const clearedOutpostId = trialStage?.outpostId;
      const liberatedNodeId = trialStage?.liberateNodeId;
      const trialLiberateOnClearId = trialStage?.liberateOnClearId;
      const encounterLabel = trialStage?.encounterLabel;

      setState((prev) => {
        const updated = applyExpAndRewards(prev, rewards.gold, rewards.exp, rewards.shards);
        const nextHighest =
          rewards.stageClearedId && rewards.stageClearedId >= prev.highestStage
            ? Math.min(STAGES.length, rewards.stageClearedId + 1)
            : prev.highestStage;
        const nextInventory = rewards.droppedGear
          ? [rewards.droppedGear, ...prev.inventory].slice(0, 40)
          : prev.inventory;
        const nextReclaimed =
          defeatedContinentId && !prev.reclaimedContinents.includes(defeatedContinentId)
            ? [...prev.reclaimedContinents, defeatedContinentId]
            : prev.reclaimedContinents;
        const nextContracts =
          completedContractId && !prev.completedContracts.includes(completedContractId)
            ? [...prev.completedContracts, completedContractId]
            : prev.completedContracts;
        const nextOutposts =
          clearedOutpostId && !prev.clearedOutposts.includes(clearedOutpostId)
            ? [...prev.clearedOutposts, clearedOutpostId]
            : prev.clearedOutposts;

        const clearedStoryStage = rewards.stageClearedId
          ? STAGES.find((s) => s.id === rewards.stageClearedId)
          : undefined;

        const newlyFreed: string[] = [];
        if (liberatedNodeId) newlyFreed.push(liberatedNodeId);
        if (trialLiberateOnClearId) newlyFreed.push(trialLiberateOnClearId);
        if (clearedOutpostId) newlyFreed.push(clearedOutpostId);
        if (clearedStoryStage?.liberateOnClearId) newlyFreed.push(clearedStoryStage.liberateOnClearId);
        if (completedContractId === 'contract_frostcrown') newlyFreed.push('frostcrown_spire');
        const nextLiberated = Array.from(new Set([...prev.liberatedNodes, ...newlyFreed]));

        const badgeGain = rewards.isBoss ? 2 : 0;
        const newGearTokens = rewards.droppedGear
          ? resolveGearCodexTokens(rewards.droppedGear)
          : [];
        const newEnemyIds = rewards.defeatedEnemyName
          ? resolveEnemyCodexIds(rewards.defeatedEnemyName)
          : [];
        const nextCodexGear =
          newGearTokens.length > 0
            ? Array.from(new Set([...(prev.codexGear ?? []), ...newGearTokens]))
            : prev.codexGear ?? [];
        const nextCodexEnemies =
          newEnemyIds.length > 0
            ? Array.from(new Set([...(prev.codexEnemies ?? []), ...newEnemyIds]))
            : prev.codexEnemies ?? [];

        return {
          ...updated,
          prayerSeals: updated.prayerSeals + (rewards.seals ?? 0),
          skillEssence: updated.skillEssence + (rewards.essence ?? 0),
          materials: {
            ...updated.materials,
            ore: updated.materials.ore + (rewards.ore ?? 0),
            refinedOre: updated.materials.refinedOre + (rewards.refinedOre ?? 0),
            wood: (updated.materials.wood ?? 0) + (rewards.wood ?? 0),
            stone: (updated.materials.stone ?? 0) + (rewards.stone ?? 0),
          },
          highestStage: nextHighest,
          inventory: nextInventory,
          reclaimedContinents: nextReclaimed,
          completedContracts: nextContracts,
          clearedOutposts: nextOutposts,
          liberatedNodes: nextLiberated,
          codexGear: nextCodexGear,
          codexEnemies: nextCodexEnemies,
          classBadges: {
            ...updated.classBadges,
            [updated.heroClass]: (updated.classBadges[updated.heroClass] ?? 0) + badgeGain,
          },
          statsTracker: {
            ...updated.statsTracker,
            bosses: updated.statsTracker.bosses + (rewards.isBoss ? 1 : 0),
          },
        };
      });

      if (defeatedContinentId) {
        const allList = [...CONTINENTS, HIDDEN_CHAOS_CONTINENT];
        const c = allList.find((item) => item.id === defeatedContinentId);
        if (c) showToast(`Reclaimed ${c.name}!`);
      } else if (encounterLabel) {
        showToast(encounterLabel);
      }
    },
    [
      applyExpAndRewards,
      showToast,
      trialStage?.continentId,
      trialStage?.contractId,
      trialStage?.outpostId,
      trialStage?.liberateNodeId,
      trialStage?.liberateOnClearId,
      trialStage?.encounterLabel,
    ]
  );

  const handleKillCount = useCallback(() => {
    setState((prev) => ({
      ...prev,
      statsTracker: { ...prev.statsTracker, kills: prev.statsTracker.kills + 1 },
    }));
  }, []);

  const handleEnhanceSlot = (slot: EquipSlot) => {
    const slotLv = state.slotLevels?.[slot] ?? 1;
    const cost = getSlotUpgradeCost(slotLv);
    if (!canAffordGearUpgrade(cost, state.materials, state.gold)) {
      if (cost.astralOre > state.materials.astralOre) {
        showToast('Need Astral Ore');
      } else if (cost.refinedOre > state.materials.refinedOre) {
        showToast(`Need ${cost.refinedOre} Refined Ore for +${slotLv + 1}`);
      } else if (cost.ore > state.materials.ore) {
        showToast(`Need ${cost.ore} Ore`);
      } else {
        showToast(`Need ${cost.gold}G`);
      }
      return;
    }

    sound.playUpgrade();
    setState((prev) => {
      const curLv = prev.slotLevels?.[slot] ?? 1;
      return {
        ...prev,
        gold: prev.gold - cost.gold,
        materials: {
          ...prev.materials,
          ore: prev.materials.ore - cost.ore,
          refinedOre: prev.materials.refinedOre - cost.refinedOre,
          astralOre: prev.materials.astralOre - cost.astralOre,
        },
        slotLevels: {
          ...prev.slotLevels,
          [slot]: curLv + 1,
        },
        statsTracker: { ...prev.statsTracker, enhances: prev.statsTracker.enhances + 1 },
      };
    });
    const slotLabel = slot.charAt(0).toUpperCase() + slot.slice(1);
    showToast(`${slotLabel} +${slotLv + 1}`);
  };

  // Quick Upgrade Gear: upgrades strictly the lowest-level slots until equalized,
  // then proceeds level-by-level until Ore / Refined Ore / Astral Ore / Gold runs out.
  const handleQuickUpgradeGear = () => {
    const slots: EquipSlot[] = ['weapon', 'offhand', 'helm', 'armor', 'boots'];
    const nextSlotLevels: Record<EquipSlot, number> = {
      weapon: state.slotLevels?.weapon ?? 1,
      offhand: state.slotLevels?.offhand ?? 1,
      helm: state.slotLevels?.helm ?? 1,
      armor: state.slotLevels?.armor ?? 1,
      boots: state.slotLevels?.boots ?? 1,
    };
    const nextMaterials: MaterialBag = { ...state.materials };
    let nextGold = state.gold;
    let upgradedCount = 0;

    while (upgradedCount < 500) {
      const minLv = Math.min(...slots.map((s) => nextSlotLevels[s]));
      const targetSlot = slots.find((s) => nextSlotLevels[s] === minLv);
      if (!targetSlot) break;
      const cost = getSlotUpgradeCost(minLv);
      if (!canAffordGearUpgrade(cost, nextMaterials, nextGold)) break;

      nextGold -= cost.gold;
      nextMaterials.ore -= cost.ore;
      nextMaterials.refinedOre -= cost.refinedOre;
      nextMaterials.astralOre -= cost.astralOre;
      nextSlotLevels[targetSlot] = minLv + 1;
      upgradedCount += 1;
    }

    if (upgradedCount === 0) {
      const minLv = Math.min(...slots.map((s) => nextSlotLevels[s]));
      const need = getSlotUpgradeCost(minLv);
      if (need.astralOre > state.materials.astralOre) {
        showToast(`Need ${need.astralOre} Astral Ore for +${minLv + 1}`);
      } else if (need.refinedOre > state.materials.refinedOre) {
        showToast(`Need ${need.refinedOre} Refined Ore for +${minLv + 1}`);
      } else if (need.ore > state.materials.ore) {
        showToast(`Need ${need.ore} Ore for +${minLv + 1}`);
      } else {
        showToast(`Need ${need.gold}G for +${minLv + 1}`);
      }
      return;
    }

    sound.playUpgrade();
    setState((prev) => ({
      ...prev,
      gold: nextGold,
      materials: nextMaterials,
      slotLevels: nextSlotLevels,
      statsTracker: {
        ...prev.statsTracker,
        enhances: prev.statsTracker.enhances + upgradedCount,
      },
    }));

    const minAfter = Math.min(...slots.map((s) => nextSlotLevels[s]));
    const maxAfter = Math.max(...slots.map((s) => nextSlotLevels[s]));
    const rangeLabel = minAfter === maxAfter ? `All +${minAfter}` : `+${minAfter}~+${maxAfter}`;
    showToast(`Quick Forge: +${upgradedCount} lv (${rangeLabel})`);
  };

  const handleUnequipSlot = (slot: EquipSlot) => {
    const current = state.equipped[slot];
    if (!current) return;
    sound.playClick();
    setState((prev) => {
      const eq = prev.equipped[slot];
      if (!eq) return prev;
      return {
        ...prev,
        equipped: { ...prev.equipped, [slot]: null },
        inventory: [eq, ...prev.inventory].slice(0, 40),
      };
    });
    showToast(`Unequipped ${current.name}`);
  };

  const handleEquipItem = (item: GearItem) => {
    if (!canEquipGear(item, state.heroClass)) {
      showToast(
        item.classVariant === 'swordsman'
          ? 'Locked: Swordsman gear only'
          : 'Locked: Mage gear only'
      );
      return;
    }
    sound.playClick();
    setState((prev) => {
      const oldItem = prev.equipped[item.slot];
      const nextInventory = prev.inventory.filter((g) => g.uid !== item.uid);
      if (oldItem) {
        nextInventory.unshift(oldItem);
      }
      return {
        ...prev,
        equipped: { ...prev.equipped, [item.slot]: item },
        inventory: nextInventory.slice(0, 40),
      };
    });
    showToast(`Equipped ${item.name}`);
  };

  const handleAutoEquip = () => {
    const { nextState, changedCount } = autoEquipBestGear(state);
    if (changedCount === 0) {
      sound.playClick();
      showToast('Best compatible gear equipped');
      return;
    }
    sound.playUpgrade();
    setState(nextState);
    showToast(`Auto-equipped ${changedCount} upgrade${changedCount > 1 ? 's' : ''}!`);
  };

  const handleSellItem = (uid: string) => {
    sound.playClick();
    setState((prev) => {
      const target = prev.inventory.find((g) => g.uid === uid);
      if (!target) return prev;
      const rar = RARITY_CONFIG[target.rarity];
      return {
        ...prev,
        gold: prev.gold + rar.sellGold,
        inventory: prev.inventory.filter((g) => g.uid !== uid),
      };
    });
  };

  const handleSellAllLower = () => {
    let count = 0;
    let totalGold = 0;
    setState((prev) => {
      const kept: GearItem[] = [];
      prev.inventory.forEach((item) => {
        const eq = prev.equipped[item.slot];
        const isOffClass = !canEquipGear(item, prev.heroClass);
        const isLower =
          eq !== null && RARITY_ORDER.indexOf(item.rarity) < RARITY_ORDER.indexOf(eq.rarity);
        if (isOffClass || isLower || (eq !== null && item.rarity === 'common')) {
          count += 1;
          totalGold += RARITY_CONFIG[item.rarity].sellGold;
        } else {
          kept.push(item);
        }
      });
      if (count === 0) return prev;
      sound.playUpgrade();
      return {
        ...prev,
        gold: prev.gold + totalGold,
        inventory: kept,
      };
    });
    return { count, gold: totalGold };
  };

  const handleSalvageItem = (uid: string) => {
    sound.playClick();
    setState((prev) => {
      const target = prev.inventory.find((g) => g.uid === uid);
      if (!target) return prev;
      const rar = RARITY_CONFIG[target.rarity];
      return {
        ...prev,
        starShards: prev.starShards + rar.salvageShards,
        materials: {
          ...prev.materials,
          ore: prev.materials.ore + rar.salvageOre,
          refinedOre: prev.materials.refinedOre + rar.salvageRefinedOre,
        },
        inventory: prev.inventory.filter((g) => g.uid !== uid),
      };
    });
  };

  const handleSalvageAllLower = () => {
    let count = 0;
    let totalOre = 0;
    let totalRefinedOre = 0;
    let totalShards = 0;
    setState((prev) => {
      const kept: GearItem[] = [];
      prev.inventory.forEach((item) => {
        const eq = prev.equipped[item.slot];
        const isOffClass = !canEquipGear(item, prev.heroClass);
        const isLower =
          eq !== null && RARITY_ORDER.indexOf(item.rarity) < RARITY_ORDER.indexOf(eq.rarity);
        if (isOffClass || isLower || (eq !== null && item.rarity === 'common')) {
          count += 1;
          const rar = RARITY_CONFIG[item.rarity];
          totalOre += rar.salvageOre;
          totalRefinedOre += rar.salvageRefinedOre;
          totalShards += rar.salvageShards;
        } else {
          kept.push(item);
        }
      });
      if (count === 0) return prev;
      sound.playUpgrade();
      return {
        ...prev,
        starShards: prev.starShards + totalShards,
        materials: {
          ...prev.materials,
          ore: prev.materials.ore + totalOre,
          refinedOre: prev.materials.refinedOre + totalRefinedOre,
        },
        inventory: kept,
      };
    });
    return { count, ore: totalOre, refinedOre: totalRefinedOre, shards: totalShards };
  };

  const handleSmeltRefinedOre = () => {
    if (state.materials.ore < 8 || state.gold < 90) {
      showToast('Need 8 Ore & 90G');
      return;
    }
    sound.playUpgrade();
    setState((prev) => ({
      ...prev,
      gold: prev.gold - 90,
      materials: {
        ...prev.materials,
        ore: prev.materials.ore - 8,
        refinedOre: prev.materials.refinedOre + 1,
      },
    }));
    showToast('Smelted +1 Refined Ore');
  };

  const handleBuyOre = () => {
    if (state.gold < 120) {
      showToast('Need 120G');
      return;
    }
    sound.playUpgrade();
    setState((prev) => ({
      ...prev,
      gold: prev.gold - 120,
      materials: {
        ...prev.materials,
        ore: prev.materials.ore + 2,
      },
    }));
    showToast('Bought +2 Ore');
  };

  const handleSwitchClass = (cls: HeroClassId) => {
    sound.playUpgrade();
    setState((prev) => {
      const defaults = getDefaultSkillsForClass(cls);
      const ownedForClass = prev.unlockedSkills.filter((id) =>
        SKILLS.some(
          (s) => s.id === id && s.classType === cls && s.origin === 'Light' && !s.isUltimate
        )
      );
      const nextEquippedSkills =
        ownedForClass.length > 0 ? ownedForClass.slice(0, 3) : defaults.equippedSkills;

      const nextEquipped = { ...prev.equipped };
      const returned: GearItem[] = [];
      (Object.keys(nextEquipped) as EquipSlot[]).forEach((slot) => {
        const g = nextEquipped[slot];
        if (g && !canEquipGear(g, cls)) {
          returned.push(g);
          nextEquipped[slot] = null;
        }
      });

      return {
        ...prev,
        heroClass: cls,
        equipped: nextEquipped,
        inventory: [...returned, ...prev.inventory].slice(0, 40),
        equippedSkills: nextEquippedSkills,
        equippedUltimate: defaults.equippedUltimate,
      };
    });
    setDrawer('none');
    showToast(`Class: ${cls === 'swordsman' ? 'Swordsman' : 'Mage'}`);
  };

  // Skill upgrades consume Skill Essence + Gold
  const handleUpgradeSkill = (skillId: string) => {
    const sk = SKILLS.find((s) => s.id === skillId);
    if (!sk || sk.origin === 'Dark') return;
    if (!state.unlockedSkills.includes(skillId)) return;
    const lv = state.skillLevels[skillId] ?? 1;
    const essenceCost = getSkillUpgradeEssenceCost(lv);
    const goldCost = getSkillUpgradeGoldCost(lv);
    if (state.skillEssence < essenceCost || state.gold < goldCost) {
      showToast(
        state.skillEssence < essenceCost
          ? `Need ${essenceCost} Essence`
          : `Need ${goldCost}G`
      );
      return;
    }
    sound.playUpgrade();

    setState((prev) => ({
      ...prev,
      gold: prev.gold - goldCost,
      skillEssence: prev.skillEssence - essenceCost,
      skillLevels: {
        ...prev.skillLevels,
        [skillId]: lv + 1,
      },
    }));
    showToast(`${sk.name} → Lv.${lv + 1}`);
  };

  // Quick Upgrade Skills: upgrades strictly the lowest-level unlocked skills for the active/focused class
  // until all are equal in level, then proceeds upward until Essence or Gold is exhausted.
  const handleQuickUpgradeSkills = (targetClass: HeroClassId = state.heroClass) => {
    const pool = SKILLS.filter(
      (s) =>
        s.origin === 'Light' &&
        s.classType === targetClass &&
        state.unlockedSkills.includes(s.id)
    );
    if (pool.length === 0) {
      showToast('No unlocked skills to upgrade');
      return;
    }

    const nextLevels: Record<string, number> = { ...state.skillLevels };
    let nextEssence = state.skillEssence;
    let nextGold = state.gold;
    let upgradedCount = 0;

    while (upgradedCount < 500) {
      const minLv = Math.min(...pool.map((sk) => nextLevels[sk.id] ?? 1));
      const targetSkill = pool.find((sk) => (nextLevels[sk.id] ?? 1) === minLv);
      if (!targetSkill) break;

      const essenceCost = getSkillUpgradeEssenceCost(minLv);
      const goldCost = getSkillUpgradeGoldCost(minLv);
      if (nextEssence < essenceCost || nextGold < goldCost) break;

      nextEssence -= essenceCost;
      nextGold -= goldCost;
      nextLevels[targetSkill.id] = minLv + 1;
      upgradedCount += 1;
    }

    if (upgradedCount === 0) {
      const minLv = Math.min(...pool.map((sk) => nextLevels[sk.id] ?? 1));
      const needEss = getSkillUpgradeEssenceCost(minLv);
      const needGold = getSkillUpgradeGoldCost(minLv);
      showToast(
        state.skillEssence < needEss
          ? `Need ${needEss} Essence for Lv.${minLv + 1}`
          : `Need ${needGold}G for Lv.${minLv + 1}`
      );
      return;
    }

    sound.playUpgrade();
    setState((prev) => ({
      ...prev,
      gold: nextGold,
      skillEssence: nextEssence,
      skillLevels: nextLevels,
    }));

    const minAfter = Math.min(...pool.map((sk) => nextLevels[sk.id] ?? 1));
    const maxAfter = Math.max(...pool.map((sk) => nextLevels[sk.id] ?? 1));
    const rangeLabel = minAfter === maxAfter ? `All Lv.${minAfter}` : `Lv.${minAfter}–${maxAfter}`;
    showToast(`Quick Skill Upgrade: +${upgradedCount} lv (${rangeLabel})`);
  };

  const handleAutoEquipSkills = () => {
    const res = autoEquipBestSkills(state);
    if (!res.changed) {
      showToast('Already using strongest skills');
      return;
    }
    sound.playUpgrade();
    setState(res.nextState);
    showToast('Equipped best skills for class');
  };

  // Unlocking new Light skills uses Skill Shards if any exist from legacy saves
  const handleUnlockSkillWithShards = (skillId: string) => {
    const sk = SKILLS.find((s) => s.id === skillId);
    if (!sk || sk.origin === 'Dark') return;
    if (state.unlockedSkills.includes(skillId)) return;
    const curShards = state.skillShards[skillId] ?? 0;
    const unlockCost = sk.unlockCostShards || 5;
    if (curShards < unlockCost) return;
    sound.playUpgrade();

    setState((prev) => {
      let nextEquipped = prev.equippedSkills;
      if (
        !sk.isUltimate &&
        sk.classType === prev.heroClass &&
        nextEquipped.length < 3 &&
        !nextEquipped.includes(skillId)
      ) {
        nextEquipped = [...nextEquipped, skillId];
      }
      return {
        ...prev,
        skillShards: { ...prev.skillShards, [skillId]: curShards - unlockCost },
        unlockedSkills: [...prev.unlockedSkills, skillId],
        equippedSkills: nextEquipped,
        skillLevels: {
          ...prev.skillLevels,
          [skillId]: 1,
        },
        skillRarities: {
          ...prev.skillRarities,
          [skillId]: prev.skillRarities?.[skillId] ?? 'common',
        },
        skillStars: {
          ...prev.skillStars,
          [skillId]: prev.skillStars?.[skillId] ?? 0,
        },
      };
    });
    showToast(`Unlocked ${sk.name}!`);
  };

  // Skill Shards (from duplicate skill pulls) add Stars (0->5) and Ascend Rarity (Common->???)
  const handleAscendSkill = (skillId: string) => {
    const sk = SKILLS.find((s) => s.id === skillId);
    if (!sk || sk.origin === 'Dark') return;
    if (!state.unlockedSkills.includes(skillId)) return;

    const rarity = state.skillRarities?.[skillId] ?? 'common';
    const stars = state.skillStars?.[skillId] ?? 0;
    const curShards = state.skillShards[skillId] ?? 0;

    if (stars < SKILL_MAX_STARS) {
      const cost = getSkillStarShardCost(rarity);
      if (curShards < cost) {
        showToast(`Need ${cost} ${sk.name} Shards`);
        return;
      }
      sound.playUpgrade();
      const nextStars = stars + 1;
      setState((prev) => ({
        ...prev,
        skillShards: { ...prev.skillShards, [skillId]: (prev.skillShards[skillId] ?? 0) - cost },
        skillStars: { ...prev.skillStars, [skillId]: nextStars },
      }));
      showToast(`${sk.name} → ${RARITY_CONFIG[rarity].label} ★${nextStars}`);
      return;
    }

    const nextRarity = getNextSkillRarity(rarity);
    if (!nextRarity) {
      showToast(`${sk.name} is at max Ascension (??? ★5)`);
      return;
    }

    const ascendCost = getSkillAscendShardCost(rarity);
    if (curShards < ascendCost) {
      showToast(`Need ${ascendCost} ${sk.name} Shards to Ascend`);
      return;
    }
    sound.playUpgrade();
    setState((prev) => ({
      ...prev,
      skillShards: { ...prev.skillShards, [skillId]: (prev.skillShards[skillId] ?? 0) - ascendCost },
      skillRarities: { ...prev.skillRarities, [skillId]: nextRarity },
      skillStars: { ...prev.skillStars, [skillId]: 0 },
    }));
    showToast(`${sk.name} Ascended → ${RARITY_CONFIG[nextRarity].label}!`);
  };

  const handleToggleEquipSkill = (skillId: string) => {
    const sk = SKILLS.find((s) => s.id === skillId);
    if (!sk || sk.origin === 'Dark' || sk.isUltimate || sk.classType !== state.heroClass) return;
    sound.playClick();
    setState((prev) => {
      const exists = prev.equippedSkills.includes(skillId);
      if (exists) {
        if (prev.equippedSkills.length <= 1) return prev;
        return { ...prev, equippedSkills: prev.equippedSkills.filter((id) => id !== skillId) };
      }
      const next = [...prev.equippedSkills, skillId].slice(-3);
      return { ...prev, equippedSkills: next };
    });
  };

  const handleSelectFamiliar = (id: string) => {
    if (!state.familiarUnlocked) return;
    sound.playClick();
    setState((prev) => ({ ...prev, activeFamiliarId: id }));
  };

  const handleTrainFamiliar = (id: string) => {
    if (!state.familiarUnlocked) return;
    const lv = state.ownedFamiliars[id] ?? 1;
    const cost = 220 * lv;
    if (state.gold < cost) return;
    sound.playUpgrade();
    setState((prev) => ({
      ...prev,
      gold: prev.gold - cost,
      ownedFamiliars: { ...prev.ownedFamiliars, [id]: lv + 1 },
    }));
  };

  const handlePromoteRank = () => {
    const rank = RANK_TIERS[Math.min(state.rankIndex, RANK_TIERS.length - 1)];
    if (state.level < rank.cap || state.rankIndex >= RANK_TIERS.length - 1) return;
    sound.playUpgrade();
    setState((prev) => ({ ...prev, rankIndex: prev.rankIndex + 1 }));
    showToast(`Promoted to ${RANK_TIERS[state.rankIndex + 1].name}!`);
  };

  const handleCollectIdle = (
    gold: number,
    exp: number,
    extras?: { ore?: number; essence?: number; shards?: number }
  ) => {
    const ore = extras?.ore ?? 0;
    const essence = extras?.essence ?? 0;
    const shards = extras?.shards ?? 0;
    sound.playUpgrade();
    setState((prev) => ({
      ...applyExpAndRewards(prev, gold, exp, shards),
      skillEssence: prev.skillEssence + essence,
      materials: {
        ...prev.materials,
        ore: prev.materials.ore + ore,
      },
      lastIdleCollectAt: Date.now(),
    }));
    const parts = [`${gold}G`, `${exp} EXP`];
    if (ore > 0) parts.push(`+${ore} Ore`);
    if (essence > 0) parts.push(`+${essence} Ess`);
    if (shards > 0) parts.push(`+${shards}✦`);
    showToast(`Collected: ${parts.join(' · ')}`);
  };

  const handleUpgradeSettlement = (settlementId: string) => {
    const hub = CONTINENTS.flatMap((c) => c.settlements).find((s) => s.id === settlementId);
    if (!hub || !isUpgradeableHubTier(hub.tier)) return;
    if (!isHubConquered(hub.id, hub.tier, state)) {
      showToast('Conquer this location first');
      return;
    }
    const curLv = Math.max(1, Math.min(MAX_HUB_UPGRADE_LEVEL, state.settlementLevels?.[hub.id] ?? 1));
    if (curLv >= MAX_HUB_UPGRADE_LEVEL) {
      showToast(`${hub.name} is Max Lv.${MAX_HUB_UPGRADE_LEVEL}`);
      return;
    }
    const cost = getHubUpgradeCost(hub.tier, curLv);
    if ((state.materials.wood ?? 0) < cost.wood) {
      showToast(`Need ${cost.wood} Wood (Dungeons)`);
      return;
    }
    if ((state.materials.stone ?? 0) < cost.stone) {
      showToast(`Need ${cost.stone} Stone (Dungeons)`);
      return;
    }
    if (state.gold < cost.gold) {
      showToast(`Need ${cost.gold}G`);
      return;
    }
    sound.playUpgrade();
    setState((prev) => ({
      ...prev,
      gold: prev.gold - cost.gold,
      materials: {
        ...prev.materials,
        wood: Math.max(0, (prev.materials.wood ?? 0) - cost.wood),
        stone: Math.max(0, (prev.materials.stone ?? 0) - cost.stone),
      },
      settlementLevels: {
        ...(prev.settlementLevels ?? {}),
        [hub.id]: curLv + 1,
      },
    }));
    showToast(`${hub.name} Lv.${curLv + 1} (+Wagon)`);
  };

  const handleRestCampfire = () => {
    sound.playUpgrade();
    setState((prev) => ({ ...prev, energy: 300 }));
    showToast('Rested at Campfire (300 Energy)');
  };

  const handleSetPrayerFocus = (cls: HeroClassId) => {
    sound.playClick();
    setState((prev) => ({ ...prev, prayerFocusClass: cls }));
  };

  const handleExchangeSeal = () => {
    if (state.starShards < SEAL_SHARD_COST) return;
    sound.playUpgrade();
    setState((prev) => ({
      ...prev,
      starShards: prev.starShards - SEAL_SHARD_COST,
      prayerSeals: prev.prayerSeals + 1,
    }));
    showToast(`Converted ${SEAL_SHARD_COST.toLocaleString()}✦ → 1 Prayer Seal`);
  };

  const handlePray = (count: 1 | 10): PrayerRewardItem[] | null => {
    if (state.prayerSeals < count) return null;
    sound.playUpgrade();

    const focusClass = state.prayerFocusClass ?? state.heroClass;
    const pool = SKILLS.filter((s) => s.classType === focusClass && s.origin === 'Light');
    const results: PrayerRewardItem[] = [];

    let nextPity = state.prayerPity;
    const nextShards = { ...state.skillShards };
    let nextUnlocked = [...state.unlockedSkills];
    let nextEquippedSkills = [...state.equippedSkills];
    const nextLevels = { ...state.skillLevels };
    const nextRarities = { ...state.skillRarities };
    const nextStars = { ...state.skillStars };

    for (let i = 0; i < count; i++) {
      nextPity += 1;
      const isPityTrigger = nextPity >= 50;
      if (isPityTrigger) nextPity = 0;

      const lockedPool = pool.filter((s) => !nextUnlocked.includes(s.id));
      const picked =
        lockedPool.length > 0 && (isPityTrigger || Math.random() < 0.22)
          ? lockedPool[Math.floor(Math.random() * lockedPool.length)]
          : pool[Math.floor(Math.random() * pool.length)];

      const alreadyUnlocked = nextUnlocked.includes(picked.id);
      let shardsGained = 0;
      const essenceGained = 0;
      let unlockedNow = false;

      if (alreadyUnlocked) {
        // Duplicate skill pulls convert strictly into Skill Shards (NOT Skill Essence)
        shardsGained = isPityTrigger ? 3 : Math.random() < 0.15 ? 2 : 1;
        nextShards[picked.id] = (nextShards[picked.id] ?? 0) + shardsGained;
      } else {
        // Unlocks the new skill directly at Common 0★ Lv.1
        nextUnlocked.push(picked.id);
        nextLevels[picked.id] = nextLevels[picked.id] ?? 1;
        nextRarities[picked.id] = nextRarities[picked.id] ?? 'common';
        nextStars[picked.id] = nextStars[picked.id] ?? 0;
        unlockedNow = true;
        if (
          !picked.isUltimate &&
          picked.classType === state.heroClass &&
          nextEquippedSkills.length < 3 &&
          !nextEquippedSkills.includes(picked.id)
        ) {
          nextEquippedSkills.push(picked.id);
        }
      }

      results.push({
        skillId: picked.id,
        name: picked.name,
        element: picked.element,
        shardsGained,
        essenceGained,
        unlockedNow,
        isFeatured: isPityTrigger || unlockedNow,
      });
    }

    setState((prev) => ({
      ...prev,
      prayerSeals: prev.prayerSeals - count,
      prayersToday: prev.prayersToday + count,
      prayerPity: nextPity,
      skillShards: nextShards,
      skillRarities: nextRarities,
      skillStars: nextStars,
      unlockedSkills: nextUnlocked,
      equippedSkills: nextEquippedSkills,
      skillLevels: nextLevels,
      statsTracker: { ...prev.statsTracker, prayers: prev.statsTracker.prayers + count },
    }));

    return results;
  };

  const handleClaimQuest = (questId: string) => {
    const q = QUESTS.find((item) => item.id === questId);
    if (!q || state.claimedQuests.includes(questId)) return;
    sound.playUpgrade();
    setState((prev) => ({
      ...applyExpAndRewards(prev, q.rewardGold, q.rewardExp, q.rewardShards),
      prayerSeals: prev.prayerSeals + (q.rewardSeals ?? 0),
      skillEssence: prev.skillEssence + (q.rewardEssence ?? 0),
      materials: {
        ...prev.materials,
        ore: prev.materials.ore + (q.rewardOre ?? 0),
      },
      claimedQuests: [...prev.claimedQuests, questId],
    }));
    showToast(`Claimed ${q.title}`);
  };

  const handleChallengeBoss = (stage: StageDef) => {
    sound.playSkill(state.heroClass);
    setActiveLocale(null);
    setTrialStage(stage);
    setActiveTab('portal');
  };

  const handleTravelToContinent = (continentId: string) => {
    setState((prev) => ({ ...prev, currentContinentId: continentId }));
  };

  const handleUseContinentFunction = (continent: ContinentDef) => {
    const fn = continent.specialFunction;
    if (!fn || state.currentContinentId !== continent.id) return;
    if (state.gold < fn.goldCost) {
      showToast(`Need ${fn.goldCost}G`);
      return;
    }

    if (fn.id === 'sunforge_temper') {
      const allSlots: EquipSlot[] = ['weapon', 'offhand', 'helm', 'armor', 'boots'];
      const pickedSlot = allSlots[Math.floor(Math.random() * allSlots.length)];
      const nextLv = (state.slotLevels?.[pickedSlot] ?? 1) + 1;
      sound.playUpgrade();
      setState((prev) => ({
        ...prev,
        gold: prev.gold - fn.goldCost,
        slotLevels: {
          ...prev.slotLevels,
          [pickedSlot]: (prev.slotLevels?.[pickedSlot] ?? 1) + 1,
        },
        statsTracker: { ...prev.statsTracker, enhances: prev.statsTracker.enhances + 1 },
      }));
      const slotLabel = pickedSlot.charAt(0).toUpperCase() + pickedSlot.slice(1);
      showToast(`Tempered ${slotLabel} → +${nextLv}`);
    } else if (fn.id === 'tidal_charter') {
      sound.playUpgrade();
      setState((prev) => ({
        ...applyExpAndRewards(prev, 0, 60, 5),
        skillEssence: prev.skillEssence + 5,
        gold: prev.gold - fn.goldCost,
      }));
      showToast('Charter: +5 Essence · +5✦ · +60 EXP');
    }
  };

  const handleBattleContinent = (continent: ContinentDef) => {
    sound.playSkill(state.heroClass);
    setMapExpanded(false);
    setActiveLocale(null);
    setState((prev) => ({ ...prev, currentContinentId: continent.id }));
    const cp = continent.recommendedCp;
    const bossStats = getWorldBossStats(cp);
    const isChaos = continent.id === 'chaos';
    setTrialStage({
      id: 99,
      code: continent.name.slice(0, 4).toUpperCase(),
      name: continent.name,
      biome: continent.biome,
      element: isChaos ? 'Chaos' : 'Water',
      recommendedCp: cp,
      enemyName: isChaos ? 'Chaos-Rift Vanguard' : 'Tide-Blight Thrall',
      bossName: `${continent.harbingerName}, ${continent.harbingerTitle.replace('Harbinger · ', '')}`,
      enemyHp: bossStats.enemyHp,
      enemyAtk: bossStats.enemyAtk,
      goldReward: Math.max(35, Math.round(cp * 0.04)),
      expReward: Math.max(45, Math.round(cp * 0.05)),
      shardReward: 8,
      continentId: continent.id,
      locationId: isChaos ? 'chaos_spire' : 'pelagos_sanctuary',
      enemyTier: isChaos ? 'overlord' : 'continent_boss',
      bossTier: isChaos ? 'overlord' : 'continent_boss',
      bossArchetype: isChaos ? 'overlord' : 'harbinger',
      bossElement: isChaos ? 'Chaos' : 'Water',
    });
    setActiveTab('portal');
  };

  const handleEnterDungeon = (settlement: SettlementDef) => {
    sound.playSkill(state.heroClass);
    setMapExpanded(false);
    setActiveLocale(null);
    setState((prev) => ({ ...prev, currentContinentId: 'water' }));
    const cp = settlement.recommendedCp ?? 3800;
    const bossStats = getWorldBossStats(cp);
    setTrialStage({
      id: 6,
      code: 'FROS',
      name: settlement.name,
      biome: 'shrine',
      element: 'Void',
      recommendedCp: cp,
      enemyName: 'Rime-Bound Sentinel',
      bossName: settlement.bossName ?? 'Valkor, Void-Warden',
      enemyHp: bossStats.enemyHp,
      enemyAtk: bossStats.enemyAtk,
      goldReward: Math.max(45, Math.round(cp * 0.04)),
      expReward: Math.max(55, Math.round(cp * 0.05)),
      shardReward: 9,
      woodReward: 10,
      stoneReward: 10,
      contractId: 'contract_frostcrown',
      continentId: 'water',
      locationId: settlement.id,
      liberateNodeId: settlement.id,
      liberateOnClearId: settlement.id,
      encounterLabel: `${settlement.name} Liberated!`,
      enemyTier: 'boss',
      bossTier: 'boss',
      bossArchetype: 'general',
      bossElement: 'Void',
      isGeneralBoss: true,
    });
    setActiveTab('portal');
  };

  const handleStartEscort = (settlement: SettlementDef) => {
    sound.playSkill(state.heroClass);
    setMapExpanded(false);
    setActiveLocale(null);
    setState((prev) => ({ ...prev, currentContinentId: 'water' }));
    const cp = settlement.recommendedCp ?? 1050;
    const escortStats = getWorldBossStats(Math.round(cp * 0.9));
    setTrialStage({
      id: 4,
      code: 'ESCT',
      name: `${settlement.name} Route`,
      biome: 'ruins',
      element: 'Shadow',
      recommendedCp: cp,
      enemyName: 'Corsair Sea-Raider',
      bossName: `${settlement.name} Ambush Captain`,
      enemyHp: escortStats.enemyHp,
      enemyAtk: escortStats.enemyAtk,
      goldReward: Math.max(25, Math.round(cp * 0.038)),
      expReward: Math.max(30, Math.round(cp * 0.046)),
      shardReward: 4,
      continentId: 'water',
      locationId: settlement.id,
      encounterLabel: `${settlement.name} Secured!`,
      enemyTier: 'miniboss',
      bossTier: 'miniboss',
      bossArchetype: 'corsair',
      bossElement: 'Shadow',
    });
    setActiveTab('portal');
  };

  const handleUseHubMarket = (settlement: SettlementDef) => {
    if (state.currentContinentId !== 'water') {
      showToast('Travel to Pelagos first');
      return;
    }

    if (settlement.id === 'valenport') {
      if (state.gold < 150) {
        showToast('Need 150G');
        return;
      }
      sound.playUpgrade();
      setState((prev) => ({
        ...applyExpAndRewards(prev, 0, 60, 5),
        skillEssence: prev.skillEssence + 5,
        gold: prev.gold - 150,
      }));
      showToast('Charter: +5 Essence · +5✦ · +60 EXP');
    } else if (settlement.id === 'reef_trade_city') {
      if (!state.familiarUnlocked || !state.activeFamiliarId) {
        showToast('Familiars unlock in Chapter 1');
        return;
      }
      if (state.gold < 220) {
        showToast('Need 220G');
        return;
      }
      const activePet = FAMILIARS.find((f) => f.id === state.activeFamiliarId);
      const curLv = state.ownedFamiliars[state.activeFamiliarId] ?? 1;
      sound.playUpgrade();
      setState((prev) => ({
        ...prev,
        gold: prev.gold - 220,
        ownedFamiliars: {
          ...prev.ownedFamiliars,
          [prev.activeFamiliarId!]: curLv + 1,
        },
      }));
      showToast(`${activePet?.name ?? 'Familiar'} Lv.${curLv + 1}!`);
    } else if (settlement.id === 'solstice_harbor') {
      if (state.gold < 150) {
        showToast('Need 150G');
        return;
      }
      const slots: EquipSlot[] = ['weapon', 'offhand', 'helm', 'armor', 'boots'];
      const slot = slots[Math.floor(Math.random() * slots.length)];
      const forged = rollLootFromTable(
        PROLOGUE_LOOT_TABLE,
        slot,
        1,
        state.heroClass,
        0
      );
      sound.playUpgrade();
      setState((prev) => ({
        ...prev,
        gold: prev.gold - 150,
        inventory: [forged, ...prev.inventory].slice(0, 40),
        codexGear: Array.from(new Set([...(prev.codexGear ?? []), ...resolveGearCodexTokens(forged)])),
      }));
      showToast(`Smithy Crafted: [T${forged.tier}] ${forged.name}`);
    }
  };

  const handleActivateShrine = (settlement: SettlementDef) => {
    if (state.activatedShrines.includes(settlement.id)) return;
    sound.playUpgrade();
    setState((prev) => ({
      ...applyExpAndRewards(prev, 0, 50, 5),
      skillEssence: prev.skillEssence + 5,
      activatedShrines: [...prev.activatedShrines, settlement.id],
    }));
    showToast(`${settlement.name} Awakened (+5% Gold/EXP · +5 Ess)`);
  };

  const handleSalvageWreck = (settlement: SettlementDef) => {
    const now = Date.now();
    const last = state.salvagedNodes[settlement.id] ?? 0;
    const remMs = 150_000 - (now - last);
    if (remMs > 0) {
      showToast(`Recovers in ${Math.ceil(remMs / 1000)}s`);
      return;
    }
    const foundGold = 18 + Math.floor(Math.random() * 14);
    const foundShards = 1 + (Math.random() < 0.5 ? 1 : 0);
    const foundOre = Math.random() < 0.35 ? 1 : 0;
    sound.playUpgrade();
    setState((prev) => ({
      ...applyExpAndRewards(prev, foundGold, 20, foundShards),
      materials: { ...prev.materials, ore: prev.materials.ore + foundOre },
      salvagedNodes: { ...prev.salvagedNodes, [settlement.id]: now },
    }));
    showToast(
      `Salvaged +${foundGold}G${foundOre > 0 ? ` · +${foundOre} Ore` : ''} · +${foundShards}✦`
    );
  };

  const handleInteractSmuggler = (action: 'unlock' | 'raid' | 'buy') => {
    if (action === 'unlock') {
      if (state.gold < 100) {
        showToast('Need 100G');
        return;
      }
      sound.playUpgrade();
      setState((prev) => ({
        ...prev,
        gold: prev.gold - 100,
        smugglerUnlocked: true,
      }));
      showToast("Smuggler's Cove unlocked!");
    } else if (action === 'buy') {
      if (!state.smugglerUnlocked) return;
      if (state.gold < 140) {
        showToast('Need 140G');
        return;
      }
      const slots: EquipSlot[] = ['weapon', 'offhand', 'helm', 'armor', 'boots'];
      const slot = slots[Math.floor(Math.random() * slots.length)];
      const relic = rollLootFromTable(
        PROLOGUE_LOOT_TABLE,
        slot,
        1,
        state.heroClass,
        0
      );
      sound.playUpgrade();
      setState((prev) => ({
        ...prev,
        gold: prev.gold - 140,
        inventory: [relic, ...prev.inventory].slice(0, 40),
        codexGear: Array.from(new Set([...(prev.codexGear ?? []), ...resolveGearCodexTokens(relic)])),
      }));
      showToast(`Bought: [T${relic.tier}] ${relic.name}`);
    } else {
      sound.playSkill(state.heroClass);
      setMapExpanded(false);
      setActiveLocale(null);
      setState((prev) => ({ ...prev, currentContinentId: 'water' }));
      const coveStats = getWorldBossStats(2300);
      setTrialStage({
        id: 5,
        code: 'COVE',
        name: "Smuggler's Cove",
        biome: 'ruins',
        element: 'Shadow',
        recommendedCp: 2300,
        enemyName: 'Corsair Cutthroat',
        bossName: 'Captain Marlowe, Black-Sail',
        enemyHp: coveStats.enemyHp,
        enemyAtk: coveStats.enemyAtk,
        goldReward: 85,
        expReward: 95,
        shardReward: 7,
        continentId: 'water',
        locationId: 'smugglers_cove',
        encounterLabel: "Smuggler's Cove Plundered!",
        enemyTier: 'miniboss',
        bossTier: 'miniboss',
        bossArchetype: 'corsair',
        bossElement: 'Shadow',
      });
      setActiveTab('portal');
    }
  };

  const handleRunContract = (contract: PelagosContractDef) => {
    if (state.completedContracts.includes(contract.id)) return;

    if (contract.kind === 'supply') {
      const cost = contract.goldCost ?? 100;
      if (state.gold < cost) {
        showToast(`Need ${cost}G`);
        return;
      }
      sound.playUpgrade();
      setState((prev) => ({
        ...applyExpAndRewards(prev, contract.rewardGold, contract.rewardExp, contract.rewardShards),
        materials: { ...prev.materials, ore: prev.materials.ore + 1 },
        gold: prev.gold - cost,
        completedContracts: [...prev.completedContracts, contract.id],
      }));
      showToast(`Completed: ${contract.hubName}`);
      return;
    }

    sound.playSkill(state.heroClass);
    setMapExpanded(false);
    setActiveLocale(null);
    setState((prev) => ({ ...prev, currentContinentId: 'water' }));
    const contractStats = getWorldBossStats(contract.recommendedCp);
    const isDungeon = contract.kind === 'dungeon';
    const isSeadrake = contract.id === 'contract_seadrakes';
    const contractElement = isDungeon ? 'Void' : isSeadrake ? 'Blight' : 'Ash';
    setTrialStage({
      id: isDungeon ? 6 : 4,
      code: isDungeon ? 'FROS' : 'CNTR',
      name: contract.hubName,
      biome: isDungeon ? 'shrine' : 'ruins',
      element: contractElement,
      recommendedCp: contract.recommendedCp,
      enemyName: contract.enemyName ?? 'Pelagos Raider',
      bossName: contract.bossName ?? contract.hubName,
      enemyHp: contractStats.enemyHp,
      enemyAtk: contractStats.enemyAtk,
      goldReward: Math.max(30, Math.round(contract.rewardGold / 2)),
      expReward: Math.max(40, Math.round(contract.rewardExp / 2)),
      shardReward: Math.max(3, Math.round(contract.rewardShards / 2)),
      woodReward: isDungeon ? 8 : undefined,
      stoneReward: isDungeon ? 8 : undefined,
      contractId: contract.id,
      continentId: 'water',
      locationId:
        contract.id === 'contract_frostcrown'
          ? 'frostcrown_spire'
          : contract.id === 'contract_seadrakes'
          ? 'shellcove'
          : 'outpost_ashen_fang',
      outpostId: contract.id === 'contract_ashenfang' ? 'outpost_ashen_fang' : undefined,
      liberateNodeId:
        contract.id === 'contract_frostcrown'
          ? 'frostcrown_spire'
          : contract.id === 'contract_ashenfang'
          ? 'outpost_ashen_fang'
          : undefined,
      encounterLabel: `Contract Complete: ${contract.hubName}`,
      enemyTier: isDungeon ? 'boss' : 'miniboss',
      bossTier: isDungeon ? 'boss' : 'miniboss',
      bossArchetype: isDungeon ? 'general' : isSeadrake ? 'beast' : 'corsair',
      bossElement: contractElement,
      isGeneralBoss: isDungeon,
    });
    setActiveTab('portal');
  };

  const handleRaidOutpost = (settlement: SettlementDef) => {
    sound.playSkill(state.heroClass);
    setMapExpanded(false);
    setActiveLocale(null);
    setState((prev) => ({ ...prev, currentContinentId: 'water' }));
    const cp = settlement.recommendedCp ?? 1400;
    const outpostStats = getWorldBossStats(cp);
    const outpostElement =
      settlement.id === 'outpost_rimeblight'
        ? 'Blight'
        : settlement.id === 'outpost_ashen_fang'
        ? 'Ash'
        : 'Shadow';
    const outpostArch =
      settlement.id === 'outpost_rimeblight'
        ? 'rime'
        : settlement.id === 'outpost_gloomwake'
        ? 'siege'
        : 'corsair';
    setTrialStage({
      id: cp >= 2800 ? 6 : cp >= 1600 ? 5 : 4,
      code: 'CAMP',
      name: settlement.name,
      biome: cp >= 2500 ? 'shrine' : 'ruins',
      element: outpostElement,
      recommendedCp: cp,
      enemyName: 'Eclipse Shadow-Raider',
      bossName: settlement.bossName ?? settlement.name,
      enemyHp: outpostStats.enemyHp,
      enemyAtk: outpostStats.enemyAtk,
      goldReward: Math.max(35, Math.round(cp * 0.04)),
      expReward: Math.max(45, Math.round(cp * 0.05)),
      shardReward: cp >= 2500 ? 7 : 5,
      continentId: 'water',
      locationId: settlement.id,
      outpostId: settlement.id,
      liberateNodeId: settlement.id,
      contractId: settlement.id === 'outpost_ashen_fang' ? 'contract_ashenfang' : undefined,
      encounterLabel: `${settlement.name} Purged!`,
      enemyTier: 'miniboss',
      bossTier: 'miniboss',
      bossArchetype: outpostArch,
      bossElement: outpostElement,
    });
    setActiveTab('portal');
  };

  const handleLiberateNode = (settlement: SettlementDef) => {
    sound.playSkill(state.heroClass);
    setMapExpanded(false);
    setActiveLocale(null);
    setState((prev) => ({ ...prev, currentContinentId: 'water' }));
    const cp = settlement.recommendedCp ?? (settlement.tier === 'city' ? 1800 : 1050);
    const nodeStats = getWorldBossStats(cp);
    const isSolstice = settlement.id === 'solstice_harbor';
    const isReef = settlement.id === 'reef_trade_city';
    const nodeElem = isSolstice
      ? 'Ash'
      : isReef
      ? 'Blight'
      : settlement.id === 'frostveil_outpost'
      ? 'Void'
      : 'Shadow';
    const nodeTier = settlement.tier === 'city' ? 'boss' : 'miniboss';
    const nodeArch = isSolstice
      ? 'general'
      : isReef
      ? 'corsair'
      : settlement.id === 'frostveil_outpost'
      ? 'rime'
      : settlement.id === 'lumenbrook'
      ? 'beast'
      : 'corsair';
    setTrialStage({
      id: cp >= 2800 ? 6 : cp >= 1600 ? 5 : 4,
      code: settlement.tier === 'city' ? 'CITY' : 'TOWN',
      name: settlement.name,
      biome: cp >= 2500 ? 'shrine' : 'ruins',
      element: nodeElem,
      recommendedCp: cp,
      enemyName: settlement.tier === 'city' ? 'Abyssal Vanguard' : 'Darkness Occupier',
      bossName: settlement.bossName ?? `${settlement.name} Warlord`,
      enemyHp: nodeStats.enemyHp,
      enemyAtk: nodeStats.enemyAtk,
      goldReward: Math.max(32, Math.round(cp * 0.04)),
      expReward: Math.max(42, Math.round(cp * 0.05)),
      shardReward: settlement.tier === 'city' ? 8 : 5,
      continentId: 'water',
      locationId: settlement.id,
      liberateNodeId: settlement.id,
      encounterLabel: `${settlement.name} Liberated!`,
      enemyTier: nodeTier,
      bossTier: nodeTier,
      bossArchetype: nodeArch,
      bossElement: nodeElem,
      isGeneralBoss: isSolstice,
    });
    setActiveTab('portal');
  };

  const handleReadLore = (settlement: SettlementDef) => {
    if (state.discoveredLore.includes(settlement.id)) return;
    sound.playUpgrade();
    setState((prev) => ({
      ...applyExpAndRewards(prev, 0, 50, 5),
      skillEssence: prev.skillEssence + 5,
      discoveredLore: [...prev.discoveredLore, settlement.id],
    }));
    showToast('Chronicle Discovered (+5 Ess · +5✦)');
  };

  const handleDefendPrologue = () => {
    sound.playSkill(state.heroClass);
    setMapExpanded(false);
    setActiveLocale(null);
    setState((prev) => ({ ...prev, currentContinentId: 'water' }));
    const cp = 550;
    const prologueStats = getWorldBossStats(cp);
    setTrialStage({
      id: 3,
      code: 'PRLG',
      name: 'Valenport Siege',
      biome: 'ruins',
      element: 'Ash',
      recommendedCp: cp,
      enemyName: 'Darkness Siegebreaker',
      bossName: 'Siegebreaker Vorn',
      enemyHp: prologueStats.enemyHp,
      enemyAtk: prologueStats.enemyAtk,
      goldReward: 40,
      expReward: 50,
      shardReward: 5,
      continentId: 'water',
      locationId: 'valenport',
      liberateNodeId: 'valenport_prologue',
      encounterLabel: 'Valenport Defended!',
      enemyTier: 'miniboss',
      bossTier: 'miniboss',
      bossArchetype: 'siege',
      bossElement: 'Ash',
    });
    setActiveTab('portal');
  };

  const handleExploreTiles = useCallback((localeId: string, tileKeys: string[]) => {
    setState((prev) => {
      const existing = prev.localeExplored[localeId] ?? [];
      const merged = Array.from(new Set([...existing, ...tileKeys]));
      if (merged.length === existing.length) return prev;
      return {
        ...prev,
        localeExplored: {
          ...prev.localeExplored,
          [localeId]: merged,
        },
      };
    });
  }, []);

  const handleGatherMaterial = useCallback(
    (material: keyof MaterialBag, amount: number, energyCost: number): boolean => {
      if (state.energy < energyCost) return false;
      setState((prev) => {
        if (prev.energy < energyCost) return prev;
        return {
          ...prev,
          energy: Math.max(0, prev.energy - energyCost),
          materials: {
            ...prev.materials,
            [material]: (prev.materials[material] ?? 0) + amount,
          },
        };
      });
      return true;
    },
    [state.energy]
  );

  const handleRestoreEnergy = useCallback((amount: number) => {
    setState((prev) => ({
      ...prev,
      energy: Math.min(300, prev.energy + amount),
    }));
  }, []);

  const handlePuzzleReward = useCallback(
    (_localeId: string, gold: number, shards: number) => {
      setState((prev) => ({
        ...applyExpAndRewards(prev, gold, 30, shards),
        skillEssence: prev.skillEssence + 4,
      }));
    },
    [applyExpAndRewards]
  );

  const handleCraftOreGear = () => {
    if (state.materials.ore < 6 || state.gold < 120) {
      showToast('Need 6 Ore & 120G');
      return;
    }
    const slots: EquipSlot[] = ['weapon', 'offhand', 'helm', 'armor', 'boots'];
    const slot = slots[Math.floor(Math.random() * slots.length)];
    const crafted = rollLootFromTable(
      PROLOGUE_LOOT_TABLE,
      slot,
      1,
      state.heroClass,
      0
    );
    sound.playUpgrade();
    setState((prev) => ({
      ...prev,
      gold: prev.gold - 120,
      materials: {
        ...prev.materials,
        ore: prev.materials.ore - 6,
      },
      inventory: [crafted, ...prev.inventory].slice(0, 40),
      codexGear: Array.from(new Set([...(prev.codexGear ?? []), ...resolveGearCodexTokens(crafted)])),
    }));
    showToast(`Forged: [T${crafted.tier}] ${crafted.name}`);
  };

  const handleOreEnhanceBest = () => {
    const slots = (['weapon', 'offhand', 'helm', 'armor', 'boots'] as EquipSlot[])
      .map((slot) => ({ slot, level: state.slotLevels?.[slot] ?? 1 }))
      .sort((a, b) => a.level - b.level);

    const affordable = slots.find((entry) =>
      canAffordGearUpgrade(getSlotUpgradeCost(entry.level), state.materials, state.gold)
    );
    if (!affordable) {
      const sample = slots[0];
      const sampleCost = getSlotUpgradeCost(sample.level);
      if (sampleCost.astralOre > state.materials.astralOre) {
        showToast('Need Astral Ore');
      } else if (sampleCost.refinedOre > state.materials.refinedOre) {
        showToast(`Need ${sampleCost.refinedOre} Refined Ore for +${sample.level + 1}`);
      } else if (sampleCost.ore > state.materials.ore) {
        showToast(`Need ${sampleCost.ore} Ore`);
      } else {
        showToast(`Need ${sampleCost.gold}G`);
      }
      return;
    }

    handleEnhanceSlot(affordable.slot);
  };

  const handleStartLocaleEncounter = (settlement: SettlementDef, isBoss: boolean) => {
    sound.playSkill(state.heroClass);
    setActiveLocale(null);
    const cp = settlement.recommendedCp ?? 650;
    if (isBoss) {
      if (settlement.tier === 'dungeon') {
        handleEnterDungeon(settlement);
      } else if (settlement.tier === 'outpost') {
        handleRaidOutpost(settlement);
      } else {
        handleLiberateNode(settlement);
      }
      return;
    }
    const patrolCp = Math.round(cp * 0.7);
    setTrialStage({
      id: 2,
      code: 'ZONE',
      name: settlement.name,
      biome: 'ruins',
      element: 'Shadow',
      recommendedCp: patrolCp,
      enemyName: 'Corsair Patrol',
      bossName: `${settlement.name} Scout`,
      enemyHp: Math.max(95, Math.round(patrolCp * 0.24)),
      enemyAtk: Math.max(14, Math.round(patrolCp * 0.026)),
      goldReward: Math.max(18, Math.round(patrolCp * 0.032)),
      expReward: Math.max(25, Math.round(patrolCp * 0.04)),
      shardReward: 2,
      continentId: 'water',
      locationId: settlement.id,
      encounterLabel: `Cleared ${settlement.name} Patrol`,
      enemyTier: 'regular',
      bossTier: 'regular',
      bossArchetype: 'corsair',
      bossElement: 'Shadow',
    });
    setActiveTab('portal');
  };

  const handleSetCombatMode = (mode: CombatMode) => {
    sound.playClick();
    setState((prev) => ({ ...prev, combatMode: mode }));
  };

  const canUpgradeAnySkill = SKILLS.some((s) => {
    if (s.origin === 'Dark' || s.classType !== state.heroClass) return false;
    const unlocked = state.unlockedSkills.includes(s.id);
    if (unlocked) {
      const lv = state.skillLevels[s.id] ?? 1;
      const canLevel =
        state.skillEssence >= getSkillUpgradeEssenceCost(lv) &&
        state.gold >= getSkillUpgradeGoldCost(lv);
      const rarity = state.skillRarities?.[s.id] ?? 'common';
      const stars = state.skillStars?.[s.id] ?? 0;
      const shards = state.skillShards[s.id] ?? 0;
      const canAscend =
        stars < SKILL_MAX_STARS
          ? shards >= getSkillStarShardCost(rarity)
          : Boolean(getNextSkillRarity(rarity)) && shards >= getSkillAscendShardCost(rarity);
      return canLevel || canAscend;
    }
    const shardCost = s.unlockCostShards || 5;
    return (state.skillShards[s.id] ?? 0) >= shardCost;
  });

  const canUpgradeFamiliar =
    state.familiarUnlocked &&
    Object.entries(state.ownedFamiliars).some(([, lv]) => state.gold >= 220 * lv);

  const hasQuestAlert = QUESTS.some((q) => {
    if (state.claimedQuests.includes(q.id)) return false;
    const metricVal =
      q.metric === 'kills'
        ? state.statsTracker.kills
        : q.metric === 'enhances'
        ? state.statsTracker.enhances
        : q.metric === 'prayers'
        ? state.statsTracker.prayers
        : q.metric === 'bosses'
        ? state.statsTracker.bosses
        : state.highestStage;
    return metricVal >= q.target;
  });

  const hasSanctuaryAlert =
    state.prayerSeals > 0 || Date.now() - state.lastIdleCollectAt > 30 * 1000;
  const isMapViewVisible = (activeTab === 'map' || activeTab === 'character') && !activeLocale;
  const isWorldMapPaused =
    !isMapViewVisible || Boolean(trialStage) || drawer !== 'none' || Boolean(selectedSlot);

  const isLocaleLiberated = (s: SettlementDef) =>
    !s.occupiedByDarkness ||
    state.reclaimedContinents.includes('water') ||
    state.liberatedNodes.includes(s.id) ||
    state.clearedOutposts.includes(s.id);

  const prologueCleared =
    state.reclaimedContinents.includes('water') ||
    state.liberatedNodes.includes('valenport_prologue');

  return (
    <div className="min-h-screen bg-[#131720] bg-halftone-dark text-[#EEF2F7] pb-24 lg:pb-8">
      <header className="hidden lg:flex max-w-7xl mx-auto px-6 pt-5 pb-3 items-center justify-between gap-8">
        <span className="text-lg font-extrabold tracking-tight font-pixel text-white whitespace-nowrap shrink-0">
          Sword X Staff
        </span>

        <nav className="flex items-center gap-6 text-xs font-bold font-pixel text-slate-400">
          <button
            type="button"
            onClick={() => setActiveTab('map')}
            className={`whitespace-nowrap shrink-0 ${
              activeTab === 'map' || activeTab === 'character' ? 'text-sky-300' : 'hover:text-[#B9D86A]'
            }`}
          >
            World Map
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('portal')}
            className={`whitespace-nowrap shrink-0 ${
              activeTab === 'portal' ? 'text-[#B9D86A]' : 'hover:text-[#B9D86A]'
            }`}
          >
            Adventure
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('settlement')}
            className={`whitespace-nowrap shrink-0 ${
              activeTab === 'settlement' || activeTab === 'sanctuary'
                ? 'text-pink-300'
                : 'hover:text-[#B9D86A]'
            }`}
          >
            Settlement
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('tome')}
            className={`whitespace-nowrap shrink-0 ${
              activeTab === 'tome' ? 'text-[#B9D86A]' : 'hover:text-[#B9D86A]'
            }`}
          >
            Quests
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('arena')}
            className={`whitespace-nowrap shrink-0 ${
              activeTab === 'arena' ? 'text-amber-300' : 'hover:text-[#B9D86A]'
            }`}
          >
            Trials
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('codex')}
            className={`whitespace-nowrap shrink-0 ${
              activeTab === 'codex' ? 'text-[#B9D86A]' : 'hover:text-[#B9D86A]'
            }`}
          >
            Codex
          </button>
        </nav>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setActiveTab('portal');
          }}
          className="px-4 py-1.5 rounded-lg bg-[#B9D86A] text-[#0B0E14] text-xs font-extrabold font-pixel whitespace-nowrap shrink-0"
        >
          Battle
        </button>
      </header>

      <ResourceHeaderBar state={state} />

      <main className="max-w-xl mx-auto lg:max-w-7xl lg:px-6 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start lg:pt-3">
        <div className="lg:col-span-5">
          <div className={activeTab === 'character' ? 'block' : 'hidden lg:block'}>
            <CharacterStage
              state={state}
              stats={stats}
              onSelectSlot={(slot) => {
                sound.playClick();
                setSelectedSlot(slot);
              }}
              onOpenSkill={() => {
                sound.playClick();
                setDrawer('skill');
              }}
              onOpenClass={() => {
                sound.playClick();
                setDrawer('class');
              }}
              onOpenFamiliar={() => {
                sound.playClick();
                setDrawer('familiar');
              }}
              onOpenOutfit={() => {
                sound.playClick();
                setDrawer('outfit');
              }}
              onOpenStatsDetail={() => {
                sound.playClick();
                setDrawer('stats');
              }}
              onOpenProfile={() => {
                sound.playClick();
                setShowProfile(true);
              }}
              onPromoteRank={handlePromoteRank}
              onAutoEquip={handleAutoEquip}
              onQuickUpgradeGear={handleQuickUpgradeGear}
              onToggleSound={() => setState((p) => ({ ...p, soundEnabled: !p.soundEnabled }))}
              canUpgradeAnySkill={canUpgradeAnySkill}
              canUpgradeFamiliar={canUpgradeFamiliar}
            />
          </div>

          <BottomDock
            activeTab={activeTab}
            onSelectTab={(tab) => {
              sound.playClick();
              setActiveTab(tab);
            }}
            heroClass={state.heroClass}
            outfitId={state.outfitId}
            equipped={state.equipped}
            hasSanctuaryAlert={hasSanctuaryAlert}
            hasQuestAlert={hasQuestAlert}
          />
        </div>

        <div
          className={`lg:col-span-7 px-3 pt-3 lg:px-0 lg:pt-0 ${
            activeTab === 'character' ? 'hidden lg:block' : 'block'
          }`}
        >
          <div className={isMapViewVisible ? 'block' : 'hidden'}>
            <WorldMap3D
              currentContinentId={state.currentContinentId}
              reclaimedContinents={state.reclaimedContinents}
              activatedShrines={state.activatedShrines}
              salvagedNodes={state.salvagedNodes}
              completedContracts={state.completedContracts}
              clearedOutposts={state.clearedOutposts}
              liberatedNodes={state.liberatedNodes}
              discoveredLore={state.discoveredLore}
              smugglerUnlocked={state.smugglerUnlocked}
              heroClass={state.heroClass}
              outfitId={state.outfitId}
              equipped={state.equipped}
              combatPower={stats.combatPower}
              gold={state.gold}
              wood={state.materials.wood ?? 0}
              stone={state.materials.stone ?? 0}
              settlementLevels={state.settlementLevels ?? {}}
              isExpanded={mapExpanded}
              isPaused={isWorldMapPaused}
              onToggleExpand={() => setMapExpanded((v) => !v)}
              onEnterLocale={(settlement) => {
                sound.playClick();
                setMapExpanded(false);
                setActiveLocale(settlement);
              }}
              onTravelToContinent={handleTravelToContinent}
              onBattleContinent={handleBattleContinent}
              onUseContinentFunction={handleUseContinentFunction}
              onEnterDungeon={handleEnterDungeon}
              onStartEscort={handleStartEscort}
              onUseHubMarket={handleUseHubMarket}
              onActivateShrine={handleActivateShrine}
              onSalvageWreck={handleSalvageWreck}
              onInteractSmuggler={handleInteractSmuggler}
              onRunContract={handleRunContract}
              onRaidOutpost={handleRaidOutpost}
              onLiberateNode={handleLiberateNode}
              onReadLore={handleReadLore}
              onDefendPrologue={handleDefendPrologue}
              onUpgradeSettlement={handleUpgradeSettlement}
            />
          </div>

          {(activeTab === 'map' || activeTab === 'character') && activeLocale && (
            <LocaleMapView
              settlement={activeLocale}
              state={state}
              isLiberated={isLocaleLiberated(activeLocale)}
              prologueCleared={prologueCleared}
              onExit={() => setActiveLocale(null)}
              onExploreTiles={handleExploreTiles}
              onGatherMaterial={handleGatherMaterial}
              onRestoreEnergy={handleRestoreEnergy}
              onPuzzleReward={handlePuzzleReward}
              onCraftOreGear={handleCraftOreGear}
              onOreEnhanceBest={handleOreEnhanceBest}
              onAutoEquip={handleAutoEquip}
              onOpenSkills={() => setDrawer('skill')}
              onOpenClass={() => setDrawer('class')}
              onUseHubMarket={handleUseHubMarket}
              onDefendPrologue={handleDefendPrologue}
              onStartEncounter={handleStartLocaleEncounter}
            />
          )}

          {activeTab === 'tome' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('tome')}
                  className="px-3.5 py-1.5 rounded-xl bg-[#B9D86A] text-[#0B0E14] text-xs font-extrabold font-pixel"
                >
                  Quests
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('arena')}
                  className="px-3.5 py-1.5 rounded-xl bg-[#1B202C] border border-slate-700 text-slate-300 hover:text-white text-xs font-extrabold font-pixel"
                >
                  Trials
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('codex')}
                  className="px-3.5 py-1.5 rounded-xl bg-[#1B202C] border border-slate-700 text-slate-300 hover:text-white text-xs font-extrabold font-pixel"
                >
                  Codex
                </button>
              </div>
              <QuestsView state={state} onClaimQuest={handleClaimQuest} />
            </div>
          )}

          {activeTab === 'settlement' && (
            <SettlementView
              state={state}
              stats={stats}
              onCollectIdle={handleCollectIdle}
              onRestCampfire={handleRestCampfire}
              onUpgradeSettlement={handleUpgradeSettlement}
              onPray={handlePray}
              onSetPrayerFocus={handleSetPrayerFocus}
              onExchangeSeal={handleExchangeSeal}
              onUnlockSkillWithShards={handleUnlockSkillWithShards}
              onUpgradeSkill={handleUpgradeSkill}
              onQuickUpgradeSkills={handleQuickUpgradeSkills}
              onAscendSkill={handleAscendSkill}
              onSmeltRefinedOre={handleSmeltRefinedOre}
              onBuyOre={handleBuyOre}
              onQuickUpgradeGear={handleQuickUpgradeGear}
              onEquipItem={handleEquipItem}
              onSellItem={handleSellItem}
              onSalvageItem={handleSalvageItem}
              onAutoEquip={handleAutoEquip}
              onSellAllLower={handleSellAllLower}
              onSalvageAllLower={handleSalvageAllLower}
              onNavigate={(tab) => {
                sound.playClick();
                setActiveTab(tab);
              }}
            />
          )}

          {activeTab === 'sanctuary' && (
            <SanctuaryView
              state={state}
              onBackToSettlement={() => setActiveTab('settlement')}
              onCollectIdle={handleCollectIdle}
              onRestCampfire={handleRestCampfire}
              onPray={handlePray}
              onSetPrayerFocus={handleSetPrayerFocus}
              onExchangeSeal={handleExchangeSeal}
              onUnlockSkillWithShards={handleUnlockSkillWithShards}
              onUpgradeSkill={handleUpgradeSkill}
              onQuickUpgradeSkills={handleQuickUpgradeSkills}
              onAutoEquipSkills={handleAutoEquipSkills}
              onAscendSkill={handleAscendSkill}
              onSmeltRefinedOre={handleSmeltRefinedOre}
              onBuyOre={handleBuyOre}
              onEquipItem={handleEquipItem}
              onSellItem={handleSellItem}
              onSalvageItem={handleSalvageItem}
              onAutoEquip={handleAutoEquip}
              onSellAllLower={handleSellAllLower}
              onSalvageAllLower={handleSalvageAllLower}
            />
          )}

          {activeTab === 'arena' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('tome')}
                  className="px-3.5 py-1.5 rounded-xl bg-[#1B202C] border border-slate-700 text-slate-300 hover:text-white text-xs font-extrabold font-pixel"
                >
                  Quests
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('arena')}
                  className="px-3.5 py-1.5 rounded-xl bg-[#B9D86A] text-[#0B0E14] text-xs font-extrabold font-pixel"
                >
                  Trials
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('codex')}
                  className="px-3.5 py-1.5 rounded-xl bg-[#1B202C] border border-slate-700 text-slate-300 hover:text-white text-xs font-extrabold font-pixel"
                >
                  Codex
                </button>
              </div>
              <TrialsView
                stats={stats}
                highestStage={state.highestStage}
                onChallengeBoss={handleChallengeBoss}
              />
            </div>
          )}

          {activeTab === 'codex' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('tome')}
                  className="px-3.5 py-1.5 rounded-xl bg-[#1B202C] border border-slate-700 text-slate-300 hover:text-white text-xs font-extrabold font-pixel"
                >
                  Quests
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('arena')}
                  className="px-3.5 py-1.5 rounded-xl bg-[#1B202C] border border-slate-700 text-slate-300 hover:text-white text-xs font-extrabold font-pixel"
                >
                  Trials
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('codex')}
                  className="px-3.5 py-1.5 rounded-xl bg-[#B9D86A] text-[#0B0E14] text-xs font-extrabold font-pixel"
                >
                  Codex
                </button>
              </div>
              <CodexView state={state} />
            </div>
          )}

          {activeTab === 'portal' && (
            <BattleArena
              state={state}
              stats={stats}
              trialStage={trialStage}
              onExitTrial={() => setTrialStage(null)}
              onToggleAuto={() => setState((p) => ({ ...p, autoBattle: !p.autoBattle }))}
              onSetCombatMode={handleSetCombatMode}
              onSelectStage={(stageId) => {
                setTrialStage(null);
                setState((p) => ({
                  ...p,
                  currentStage: Math.max(1, Math.min(STAGES.length, stageId)),
                }));
              }}
              onVictoryRewards={handleVictoryRewards}
              onKillCount={handleKillCount}
            />
          )}
        </div>
      </main>

      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#10141C] text-[#B9D86A] text-xs font-bold font-pixel shadow-xl border-2 border-[#B9D86A] pointer-events-none">
          {toast}
        </div>
      )}

      {selectedSlot && (
        <EquipmentModal
          slot={selectedSlot}
          state={state}
          onClose={() => setSelectedSlot(null)}
          onEnhance={handleEnhanceSlot}
          onQuickUpgradeGear={handleQuickUpgradeGear}
          onUnequip={handleUnequipSlot}
          onEquip={handleEquipItem}
          onAutoEquip={handleAutoEquip}
          onSell={handleSellItem}
          onSalvage={handleSalvageItem}
          onOpenCodex={() => {
            sound.playClick();
            setSelectedSlot(null);
            setActiveTab('codex');
          }}
        />
      )}

      {drawer === 'class' && (
        <ClassModal state={state} onClose={() => setDrawer('none')} onSwitchClass={handleSwitchClass} />
      )}

      {drawer === 'skill' && (
        <SkillModal
          state={state}
          onClose={() => setDrawer('none')}
          onUpgradeSkill={handleUpgradeSkill}
          onQuickUpgradeSkills={() => handleQuickUpgradeSkills(state.heroClass)}
          onAutoEquipSkills={handleAutoEquipSkills}
          onAscendSkill={handleAscendSkill}
          onUnlockSkillWithShards={handleUnlockSkillWithShards}
          onToggleEquipSkill={handleToggleEquipSkill}
        />
      )}

      {drawer === 'familiar' && (
        <FamiliarModal
          state={state}
          onClose={() => setDrawer('none')}
          onSelectFamiliar={handleSelectFamiliar}
          onTrainFamiliar={handleTrainFamiliar}
        />
      )}

      {drawer === 'outfit' && (
        <OutfitModal
          state={state}
          onClose={() => setDrawer('none')}
          onSelectOutfit={(id) => {
            sound.playClick();
            setState((p) => ({ ...p, outfitId: id }));
          }}
        />
      )}

      {drawer === 'stats' && (
        <StatsModal stats={stats} state={state} onClose={() => setDrawer('none')} />
      )}

      {showProfile && (
        <ProfileModal
          state={state}
          onClose={() => setShowProfile(false)}
          onRename={(name) => setState((p) => ({ ...p, heroName: name }))}
          onResetSave={() => {
            const fresh = createInitialState();
            setState(fresh);
            setTrialStage(null);
            setActiveLocale(null);
            showToast('Started fresh at Lv.1');
          }}
        />
      )}
    </div>
  );
}
