import React, { useEffect, useRef, useState } from 'react';
import {
  Anvil,
  ArrowUp,
  Backpack,
  ChevronDown,
  ChevronUp,
  Coins,
  Compass,
  Egg,
  Flame,
  Hammer,
  Home,
  PackageOpen,
  Sparkles,
  Swords,
  Trash2,
  X,
} from 'lucide-react';
import {
  ComputedStats,
  EquipSlot,
  GameState,
  GearItem,
  HeroClassId,
  NavTab,
} from '../types/game';
import {
  MAX_HUB_UPGRADE_LEVEL,
  RARITY_CONFIG,
  STAGES,
  canEquipGear,
  getGearStats,
  getWagonIncomeSummary,
} from '../data/gameData';
import { formatCompact } from '../utils/format';
import { GearIcon } from './GameArt';
import { OreLogo, ResourceSprite } from './ResourceArt';
import { PrayerRewardItem, SanctuaryView } from './SanctuaryView';
import {
  HOMESTEAD_STATIONS,
  HomesteadStationId,
  PIXEL_HEIGHT,
  PIXEL_WIDTH,
  createHomesteadBackdrop,
  renderHomesteadFrame,
} from '../pixel/pixelHomestead';
import { sound } from '../utils/sound';

type StationId = Exclude<HomesteadStationId, 'dummy'>;

interface IdleExtras {
  ore?: number;
  essence?: number;
  shards?: number;
}

interface FloatingHit {
  id: number;
  val: number;
  crit: boolean;
  offsetX: number;
}

interface SettlementViewProps {
  state: GameState;
  stats: ComputedStats;
  onCollectIdle: (gold: number, exp: number, extras?: IdleExtras) => void;
  onRestCampfire: () => void;
  onPray: (count: 1 | 10) => PrayerRewardItem[] | null;
  onSetPrayerFocus: (cls: HeroClassId) => void;
  onExchangeSeal: () => void;
  onUnlockSkillWithShards: (skillId: string) => void;
  onUpgradeSkill: (skillId: string) => void;
  onQuickUpgradeSkills?: (cls: HeroClassId) => void;
  onAscendSkill: (skillId: string) => void;
  onSmeltRefinedOre: () => void;
  onBuyOre: () => void;
  onQuickUpgradeGear?: () => void;
  onEquipItem: (item: GearItem) => void;
  onSellItem: (uid: string) => void;
  onSalvageItem: (uid: string) => void;
  onAutoEquip: () => void;
  onSellAllLower: () => { count: number; gold: number };
  onSalvageAllLower: () => {
    count: number;
    ore: number;
    refinedOre: number;
    shards: number;
  };
  onNavigate: (tab: NavTab) => void;
  onUpgradeSettlement?: (settlementId: string) => void;
}

