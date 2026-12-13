import React, { useEffect, useState } from 'react';
import {
  ArrowUp,
  Backpack,
  Coins,
  Flame,
  Hammer,
  Lock,
  Pickaxe,
  Sparkles,
  Swords,
  Trash2,
} from 'lucide-react';
import {
  EquipSlot,
  GameState,
  GearItem,
  HeroClassId,
  SkillElement,
} from '../types/game';
import {
  HERO_CLASSES,
  RARITY_CONFIG,
  SEAL_SHARD_COST,
  SKILLS,
  SKILL_MAX_STARS,
  canEquipGear,
  getGearStats,
  getNextSkillRarity,
  getSkillAscendShardCost,
  getSkillScaling,
  getSkillStarShardCost,
  getSkillUpgradeEssenceCost,
  getSkillUpgradeGoldCost,
  getWagonIncomeSummary,
} from '../data/gameData';
import { formatCompact } from '../utils/format';
import { GearIcon } from './GameArt';
import { SkillEmblem } from './SkillEmblem';
import { OreLogo, ResourceSprite } from './ResourceArt';
import { PixelSanctuaryStage } from '../pixel/PixelSanctuaryStage';

export interface PrayerRewardItem {
  skillId: string;
  name: string;
  element: SkillElement;
  shardsGained: number;
  essenceGained: number;
  unlockedNow: boolean;
  isFeatured: boolean;
}

export type SanctuaryTab = 'prayer' | 'familiar' | 'camp';

interface SanctuaryViewProps {
  state: GameState;
  initialTab?: SanctuaryTab;
  onBackToSettlement?: () => void;
  onCollectIdle: (
    gold: number,
    exp: number,
    extras?: { ore?: number; essence?: number; shards?: number }
  ) => void;
  onRestCampfire: () => void;
  onPray: (count: 1 | 10) => PrayerRewardItem[] | null;
  onSetPrayerFocus: (cls: HeroClassId) => void;
  onExchangeSeal: () => void;
  onUnlockSkillWithShards: (skillId: string) => void;
  onUpgradeSkill: (skillId: string) => void;
  onQuickUpgradeSkills?: (cls: HeroClassId) => void;
  onAutoEquipSkills?: () => void;
  onAscendSkill: (skillId: string) => void;
  onSmeltRefinedOre: () => void;
  onBuyOre: () => void;
  onEquipItem: (item: GearItem) => void;
  onSellItem: (uid: string) => void;
  onSalvageItem: (uid: string) => void;
  onAutoEquip: () => void;
  onSellAllLower: () => { count: number; gold: number };
  onSalvageAllLower: () => { count: number; ore: number; refinedOre: number; shards: number };
}

type PrayerSubTab = 'altar' | 'exchange';

