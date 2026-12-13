import React from 'react';
import {
  ArrowUp,
  Lock,
  Plus,
  Search,
  Shirt,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ComputedStats, EquipSlot, GameState } from '../types/game';
import {
  FAMILIARS,
  HERO_CLASSES,
  RARITY_CONFIG,
  RANK_TIERS,
  canAffordGearUpgrade,
  getExpForNextLevel,
  getSlotUpgradeCost,
} from '../data/gameData';
import { formatCompact } from '../utils/format';
import { ClassCrest, FamiliarSprite, GearIcon, HeroSprite } from './GameArt';
import { ResourceSprite } from './ResourceArt';

interface CharacterStageProps {
  state: GameState;
  stats: ComputedStats;
  onSelectSlot: (slot: EquipSlot) => void;
  onOpenSkill: () => void;
  onOpenClass: () => void;
  onOpenFamiliar: () => void;
  onOpenOutfit: () => void;
  onOpenStatsDetail: () => void;
  onOpenProfile: () => void;
  onPromoteRank: () => void;
  onAutoEquip: () => void;
  onQuickUpgradeGear?: () => void;
  onToggleSound: () => void;
  canUpgradeAnySkill: boolean;
  canUpgradeFamiliar: boolean;
}

const SLOT_SHORT_LABELS: Record<EquipSlot, string> = {
  weapon: 'WPN',
  offhand: 'OFF',
  helm: 'HLM',
  armor: 'ARM',
  boots: 'BTS',
};

