import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Compass,
  Crown,
  FlaskConical,
  Gem,
  Lock,
  Search,
  Shield,
  Skull,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import { EquipSlot, GameState, GearClassVariant, Rarity } from '../types/game';
import {
  FAMILIARS,
  LEGENDARY_PLUS_RARITIES,
  RARITY_CONFIG,
  RARITY_ORDER,
  getGearStats,
} from '../data/gameData';
import {
  CODEX_ENEMIES,
  CODEX_GEAR,
  CodexEnemyCategory,
  CodexEnemyEntry,
  CodexGearEntry,
  collectDiscoveredEnemyIds,
  collectDiscoveredGearTokens,
} from '../data/codexData';
import { formatCompact } from '../utils/format';
import { BossPortrait, EnemyTierTag, FamiliarSprite, GearIcon, MonsterSprite } from './GameArt';

type CodexSection = 'gear' | 'enemies' | 'more';
type UnlockFilter = 'all' | 'unlocked' | 'locked';

const SLOT_LABELS: Record<'all' | EquipSlot, string> = {
  all: 'All Slots',
  weapon: 'Weapon',
  offhand: 'Offhand',
  helm: 'Helm',
  armor: 'Armor',
  boots: 'Boots',
};

const CLASS_LABELS: Record<'all' | GearClassVariant, string> = {
  all: 'All Classes',
  neutral: 'Neutral',
  swordsman: 'Swordsman',
  mage: 'Mage',
};

const ENEMY_CATEGORY_LABELS: Record<'all' | CodexEnemyCategory, string> = {
  all: 'All Tiers',
  regular: 'Regular',
  elite: 'Elite',
  miniboss: 'Mini-Boss',
  boss: 'Boss',
  continent_boss: 'Continent Boss',
  overlord: 'Overlord',
};

const CATEGORY_BADGE_STYLES: Record<CodexEnemyCategory, string> = {
  regular: 'bg-slate-800 text-slate-300 border-slate-600',
  elite: 'bg-emerald-950/90 text-emerald-300 border-emerald-400',
  miniboss: 'bg-yellow-950/90 text-yellow-300 border-yellow-400',
  boss: 'bg-orange-950/90 text-orange-300 border-orange-400',
  continent_boss: 'bg-red-950/90 text-red-300 border-red-400',
  overlord: 'bg-purple-950/95 text-fuchsia-200 border-fuchsia-400',
};

const ELEMENT_COLORS: Record<string, string> = {
  Water: 'text-sky-300 border-sky-500/40 bg-sky-950/50',
  Earth: 'text-amber-300 border-amber-500/40 bg-amber-950/50',
  Air: 'text-emerald-300 border-emerald-500/40 bg-emerald-950/50',
  Fire: 'text-orange-300 border-orange-500/40 bg-orange-950/50',
  Blight: 'text-lime-300 border-lime-500/40 bg-lime-950/50',
  Shadow: 'text-indigo-300 border-indigo-500/40 bg-indigo-950/50',
  Ash: 'text-orange-300 border-orange-500/40 bg-orange-950/50',
  Void: 'text-purple-300 border-purple-500/40 bg-purple-950/50',
  Light: 'text-yellow-200 border-yellow-400/40 bg-yellow-950/50',
  Chaos: 'text-fuchsia-300 border-fuchsia-500/50 bg-fuchsia-950/60',
};