export const SettlementView: React.FC<SettlementViewProps> = ({
  state,
  stats,
  onCollectIdle,
  onRestCampfire,
  onUpgradeSettlement,
  onPray,
  onSetPrayerFocus,
  onExchangeSeal,
  onUnlockSkillWithShards,
  onUpgradeSkill,
  onQuickUpgradeSkills,
  onAscendSkill,
  onSmeltRefinedOre,
  onBuyOre,
  onQuickUpgradeGear,
  onEquipItem,
  onSellItem,
  onSalvageItem,
  onAutoEquip,
  onSellAllLower,
  onSalvageAllLower,
  onNavigate,
}) => {
  const [activeStation, setActiveStation] = useState<StationId | null>(null);
  const [hoveredStation, setHoveredStation] = useState<HomesteadStationId | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [bagMsg, setBagMsg] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());
  const [dummyHits, setDummyHits] = useState<FloatingHit[]>([]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hitIdRef = useRef(1);
  const hoveredRef = useRef<HomesteadStationId | null>(null);
  const dummyHitTimerRef = useRef(0);

  const activeStationRef = useRef<StationId | null>(activeStation);
  activeStationRef.current = activeStation;

  const statsRef = useRef(stats);
  statsRef.current = stats;

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 2000);
    return () => clearInterval(id);
  }, []);

  // Supply Wagon per-minute accumulation including small conquered hub tributes (max 8h)
  const wagon = getWagonIncomeSummary(state, now);
  const goldPerMin = wagon.totalGoldPerMin;
  const expPerMin = wagon.totalExpPerMin;
  const idleGold = wagon.pendingGold;
  const idleExp = wagon.pendingExp;
  const idleOre = wagon.pendingOre;
  const idleEssence = wagon.pendingEssence;
  const idleShards = wagon.pendingShards;

  const currentStageDef =
    STAGES.find((s) => s.id === state.currentStage) ?? STAGES[0];

  const hasCartReady =
    idleGold >= 2 || idleExp >= 2 || idleOre > 0 || idleEssence > 0 || idleShards > 0;
  const needsRest = state.energy < 300;
  const hasSealsReady = state.prayerSeals > 0;

  const triggerDummyStrike = () => {
    sound.playHit();
    dummyHitTimerRef.current = 0.32;
    const s = statsRef.current;
    const isCrit = Math.random() * 100 < s.critRate;
    const rawDmg = s.atk * (0.94 + Math.random() * 0.14);
    const dmg = Math.max(1, Math.round(isCrit ? rawDmg * (s.critDmg / 100) : rawDmg));
    const hid = hitIdRef.current++;
    const offsetX = Math.round((Math.random() - 0.5) * 28);
    setDummyHits((prev) => [...prev.slice(-4), { id: hid, val: dmg, crit: isCrit, offsetX }]);
    window.setTimeout(() => {
      setDummyHits((prev) => prev.filter((h) => h.id !== hid));
    }, 850);
  };

  const openStation = (id: HomesteadStationId) => {
    sound.playClick();
    if (id === 'dummy') {
      triggerDummyStrike();
    } else {
      setActiveStation(id);
    }
  };

  // Crisp 480x280 2D Pixel Homestead Canvas Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const backdrop = createHomesteadBackdrop();
    let raf = 0;
    let lastTs = performance.now();
    let elapsed = 0;

    const toVirtualCoords = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const vx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * PIXEL_WIDTH;
      const vy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * PIXEL_HEIGHT;
      return { vx, vy };
    };

    const hitTestStation = (vx: number, vy: number): HomesteadStationId | null => {
      for (let i = HOMESTEAD_STATIONS.length - 1; i >= 0; i--) {
        const st = HOMESTEAD_STATIONS[i];
        const [hx, hy, hw, hh] = st.hitBox;
        if (vx >= hx && vx <= hx + hw && vy >= hy && vy <= hy + hh) {
          return st.id;
        }
      }
      return null;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (activeStationRef.current) return;
      const { vx, vy } = toVirtualCoords(e);
      const next = hitTestStation(vx, vy);
      if (next !== hoveredRef.current) {
        hoveredRef.current = next;
        setHoveredStation(next);
        canvas.style.cursor = next ? 'pointer' : 'default';
      }
    };

    const onPointerLeave = () => {
      if (hoveredRef.current !== null) {
        hoveredRef.current = null;
        setHoveredStation(null);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (activeStationRef.current) return;
      const { vx, vy } = toVirtualCoords(e);
      const hitStation = hitTestStation(vx, vy);
      if (hitStation) {
        openStation(hitStation);
      }
    };

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('pointerup', onPointerUp);

    const tick = (nowTs: number) => {
      const dt = Math.min(0.05, (nowTs - lastTs) / 1000);
      lastTs = nowTs;
      elapsed += dt;

      if (dummyHitTimerRef.current > 0) {
        dummyHitTimerRef.current = Math.max(0, dummyHitTimerRef.current - dt);
      }

      renderHomesteadFrame(
        ctx,
        backdrop,
        elapsed,
        hoveredRef.current,
        dummyHitTimerRef.current
      );

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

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

  if (activeStation === 'sanctuary') {
    return (
      <SanctuaryView
        state={state}
        initialTab="prayer"
        onBackToSettlement={() => setActiveStation(null)}
        onCollectIdle={onCollectIdle}
        onRestCampfire={onRestCampfire}
        onPray={onPray}
        onSetPrayerFocus={onSetPrayerFocus}
        onExchangeSeal={onExchangeSeal}
        onUnlockSkillWithShards={onUnlockSkillWithShards}
        onUpgradeSkill={onUpgradeSkill}
        onQuickUpgradeSkills={onQuickUpgradeSkills}
        onAscendSkill={onAscendSkill}
        onSmeltRefinedOre={onSmeltRefinedOre}
        onBuyOre={onBuyOre}
        onEquipItem={onEquipItem}
        onSellItem={onSellItem}
        onSalvageItem={onSalvageItem}
        onAutoEquip={onAutoEquip}
        onSellAllLower={onSellAllLower}
        onSalvageAllLower={onSalvageAllLower}
      />
    );
  }

  const focusedStationId = hoveredStation;
  const focusedStation = focusedStationId
    ? HOMESTEAD_STATIONS.find((s) => s.id === focusedStationId) ?? null
    : null;

  // Only show floating markers over stations that actually have actionable notifications
  const actionAlerts: Partial<Record<HomesteadStationId, { text: string; tone: string }>> = {};
  if (hasSealsReady) {
    actionAlerts.sanctuary = {
      text: `${state.prayerSeals} Seal${state.prayerSeals > 1 ? 's' : ''} Ready`,
      tone: 'border-amber-300 text-amber-200 bg-[#10141C]',
    };
  }
  if (needsRest) {
    actionAlerts.lodge = {
      text: 'Rest · Restore Energy',
      tone: 'border-sky-400 text-sky-200 bg-[#10141C]',
    };
  }
  if (hasCartReady) {
    actionAlerts.cart = {
      text: `+${formatCompact(idleGold)}G Ready`,
      tone: 'border-[#B9D86A] text-[#B9D86A] bg-[#10141C]',
    };
  }

  return (
    <div className="relative w-full max-w-[980px] mx-auto aspect-[12/7] min-h-[380px] rounded-2xl border-2 border-[#0B0E14] pixel-panel overflow-hidden select-none bg-[#0B1222] shadow-2xl">
      {/* Crisp 480x280 2D Pixel Homestead Canvas */}
      <canvas
        ref={canvasRef}
        width={PIXEL_WIDTH}
        height={PIXEL_HEIGHT}
        className="w-full h-full block pixelated touch-none"
      />

      {/* Minimal Top-Left Homestead Title & Stage Tracker */}
      <div className="absolute top-3 left-3 z-20 flex flex-col gap-1.5 pointer-events-none">
        <div className="px-3 py-1.5 rounded-xl bg-[#0B101B]/90 border border-slate-700/90 shadow-lg">
          <div className="text-xs font-extrabold font-pixel text-amber-200">
            Crossroads Homestead
          </div>
          <div className="text-[10px] text-slate-400">
            Personal Sanctuary · Click any building to interact
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('portal')}
          className="pointer-events-auto max-w-[230px] px-3 py-1.5 rounded-xl bg-[#0B101B]/90 hover:bg-[#141C2E] border border-slate-700/90 hover:border-[#B9D86A] text-left shadow-lg transition group"
        >
          <div className="flex items-center gap-1.5 text-[10px] font-bold font-mono-num text-amber-300">
            <Swords className="w-3 h-3" />
            <span>Rcmd {formatCompact(currentStageDef.recommendedCp)}</span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-300">You {formatCompact(stats.combatPower)}</span>
          </div>
          <div className="flex items-center justify-between gap-2 mt-0.5">
            <span className="text-[11px] font-extrabold text-white truncate">
              {currentStageDef.code} · {currentStageDef.name}
            </span>
            <span className="text-xs font-bold text-[#B9D86A] group-hover:translate-x-0.5 transition-transform">
              &gt;
            </span>
          </div>
        </button>
      </div>

      {/* Top-Right Compact Armory Vault Bag Button */}
      <div className="absolute top-3 right-3 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveStation('chest')}
          className="relative w-10 h-10 rounded-xl bg-[#0B101B]/95 hover:bg-[#161F33] border-2 border-[#B9D86A] flex items-center justify-center shadow-lg transition"
          title="Open Armory Vault Inventory"
        >
          <Backpack className="w-5 h-5 text-[#B9D86A]" />
          {state.inventory.length > 0 && (
            <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 border-2 border-[#0B0E14] text-[10px] font-extrabold font-mono-num text-white flex items-center justify-center">
              {state.inventory.length}
            </span>
          )}
        </button>
      </div>

      {/* Diegetic Action Alerts & Hover Labels (Exact Pixel Percentage Anchors) */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-10">
        {HOMESTEAD_STATIONS.map((st) => {
          const alert = actionAlerts[st.id];
          const isFocused = focusedStationId === st.id;
          if (!alert && !isFocused) return null;
          const leftPct = (st.x / PIXEL_WIDTH) * 100;
          const topPct = (st.badgeY / PIXEL_HEIGHT) * 100;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => openStation(st.id)}
              style={{
                left: `${leftPct}%`,
                top: `${topPct}%`,
              }}
              className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-full px-2.5 py-1 rounded-lg border text-[10px] font-extrabold shadow-lg whitespace-nowrap transition ${
                alert
                  ? alert.tone
                  : 'bg-[#0B101B]/95 border-slate-600 text-white'
              }`}
            >
              {isFocused ? st.label : alert?.text}
            </button>
          );
        })}

        {/* Floating Damage Popups above Training Dummy */}
        {dummyHits.map((hit) => (
          <span
            key={hit.id}
            style={{
              left: `calc(${(386 / PIXEL_WIDTH) * 100}% + ${hit.offsetX}px)`,
              top: `${(174 / PIXEL_HEIGHT) * 100}%`,
            }}
            className={`absolute -translate-x-1/2 -translate-y-full px-1.5 py-0.5 rounded font-mono-num text-xs font-extrabold pointer-events-none drop-shadow animate-damage-pop ${
              hit.crit
                ? 'bg-amber-400 text-[#0B0E14] text-sm'
                : 'text-white bg-[#0B0E14]/85'
            }`}
          >
            {hit.crit ? `CRIT ${hit.val}!` : hit.val}
          </span>
        ))}
      </div>

      {/* Contextual Hover / Proximity Prompt Bar */}
      {focusedStation && (
        <div className="absolute bottom-[74px] left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <div className="px-3.5 py-1.5 rounded-xl bg-[#0B101B]/95 border border-slate-700 shadow-xl text-center whitespace-nowrap">
            <span className="text-xs font-extrabold text-white">{focusedStation.label}</span>
            <span className="mx-1.5 text-slate-500">·</span>
            <span className="text-[11px] text-slate-300">{focusedStation.subtitle}</span>
          </div>
        </div>
      )}

      {/* Collapsible Unified Bottom Control Dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[95%] pointer-events-none">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="pointer-events-auto mb-1 px-2.5 py-0.5 rounded-t-lg bg-[#0B101B]/95 border border-b-0 border-slate-700 text-[10px] font-bold text-slate-300 hover:text-white flex items-center gap-1"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3 h-3" />
              <span>Show Stations</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3 h-3" />
              <span>Hide Controls</span>
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="pointer-events-auto px-2 py-1.5 rounded-xl bg-[#0B101B]/95 border border-slate-700/90 shadow-2xl flex items-center gap-1 overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => openStation('sanctuary')}
              className="px-2.5 py-1.5 rounded-lg bg-[#161E2E] hover:bg-[#202B42] text-amber-200 text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap transition"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Sanctuary</span>
            </button>
            <button
              type="button"
              onClick={() => openStation('familiar')}
              className="px-2.5 py-1.5 rounded-lg bg-[#161E2E] hover:bg-[#202B42] text-emerald-200 text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap transition"
            >
              <Egg className="w-3.5 h-3.5 text-emerald-300" />
              <span>Nesting Grove</span>
            </button>
            <button
              type="button"
              onClick={() => openStation('lodge')}
              className="px-2.5 py-1.5 rounded-lg bg-[#161E2E] hover:bg-[#202B42] text-amber-100 text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap transition"
            >
              <Home className="w-3.5 h-3.5 text-amber-300" />
              <span>Manor</span>
            </button>
            <button
              type="button"
              onClick={() => openStation('chest')}
              className="px-2.5 py-1.5 rounded-lg bg-[#161E2E] hover:bg-[#202B42] text-amber-200 text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap transition"
            >
              <PackageOpen className="w-3.5 h-3.5 text-amber-300" />
              <span>Vault ({state.inventory.length})</span>
            </button>
            <button
              type="button"
              onClick={() => openStation('cart')}
              className="px-2.5 py-1.5 rounded-lg bg-[#161E2E] hover:bg-[#202B42] text-[#B9D86A] text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap transition"
            >
              <Coins className="w-3.5 h-3.5" />
              <span>Wagon</span>
            </button>
            <button
              type="button"
              onClick={() => openStation('smithy')}
              className="px-2.5 py-1.5 rounded-lg bg-[#161E2E] hover:bg-[#202B42] text-sky-200 text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap transition"
            >
              <Anvil className="w-3.5 h-3.5 text-sky-300" />
              <span>Smithy</span>
            </button>
            <button
              type="button"
              onClick={() => openStation('gate')}
              className="px-2.5 py-1.5 rounded-lg bg-[#161E2E] hover:bg-[#202B42] text-cyan-200 text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap transition"
            >
              <Compass className="w-3.5 h-3.5 text-cyan-300" />
              <span>Waystone</span>
            </button>
          </div>
        )}
      </div>

      {/* ================= STATION INTERACTION MODALS ================= */}
      {activeStation && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#1B202C] border-2 border-[#0B0E14] pixel-panel text-white p-4 shadow-2xl">
            {/* ARMORY VAULT CHEST = INVENTORY MODAL */}
            {activeStation === 'chest' && (
              <>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <PackageOpen className="w-5 h-5 text-amber-300" />
                    <h3 className="text-sm font-extrabold font-pixel text-white">
                      Armory Vault · Inventory ({state.inventory.length})
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveStation(null)}
                    className="p-1 rounded-lg bg-[#131722] text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap mb-3">
                  <button
                    type="button"
                    onClick={onAutoEquip}
                    className="pixel-btn px-2.5 py-1.5 rounded-lg bg-[#B9D86A] border border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold"
                  >
                    Auto-Equip
                  </button>
                  <button
                    type="button"
                    onClick={handleBulkSell}
                    className="pixel-btn flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#252B3B] border border-slate-600 hover:border-amber-400 text-xs font-bold text-amber-300"
                  >
                    <Coins className="w-3.5 h-3.5" />
                    <span>Sell Spares</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleBulkSalvage}
                    className="pixel-btn flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#252B3B] border border-slate-600 hover:border-rose-400 text-xs font-bold text-slate-100"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                    <span>Salvage</span>
                  </button>
                </div>

                {bagMsg && (
                  <div className="mb-3 px-3 py-2 rounded-lg bg-emerald-950/70 border border-emerald-500/50 text-xs font-semibold text-emerald-300">
                    {bagMsg}
                  </div>
                )}

                {state.inventory.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400 flex flex-col items-center gap-1.5">
                    <Swords className="w-5 h-5 text-slate-500" />
                    <span>Armory Vault is empty. Defeat enemies or explore realms for gear!</span>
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
                                <span className="text-xs font-bold text-white truncate">
                                  {item.name}
                                </span>
                                {!canEquip && (
                                  <span className="px-1.5 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-500/40 text-[9px] font-bold shrink-0">
                                    {item.classVariant === 'swordsman' ? 'Sword Only' : 'Staff Only'}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400 font-mono-num">
                                <span className={`font-bold ${rar.text}`}>{rar.label}</span> · T{item.tier ?? 0}{' '}
                                {equippedSlot
                                  ? `· Replaces ${equippedSlot.name}`
                                  : '· Slot Empty'}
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
                              className="px-2 py-1.5 rounded-lg bg-[#252B3B] hover:bg-amber-900/60 text-amber-300 text-[11px] font-bold"
                            >
                              {rar.sellGold}G
                            </button>
                            <button
                              type="button"
                              onClick={() => onSalvageItem(item.uid)}
                              className="px-2 py-1.5 rounded-lg bg-[#252B3B] hover:bg-rose-900/60 text-slate-200 text-[11px] font-bold"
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
              </>
            )}

            {/* SUPPLY WAGON MODAL */}
            {activeStation === 'cart' && (
              <>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Coins className="w-5 h-5 text-[#B9D86A]" />
                    <h3 className="text-sm font-extrabold font-pixel text-white">
                      Merchant Supply Wagon
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveStation(null)}
                    className="p-1 rounded-lg bg-[#131722] text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-2.5 rounded-xl bg-[#131722] border border-slate-700 text-[11px] font-mono-num text-slate-300 mb-3 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span>
                      Total:{' '}
                      <span className="text-amber-300 font-bold">+{goldPerMin}G/min</span> ·{' '}
                      <span className="text-[#B9D86A] font-bold">+{expPerMin} EXP/min</span>
                    </span>
                    <span className="text-slate-500">·</span>
                    <span className="text-slate-400">
                      Base +{wagon.baseGoldPerMin}G · Territory +{wagon.territoryGoldPerMin}G
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Ore, Essence &amp; Shards accumulate over time (max 8h). Conquered hubs add small steady tribute.
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3 font-mono-num">
                  <div className="p-2.5 rounded-xl bg-[#131722] border border-amber-500/30 flex items-center gap-2">
                    <ResourceSprite kind="gold" size={22} />
                    <div>
                      <div className="text-[10px] text-slate-400">Gold</div>
                      <div className="text-xs font-extrabold text-amber-300">
                        +{formatCompact(idleGold)}
                      </div>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#131722] border border-[#B9D86A]/30 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-[#B9D86A] shrink-0" />
                    <div>
                      <div className="text-[10px] text-slate-400">Hero EXP</div>
                      <div className="text-xs font-extrabold text-[#B9D86A]">
                        +{formatCompact(idleExp)}
                      </div>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#131722] border border-amber-700/40 flex items-center gap-2">
                    <ResourceSprite kind="ore" size={22} />
                    <div>
                      <div className="text-[10px] text-slate-400">Ore</div>
                      <div className="text-xs font-extrabold text-amber-200">+{idleOre}</div>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#131722] border border-emerald-500/30 flex items-center gap-2">
                    <ResourceSprite kind="skillEssence" size={22} />
                    <div>
                      <div className="text-[10px] text-slate-400">Essence</div>
                      <div className="text-xs font-extrabold text-emerald-300">+{idleEssence}</div>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#131722] border border-orange-500/30 flex items-center gap-2 col-span-2 sm:col-span-2">
                    <ResourceSprite kind="starShards" size={22} />
                    <div>
                      <div className="text-[10px] text-slate-400">Star Shards</div>
                      <div className="text-xs font-extrabold text-orange-300">+{idleShards}</div>
                    </div>
                  </div>
                </div>

                {/* Conquered Hub Wagon Tribute & Upgrades */}
                <div className="mb-3 rounded-xl bg-[#131722] border border-slate-700/90 p-2.5">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-extrabold font-pixel text-amber-200">
                      Conquered Hubs ({wagon.conqueredHubs.length})
                    </span>
                    <div className="flex items-center gap-2 text-[10px] font-mono-num text-slate-300">
                      <span className="inline-flex items-center gap-1 text-amber-400 font-bold">
                        <ResourceSprite kind="wood" size={12} />
                        {state.materials.wood ?? 0}
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-300 font-bold">
                        <ResourceSprite kind="stone" size={12} />
                        {state.materials.stone ?? 0}
                      </span>
                    </div>
                  </div>

                  {wagon.conqueredHubs.length === 0 ? (
                    <div className="text-[11px] text-slate-400 py-1.5">
                      Clear Settlements, Cities, or Valenport Prologue on the World Map to receive passive hub tribute.
                    </div>
                  ) : (
                    <div className="max-h-44 overflow-y-auto flex flex-col gap-1.5 pr-0.5">
                      {wagon.conqueredHubs.map((hub) => {
                        const canPay =
                          hub.nextCost !== null &&
                          state.gold >= hub.nextCost.gold &&
                          (state.materials.wood ?? 0) >= hub.nextCost.wood &&
                          (state.materials.stone ?? 0) >= hub.nextCost.stone;
                        return (
                          <div
                            key={hub.id}
                            className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-[#1A202E] border border-slate-700/80"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[11px] font-extrabold text-white truncate">
                                  {hub.name}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[9px] font-bold uppercase text-sky-300">
                                  {hub.tier}
                                </span>
                                <span className="text-[10px] font-extrabold font-mono-num text-amber-300">
                                  Lv.{hub.level}
                                </span>
                              </div>
                              <div className="text-[10px] font-mono-num text-slate-400">
                                +{hub.goldPerMin}G/m · +{hub.expPerMin} EXP/m
                              </div>
                            </div>

                            {hub.nextCost && onUpgradeSettlement ? (
                              <button
                                type="button"
                                disabled={!canPay}
                                onClick={() => onUpgradeSettlement(hub.id)}
                                className="shrink-0 px-2 py-1 rounded-lg bg-[#B9D86A] text-[#0B0E14] text-[10px] font-extrabold font-mono-num inline-flex items-center gap-1.5 disabled:opacity-40"
                              >
                                <ArrowUp className="w-3 h-3" />
                                <span>{hub.nextCost.gold}G</span>
                                <span className="inline-flex items-center gap-0.5">
                                  <ResourceSprite kind="wood" size={11} />
                                  {hub.nextCost.wood}
                                </span>
                                <span className="inline-flex items-center gap-0.5">
                                  <ResourceSprite kind="stone" size={11} />
                                  {hub.nextCost.stone}
                                </span>
                              </button>
                            ) : (
                              <span className="px-2 py-1 rounded-lg bg-slate-800 text-amber-300 text-[10px] font-extrabold font-mono-num shrink-0">
                                MAX Lv.{MAX_HUB_UPGRADE_LEVEL}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  disabled={!hasCartReady}
                  onClick={() => {
                    onCollectIdle(idleGold, idleExp, {
                      ore: idleOre,
                      essence: idleEssence,
                      shards: idleShards,
                    });
                    setActiveStation(null);
                  }}
                  className="pixel-btn w-full py-2.5 rounded-xl bg-[#B9D86A] border-2 border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold disabled:opacity-40"
                >
                  {hasCartReady ? 'Collect Wagon Supplies' : 'Gathering Supplies...'}
                </button>
              </>
            )}

            {/* VANGUARD MANOR MODAL */}
            {activeStation === 'lodge' && (
              <>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Home className="w-5 h-5 text-amber-300" />
                    <h3 className="text-sm font-extrabold font-pixel text-white">
                      Vanguard Manor
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveStation(null)}
                    className="p-1 rounded-lg bg-[#131722] text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-slate-300 mb-3">
                  Your personal estate headquarters at the crossroads. Rest beside the manor hearth
                  to restore full Energy before setting out across the realms.
                </p>
                <div className="grid grid-cols-2 gap-2 mb-3 font-mono-num">
                  <div className="p-3 rounded-xl bg-[#131722] border border-slate-700">
                    <div className="text-[10px] text-slate-400">Hero Level</div>
                    <div className="text-sm font-extrabold text-white">
                      Lv.{state.level} · {formatCompact(stats.combatPower)} CP
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#131722] border border-slate-700">
                    <div className="text-[10px] text-slate-400">Current Energy</div>
                    <div className="text-sm font-extrabold text-sky-300">
                      {state.energy} / 300
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!needsRest}
                  onClick={() => {
                    onRestCampfire();
                    setActiveStation(null);
                  }}
                  className="pixel-btn w-full py-2.5 rounded-xl bg-sky-500 border-2 border-[#0B0E14] text-white text-xs font-extrabold disabled:opacity-40"
                >
                  {needsRest ? 'Rest & Restore Energy (300/300)' : 'Energy Already Full'}
                </button>
              </>
            )}

            {/* CAULDRON HEARTH MODAL */}
            {activeStation === 'cauldron' && (
              <>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Flame className="w-5 h-5 text-amber-400" />
                    <h3 className="text-sm font-extrabold font-pixel text-white">
                      Hearth Cauldron
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveStation(null)}
                    className="p-1 rounded-lg bg-[#131722] text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="p-4 rounded-xl bg-[#131722] border border-slate-700 text-center">
                  <div className="text-xs font-extrabold text-amber-200 mb-1">
                    Cooking &amp; Alchemy Brewing
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    The courtyard cauldron simmers quietly over oak embers—reserved for the upcoming
                    Cooking &amp; Potion Brewing system.
                  </p>
                </div>
              </>
            )}

            {/* MEDIEVAL SPIRIT NESTING GROVE MODAL (NO GACHA MACHINE!) */}
            {activeStation === 'familiar' && (
              <>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Egg className="w-5 h-5 text-emerald-300" />
                    <h3 className="text-sm font-extrabold font-pixel text-emerald-200">
                      Spirit Nesting Grove
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveStation(null)}
                    className="p-1 rounded-lg bg-[#131722] text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="p-4 rounded-xl bg-[#131722] border border-emerald-500/30 text-center flex flex-col items-center gap-2.5">
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-9 rounded-full bg-gradient-to-b from-sky-200 to-sky-500 border-2 border-[#0B0E14] shadow-md inline-block" />
                    <span className="w-8 h-10 rounded-full bg-gradient-to-b from-amber-100 to-amber-400 border-2 border-[#0B0E14] shadow-md inline-block -mt-1.5" />
                    <span className="w-7 h-9 rounded-full bg-gradient-to-b from-pink-200 to-rose-400 border-2 border-[#0B0E14] shadow-md inline-block" />
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Three dormant Spirit Eggs rest within the mossy hearth-nest. Companion hatching
                    awakens once you clear the <span className="text-white font-bold">Prologue</span>{' '}
                    and unlock the Chapter 1 Menagerie.
                  </p>
                  <span className="text-[11px] font-bold text-emerald-300">
                    Awakens in Chapter 1 Patch
                  </span>
                </div>
              </>
            )}

            {/* SMITHY & ORE REFINERY MODAL */}
            {activeStation === 'smithy' && (
              <>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Anvil className="w-5 h-5 text-sky-300" />
                    <h3 className="text-sm font-extrabold font-pixel text-white">
                      Crossroads Smithy
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveStation(null)}
                    className="p-1 rounded-lg bg-[#131722] text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2 mb-3 text-[11px] font-mono-num">
                  <div className="p-2.5 rounded-xl bg-[#131722] border border-amber-700/50 flex flex-col items-center text-center gap-1">
                    <OreLogo tier="ore" size={40} />
                    <div className="text-amber-200 font-bold">Ore</div>
                    <div className="text-xs font-extrabold text-white">{state.materials.ore}</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#131722] border border-sky-700/60 flex flex-col items-center text-center gap-1">
                    <OreLogo tier="refinedOre" size={40} />
                    <div className="text-sky-300 font-bold">Refined Ore</div>
                    <div className="text-xs font-extrabold text-white">
                      {state.materials.refinedOre}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#131722] border border-purple-700/60 flex flex-col items-center text-center gap-1">
                    <OreLogo tier="astralOre" size={40} />
                    <div className="text-purple-300 font-bold">Astral Ore</div>
                    <div className="text-xs font-extrabold text-white">
                      {state.materials.astralOre}
                    </div>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  {onQuickUpgradeGear && (
                    <button
                      type="button"
                      onClick={onQuickUpgradeGear}
                      className="pixel-btn py-2.5 px-3 rounded-xl bg-[#B9D86A] border-2 border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold flex items-center justify-center gap-1.5"
                    >
                      <ArrowUp className="w-4 h-4 stroke-[3]" />
                      <span>Quick Upgrade All Gear (Equalize Lowest First)</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={state.materials.ore < 8 || state.gold < 90}
                    onClick={onSmeltRefinedOre}
                    className="pixel-btn py-2.5 px-3 rounded-xl bg-sky-500 border-2 border-[#0B0E14] text-white text-xs font-extrabold font-mono-num flex items-center justify-center gap-2 disabled:opacity-40"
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
                    className="pixel-btn py-2.5 px-3 rounded-xl bg-amber-400 border-2 border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold font-mono-num flex items-center justify-center gap-2 disabled:opacity-40"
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
              </>
            )}

            {/* WORLD WAYSTONE MODAL */}
            {activeStation === 'gate' && (
              <>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Compass className="w-5 h-5 text-sky-300" />
                    <h3 className="text-sm font-extrabold font-pixel text-white">
                      World Waystone
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveStation(null)}
                    className="p-1 rounded-lg bg-[#131722] text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-slate-300 mb-3">
                  Step through the Crossroads Waystone to chart the World Map or enter combat.
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveStation(null);
                      onNavigate('map');
                    }}
                    className="pixel-btn py-2.5 px-3 rounded-xl bg-sky-500 border-2 border-[#0B0E14] text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
                  >
                    <Compass className="w-4 h-4" />
                    <span>World Map</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveStation(null);
                      onNavigate('portal');
                    }}
                    className="pixel-btn py-2.5 px-3 rounded-xl bg-[#B9D86A] border-2 border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold flex items-center justify-center gap-1.5"
                  >
                    <Swords className="w-4 h-4" />
                    <span>Battle Stage</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
