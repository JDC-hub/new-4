import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Anchor,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Compass,
  Crown,
  Flame,
  Hammer,
  LogOut,
  Shield,
  Skull,
  Sparkles,
  Swords,
} from 'lucide-react';
import { GameState, MaterialBag, SettlementDef } from '../types/game';
import { HeroSprite, MonsterSprite } from './GameArt';
import { ResourceSprite } from './ResourceArt';
import { sound } from '../utils/sound';

const COLS = 18;
const ROWS = 14;

type TileKind = 'grass' | 'stone' | 'water' | 'bridge' | 'tree' | 'wall';

interface PoiNode {
  id: string;
  x: number;
  y: number;
  kind:
    | 'basilica'
    | 'forge'
    | 'docks'
    | 'seagate'
    | 'ore'
    | 'refinedOre'
    | 'pillar'
    | 'patrol'
    | 'boss';
  label: string;
  pillarIndex?: number;
}

interface LocaleMapViewProps {
  settlement: SettlementDef;
  state: GameState;
  isLiberated: boolean;
  prologueCleared: boolean;
  onExit: () => void;
  onExploreTiles: (localeId: string, tileKeys: string[]) => void;
  onGatherMaterial: (material: keyof MaterialBag, amount: number, energyCost: number) => boolean;
  onRestoreEnergy: (amount: number) => void;
  onPuzzleReward: (localeId: string, gold: number, shards: number) => void;
  onCraftOreGear: () => void;
  onOreEnhanceBest: () => void;
  onAutoEquip: () => void;
  onOpenSkills: () => void;
  onOpenClass: () => void;
  onUseHubMarket: (settlement: SettlementDef) => void;
  onDefendPrologue: () => void;
  onStartEncounter: (settlement: SettlementDef, isBoss: boolean) => void;
}