export const CharacterStage: React.FC<CharacterStageProps> = ({
  state,
  stats,
  onSelectSlot,
  onOpenSkill,
  onOpenClass,
  onOpenFamiliar,
  onOpenOutfit,
  onOpenStatsDetail,
  onOpenProfile,
  onPromoteRank,
  onAutoEquip,
  onQuickUpgradeGear,
  onToggleSound,
  canUpgradeAnySkill,
  canUpgradeFamiliar,
}) => {
  const cls = HERO_CLASSES[state.heroClass];
  const rank = RANK_TIERS[Math.min(state.rankIndex, RANK_TIERS.length - 1)];
  const expNeeded = getExpForNextLevel(state.level);
  const expPct = Math.min(100, Math.round((state.exp / expNeeded) * 100));
  const activeFamiliar =
    state.familiarUnlocked && state.activeFamiliarId
      ? FAMILIARS.find((f) => f.id === state.activeFamiliarId) ?? null
      : null;
  const canPromote = state.level >= rank.cap && state.rankIndex < RANK_TIERS.length - 1;

  const renderSlotButton = (slot: EquipSlot) => {
    const item = state.equipped[slot];
    const slotLv = state.slotLevels?.[slot] ?? 1;
    const upgradeCost = getSlotUpgradeCost(slotLv);
    const canEnhance = canAffordGearUpgrade(upgradeCost, state.materials, state.gold);

    if (!item) {
      const hasBagSpare = state.inventory.some(
        (g) => g.slot === slot && (g.classVariant === 'neutral' || g.classVariant === state.heroClass)
      );
      return (
        <button
          key={slot}
          type="button"
          onClick={() => onSelectSlot(slot)}
          aria-label={`${slot}: Empty +${slotLv}`}
          className={`pixel-btn group relative w-[62px] h-[62px] rounded-2xl border-2 border-dashed ${
            hasBagSpare ? 'border-[#B9D86A]/80 bg-[#1B241E]/85' : 'border-slate-600/75 bg-[#121620]/85'
          } flex flex-col items-center justify-center hover:border-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400`}
        >
          <Plus className={`w-4 h-4 ${hasBagSpare ? 'text-[#B9D86A]' : 'text-slate-500'}`} />
          <span className="mt-0.5 text-[9px] font-bold font-mono-num text-slate-500">
            {SLOT_SHORT_LABELS[slot]}
          </span>
          <span className="absolute -bottom-1.5 -right-1.5 px-1.5 py-0.5 rounded bg-[#0B0E14] text-amber-200 text-[10px] font-bold font-mono-num leading-none border border-slate-600">
            +{slotLv}
          </span>
          {canEnhance && (
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 w-4 h-4 rounded bg-sky-500 border-2 border-[#0B0E14] flex items-center justify-center"
            >
              <ArrowUp className="w-2.5 h-2.5 text-white stroke-[3]" />
            </span>
          )}
        </button>
      );
    }

    const rarity = RARITY_CONFIG[item.rarity];

    return (
      <button
        key={slot}
        type="button"
        onClick={() => onSelectSlot(slot)}
        aria-label={`${slot}: ${item.name} +${slotLv}`}
        className={`pixel-btn group relative w-[62px] h-[62px] rounded-2xl border-[3px] ${rarity.ring} bg-[#121620] flex items-center justify-center hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400`}
      >
        <GearIcon slot={slot} variant={item.styleVariant} tier={item.tier ?? 0} size={44} />
        <span className="absolute -bottom-1.5 -right-1.5 px-1.5 py-0.5 rounded bg-[#0B0E14] text-amber-200 text-[10px] font-bold font-mono-num leading-none border border-slate-600">
          +{slotLv}
        </span>
        {canEnhance && (
          <span
            aria-hidden="true"
            className="absolute -top-1 -right-1 w-4 h-4 rounded bg-sky-500 border-2 border-[#0B0E14] flex items-center justify-center"
          >
            <ArrowUp className="w-2.5 h-2.5 text-white stroke-[3]" />
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="relative flex flex-col bg-[#1B202C] rounded-none lg:rounded-2xl overflow-hidden border-2 border-[#0B0E14] pixel-panel">
      {/* Twilight Pixel Meadow Stage */}
      <div className="relative pt-3 pb-4 px-3.5 bg-gradient-to-b from-[#171E36] via-[#222E4D] to-[#1B202C]">
        <svg
          viewBox="0 0 128 72"
          preserveAspectRatio="none"
          shapeRendering="crispEdges"
          className="pixelated absolute inset-x-0 top-0 w-full h-72 pointer-events-none select-none opacity-95"
        >
          <rect x="14" y="8" width="1" height="1" fill="#E2E8F0" />
          <rect x="34" y="5" width="1" height="1" fill="#FDE68A" />
          <rect x="64" y="9" width="1" height="1" fill="#93C5FD" />
          <rect x="88" y="6" width="1" height="1" fill="#E2E8F0" />
          <rect x="114" y="11" width="1" height="1" fill="#FDE68A" />
          <rect x="48" y="15" width="1" height="1" fill="#CBD5E1" />
          <rect x="96" y="18" width="1" height="1" fill="#93C5FD" />
          <rect x="103" y="8" width="5" height="5" fill="#FEF08A" />
          <rect x="105" y="9" width="4" height="3" fill="#171E36" />

          <polygon points="0,42 18,26 38,39 60,29 82,41 106,24 128,38 128,72 0,72" fill="#1D263E" />
          <rect x="0" y="45" width="128" height="27" fill="#233E38" />
          <rect x="8" y="43" width="42" height="4" fill="#294A41" />
          <rect x="74" y="44" width="48" height="4" fill="#294A41" />
          <rect x="0" y="50" width="128" height="10" fill="#2C5245" />
          <rect x="22" y="52" width="3" height="1" fill="#4ADE80" opacity="0.45" />
          <rect x="58" y="55" width="4" height="1" fill="#4ADE80" opacity="0.4" />
          <rect x="95" y="51" width="3" height="1" fill="#4ADE80" opacity="0.45" />
          <rect x="0" y="60" width="128" height="4" fill="#212E36" />
          <rect x="0" y="64" width="128" height="8" fill="#1B202C" />
        </svg>

        {/* Top HUD Bar */}
        <div className="relative z-10 flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onOpenProfile}
              className="relative w-12 h-12 rounded-xl bg-[#272F42] border-2 border-[#0B0E14] shadow-sm shrink-0 overflow-visible hover:brightness-110 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              title="Hero Profile"
            >
              <div className="w-full h-full rounded-lg overflow-hidden flex items-center justify-center pt-1">
                <HeroSprite heroClass={state.heroClass} outfitId={state.outfitId} equipped={state.equipped} size={52} />
              </div>
              <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[#0B0E14] text-amber-200 text-[9px] font-bold font-mono-num whitespace-nowrap border border-slate-600">
                Lv.{state.level}
              </span>
            </button>

            <div className="min-w-0">
              <button
                type="button"
                onClick={onOpenProfile}
                className="text-left text-xs font-bold font-pixel text-white leading-tight truncate block max-w-[115px] hover:text-amber-300"
              >
                {state.heroName}
              </button>
              <div className="w-24 h-2 mt-1 rounded-xs bg-[#0B0E14] p-[1.5px] overflow-hidden border border-slate-700">
                <div
                  className="h-full bg-[#B9D86A] transition-all duration-300"
                  style={{ width: `${expPct}%` }}
                />
              </div>
              <div className="mt-1 flex items-center gap-2.5 text-[11px] font-bold font-mono-num">
                <span className="inline-flex items-center gap-1 text-amber-300">
                  <Swords className="w-3 h-3 shrink-0" />
                  <span>{formatCompact(stats.combatPower)}</span>
                </span>
                <span className="inline-flex items-center gap-1 text-sky-300" title="Exploration Energy">
                  <ResourceSprite kind="energy" size={13} />
                  <span>{state.energy}</span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={state.soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              className="w-8 h-8 rounded-lg bg-[#0B0E14]/80 border border-slate-700 flex items-center justify-center text-slate-200 hover:border-slate-500 transition-colors"
            >
              {state.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
            </button>
            <button
              type="button"
              onClick={onOpenOutfit}
              aria-label="Customize Outfit"
              className="w-8 h-8 rounded-lg bg-[#0B0E14]/80 border border-slate-700 flex items-center justify-center text-slate-200 hover:border-slate-500 transition-colors"
              title="Outfits & Appearance"
            >
              <Shirt className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Floating Pixel Class Crest & Title */}
        <div className="relative z-10 flex flex-col items-center mt-1 -mb-2">
          <ClassCrest heroClass={state.heroClass} />
          <span className="-mt-4 text-xs font-bold text-sky-200 tracking-wide font-pixel drop-shadow-sm">
            {cls.name}
          </span>
        </div>

        {/* Center Hero + 5 Gear Slots */}
        <div className="relative z-10 flex items-center justify-between mt-3 px-1 min-h-[220px]">
          <div className="flex flex-col gap-5 z-20">
            {renderSlotButton('weapon')}
            {renderSlotButton('offhand')}
          </div>

          <div className="relative flex-1 flex items-end justify-center pb-1">
            {activeFamiliar && (
              <div
                className="relative -mr-4 z-10 cursor-pointer"
                onClick={onOpenFamiliar}
                title="Inspect Familiar"
              >
                <FamiliarSprite
                  familiarId={activeFamiliar.id}
                  size={68}
                  bubbleText={activeFamiliar.bubbleText}
                />
              </div>
            )}
            <div className={`relative z-10 ${activeFamiliar ? '-ml-2' : ''}`}>
              <HeroSprite heroClass={state.heroClass} outfitId={state.outfitId} equipped={state.equipped} size={172} />
            </div>
          </div>

          <div className="flex flex-col gap-3.5 z-20">
            {renderSlotButton('helm')}
            {renderSlotButton('armor')}
            {renderSlotButton('boots')}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-end gap-1.5 mt-1">
          {onQuickUpgradeGear && (
            <button
              type="button"
              onClick={onQuickUpgradeGear}
              title="Upgrade lowest-level gear slots equally until resources run out"
              className="pixel-btn px-2.5 py-1 rounded-lg bg-sky-500 border-2 border-[#0B0E14] text-white text-[10px] font-extrabold whitespace-nowrap inline-flex items-center gap-1"
            >
              <ArrowUp className="w-3 h-3 stroke-[3]" />
              <span>Quick Gear</span>
            </button>
          )}
          <button
            type="button"
            onClick={onAutoEquip}
            className="pixel-btn px-3 py-1 rounded-lg bg-[#B9D86A] border-2 border-[#0B0E14] text-[#0B0E14] text-[10px] font-extrabold whitespace-nowrap"
          >
            Auto-Equip
          </button>
        </div>
      </div>

      {/* Middle Action Crest Trio: Skill · Class · Familiar */}
      <div className="relative px-4 pt-2 pb-3.5 bg-[#1B202C]">
        <div className="flex items-center justify-center gap-6">
          <div className="hidden sm:block h-0.5 w-10 bg-slate-700" />

          <button
            type="button"
            onClick={onOpenSkill}
            className="group relative flex flex-col items-center min-w-[56px] focus-visible:outline-none"
          >
            <div className="pixel-btn relative w-12 h-12 rounded-xl bg-[#27322A] border-2 border-[#B9D86A] flex items-center justify-center">
              <svg width="28" height="28" viewBox="0 0 16 16" shapeRendering="crispEdges" className="pixelated">
                <rect x="4" y="3" width="8" height="2" fill="#B9D86A" />
                <rect x="3" y="5" width="2" height="6" fill="#B9D86A" />
                <rect x="11" y="5" width="2" height="6" fill="#B9D86A" />
                <rect x="4" y="11" width="8" height="2" fill="#B9D86A" />
                <rect x="7" y="7" width="2" height="2" fill="#FDE047" />
              </svg>
              {canUpgradeAnySkill && (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded bg-sky-500 border-2 border-[#0B0E14] flex items-center justify-center">
                  <ArrowUp className="w-2.5 h-2.5 text-white stroke-[3]" />
                </span>
              )}
            </div>
            <span className="mt-1.5 text-[10px] font-bold font-pixel text-slate-200">Skill</span>
          </button>

          <button
            type="button"
            onClick={onOpenClass}
            className="group relative flex flex-col items-center min-w-[56px] focus-visible:outline-none"
          >
            <div className="pixel-btn relative w-12 h-12 rounded-xl bg-[#2E2D22] border-2 border-[#FBBF24] flex items-center justify-center">
              <svg width="28" height="28" viewBox="0 0 16 16" shapeRendering="crispEdges" className="pixelated">
                <rect x="2" y="4" width="5" height="8" fill="#FDE047" />
                <rect x="9" y="4" width="5" height="8" fill="#FBBF24" />
                <rect x="7" y="5" width="2" height="7" fill="#B45309" />
              </svg>
            </div>
            <span className="mt-1.5 text-[10px] font-bold font-pixel text-slate-200">Class</span>
          </button>

          <button
            type="button"
            onClick={onOpenFamiliar}
            className="group relative flex flex-col items-center min-w-[56px] focus-visible:outline-none"
          >
            <div
              className={`pixel-btn relative w-12 h-12 rounded-xl flex items-center justify-center border-2 ${
                state.familiarUnlocked
                  ? 'bg-[#27322A] border-[#4ADE80]'
                  : 'bg-[#1C212E] border-slate-600 opacity-75'
              }`}
            >
              <svg width="28" height="28" viewBox="0 0 16 16" shapeRendering="crispEdges" className="pixelated">
                <rect x="3" y="3" width="3" height="3" fill={state.familiarUnlocked ? '#4ADE80' : '#64748B'} />
                <rect x="10" y="3" width="3" height="3" fill={state.familiarUnlocked ? '#4ADE80' : '#64748B'} />
                <rect x="3" y="5" width="10" height="8" fill={state.familiarUnlocked ? '#86EFAC' : '#475569'} />
                <rect x="5" y="8" width="2" height="2" fill="#0B0E14" />
                <rect x="9" y="8" width="2" height="2" fill="#0B0E14" />
                <rect x="7" y="11" width="2" height="1" fill="#0B0E14" />
              </svg>
              {!state.familiarUnlocked ? (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded bg-slate-700 border-2 border-[#0B0E14] flex items-center justify-center">
                  <Lock className="w-2.5 h-2.5 text-slate-200" />
                </span>
              ) : (
                canUpgradeFamiliar && (
                  <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded bg-sky-500 border-2 border-[#0B0E14] flex items-center justify-center">
                    <ArrowUp className="w-2.5 h-2.5 text-white stroke-[3]" />
                  </span>
                )
              )}
            </div>
            <span className="mt-1.5 text-[10px] font-bold font-pixel text-slate-200">
              {state.familiarUnlocked ? 'Familiar' : 'Ch.1'}
            </span>
          </button>

          <div className="hidden sm:block h-0.5 w-10 bg-slate-700" />
        </div>

        {/* Level & Rank Crest Row */}
        <div className="mt-3.5 flex items-end justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-1.5">
                <span className="text-[11px] font-semibold text-slate-400 font-pixel">LV</span>
                <span className="text-2xl font-extrabold text-white font-mono-num leading-none">
                  {state.level}
                </span>
                <span className="text-xs font-bold text-slate-400 font-mono-num">/{rank.cap}</span>
              </div>
              <span className="text-[11px] font-semibold text-slate-400 font-mono-num">
                {formatCompact(state.exp)}/{formatCompact(expNeeded)}
              </span>
            </div>
            <div className="mt-1.5 h-2.5 w-full rounded-sm bg-[#0E121A] border border-slate-700 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-400 to-yellow-300 transition-all duration-300"
                style={{ width: `${expPct}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={canPromote ? onPromoteRank : onOpenClass}
            className={`pixel-btn shrink-0 flex items-center gap-2 px-2.5 py-1.5 rounded-xl border-2 transition-colors ${
              canPromote
                ? 'bg-violet-600 text-white border-violet-300'
                : 'bg-[#252B3B] text-white border-[#0B0E14] hover:border-slate-500'
            }`}
            title={canPromote ? 'Promote Rank!' : 'Current Rank Tier'}
          >
            <div
              className="w-7 h-7 rounded-md flex items-center justify-center text-white font-bold text-xs border border-black/30"
              style={{ backgroundColor: rank.badgeColor }}
            >
              ⚔
            </div>
            <div className="text-left leading-tight">
              <div className="text-[11px] font-bold font-pixel whitespace-nowrap">
                {canPromote ? 'Promote!' : rank.name}
              </div>
              <div className={`text-[10px] font-mono-num ${canPromote ? 'text-violet-100' : 'text-slate-400'}`}>
                ×{rank.bonusMult.toFixed(2)}
              </div>
            </div>
          </button>
        </div>

        {/* Stats Card */}
        <button
          type="button"
          onClick={onOpenStatsDetail}
          className="mt-3 w-full text-left rounded-xl bg-[#232938] border-2 border-[#0B0E14] overflow-hidden hover:border-slate-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <div className="flex items-center justify-between px-3 py-1.5 bg-[#191E29] border-b border-slate-700/80">
            <div className="flex items-center gap-1.5 text-[11px] font-bold font-pixel text-slate-200">
              <Search className="w-3.5 h-3.5 text-sky-400" />
              <span>Stats</span>
            </div>
            <span className="text-[11px] font-semibold text-amber-300 font-mono-num">
              Crit {stats.critRate}% · {stats.critDmg}% DMG
            </span>
          </div>
          <div className="grid grid-cols-4 divide-x divide-slate-700/80 py-2.5 text-center">
            <div>
              <div className="text-[10px] font-bold text-slate-400 font-pixel">ATK</div>
              <div className="text-sm sm:text-base font-extrabold text-white font-mono-num mt-0.5">
                {formatCompact(stats.atk)}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold text-slate-400 font-pixel">DEF</div>
              <div className="text-sm sm:text-base font-extrabold text-white font-mono-num mt-0.5">
                {formatCompact(stats.def)}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold text-slate-400 font-pixel">HP</div>
              <div className="text-sm sm:text-base font-extrabold text-white font-mono-num mt-0.5">
                {formatCompact(stats.maxHp)}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold text-slate-400 font-pixel">SPD</div>
              <div className="text-sm sm:text-base font-extrabold text-white font-mono-num mt-0.5">
                {formatCompact(stats.spd)}
              </div>
            </div>
          </div>
        </button>
      </div>
    </div>
  );
};