export const SanctuaryView: React.FC<SanctuaryViewProps> = ({
  state,
  initialTab = 'prayer',
  onBackToSettlement,
  onCollectIdle,
  onRestCampfire,
  onPray,
  onSetPrayerFocus,
  onExchangeSeal,
  onUnlockSkillWithShards,
  onUpgradeSkill,
  onQuickUpgradeSkills,
  onAutoEquipSkills,
  onAscendSkill,
  onSmeltRefinedOre,
  onBuyOre,
  onEquipItem,
  onSellItem,
  onSalvageItem,
  onAutoEquip,
  onSellAllLower,
  onSalvageAllLower,
}) => {
  const [activeTab, setActiveTab] = useState<SanctuaryTab>(initialTab);
  const [prayerSubTab, setPrayerSubTab] = useState<PrayerSubTab>('altar');
  const [now, setNow] = useState(Date.now());
  const [prayerResults, setPrayerResults] = useState<PrayerRewardItem[] | null>(null);
  const [prayBurst, setPrayBurst] = useState(0);
  const [bagMsg, setBagMsg] = useState<string | null>(null);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 2000);
    return () => clearInterval(id);
  }, []);

  const wagon = getWagonIncomeSummary(state, now);
  const goldPerMin = wagon.totalGoldPerMin;
  const expPerMin = wagon.totalExpPerMin;
  const idleGold = wagon.pendingGold;
  const idleExp = wagon.pendingExp;

  const focusClass = state.prayerFocusClass ?? state.heroClass;
  const focusLabel = HERO_CLASSES[focusClass].name;
  const pityRemaining = Math.max(1, 50 - state.prayerPity);

  const focusSkills = SKILLS.filter(
    (s) => s.classType === focusClass && s.origin === 'Light'
  );

  const handlePrayClick = (count: 1 | 10) => {
    const pulled = onPray(count);
    if (pulled) {
      setPrayerResults(pulled);
      setPrayBurst((c) => c + 1);
    }
  };

  const handleBulkSell = () => {
    const res = onSellAllLower();
    setBagMsg(
      res.count === 0
        ? 'No spare gear to sell.'
        : `Sold ${res.count} spares · +${formatCompact(res.gold)}G`
    );
    setTimeout(() => setBagMsg(null), 3000);
  };

  const handleBulkSalvage = () => {
    const res = onSalvageAllLower();
    setBagMsg(
      res.count === 0
        ? 'No spare gear to salvage.'
        : `Salvaged ${res.count} · +${res.ore} Ore${
            res.refinedOre > 0 ? ` · +${res.refinedOre} Refined` : ''
          } · +${res.shards}✦`
    );
    setTimeout(() => setBagMsg(null), 3000);
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Sanctuary Header + Resource Bar */}
      <div className="rounded-2xl bg-[#10141C] border-2 border-[#0B0E14] pixel-panel text-white p-3.5 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2.5">
          {onBackToSettlement && (
            <button
              type="button"
              onClick={onBackToSettlement}
              className="px-2.5 py-1.5 rounded-lg bg-[#1A202D] border border-slate-700 hover:border-[#B9D86A] text-xs font-extrabold text-slate-200 hover:text-white transition"
            >
              ← Settlement
            </button>
          )}
          <div>
            <h2 className="text-sm sm:text-base font-extrabold font-pixel text-amber-200">
              Sanctuary
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Prayers unlock Skills & convert duplicates into Shards for Ascension
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold font-mono-num flex-wrap">
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#1A202D] border border-slate-700 text-sky-300">
            <ResourceSprite kind="prayerSeals" size={15} />
            <span>{state.prayerSeals} Seals</span>
          </div>
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#1A202D] border border-slate-700 text-emerald-300">
            <ResourceSprite kind="skillEssence" size={15} />
            <span>{formatCompact(state.skillEssence)} Ess</span>
          </div>
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#1A202D] border border-slate-700 text-orange-300">
            <ResourceSprite kind="starShards" size={15} />
            <span>{formatCompact(state.starShards)}</span>
          </div>
        </div>
      </div>

      {/* Primary Sanctuary Tabs */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('prayer')}
          className={`pixel-btn py-2 px-2 rounded-xl border-2 text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
            activeTab === 'prayer'
              ? 'bg-[#B9D86A] border-[#0B0E14] text-[#0B0E14]'
              : 'bg-[#1B202C] border-[#0B0E14] text-slate-300 hover:text-white'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>Prayer</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('familiar')}
          className={`pixel-btn py-2 px-2 rounded-xl border-2 text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
            activeTab === 'familiar'
              ? 'bg-emerald-400 border-[#0B0E14] text-[#0B0E14]'
              : 'bg-[#1B202C] border-[#0B0E14] text-slate-300 hover:text-white'
          }`}
        >
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>Familiars</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('camp')}
          className={`pixel-btn py-2 px-2 rounded-xl border-2 text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
            activeTab === 'camp'
              ? 'bg-amber-400 border-[#0B0E14] text-[#0B0E14]'
              : 'bg-[#1B202C] border-[#0B0E14] text-slate-300 hover:text-white'
          }`}
        >
          <Flame className="w-3.5 h-3.5 shrink-0" />
          <span>Camp & Bag</span>
        </button>
      </div>

      {/* TAB 1: PRAYER ALTAR */}
      {activeTab === 'prayer' && (
        <div className="flex flex-col gap-3">
          {/* Goddess Altar Visual Stage */}
          <div className="relative rounded-2xl border-2 border-[#0B0E14] pixel-panel overflow-hidden bg-gradient-to-b from-[#17233E] via-[#27385C] to-[#1A1F2E]">
            <div className="relative z-10 flex items-center justify-between px-3.5 pt-3 gap-2 flex-wrap">
              <div className="flex items-center gap-2 bg-[#0B0E14]/80 border border-slate-700 rounded-xl px-2.5 py-1.5">
                <div className="w-6 h-6 rounded-lg bg-amber-500/20 border border-amber-400/60 flex items-center justify-center text-amber-300 text-xs font-extrabold">
                  ✦
                </div>
                <div className="leading-tight">
                  <div className="text-[10px] font-bold text-slate-300 font-mono-num">
                    {state.prayerPity}/50
                  </div>
                  <div className="text-[9px] text-amber-300">Light Chest</div>
                </div>
              </div>

              <div className="flex items-center p-0.5 rounded-xl bg-[#0B0E14]/85 border border-slate-700">
                {(['swordsman', 'mage'] as HeroClassId[]).map((clsId) => {
                  const active = focusClass === clsId;
                  return (
                    <button
                      key={clsId}
                      type="button"
                      onClick={() => onSetPrayerFocus(clsId)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition ${
                        active
                          ? 'bg-[#B9D86A] text-[#0B0E14]'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {HERO_CLASSES[clsId].name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="relative flex flex-col items-center justify-center pt-2 pb-3 px-4">
              <div className="w-full max-w-[420px] aspect-[280/128] rounded-xl overflow-hidden border-2 border-[#0B0E14] shadow-inner bg-[#0F172A]">
                <PixelSanctuaryStage mode="prayer" burstSignal={prayBurst} />
              </div>

              <div className="text-center mt-1">
                <div className="text-[11px] font-mono-num text-slate-300">
                  Prayers Today: <span className="text-white font-bold">{state.prayersToday}</span>
                </div>
                <div className="text-xs font-semibold text-amber-200 mt-0.5">
                  {pityRemaining} away from guaranteed <span className="font-bold text-white">{focusLabel}</span> Skill
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 w-full mt-3">
                <button
                  type="button"
                  disabled={state.prayerSeals < 1}
                  onClick={() => handlePrayClick(1)}
                  className="pixel-btn py-2.5 px-3 rounded-xl bg-slate-100 border-2 border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-40"
                >
                  <span>Pray ×1</span>
                  <span className="inline-flex items-center gap-1 font-mono-num px-1.5 py-0.5 rounded bg-[#0B0E14] text-sky-300 text-[10px]">
                    <ResourceSprite kind="prayerSeals" size={12} />
                    <span>1</span>
                  </span>
                </button>

                <button
                  type="button"
                  disabled={state.prayerSeals < 10}
                  onClick={() => handlePrayClick(10)}
                  className="pixel-btn py-2.5 px-3 rounded-xl bg-[#B9D86A] border-2 border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-40"
                >
                  <span>Pray ×10</span>
                  <span className="inline-flex items-center gap-1 font-mono-num px-1.5 py-0.5 rounded bg-[#0B0E14] text-[#B9D86A] text-[10px]">
                    <ResourceSprite kind="prayerSeals" size={12} />
                    <span>10</span>
                  </span>
                </button>
              </div>

              <div className="mt-2.5 flex items-center justify-between w-full px-3 py-2 rounded-xl bg-[#0B0E14]/70 border border-slate-700/80 text-xs">
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <ResourceSprite kind="starShards" size={14} />
                  <span>Forge Prayer Seal</span>
                </span>
                <button
                  type="button"
                  disabled={state.starShards < SEAL_SHARD_COST}
                  onClick={onExchangeSeal}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-sky-500 text-white font-extrabold font-mono-num disabled:opacity-40"
                >
                  <span>{SEAL_SHARD_COST.toLocaleString()}</span>
                  <ResourceSprite kind="starShards" size={12} />
                  <span>→ 1</span>
                  <ResourceSprite kind="prayerSeals" size={12} />
                </button>
              </div>
            </div>
          </div>

          {/* Prayer Result Drawer */}
          {prayerResults && (
            <div className="rounded-2xl bg-[#131722] border-2 border-amber-400/70 p-3.5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-extrabold font-pixel text-amber-300">
                  Blessing Received ({prayerResults.length})
                </span>
                <button
                  type="button"
                  onClick={() => setPrayerResults(null)}
                  className="text-xs font-bold text-slate-400 hover:text-white"
                >
                  Close
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {prayerResults.map((res, idx) => {
                  const sk = SKILLS.find((s) => s.id === res.skillId);
                  return (
                    <div
                      key={`${res.skillId}_${idx}`}
                      className={`flex items-center justify-between gap-2 p-2 rounded-xl border ${
                        res.unlockedNow || res.isFeatured
                          ? 'bg-amber-950/40 border-amber-400/70'
                          : 'bg-[#1B202C] border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {sk && (
                          <SkillEmblem
                            skill={sk}
                            size={36}
                            unlocked
                            rarity={state.skillRarities?.[sk.id] ?? 'common'}
                            stars={state.skillStars?.[sk.id] ?? 0}
                          />
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{res.name}</div>
                          <div className="text-[10px] font-mono-num text-slate-300">
                            {res.element}
                            {res.unlockedNow ? ' · New Unlock!' : ' · Duplicate'}
                          </div>
                        </div>
                      </div>
                      <div className="text-right font-mono-num shrink-0 leading-tight">
                        {res.shardsGained > 0 && (
                          <div className="text-[11px] font-extrabold text-amber-300">
                            +{res.shardsGained} Skill Shard{res.shardsGained > 1 ? 's' : ''}
                          </div>
                        )}
                        {res.unlockedNow && (
                          <div className="text-[10px] font-bold text-emerald-300">
                            Common 0★
                          </div>
                        )}
                        {res.essenceGained > 0 && (
                          <div className="text-[10px] font-bold text-emerald-300">
                            +{res.essenceGained} Essence
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Prayer Sub-Tabs: Altar Info | Skill Upgrade & Ascension */}
          <div className="rounded-2xl bg-[#1B202C] border-2 border-[#0B0E14] pixel-panel p-3.5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPrayerSubTab('altar')}
                  className={`px-3 py-1 rounded-lg text-xs font-extrabold ${
                    prayerSubTab === 'altar'
                      ? 'bg-sky-500 text-white'
                      : 'bg-[#131722] text-slate-400 hover:text-white'
                  }`}
                >
                  Altar Info
                </button>
                <button
                  type="button"
                  onClick={() => setPrayerSubTab('exchange')}
                  className={`px-3 py-1 rounded-lg text-xs font-extrabold ${
                    prayerSubTab === 'exchange'
                      ? 'bg-[#B9D86A] text-[#0B0E14]'
                      : 'bg-[#131722] text-slate-400 hover:text-white'
                  }`}
                >
                  Skills &amp; Ascend
                </button>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-mono-num font-bold">
                <span className="inline-flex items-center gap-1 text-amber-300">
                  <ResourceSprite kind="gold" size={14} />
                  <span>{formatCompact(state.gold)}</span>
                </span>
                <span className="inline-flex items-center gap-1 text-emerald-300">
                  <ResourceSprite kind="skillEssence" size={14} />
                  <span>{formatCompact(state.skillEssence)}</span>
                </span>
              </div>
            </div>

            {prayerSubTab === 'altar' ? (
              <div className="text-xs text-slate-300 leading-relaxed bg-[#131722] rounded-xl p-3 border border-slate-800">
                Prayer unlocks <span className="text-amber-300 font-bold">{focusLabel}</span> skills and converts duplicate pulls into{' '}
                <span className="text-sky-300 font-bold">Skill Shards</span>. Spend Skill Shards to add stars (5★ per tier) and ascend skills from{' '}
                <span className="text-slate-200 font-bold">Common</span> to <span className="rarity-rainbow-text font-bold">???</span>.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2">
                {(onQuickUpgradeSkills || onAutoEquipSkills) && (
                  <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#131722] border border-emerald-500/40 flex-wrap">
                    <span className="text-[11px] font-semibold text-slate-300">
                      Levels lowest {focusLabel} skills equally first
                    </span>
                    <div className="flex items-center gap-1.5">
                      {onAutoEquipSkills && focusClass === state.heroClass && (
                        <button
                          type="button"
                          onClick={onAutoEquipSkills}
                          className="pixel-btn px-2.5 py-1.5 rounded-lg bg-[#B9D86A] border border-[#0B0E14] text-[#0B0E14] text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Equip Best</span>
                        </button>
                      )}
                      {onQuickUpgradeSkills && (
                        <button
                          type="button"
                          onClick={() => onQuickUpgradeSkills(focusClass)}
                          className="pixel-btn px-2.5 py-1.5 rounded-lg bg-emerald-400 border border-[#0B0E14] text-[#0B0E14] text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0"
                        >
                          <ArrowUp className="w-3.5 h-3.5 stroke-[3]" />
                          <span>Quick Upgrade Skills</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
                {focusSkills.map((sk) => {
                  const unlocked = state.unlockedSkills.includes(sk.id);
                  const shards = state.skillShards[sk.id] ?? 0;
                  const unlockCost = sk.unlockCostShards || 5;
                  const lv = state.skillLevels[sk.id] ?? 1;
                  const rarity = state.skillRarities?.[sk.id] ?? 'common';
                  const stars = state.skillStars?.[sk.id] ?? 0;
                  const rarCfg = RARITY_CONFIG[rarity];
                  const nextRarity = getNextSkillRarity(rarity);
                  const starCost = getSkillStarShardCost(rarity);
                  const ascendCost = getSkillAscendShardCost(rarity);
                  const isMaxAscended = stars >= SKILL_MAX_STARS && !nextRarity;
                  const canAscendClick =
                    stars < SKILL_MAX_STARS
                      ? shards >= starCost
                      : Boolean(nextRarity) && shards >= ascendCost;

                  const scaled = getSkillScaling(sk, lv, rarity, stars);
                  const essenceCost = getSkillUpgradeEssenceCost(lv);
                  const goldCost = getSkillUpgradeGoldCost(lv);

                  return (
                    <div
                      key={sk.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-xl bg-[#131722] border border-slate-700"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <SkillEmblem
                          skill={sk}
                          size={40}
                          level={lv}
                          rarity={rarity}
                          stars={stars}
                          unlocked={unlocked}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate flex items-center gap-1.5 flex-wrap">
                            <span>{sk.name}</span>
                            {unlocked && (
                              <>
                                <span className={`text-[10px] font-extrabold ${rarCfg.text}`}>
                                  {rarCfg.label}
                                </span>
                                <span className="text-[10px] text-yellow-300 font-mono-num">
                                  {'★'.repeat(stars)}
                                  {'☆'.repeat(SKILL_MAX_STARS - stars)}
                                </span>
                                <span className="text-amber-300 font-mono-num">Lv.{lv}</span>
                              </>
                            )}
                          </div>
                          <div className="text-[11px] font-mono-num text-slate-400 flex items-center gap-1.5 flex-wrap">
                            <span>
                              {sk.element} · {scaled.flatAtk}+{scaled.atkPercent}% · {sk.cooldownTurns}T
                            </span>
                            {scaled.healPercent ? <span>· +{scaled.healPercent}% HP</span> : null}
                            {unlocked ? (
                              <span className="text-sky-300 font-bold">· Shards {shards}</span>
                            ) : (
                              <span className="text-slate-400">· Pray to Unlock</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {unlocked ? (
                        <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                          <button
                            type="button"
                            disabled={state.skillEssence < essenceCost || state.gold < goldCost}
                            onClick={() => onUpgradeSkill(sk.id)}
                            className="px-2 py-1.5 rounded-lg bg-emerald-400 text-[#0B0E14] text-[11px] font-extrabold font-mono-num inline-flex items-center gap-1 disabled:opacity-40 shrink-0"
                          >
                            <span>Lv+1</span>
                            <span className="inline-flex items-center gap-0.5">
                              <ResourceSprite kind="skillEssence" size={11} />
                              <span>{essenceCost}</span>
                            </span>
                            <span className="inline-flex items-center gap-0.5">
                              <ResourceSprite kind="gold" size={11} />
                              <span>{goldCost}</span>
                            </span>
                          </button>

                          {isMaxAscended ? (
                            <span className="px-2 py-1.5 rounded-lg bg-slate-800 text-amber-300 text-[10px] font-extrabold font-mono-num">
                              MAX ???
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={!canAscendClick}
                              onClick={() => onAscendSkill(sk.id)}
                              className={`px-2 py-1.5 rounded-lg text-[11px] font-extrabold font-mono-num inline-flex items-center gap-1 disabled:opacity-40 shrink-0 ${
                                stars >= SKILL_MAX_STARS
                                  ? 'bg-amber-400 text-[#0B0E14]'
                                  : 'bg-sky-500 text-white'
                              }`}
                            >
                              {stars >= SKILL_MAX_STARS && nextRarity ? (
                                <span>
                                  Ascend → {RARITY_CONFIG[nextRarity].label} ({ascendCost})
                                </span>
                              ) : (
                                <span>★+1 ({starCost} Shards)</span>
                              )}
                            </button>
                          )}
                        </div>
                      ) : shards >= unlockCost ? (
                        <button
                          type="button"
                          onClick={() => onUnlockSkillWithShards(sk.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-sky-500 text-white text-xs font-extrabold font-mono-num inline-flex items-center gap-1 shrink-0"
                        >
                          <span>Unlock ({unlockCost})</span>
                        </button>
                      ) : (
                        <span className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-400 text-[11px] font-bold shrink-0">
                          Locked
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: FAMILIAR NESTING GROVE (AWAKENS IN CHAPTER 1) */}
      {activeTab === 'familiar' && (
        <div className="rounded-2xl bg-[#1B202C] border-2 border-[#0B0E14] pixel-panel p-4 text-center flex flex-col items-center gap-3">
          <div className="w-full max-w-[420px] aspect-[280/128] rounded-xl overflow-hidden border-2 border-[#0B0E14] shadow-inner bg-[#0D1F1E]">
            <PixelSanctuaryStage mode="familiar" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold font-pixel text-emerald-300">
              Spirit Nesting Grove · Dormant
            </h3>
            <p className="text-xs text-slate-300 mt-1.5 max-w-sm leading-relaxed">
              Three ancient Spirit Eggs rest upon the mossy hearth-nest. Companion hatching awakens
              in <span className="text-white font-bold">Chapter 1</span> once you clear the Prologue.
            </p>
          </div>
          <span className="text-[11px] font-bold text-emerald-400">
            Awakens in Chapter 1 Patch
          </span>
        </div>
      )}

      {/* TAB 3: CAMPFIRE & ARMORY BAG */}
      {activeTab === 'camp' && (
        <div className="flex flex-col gap-3">
          {/* Campfire Rest & Idle Chest */}
          <div className="rounded-2xl bg-[#1B202C] border-2 border-[#0B0E14] pixel-panel p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-950/80 border-2 border-amber-500/60 flex items-center justify-center text-amber-400 shrink-0">
                  <Flame className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-extrabold font-pixel text-white">Campfire Hearth</div>
                  <div className="text-xs text-slate-400 font-mono-num mt-0.5">
                    +{goldPerMin}G/m · +{expPerMin} EXP/m · Energy {state.energy}/300
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={state.energy >= 300}
                  onClick={onRestCampfire}
                  className="pixel-btn px-3 py-2 rounded-xl bg-sky-500 border-2 border-[#0B0E14] text-white text-xs font-extrabold disabled:opacity-40 whitespace-nowrap"
                >
                  Rest (+Energy)
                </button>
                <button
                  type="button"
                  disabled={idleGold < 2 && idleExp < 2}
                  onClick={() => onCollectIdle(idleGold, idleExp)}
                  className="pixel-btn px-3 py-2 rounded-xl bg-[#B9D86A] border-2 border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold font-mono-num inline-flex items-center gap-1.5 disabled:opacity-40 whitespace-nowrap"
                >
                  <span>Collect</span>
                  <ResourceSprite kind="gold" size={14} />
                  <span>{formatCompact(idleGold)}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Field Forge & Ore Refinement */}
          <div className="rounded-2xl bg-[#1B202C] border-2 border-[#0B0E14] pixel-panel p-4">
            <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
              <div className="flex items-center gap-2">
                <Pickaxe className="w-4 h-4 text-sky-300" />
                <h3 className="text-xs font-extrabold font-pixel text-white">
                  Smithy & Ore Refinery
                </h3>
              </div>
              <span className="text-[10px] text-slate-400">
                +5/+10 Milestone Ore
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-3 text-[11px] font-mono-num">
              <div className="p-2.5 rounded-xl bg-[#131722] border border-amber-700/50 flex flex-col items-center text-center gap-1">
                <OreLogo tier="ore" size={42} />
                <div className="text-amber-200 font-bold leading-tight">Ore</div>
                <div className="text-xs font-extrabold text-white">{state.materials.ore}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#131722] border border-sky-700/60 flex flex-col items-center text-center gap-1">
                <OreLogo tier="refinedOre" size={42} />
                <div className="text-sky-300 font-bold leading-tight">Refined Ore</div>
                <div className="text-xs font-extrabold text-white">{state.materials.refinedOre}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#131722] border border-purple-700/60 flex flex-col items-center text-center gap-1">
                <OreLogo tier="astralOre" size={42} />
                <div className="text-purple-300 font-bold leading-tight">Astral Ore</div>
                <div className="text-xs font-extrabold text-white">{state.materials.astralOre}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                disabled={state.materials.ore < 8 || state.gold < 90}
                onClick={onSmeltRefinedOre}
                className="pixel-btn py-2 px-3 rounded-xl bg-sky-500 border-2 border-[#0B0E14] text-white text-xs font-extrabold font-mono-num flex items-center justify-center gap-2 disabled:opacity-40"
              >
                <span className="inline-flex items-center gap-1">
                  <ResourceSprite kind="refinedOre" size={16} />
                  <span>+1</span>
                </span>
                <span className="opacity-70">←</span>
                <span className="inline-flex items-center gap-1">
                  <ResourceSprite kind="ore" size={14} />
                  <span>8</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <ResourceSprite kind="gold" size={14} />
                  <span>90</span>
                </span>
              </button>
              <button
                type="button"
                disabled={state.gold < 120}
                onClick={onBuyOre}
                className="pixel-btn py-2 px-3 rounded-xl bg-amber-400 border-2 border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold font-mono-num flex items-center justify-center gap-2 disabled:opacity-40"
              >
                <span className="inline-flex items-center gap-1">
                  <ResourceSprite kind="ore" size={16} />
                  <span>+2</span>
                </span>
                <span className="opacity-60">·</span>
                <span className="inline-flex items-center gap-1">
                  <ResourceSprite kind="gold" size={14} />
                  <span>120</span>
                </span>
              </button>
            </div>
          </div>

          {/* Armory Bag */}
          <div className="rounded-2xl bg-[#1B202C] border-2 border-[#0B0E14] pixel-panel p-4">
            <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
              <div className="flex items-center gap-2">
                <Backpack className="w-4 h-4 text-amber-300" />
                <h3 className="text-xs font-extrabold font-pixel text-white">
                  Armory Bag ({state.inventory.length})
                </h3>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={onAutoEquip}
                  className="pixel-btn px-2.5 py-1.5 rounded-lg bg-[#B9D86A] border border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold whitespace-nowrap"
                >
                  Auto-Equip
                </button>
                <button
                  type="button"
                  onClick={handleBulkSell}
                  className="pixel-btn flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#252B3B] border border-slate-600 hover:border-amber-400 text-xs font-bold text-amber-300 whitespace-nowrap"
                >
                  <Coins className="w-3.5 h-3.5" />
                  <span>Sell Spares</span>
                </button>
                <button
                  type="button"
                  onClick={handleBulkSalvage}
                  className="pixel-btn flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#252B3B] border border-slate-600 hover:border-rose-400 text-xs font-bold text-slate-100 whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                  <span>Salvage</span>
                </button>
              </div>
            </div>

            {bagMsg && (
              <div className="mb-3 px-3 py-2 rounded-lg bg-emerald-950/70 border border-emerald-500/50 text-xs font-semibold text-emerald-300">
                {bagMsg}
              </div>
            )}

            {state.inventory.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400 flex flex-col items-center gap-1.5">
                <Swords className="w-5 h-5 text-slate-500" />
                <span>Bag is empty. Defeat enemies or explore locales for gear!</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 max-h-72 overflow-y-auto pr-1">
                {state.inventory.map((item) => {
                  const rar = RARITY_CONFIG[item.rarity];
                  const equippedSlot = state.equipped[item.slot as EquipSlot];
                  const slotLv = state.slotLevels?.[item.slot as EquipSlot] ?? 1;
                  const canEquip = canEquipGear(item, state.heroClass);
                  const gs = getGearStats(item, slotLv);
                  const statParts = [
                    gs.atk > 0 ? `ATK +${gs.atk}` : null,
                    gs.def > 0 ? `DEF +${gs.def}` : null,
                    gs.hp > 0 ? `HP +${gs.hp}` : null,
                    gs.spd > 0 ? `SPD +${gs.spd}` : null,
                  ].filter(Boolean);

                  return (
                    <div
                      key={item.uid}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#141822] border border-slate-700"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl border-2 ${rar.ring} bg-[#0B0E14] flex items-center justify-center shrink-0`}
                        >
                          <GearIcon slot={item.slot} variant={item.styleVariant} tier={item.tier ?? 0} size={28} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-white truncate">{item.name}</span>
                            {!canEquip && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-500/40 text-[9px] font-bold shrink-0">
                                {item.classVariant === 'swordsman' ? 'Sword Only' : 'Staff Only'}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono-num">
                            <span className={`font-bold ${rar.text}`}>{rar.label}</span> · T{item.tier ?? 0}{' '}
                            {equippedSlot ? `· Replaces ${equippedSlot.name}` : '· Slot Empty'}
                          </div>
                          <div className="text-[10px] text-slate-300 font-mono-num">
                            {statParts.join(' · ')}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onSellItem(item.uid)}
                          className="px-2 py-1.5 rounded-lg bg-[#252B3B] hover:bg-amber-900/60 text-amber-300 text-[11px] font-bold font-mono-num inline-flex items-center gap-1"
                          title={`Sell for ${rar.sellGold}`}
                        >
                          <ResourceSprite kind="gold" size={13} />
                          <span>{rar.sellGold}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onSalvageItem(item.uid)}
                          className="px-2 py-1.5 rounded-lg bg-[#252B3B] hover:bg-rose-900/60 text-slate-200 text-[11px] font-bold"
                          title={`Salvage for ${rar.salvageOre} Ore${
                            rar.salvageRefinedOre ? ` + ${rar.salvageRefinedOre} Refined` : ''
                          } + ${rar.salvageShards}✦`}
                        >
                          <Hammer className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={!canEquip}
                          onClick={() => onEquipItem(item)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#B9D86A] text-[#0B0E14] text-xs font-extrabold hover:brightness-105 disabled:opacity-30"
                        >
                          Equip
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