function hashStr(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRng(seedNum: number) {
  let s = seedNum || 1;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function keyOf(x: number, y: number) {
  return `${x},${y}`;
}

function isWalkable(tile: TileKind) {
  return tile === 'grass' || tile === 'stone' || tile === 'bridge';
}

interface LocaleLayout {
  isHub: boolean;
  grid: TileKind[][];
  pois: PoiNode[];
  spawn: { x: number; y: number };
  walkableCount: number;
}

function buildLocaleLayout(settlement: SettlementDef, isLiberated: boolean): LocaleLayout {
  const isHub =
    settlement.tier === 'capital' || (settlement.tier === 'city' && isLiberated);
  const grid: TileKind[][] = Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => 'grass' as TileKind)
  );
  const pois: PoiNode[] = [];

  if (isHub) {
    // Venetian Marble Piazza + Grand Canal + Rialto Bridge + Sea-Walls
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (y === 0 || y === ROWS - 1 || x === 0 || x === COLS - 1) {
          grid[y][x] = y === ROWS - 1 ? 'water' : 'wall';
        } else if (y === 9 || y === 10) {
          grid[y][x] = x >= 7 && x <= 10 ? 'bridge' : 'water';
        } else if (y >= 2 && y <= 8 && x >= 2 && x <= COLS - 3) {
          grid[y][x] = 'stone';
        } else if (y >= 11 && y <= 12 && x >= 2 && x <= COLS - 3) {
          grid[y][x] = 'stone';
        }
      }
    }
    // Sea-gate opening at top center wall
    grid[0][8] = 'stone';
    grid[0][9] = 'stone';

    pois.push(
      { id: 'hub_basilica', x: 4, y: 3, kind: 'basilica', label: 'Basilica' },
      { id: 'hub_forge', x: 13, y: 3, kind: 'forge', label: 'Forge' },
      { id: 'hub_docks', x: 14, y: 11, kind: 'docks', label: 'Docks' },
      { id: 'hub_seagate', x: 8, y: 1, kind: 'seagate', label: 'Sea-Gate' }
    );

    let walkableCount = 0;
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (isWalkable(grid[y][x])) walkableCount++;
      }
    }
    return { isHub: true, grid, pois, spawn: { x: 8, y: 6 }, walkableCount };
  }

  // Procedural seeded exploration zone
  const rng = makeRng(hashStr(settlement.id));
  const isAlpine =
    settlement.id === 'frostcrown_spire' ||
    settlement.id === 'frostveil_outpost' ||
    settlement.id === 'glass_tide_cathedral' ||
    settlement.id === 'outpost_rimeblight';

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (x === 0 || y === 0 || x === COLS - 1 || y === ROWS - 1) {
        grid[y][x] = isAlpine ? 'wall' : 'tree';
      } else {
        const r = rng();
        if (r < 0.14) grid[y][x] = isAlpine ? 'wall' : 'tree';
        else if (r < 0.2) grid[y][x] = 'water';
      }
    }
  }

  // Carve main trail from south spawn (x=3, y=11) to northeast boss (x=14, y=3)
  let cx = 3;
  let cy = 11;
  while (cx < 14 || cy > 3) {
    grid[cy][cx] = 'stone';
    if (cy + 1 < ROWS - 1 && grid[cy + 1][cx] === 'water') grid[cy + 1][cx] = 'bridge';
    if (cx < 14 && (cy <= 3 || rng() > 0.45)) cx++;
    else if (cy > 3) cy--;
  }
  grid[3][14] = 'stone';
  grid[11][3] = 'stone';

  // Ensure safe spawn pocket
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const ny = 11 + dy;
      const nx = 3 + dx;
      if (nx > 0 && nx < COLS - 1 && ny > 0 && ny < ROWS - 1) {
        if (!isWalkable(grid[ny][nx])) grid[ny][nx] = 'grass';
      }
    }
  }

  const used = new Set<string>([keyOf(3, 11), keyOf(14, 3)]);
  const pickFreeTile = (): { x: number; y: number } => {
    for (let tries = 0; tries < 60; tries++) {
      const rx = 2 + Math.floor(rng() * (COLS - 4));
      const ry = 2 + Math.floor(rng() * (ROWS - 4));
      const k = keyOf(rx, ry);
      if (isWalkable(grid[ry][rx]) && !used.has(k)) {
        used.add(k);
        return { x: rx, y: ry };
      }
    }
    return { x: 8, y: 7 };
  };

  // 3 Harvest nodes (Ore & Refined Ore)
  const matTypes: Array<{ kind: 'ore' | 'refinedOre'; label: string }> = [
    { kind: 'ore', label: 'Ore Vein' },
    { kind: 'ore', label: 'Iron Seam' },
    { kind: 'refinedOre', label: 'Refined Ore' },
  ];
  matTypes.forEach((m, idx) => {
    const pos = pickFreeTile();
    grid[pos.y][pos.x] = 'grass';
    pois.push({ id: `mat_${idx}`, x: pos.x, y: pos.y, kind: m.kind, label: m.label });
  });

  // 3-Pillar Rune Puzzle on lore/dungeon/towns
  if (
    settlement.tier === 'lore' ||
    settlement.tier === 'dungeon' ||
    settlement.tier === 'settlement'
  ) {
    for (let i = 0; i < 3; i++) {
      const pos = pickFreeTile();
      grid[pos.y][pos.x] = 'stone';
      pois.push({
        id: `pillar_${i}`,
        x: pos.x,
        y: pos.y,
        kind: 'pillar',
        label: `Rune ${i + 1}`,
        pillarIndex: i,
      });
    }
  }

  // Patrol enemies (2)
  for (let i = 0; i < 2; i++) {
    const pos = pickFreeTile();
    grid[pos.y][pos.x] = 'grass';
    pois.push({ id: `patrol_${i}`, x: pos.x, y: pos.y, kind: 'patrol', label: 'Raider' });
  }

  // Zone Boss (unless pure lore site)
  if (settlement.tier !== 'lore') {
    pois.push({
      id: 'zone_boss',
      x: 14,
      y: 3,
      kind: 'boss',
      label: settlement.bossName?.split(',')[0] ?? 'Boss',
    });
  }

  let walkableCount = 0;
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (isWalkable(grid[y][x])) walkableCount++;
    }
  }

  return { isHub: false, grid, pois, spawn: { x: 3, y: 11 }, walkableCount };
}