export const CodexView: React.FC<{
  state: GameState;
  initialSection?: CodexSection;
}> = ({ state, initialSection = 'gear' }) => {
  const [section, setSection] = useState<CodexSection>(initialSection);
  const [unlockFilter, setUnlockFilter] = useState<UnlockFilter>('all');
  const [tierFilter, setTierFilter] = useState<'all' | 0 | 1>('all');
  const [slotFilter, setSlotFilter] = useState<'all' | EquipSlot>('all');
  const [classFilter, setClassFilter] = useState<'all' | GearClassVariant>('all');
  const [rarityFilter, setRarityFilter] = useState<'all' | Rarity>('all');
  const [enemyCategoryFilter, setEnemyCategoryFilter] = useState<'all' | CodexEnemyCategory>('all');
  const [query, setQuery] = useState<string>('');

  const [selectedGear, setSelectedGear] = useState<CodexGearEntry | null>(null);
  const [selectedEnemy, setSelectedEnemy] = useState<CodexEnemyEntry | null>(null);

  const discoveredGear = useMemo(() => collectDiscoveredGearTokens(state), [state]);
  const discoveredEnemies = useMemo(() => collectDiscoveredEnemyIds(state), [state]);

  const unlockedGearCount = useMemo(
    () => CODEX_GEAR.filter((entry) => discoveredGear.has(entry.id)).length,
    [discoveredGear]
  );

  const unlockedEnemiesCount = useMemo(
    () => CODEX_ENEMIES.filter((entry) => discoveredEnemies.has(entry.id)).length,
    [discoveredEnemies]
  );

  const filteredGear = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CODEX_GEAR.filter((entry) => {
      const isUnlocked = discoveredGear.has(entry.id);
      if (unlockFilter === 'unlocked' && !isUnlocked) return false;
      if (unlockFilter === 'locked' && isUnlocked) return false;
      if (tierFilter !== 'all' && entry.tier !== tierFilter) return false;
      if (slotFilter !== 'all' && entry.slot !== slotFilter) return false;
      if (classFilter !== 'all' && entry.classVariant !== classFilter) return false;
      if (rarityFilter !== 'all' && entry.rarity !== rarityFilter) return false;
      if (q && !entry.name.toLowerCase().includes(q) && !entry.lore.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [classFilter, discoveredGear, query, rarityFilter, slotFilter, tierFilter, unlockFilter]);

  const filteredEnemies = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CODEX_ENEMIES.filter((entry) => {
      const isUnlocked = discoveredEnemies.has(entry.id);
      if (unlockFilter === 'unlocked' && !isUnlocked) return false;
      if (unlockFilter === 'locked' && isUnlocked) return false;
      if (enemyCategoryFilter !== 'all' && entry.category !== enemyCategoryFilter) return false;
      if (
        q &&
        !entry.name.toLowerCase().includes(q) &&
        !entry.location.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [discoveredEnemies, enemyCategoryFilter, query, unlockFilter]);

  const totalDiscoverable = CODEX_GEAR.length + CODEX_ENEMIES.length;
  const totalDiscovered = unlockedGearCount + unlockedEnemiesCount;
  const overallPct = Math.round((totalDiscovered / Math.max(1, totalDiscoverable)) * 100);

  return (
    <div className="flex flex-col gap-3 pb-4">
      {/* Codex Banner & Progress */}
      <div className="pixel-panel rounded-2xl p-4 bg-gradient-to-br from-[#161D2B] via-[#121722] to-[#0E131D] border-2 border-[#2B3345]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#1F293D] border-2 border-[#B9D86A]/60 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5 text-[#B9D86A]" />
            </div>
            <div>
              <h2 className="text-base font-extrabold font-pixel text-white leading-tight">
                Vanguard Codex
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Archive of T0 Prologue &amp; T1 Chapter 1 armaments, enemies, and upcoming volumes.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 font-mono-num text-[11px]">
            <div className="px-3 py-1.5 rounded-xl bg-[#0B0E14] border border-slate-700/80 text-center">
              <div className="text-[9px] text-slate-400 uppercase font-bold">Gear</div>
              <div className="font-extrabold text-[#B9D86A]">
                {unlockedGearCount}/{CODEX_GEAR.length}
              </div>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-[#0B0E14] border border-slate-700/80 text-center">
              <div className="text-[9px] text-slate-400 uppercase font-bold">Bestiary</div>
              <div className="font-extrabold text-sky-300">
                {unlockedEnemiesCount}/{CODEX_ENEMIES.length}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-3">
          <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 mb-1">
            <span>Codex Completion</span>
            <span className="font-mono-num text-[#B9D86A]">
              {totalDiscovered}/{totalDiscoverable} ({overallPct}%)
            </span>
          </div>
          <div className="h-2 rounded-full bg-[#0B0E14] border border-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#B9D86A] via-sky-400 to-amber-300 transition-all duration-300"
              style={{ width: `${overallPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Volume Switcher */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setSection('gear')}
          className={`px-3 py-2.5 rounded-xl border-2 text-xs font-extrabold font-pixel flex items-center justify-center gap-1.5 transition-colors ${
            section === 'gear'
              ? 'bg-[#B9D86A] border-[#0B0E14] text-[#0B0E14]'
              : 'bg-[#161B26] border-slate-700/80 text-slate-300 hover:border-slate-500'
          }`}
        >
          <Swords className="w-3.5 h-3.5 shrink-0" />
          <span>Gear ({CODEX_GEAR.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSection('enemies')}
          className={`px-3 py-2.5 rounded-xl border-2 text-xs font-extrabold font-pixel flex items-center justify-center gap-1.5 transition-colors ${
            section === 'enemies'
              ? 'bg-sky-400 border-[#0B0E14] text-[#0B0E14]'
              : 'bg-[#161B26] border-slate-700/80 text-slate-300 hover:border-slate-500'
          }`}
        >
          <Skull className="w-3.5 h-3.5 shrink-0" />
          <span>Enemies ({CODEX_ENEMIES.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSection('more')}
          className={`px-3 py-2.5 rounded-xl border-2 text-xs font-extrabold font-pixel flex items-center justify-center gap-1.5 transition-colors ${
            section === 'more'
              ? 'bg-amber-300 border-[#0B0E14] text-[#0B0E14]'
              : 'bg-[#161B26] border-slate-700/80 text-slate-300 hover:border-slate-500'
          }`}
        >
          <Compass className="w-3.5 h-3.5 shrink-0" />
          <span>More</span>
        </button>
      </div>

      {/* Filters Toolbar for Gear & Enemies */}
      {section !== 'more' && (
        <div className="pixel-panel rounded-2xl p-3 bg-[#151A25] border border-slate-700/80 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Unlocked / Locked Filter */}
            <div className="flex items-center gap-1 bg-[#0B0E14] p-1 rounded-xl border border-slate-800">
              {(['all', 'unlocked', 'locked'] as UnlockFilter[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setUnlockFilter(mode)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold font-pixel capitalize ${
                    unlockFilter === mode
                      ? 'bg-[#B9D86A] text-[#0B0E14]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            {/* Search */}
            <div className="relative flex-1 min-w-[160px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={section === 'gear' ? 'Search gear name...' : 'Search enemy or zone...'}
                className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[#0B0E14] border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#B9D86A]"
              />
            </div>
          </div>

          {section === 'gear' ? (
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 0, 1] as const).map((tierVal) => (
                  <button
                    key={String(tierVal)}
                    type="button"
                    onClick={() => setTierFilter(tierVal)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                      tierFilter === tierVal
                        ? 'bg-[#B9D86A]/20 border-[#B9D86A] text-[#B9D86A]'
                        : 'bg-[#0B0E14] border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {tierVal === 'all' ? 'All Tiers' : tierVal === 0 ? 'T0 · Prologue' : 'T1 · Ch.1'}
                  </button>
                ))}
                <span className="text-slate-700 mx-0.5">|</span>
                {(['all', 'weapon', 'offhand', 'helm', 'armor', 'boots'] as const).map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setSlotFilter(slot)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                      slotFilter === slot
                        ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                        : 'bg-[#0B0E14] border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {SLOT_LABELS[slot]}
                  </button>
                ))}
                <span className="text-slate-700 mx-0.5">|</span>
                {(['all', 'neutral', 'swordsman', 'mage'] as const).map((cls) => (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => setClassFilter(cls)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                      classFilter === cls
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-[#0B0E14] border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {CLASS_LABELS[cls]}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => setRarityFilter('all')}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                    rarityFilter === 'all'
                      ? 'bg-slate-700 border-slate-400 text-white'
                      : 'bg-[#0B0E14] border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  All 9 Rarities
                </button>
                {RARITY_ORDER.map((r) => {
                  const rCfg = RARITY_CONFIG[r];
                  const active = rarityFilter === r;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRarityFilter(r)}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                        active
                          ? `${rCfg.bg} ${rCfg.ring} ${rCfg.text}`
                          : 'bg-[#0B0E14] border-slate-800 text-slate-500 hover:text-slate-200'
                      }`}
                    >
                      {rCfg.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'regular', 'elite', 'miniboss', 'boss', 'continent_boss', 'overlord'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setEnemyCategoryFilter(cat)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                    enemyCategoryFilter === cat
                      ? cat === 'all'
                        ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                        : CATEGORY_BADGE_STYLES[cat]
                      : 'bg-[#0B0E14] border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {ENEMY_CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* GEAR GRID */}
      {section === 'gear' && (
        <>
          {filteredGear.length === 0 ? (
            <div className="pixel-panel rounded-2xl p-8 bg-[#151A25] border border-slate-800 text-center text-xs text-slate-400">
              No gear entries match the current filters.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {filteredGear.map((entry) => {
                const isUnlocked = discoveredGear.has(entry.id);
                const rarConf = RARITY_CONFIG[entry.rarity];
                const baseStats = getGearStats(entry.sampleItem, 1);
                const statSummary = [
                  baseStats.atk > 0 ? `ATK +${baseStats.atk}` : null,
                  baseStats.def > 0 ? `DEF +${baseStats.def}` : null,
                  baseStats.hp > 0 ? `HP +${baseStats.hp}` : null,
                  baseStats.spd > 0 ? `SPD +${baseStats.spd}` : null,
                ]
                  .filter(Boolean)
                  .join(' · ');

                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setSelectedGear(entry)}
                    className={`text-left rounded-2xl p-3 border-2 transition-transform hover:-translate-y-0.5 flex items-center gap-3 ${
                      isUnlocked
                        ? 'bg-[#19202E] border-slate-600/80 hover:border-[#B9D86A]'
                        : 'bg-[#11151E] border-slate-800/90 hover:border-slate-600'
                    }`}
                  >
                    <div
                      className={`relative w-14 h-14 rounded-xl border-2 flex items-center justify-center shrink-0 bg-[#0B0E14] ${
                        isUnlocked ? rarConf.ring : 'border-slate-800'
                      }`}
                    >
                      <GearIcon
                        slot={entry.slot}
                        variant={entry.styleVariant}
                        tier={entry.tier}
                        size={40}
                        locked={!isUnlocked}
                      />
                      {!isUnlocked && (
                        <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-md bg-slate-900 border border-slate-600 flex items-center justify-center">
                          <Lock className="w-3 h-3 text-slate-400" />
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs font-extrabold truncate ${
                            isUnlocked ? 'text-white' : 'text-slate-400'
                          }`}
                        >
                          {entry.name}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold font-pixel shrink-0 border ${
                            isUnlocked
                              ? 'bg-emerald-950/70 text-emerald-300 border-emerald-500/40'
                              : 'bg-slate-900 text-slate-500 border-slate-700'
                          }`}
                        >
                          {isUnlocked ? 'UNLOCKED' : 'LOCKED'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-slate-400 flex-wrap">
                        <span className={`font-extrabold ${rarConf.text}`}>{rarConf.label}</span>
                        <span>·</span>
                        <span className="font-mono-num font-bold text-slate-300">T{entry.tier}</span>
                        <span>·</span>
                        <span className="capitalize font-bold text-slate-300">{entry.slot}</span>
                        <span>·</span>
                        <span
                          className={
                            entry.classVariant === 'swordsman'
                              ? 'text-rose-300 font-bold'
                              : entry.classVariant === 'mage'
                              ? 'text-sky-300 font-bold'
                              : 'text-slate-300 font-bold'
                          }
                        >
                          {CLASS_LABELS[entry.classVariant]}
                        </span>
                      </div>

                      <div className="mt-1 text-[10px] font-mono-num text-slate-400 truncate">
                        {statSummary}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ENEMIES GRID */}
      {section === 'enemies' && (
        <>
          {filteredEnemies.length === 0 ? (
            <div className="pixel-panel rounded-2xl p-8 bg-[#151A25] border border-slate-800 text-center text-xs text-slate-400">
              No bestiary entries match the current filters.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {filteredEnemies.map((enemy) => {
                const isUnlocked = discoveredEnemies.has(enemy.id);
                const elStyle =
                  ELEMENT_COLORS[enemy.element] ?? 'text-slate-300 border-slate-600 bg-slate-900';

                return (
                  <button
                    key={enemy.id}
                    type="button"
                    onClick={() => setSelectedEnemy(enemy)}
                    className={`text-left rounded-2xl p-3 border-2 transition-transform hover:-translate-y-0.5 flex items-center gap-3 ${
                      isUnlocked
                        ? 'bg-[#19202E] border-slate-600/80 hover:border-sky-400'
                        : 'bg-[#11151E] border-slate-800/90 hover:border-slate-600'
                    }`}
                  >
                    <div
                      className={`relative w-14 h-14 rounded-xl border-2 flex items-center justify-center shrink-0 bg-[#0B0E14] overflow-hidden ${
                        isUnlocked ? 'border-slate-600' : 'border-slate-800'
                      }`}
                    >
                      <div
                        className={
                          isUnlocked
                            ? ''
                            : 'brightness-[0.28] contrast-125 grayscale opacity-75'
                        }
                      >
                        {enemy.bossPortraitId ? (
                          <BossPortrait bossId={enemy.bossPortraitId} size={46} />
                        ) : (
                          <MonsterSprite
                            biome={enemy.biome}
                            isBoss={enemy.tier !== 'regular'}
                            tier={enemy.tier}
                            archetype={enemy.archetype}
                            element={enemy.element}
                            size={46}
                          />
                        )}
                      </div>
                      {!isUnlocked && (
                        <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-md bg-slate-900 border border-slate-600 flex items-center justify-center">
                          <Lock className="w-3 h-3 text-slate-400" />
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs font-extrabold truncate ${
                            isUnlocked ? 'text-white' : 'text-slate-400'
                          }`}
                        >
                          {enemy.name}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold font-pixel shrink-0 border ${
                            isUnlocked
                              ? 'bg-sky-950/70 text-sky-300 border-sky-500/40'
                              : 'bg-slate-900 text-slate-500 border-slate-700'
                          }`}
                        >
                          {isUnlocked ? 'CATALOGED' : 'LOCKED'}
                        </span>
                      </div>

                      <div className="text-[10px] text-slate-400 truncate mt-0.5">
                        {enemy.factionNote ? `${enemy.factionNote} · ` : ''}
                        {enemy.location}
                      </div>

                      <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                        {enemy.tier === 'regular' ? (
                          <span className="px-1.5 py-0.5 rounded border text-[9px] font-bold bg-slate-800 text-slate-400 border-slate-700">
                            Regular
                          </span>
                        ) : (
                          <EnemyTierTag tier={enemy.tier} compact />
                        )}
                        <span className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${elStyle}`}>
                          {enemy.element}
                        </span>
                        <span className="ml-auto text-[10px] font-mono-num text-amber-300 font-bold">
                          CP {formatCompact(enemy.recommendedCp)}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* MORE / FUTURE VOLUMES */}
      {section === 'more' && (
        <div className="flex flex-col gap-3">
          {/* Spirit Companions Current Roster Preview */}
          <div className="pixel-panel rounded-2xl p-4 bg-[#161C29] border border-slate-700/80">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-300" />
                <h3 className="text-xs font-extrabold font-pixel text-white">
                  Spirit Companions ({state.familiarUnlocked ? FAMILIARS.length : 0}/{FAMILIARS.length})
                </h3>
              </div>
              <span className="px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-[9px] font-bold font-pixel">
                SANCTUARY ARCHIVE
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {FAMILIARS.map((fam) => {
                const ownedLv = state.familiarUnlocked ? state.ownedFamiliars[fam.id] ?? 1 : 0;
                const isUnlocked = state.familiarUnlocked && ownedLv > 0;
                return (
                  <div
                    key={fam.id}
                    className={`rounded-xl p-2.5 border flex items-center gap-2.5 ${
                      isUnlocked
                        ? 'bg-[#1D2434] border-slate-600'
                        : 'bg-[#10141D] border-slate-800'
                    }`}
                  >
                    <div
                      className={`w-11 h-11 rounded-lg bg-[#0B0E14] border border-slate-700 flex items-center justify-center shrink-0 ${
                        isUnlocked ? '' : 'brightness-[0.3] grayscale opacity-75'
                      }`}
                    >
                      <FamiliarSprite
                        familiarId={fam.id}
                        size={36}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-extrabold text-white truncate">
                          {fam.name}
                        </span>
                        <span className="text-[9px] font-mono-num font-bold text-emerald-300">
                          {isUnlocked ? `Lv.${ownedLv}` : 'Locked'}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {fam.title} · {fam.element}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Upcoming Codex Volumes */}
          <div className="pixel-panel rounded-2xl p-4 bg-[#141923] border border-slate-700/80">
            <div className="flex items-center gap-2 mb-3">
              <Compass className="w-4 h-4 text-amber-300" />
              <h3 className="text-xs font-extrabold font-pixel text-white">
                Upcoming Codex Volumes
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="rounded-xl p-3 bg-[#0E121B] border border-slate-800">
                <div className="flex items-center gap-2 text-emerald-300 text-xs font-extrabold mb-1">
                  <FlaskConical className="w-4 h-4" />
                  <span>Alchemy & Brews</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Campfire rations, elemental elixirs, and crafting reagent indices arriving with the Homestead Apothecary.
                </p>
              </div>
              <div className="rounded-xl p-3 bg-[#0E121B] border border-slate-800">
                <div className="flex items-center gap-2 text-purple-300 text-xs font-extrabold mb-1">
                  <Gem className="w-4 h-4" />
                  <span>Relics & Runes</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Set-bonus talismans, Light & Shadow crests, and Astral Ore forged artifacts.
                </p>
              </div>
              <div className="rounded-xl p-3 bg-[#0E121B] border border-slate-800">
                <div className="flex items-center gap-2 text-amber-300 text-xs font-extrabold mb-1">
                  <Crown className="w-4 h-4" />
                  <span>World Chronicles</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Continents II–VIII Harbinger dossiers, liberated citadel logs, and hidden Chaos lore.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* GEAR INSPECTOR MODAL */}
      {selectedGear && (() => {
        const rar = RARITY_CONFIG[selectedGear.rarity];
        const gearStats = getGearStats(selectedGear.sampleItem, 1);
        const isUnlocked = discoveredGear.has(selectedGear.id);
        const substatSlots =
          selectedGear.rarity === 'legendary'
            ? 1
            : selectedGear.rarity === 'mythic' || selectedGear.rarity === 'ancient'
            ? 2
            : LEGENDARY_PLUS_RARITIES.includes(selectedGear.rarity)
            ? 3
            : 0;

        const statRows = [
          gearStats.atk > 0 ? { label: 'ATK', val: gearStats.atk } : null,
          gearStats.def > 0 ? { label: 'DEF', val: gearStats.def } : null,
          gearStats.hp > 0 ? { label: 'HP', val: gearStats.hp } : null,
          gearStats.spd > 0 ? { label: 'SPD', val: gearStats.spd } : null,
        ].filter((r): r is { label: string; val: number } => Boolean(r));

        return (
          <div className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="w-full sm:max-w-lg bg-[#1B202C] rounded-t-3xl sm:rounded-2xl border-2 border-[#0B0E14] shadow-2xl max-h-[88vh] flex flex-col overflow-hidden text-white">
              <div className="flex items-center justify-between px-5 py-3.5 bg-[#10141C] border-b border-slate-800">
                <div className="flex items-center gap-2 min-w-0">
                  <Shield className="w-4 h-4 text-[#B9D86A] shrink-0" />
                  <h3 className="text-sm font-extrabold font-pixel truncate">
                    {selectedGear.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedGear(null)}
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center"
                  aria-label="Close gear codex details"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 overflow-y-auto flex-1 flex flex-col gap-3">
                {/* Preview Hero Header */}
                <div className="rounded-2xl bg-[#131722] border border-slate-700 p-4 flex items-center gap-4">
                  <div
                    className={`w-20 h-20 rounded-2xl border-[3px] bg-[#0B0E14] flex items-center justify-center shrink-0 ${
                      isUnlocked ? rar.ring : 'border-slate-700'
                    }`}
                  >
                    <GearIcon
                      slot={selectedGear.slot}
                      variant={selectedGear.styleVariant}
                      tier={selectedGear.tier}
                      size={56}
                      locked={!isUnlocked}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-xs font-extrabold ${rar.text}`}>{rar.label}</span>
                      <span className="text-[11px] font-mono-num text-amber-300 font-bold">
                        · T{selectedGear.tier} ({selectedGear.tier === 0 ? 'Prologue' : `Chapter ${selectedGear.tier}`})
                      </span>
                      <span className="text-[11px] text-slate-400 capitalize">
                        · {selectedGear.slot} · {CLASS_LABELS[selectedGear.classVariant]}
                      </span>
                    </div>
                    <div className="text-sm font-extrabold text-white mt-0.5">
                      {selectedGear.name}
                    </div>
                    <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border inline-flex items-center gap-1 ${
                          isUnlocked
                            ? 'bg-emerald-950/70 text-emerald-300 border-emerald-500/40'
                            : 'bg-slate-900 text-slate-400 border-slate-700'
                        }`}
                      >
                        {isUnlocked ? (
                          <>
                            <Check className="w-3 h-3" /> Unlocked
                          </>
                        ) : (
                          <>
                            <Lock className="w-3 h-3" /> Locked
                          </>
                        )}
                      </span>
                      {substatSlots > 0 && (
                        <span className="px-2 py-0.5 rounded bg-orange-950/60 border border-orange-500/40 text-orange-300 text-[10px] font-bold">
                          +{substatSlots} Substat Slot{substatSlots > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Base Stats */}
                <div className="rounded-xl bg-[#131722] border border-slate-700/80 p-3">
                  <div className="text-[10px] font-bold text-slate-400 mb-2">
                    Base Stats ({rar.label} · T{selectedGear.tier})
                  </div>
                  <div
                    className={`grid gap-2 text-center font-mono-num ${
                      statRows.length <= 2 ? 'grid-cols-2' : 'grid-cols-4'
                    }`}
                  >
                    {statRows.map((row) => (
                      <div key={row.label} className="p-2 rounded-lg bg-[#0B0E14] border border-slate-800">
                        <div className="text-[10px] font-bold text-slate-400">{row.label}</div>
                        <div className="text-xs font-extrabold text-white">
                          +{formatCompact(row.val)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Economy, Lore & Acquisition */}
                <div className="grid grid-cols-2 gap-2 text-[11px] font-mono-num">
                  <div className="p-2.5 rounded-xl bg-[#131722] border border-slate-800">
                    <div className="text-[10px] text-slate-400">Sell Value</div>
                    <div className="font-extrabold text-amber-300 mt-0.5">{rar.sellGold}G</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#131722] border border-slate-800">
                    <div className="text-[10px] text-slate-400">Salvage Yield</div>
                    <div className="font-extrabold text-sky-300 mt-0.5">
                      {rar.salvageOre} Ore
                      {rar.salvageRefinedOre > 0 ? ` · ${rar.salvageRefinedOre} Ref` : ''} ·{' '}
                      {rar.salvageShards}✦
                    </div>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#131722] border border-slate-800 text-xs text-slate-300 leading-relaxed">
                  <div className="text-[10px] font-extrabold font-pixel text-slate-400 mb-1">
                    Lore &amp; Source
                  </div>
                  <p>{selectedGear.lore}</p>
                  <p className="text-[11px] text-[#B9D86A] font-bold mt-2">
                    Found in: {selectedGear.dropSource}
                  </p>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ENEMY INSPECTOR MODAL */}
      {selectedEnemy && (() => {
        const isUnlocked = discoveredEnemies.has(selectedEnemy.id);
        const elStyle =
          ELEMENT_COLORS[selectedEnemy.element] ?? 'text-slate-300 border-slate-600 bg-slate-900';

        return (
          <div className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="w-full sm:max-w-md bg-[#1B202C] rounded-t-3xl sm:rounded-2xl border-2 border-[#0B0E14] shadow-2xl max-h-[88vh] flex flex-col overflow-hidden text-white">
              <div className="flex items-center justify-between px-5 py-3.5 bg-[#10141C] border-b border-slate-800">
                <div className="flex items-center gap-2 min-w-0">
                  <Skull className="w-4 h-4 text-sky-300 shrink-0" />
                  <h3 className="text-sm font-extrabold font-pixel truncate">
                    {selectedEnemy.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedEnemy(null)}
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center"
                  aria-label="Close enemy codex details"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 overflow-y-auto flex flex-col gap-3">
                <div className="rounded-2xl bg-[#131722] border border-slate-700 p-4 flex items-center gap-4">
                  <div className="w-20 h-20 rounded-2xl border-2 border-slate-600 bg-[#0B0E14] flex items-center justify-center shrink-0">
                    <div
                      className={
                        isUnlocked
                          ? ''
                          : 'brightness-[0.28] contrast-125 grayscale opacity-75'
                      }
                    >
                      {selectedEnemy.bossPortraitId ? (
                        <BossPortrait bossId={selectedEnemy.bossPortraitId} size={64} />
                      ) : (
                        <MonsterSprite
                          biome={selectedEnemy.biome}
                          isBoss={selectedEnemy.tier !== 'regular'}
                          tier={selectedEnemy.tier}
                          archetype={selectedEnemy.archetype}
                          element={selectedEnemy.element}
                          size={64}
                        />
                      )}
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {selectedEnemy.tier === 'regular' ? (
                        <span className="px-2 py-0.5 rounded border text-[9px] font-bold bg-slate-800 text-slate-300 border-slate-600">
                          Regular
                        </span>
                      ) : (
                        <EnemyTierTag tier={selectedEnemy.tier} />
                      )}
                      <span className={`px-2 py-0.5 rounded border text-[9px] font-bold ${elStyle}`}>
                        {selectedEnemy.element}
                      </span>
                    </div>
                    <div className="text-sm font-extrabold text-white mt-1">
                      {selectedEnemy.name}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {selectedEnemy.factionNote ? `${selectedEnemy.factionNote} · ` : ''}
                      {selectedEnemy.location}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center font-mono-num">
                  <div className="p-2.5 rounded-xl bg-[#131722] border border-slate-800">
                    <div className="text-[10px] text-slate-400">Rec. CP</div>
                    <div className="text-xs font-extrabold text-amber-300">
                      {formatCompact(selectedEnemy.recommendedCp)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#131722] border border-slate-800">
                    <div className="text-[10px] text-slate-400">Base HP</div>
                    <div className="text-xs font-extrabold text-emerald-300">
                      {formatCompact(selectedEnemy.hp)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#131722] border border-slate-800">
                    <div className="text-[10px] text-slate-400">Base ATK</div>
                    <div className="text-xs font-extrabold text-rose-300">
                      {formatCompact(selectedEnemy.atk)}
                    </div>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#131722] border border-slate-800 text-xs text-slate-300 leading-relaxed">
                  <div className="text-[10px] font-extrabold font-pixel text-slate-400 mb-1">
                    Field Notes
                  </div>
                  <p>{selectedEnemy.lore}</p>
                  <p className="text-[11px] text-sky-300 font-bold mt-2">
                    Notable Spoils: {selectedEnemy.drops}
                  </p>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