function findPath(
  grid: TileKind[][],
  start: { x: number; y: number },
  goal: { x: number; y: number }
): Array<{ x: number; y: number }> {
  if (start.x === goal.x && start.y === goal.y) return [];
  if (!isWalkable(grid[goal.y]?.[goal.x])) return [];
  const queue: Array<{ x: number; y: number }> = [start];
  const parent = new Map<string, string>();
  const startKey = keyOf(start.x, start.y);
  parent.set(startKey, '');

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.x === goal.x && cur.y === goal.y) {
      const path: Array<{ x: number; y: number }> = [];
      let k = keyOf(goal.x, goal.y);
      while (k && k !== startKey) {
        const [px, py] = k.split(',').map(Number);
        path.unshift({ x: px, y: py });
        k = parent.get(k) ?? '';
      }
      return path;
    }
    for (const [dx, dy] of dirs) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) continue;
      if (!isWalkable(grid[ny][nx])) continue;
      const nk = keyOf(nx, ny);
      if (!parent.has(nk)) {
        parent.set(nk, keyOf(cur.x, cur.y));
        queue.push({ x: nx, y: ny });
      }
    }
  }
  return [];
}

export const LocaleMapView: React.FC<LocaleMapViewProps> = ({
  settlement,
  state,
  isLiberated,
  prologueCleared,
  onExit,
  onExploreTiles,
  onGatherMaterial,
  onRestoreEnergy,
  onPuzzleReward,
  onCraftOreGear,
  onOreEnhanceBest,
  onAutoEquip,
  onOpenSkills,
  onOpenClass,
  onUseHubMarket,
  onDefendPrologue,
  onStartEncounter,
}) => {
  const layout = useMemo(
    () => buildLocaleLayout(settlement, isLiberated),
    [settlement, isLiberated]
  );

  const [heroPos, setHeroPos] = useState(layout.spawn);
  const [harvestedIds, setHarvestedIds] = useState<string[]>([]);
  const [litPillars, setLitPillars] = useState<string[]>([]);
  const [puzzleSolved, setPuzzleSolved] = useState(false);
  const [defeatedPatrols, setDefeatedPatrols] = useState<string[]>([]);
  const [activeHubPanel, setActiveHubPanel] = useState<'none' | 'basilica' | 'forge'>('none');
  const [feedback, setFeedback] = useState<string | null>(null);
  const pathQueueRef = useRef<Array<{ x: number; y: number }>>([]);
  const walkTimerRef = useRef<number | null>(null);

  const exploredSet = useMemo(() => {
    const arr = state.localeExplored[settlement.id] ?? [];
    return new Set<string>(arr);
  }, [state.localeExplored, settlement.id]);

  // Reset position when switching locales
  useEffect(() => {
    setHeroPos(layout.spawn);
    setHarvestedIds([]);
    setLitPillars([]);
    setPuzzleSolved(false);
    setDefeatedPatrols([]);
    setActiveHubPanel('none');
    pathQueueRef.current = [];
  }, [settlement.id, layout.spawn]);

  // Reveal radius 2 around hero
  useEffect(() => {
    if (layout.isHub) return;
    const newlyRevealed: string[] = [];
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (Math.abs(dx) + Math.abs(dy) > 3) continue;
        const nx = heroPos.x + dx;
        const ny = heroPos.y + dy;
        if (nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS) {
          const k = keyOf(nx, ny);
          if (!exploredSet.has(k)) newlyRevealed.push(k);
        }
      }
    }
    if (newlyRevealed.length > 0) {
      onExploreTiles(settlement.id, newlyRevealed);
    }
  }, [heroPos, layout.isHub, exploredSet, onExploreTiles, settlement.id]);

  const showNote = useCallback((msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => {
      setFeedback((cur) => (cur === msg ? null : cur));
    }, 2400);
  }, []);

  const triggerPoi = useCallback(
    (poi: PoiNode) => {
      if (poi.kind === 'basilica') {
        sound.playClick();
        setActiveHubPanel('basilica');
        return;
      }
      if (poi.kind === 'forge') {
        sound.playClick();
        setActiveHubPanel('forge');
        return;
      }
      if (poi.kind === 'docks') {
        onUseHubMarket(settlement);
        return;
      }
      if (poi.kind === 'seagate') {
        if (settlement.id === 'valenport' && !prologueCleared) {
          onDefendPrologue();
        } else {
          sound.playUpgrade();
          onRestoreEnergy(50);
          showNote('Campfire Rest: +50 Energy');
        }
        return;
      }
      if (poi.kind === 'ore' || poi.kind === 'refinedOre') {
        if (harvestedIds.includes(poi.id)) return;
        const amount = 1;
        const energyCost = poi.kind === 'refinedOre' ? 35 : 25;
        const ok = onGatherMaterial(poi.kind, amount, energyCost);
        if (ok) {
          sound.playUpgrade();
          setHarvestedIds((p) => [...p, poi.id]);
          showNote(`+${amount} ${poi.label} (-${energyCost} Energy)`);
        } else {
          showNote(`Need ${energyCost} Energy! Rest at a Capital Sea-Gate.`);
        }
        return;
      }
      if (poi.kind === 'pillar') {
        if (litPillars.includes(poi.id)) return;
        sound.playUpgrade();
        const next = [...litPillars, poi.id];
        setLitPillars(next);
        if (next.length >= 3 && !puzzleSolved) {
          setPuzzleSolved(true);
          onPuzzleReward(settlement.id, 45, 2);
          showNote('Rune Cache Unlocked: +45 Gold, +2 Shards!');
        } else {
          showNote(`Rune Lit (${next.length}/3)`);
        }
        return;
      }
      if (poi.kind === 'patrol') {
        if (defeatedPatrols.includes(poi.id)) return;
        setDefeatedPatrols((p) => [...p, poi.id]);
        onStartEncounter(settlement, false);
        return;
      }
      if (poi.kind === 'boss') {
        onStartEncounter(settlement, true);
      }
    },
    [
      defeatedPatrols,
      harvestedIds,
      litPillars,
      onDefendPrologue,
      onGatherMaterial,
      onPuzzleReward,
      onRestoreEnergy,
      onStartEncounter,
      onUseHubMarket,
      prologueCleared,
      puzzleSolved,
      settlement,
      showNote,
    ]
  );

  const stepTo = useCallback(
    (nx: number, ny: number) => {
      if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) return;
      if (!isWalkable(layout.grid[ny][nx])) return;
      setHeroPos({ x: nx, y: ny });
      const poi = layout.pois.find((p) => p.x === nx && p.y === ny);
      if (poi) {
        pathQueueRef.current = [];
        triggerPoi(poi);
      }
    },
    [layout, triggerPoi]
  );

  const moveBy = useCallback(
    (dx: number, dy: number) => {
      pathQueueRef.current = [];
      stepTo(heroPos.x + dx, heroPos.y + dy);
    },
    [heroPos, stepTo]
  );

  // Smooth multi-step walking along BFS path when user taps a distant tile
  useEffect(() => {
    return () => {
      if (walkTimerRef.current) window.clearInterval(walkTimerRef.current);
    };
  }, []);

  const handleTileClick = (tx: number, ty: number) => {
    if (!isWalkable(layout.grid[ty][tx])) return;
    if (Math.abs(tx - heroPos.x) + Math.abs(ty - heroPos.y) === 1) {
      stepTo(tx, ty);
      return;
    }
    if (tx === heroPos.x && ty === heroPos.y) {
      const poi = layout.pois.find((p) => p.x === tx && p.y === ty);
      if (poi) triggerPoi(poi);
      return;
    }
    const path = findPath(layout.grid, heroPos, { x: tx, y: ty });
    if (path.length === 0) return;
    pathQueueRef.current = path;
    if (walkTimerRef.current) window.clearInterval(walkTimerRef.current);
    walkTimerRef.current = window.setInterval(() => {
      const next = pathQueueRef.current.shift();
      if (!next) {
        if (walkTimerRef.current) window.clearInterval(walkTimerRef.current);
        walkTimerRef.current = null;
        return;
      }
      setHeroPos(next);
      const poi = layout.pois.find((p) => p.x === next.x && p.y === next.y);
      if (poi) {
        pathQueueRef.current = [];
        if (walkTimerRef.current) window.clearInterval(walkTimerRef.current);
        walkTimerRef.current = null;
        triggerPoi(poi);
      }
    }, 105);
  };

  // Keyboard WASD / Arrows
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        moveBy(0, -1);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        moveBy(0, 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        moveBy(-1, 0);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        moveBy(1, 0);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [moveBy]);

  const exploredWalkable = useMemo(() => {
    if (layout.isHub) return layout.walkableCount;
    let c = 0;
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (isWalkable(layout.grid[y][x]) && exploredSet.has(keyOf(x, y))) c++;
      }
    }
    return c;
  }, [exploredSet, layout]);

  const explorePct = Math.min(
    100,
    Math.round((exploredWalkable / Math.max(1, layout.walkableCount)) * 100)
  );

  const nearbyPoi = useMemo(() => {
    return layout.pois.find(
      (p) => Math.abs(p.x - heroPos.x) + Math.abs(p.y - heroPos.y) <= 1
    );
  }, [layout.pois, heroPos]);

  const isAlpineTheme =
    settlement.id === 'frostcrown_spire' ||
    settlement.id === 'frostveil_outpost' ||
    settlement.id === 'glass_tide_cathedral' ||
    settlement.id === 'outpost_rimeblight';

  return (
    <div className="flex flex-col bg-[#1B202C] rounded-2xl border-2 border-[#0B0E14] pixel-panel overflow-hidden text-white">
      {/* Compact Header Bar */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[#10141C] border-b border-slate-800 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onExit}
            className="pixel-btn px-2.5 py-1.5 rounded-lg bg-[#252B3B] border border-slate-700 hover:border-slate-500 text-xs font-extrabold flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Exit to Pelagos</span>
          </button>

          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-extrabold font-pixel text-white truncate flex items-center gap-1.5">
              <span>{settlement.name}</span>
              <span className="text-[10px] font-sans font-bold text-sky-300">
                · {layout.isHub ? (settlement.tier === 'capital' ? 'Capital' : 'City') : 'Zone'}
              </span>
            </div>
            <div className="text-[10px] text-slate-400 font-mono-num">
              Explore {explorePct}% · ({heroPos.x}, {heroPos.y})
            </div>
          </div>
        </div>

        {/* Energy + Material Bag */}
        <div className="flex items-center gap-3 text-[11px] font-mono-num font-bold shrink-0">
          <span className="flex items-center gap-1 text-amber-300" title="Exploration Energy">
            <ResourceSprite kind="energy" size={14} />
            <span>{state.energy}/300</span>
          </span>
          <span className="flex items-center gap-1 text-amber-200" title="Ore">
            <ResourceSprite kind="ore" size={14} />
            <span>{state.materials.ore}</span>
          </span>
          <span className="flex items-center gap-1 text-sky-300" title="Refined Ore">
            <ResourceSprite kind="refinedOre" size={14} />
            <span>{state.materials.refinedOre}</span>
          </span>
          <span className="flex items-center gap-1 text-purple-300" title="Astral Ore">
            <ResourceSprite kind="astralOre" size={14} />
            <span>{state.materials.astralOre}</span>
          </span>
        </div>
      </div>

      {/* Main 18x14 Top-Down Exploration Map */}
      <div className="relative bg-[#0D1420] p-2.5 sm:p-3">
        {/* Top-Right Circular Minimap + Coordinates */}
        <div className="absolute top-4 right-4 z-20 flex flex-col items-center pointer-events-none">
          <div
            className="w-20 h-20 rounded-full bg-[#090D16]/92 border-2 border-slate-500/80 shadow-xl overflow-hidden grid p-1"
            style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}
          >
            {layout.grid.map((row, y) =>
              row.map((tile, x) => {
                const seen = layout.isHub || exploredSet.has(keyOf(x, y));
                const isHero = heroPos.x === x && heroPos.y === y;
                const poi = layout.pois.find((p) => p.x === x && p.y === y);
                let bg = '#090D16';
                if (seen) {
                  if (isHero) bg = '#FACC15';
                  else if (poi?.kind === 'boss') bg = '#F43F5E';
                  else if (poi?.kind === 'patrol' && !defeatedPatrols.includes(poi.id)) bg = '#FB7185';
                  else if (poi) bg = '#38BDF8';
                  else if (tile === 'water') bg = '#1D4ED8';
                  else if (tile === 'stone' || tile === 'bridge') bg = '#94A3B8';
                  else if (tile === 'tree' || tile === 'wall') bg = '#1E293B';
                  else bg = isAlpineTheme ? '#475569' : '#22C55E';
                }
                return <div key={`${x}_${y}`} style={{ backgroundColor: bg }} />;
              })
            )}
          </div>
          <span className="mt-1 px-1.5 py-0.5 rounded bg-[#090D16]/90 text-[9px] font-mono-num font-bold text-slate-200 border border-slate-700">
            ({heroPos.x}, {heroPos.y})
          </span>
        </div>

        {/* Feedback Toast */}
        {feedback && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 px-3 py-1.5 rounded-lg bg-[#10141C] border border-[#B9D86A] text-[#B9D86A] text-xs font-bold font-pixel shadow-lg whitespace-nowrap">
            {feedback}
          </div>
        )}

        {/* 18x14 Grid Canvas */}
        <div
          className="w-full max-w-[680px] mx-auto grid gap-[1px] rounded-xl overflow-hidden border-2 border-[#0B0E14] bg-[#0B0E14] select-none"
          style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}
        >
          {layout.grid.map((row, y) =>
            row.map((tile, x) => {
              const k = keyOf(x, y);
              const revealed = layout.isHub || exploredSet.has(k);
              const isHero = heroPos.x === x && heroPos.y === y;
              const poi = layout.pois.find((p) => p.x === x && p.y === y);
              const poiDone =
                (poi && harvestedIds.includes(poi.id)) ||
                (poi && defeatedPatrols.includes(poi.id));

              let tileBg = 'bg-[#121722]';
              if (revealed) {
                if (tile === 'water') {
                  tileBg = 'bg-sky-700/80';
                } else if (tile === 'bridge') {
                  tileBg = 'bg-amber-700/85';
                } else if (tile === 'stone') {
                  tileBg = layout.isHub
                    ? 'bg-[#CBD5E1]/20'
                    : isAlpineTheme
                    ? 'bg-slate-600/70'
                    : 'bg-stone-600/70';
                } else if (tile === 'wall') {
                  tileBg = isAlpineTheme ? 'bg-slate-800' : 'bg-amber-950/90';
                } else if (tile === 'tree') {
                  tileBg = 'bg-emerald-950';
                } else {
                  tileBg = isAlpineTheme ? 'bg-[#2C3A4E]' : 'bg-[#2E5B45]';
                }
              }

              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => handleTileClick(x, y)}
                  aria-label={`Tile ${x}, ${y}`}
                  className={`relative aspect-square flex items-center justify-center transition-colors ${tileBg} ${
                    revealed && isWalkable(tile) ? 'hover:brightness-125 cursor-pointer' : 'cursor-default'
                  }`}
                >
                  {revealed && tile === 'tree' && (
                    <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rotate-45 bg-emerald-600/80 border border-emerald-950 block" />
                  )}
                  {revealed && tile === 'wall' && (
                    <span className="w-full h-full border border-white/10 bg-white/5 block" />
                  )}

                  {/* POI Marker */}
                  {revealed && poi && !poiDone && !isHero && (
                    <span className="flex items-center justify-center pointer-events-none">
                      {poi.kind === 'basilica' && <Crown className="w-3.5 h-3.5 text-amber-300" />}
                      {poi.kind === 'forge' && <Hammer className="w-3.5 h-3.5 text-orange-300" />}
                      {poi.kind === 'docks' && <Anchor className="w-3.5 h-3.5 text-sky-300" />}
                      {poi.kind === 'seagate' && (
                        settlement.id === 'valenport' && !prologueCleared ? (
                          <Swords className="w-3.5 h-3.5 text-rose-400" />
                        ) : (
                          <Flame className="w-3.5 h-3.5 text-amber-400" />
                        )
                      )}
                      {poi.kind === 'ore' && <ResourceSprite kind="ore" size={18} />}
                      {poi.kind === 'refinedOre' && <ResourceSprite kind="refinedOre" size={18} />}
                      {poi.kind === 'pillar' && (
                        <Sparkles
                          className={`w-3.5 h-3.5 ${
                            litPillars.includes(poi.id) ? 'text-[#B9D86A]' : 'text-sky-300'
                          }`}
                        />
                      )}
                      {poi.kind === 'patrol' && <Skull className="w-3.5 h-3.5 text-rose-400" />}
                      {poi.kind === 'boss' && (
                        <MonsterSprite
                          biome={isAlpineTheme ? 'spire' : 'ruins'}
                          isBoss
                          tier={settlement.tier === 'city' || settlement.tier === 'dungeon' ? 'boss' : 'miniboss'}
                          archetype={
                            settlement.id === 'solstice_harbor' || settlement.id === 'frostcrown_spire'
                              ? 'general'
                              : isAlpineTheme
                              ? 'rime'
                              : 'corsair'
                          }
                          element={
                            settlement.id === 'solstice_harbor'
                              ? 'Ash'
                              : settlement.id === 'frostcrown_spire'
                              ? 'Void'
                              : 'Blight'
                          }
                          size={22}
                        />
                      )}
                    </span>
                  )}

                  {/* Hero Sprite */}
                  {isHero && (
                    <div className="relative z-10 pointer-events-none">
                      <HeroSprite heroClass={state.heroClass} outfitId={state.outfitId} size={26} />
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Hub Basilica / Forge Sub-Panel */}
      {activeHubPanel === 'basilica' && (
        <div className="px-4 py-3 bg-[#141822] border-t border-slate-800 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Crown className="w-4 h-4 text-amber-300" />
            <span className="text-xs font-extrabold font-pixel">Grand Basilica</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenSkills}
              className="pixel-btn px-3 py-1.5 rounded-lg bg-[#B9D86A] text-[#0B0E14] text-xs font-extrabold"
            >
              Manage Skills
            </button>
            <button
              type="button"
              onClick={onOpenClass}
              className="pixel-btn px-3 py-1.5 rounded-lg bg-sky-500 text-white text-xs font-extrabold"
            >
              Switch Class
            </button>
          </div>
        </div>
      )}

      {activeHubPanel === 'forge' && (
        <div className="px-4 py-3 bg-[#141822] border-t border-slate-800 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Hammer className="w-4 h-4 text-orange-300" />
            <span className="text-xs font-extrabold font-pixel">Venetian Forge</span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={onAutoEquip}
              className="pixel-btn px-2.5 py-1.5 rounded-lg bg-[#B9D86A] text-[#0B0E14] text-xs font-extrabold"
            >
              Auto-Equip
            </button>
            <button
              type="button"
              disabled={state.materials.ore < 6 || state.gold < 120}
              onClick={onCraftOreGear}
              className="pixel-btn px-2.5 py-1.5 rounded-lg bg-amber-400 text-[#0B0E14] text-xs font-extrabold font-mono-num inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <span>Forge</span>
              <span className="inline-flex items-center gap-0.5">
                <ResourceSprite kind="ore" size={14} />
                <span>6</span>
              </span>
              <span className="inline-flex items-center gap-0.5">
                <ResourceSprite kind="gold" size={14} />
                <span>120</span>
              </span>
            </button>
            <button
              type="button"
              disabled={state.materials.ore < 2 || state.gold < 55}
              onClick={onOreEnhanceBest}
              className="pixel-btn px-2.5 py-1.5 rounded-lg bg-sky-500 text-white text-xs font-extrabold font-mono-num inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <span>Slot +1</span>
              <ResourceSprite kind="ore" size={14} />
              <ResourceSprite kind="gold" size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Bottom Controls & Contextual Interaction */}
      <div className="px-4 py-3 bg-[#10141C] border-t border-slate-800 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          {nearbyPoi ? (
            <button
              type="button"
              onClick={() => triggerPoi(nearbyPoi)}
              className="pixel-btn px-3 py-1.5 rounded-lg bg-[#B9D86A] border border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Interact: {nearbyPoi.label}</span>
            </button>
          ) : layout.isHub ? (
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setActiveHubPanel('basilica')}
                className="px-2.5 py-1 rounded-lg bg-[#1D2330] border border-slate-700 text-[11px] font-bold hover:border-amber-400"
              >
                Basilica
              </button>
              <button
                type="button"
                onClick={() => setActiveHubPanel('forge')}
                className="px-2.5 py-1 rounded-lg bg-[#1D2330] border border-slate-700 text-[11px] font-bold hover:border-orange-400"
              >
                Forge
              </button>
              <button
                type="button"
                onClick={() => onUseHubMarket(settlement)}
                className="px-2.5 py-1 rounded-lg bg-[#1D2330] border border-slate-700 text-[11px] font-bold hover:border-sky-400"
              >
                Docks
              </button>
              {settlement.id === 'valenport' && !prologueCleared && (
                <button
                  type="button"
                  onClick={onDefendPrologue}
                  className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-extrabold flex items-center gap-1"
                >
                  <Shield className="w-3 h-3" />
                  <span>Defend Gate</span>
                </button>
              )}
            </div>
          ) : (
            <span className="text-[11px] text-slate-400 truncate">
              Click tiles or use WASD / Arrows to explore · Runes {litPillars.length}/3
            </span>
          )}
        </div>

        {/* Compact Mobile D-Pad */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => moveBy(-1, 0)}
            aria-label="Move Left"
            className="w-8 h-8 rounded-lg bg-[#1D2330] border border-slate-700 flex items-center justify-center hover:border-slate-500"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => moveBy(0, -1)}
            aria-label="Move Up"
            className="w-8 h-8 rounded-lg bg-[#1D2330] border border-slate-700 flex items-center justify-center hover:border-slate-500"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => moveBy(0, 1)}
            aria-label="Move Down"
            className="w-8 h-8 rounded-lg bg-[#1D2330] border border-slate-700 flex items-center justify-center hover:border-slate-500"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => moveBy(1, 0)}
            aria-label="Move Right"
            className="w-8 h-8 rounded-lg bg-[#1D2330] border border-slate-700 flex items-center justify-center hover:border-slate-500"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
