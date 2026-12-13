import React from 'react';
import { BookOpen, CheckCircle2 } from 'lucide-react';
import { GameState } from '../types/game';
import { QUESTS } from '../data/gameData';
import { formatCompact } from '../utils/format';
import { ResourceSprite } from './ResourceArt';

interface QuestsViewProps {
  state: GameState;
  onClaimQuest: (questId: string) => void;
}

export const QuestsView: React.FC<QuestsViewProps> = ({ state, onClaimQuest }) => {
  const getProgress = (metric: string): number => {
    if (metric === 'kills') return state.statsTracker.kills;
    if (metric === 'enhances') return state.statsTracker.enhances;
    if (metric === 'prayers') return state.statsTracker.prayers;
    if (metric === 'bosses') return state.statsTracker.bosses;
    if (metric === 'stage') return state.highestStage;
    return 0;
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-2xl bg-[#10141C] border-2 border-[#0B0E14] pixel-panel text-white p-4 flex items-center justify-between">
        <div>
          <h2 className="text-sm sm:text-base font-extrabold font-pixel text-[#B9D86A]">
            Bounties
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Gold · Skill Essence · Ore · Star Shards · Seals
          </p>
        </div>
        <BookOpen className="w-5 h-5 text-[#B9D86A] shrink-0" />
      </div>

      <div className="flex flex-col gap-2.5">
        {QUESTS.map((q) => {
          const claimed = state.claimedQuests.includes(q.id);
          const current = Math.min(q.target, getProgress(q.metric));
          const ready = current >= q.target && !claimed;
          const pct = Math.round((current / q.target) * 100);

          return (
            <div
              key={q.id}
              className={`rounded-2xl border-2 p-4 transition-colors pixel-panel ${
                claimed
                  ? 'bg-[#161A24] border-[#0B0E14] opacity-60'
                  : ready
                  ? 'bg-[#1D2528] border-emerald-500/70'
                  : 'bg-[#1B202C] border-[#0B0E14]'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-xs sm:text-sm font-extrabold font-pixel text-white">
                    {q.title}
                  </div>

                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1 h-2 rounded-xs bg-[#0B0E14] border border-slate-700 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          claimed || ready ? 'bg-emerald-400' : 'bg-sky-400'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-xs font-bold text-slate-300 font-mono-num whitespace-nowrap">
                      {current}/{q.target}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center flex-wrap gap-x-3 gap-y-1 text-[11px] font-bold font-mono-num">
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      <ResourceSprite kind="gold" size={14} />
                      <span>{formatCompact(q.rewardGold)}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-orange-300">
                      <ResourceSprite kind="starShards" size={14} />
                      <span>{q.rewardShards}</span>
                    </span>
                    {q.rewardEssence ? (
                      <span className="inline-flex items-center gap-1 text-emerald-300">
                        <ResourceSprite kind="skillEssence" size={14} />
                        <span>{q.rewardEssence}</span>
                      </span>
                    ) : null}
                    {q.rewardOre ? (
                      <span className="inline-flex items-center gap-1 text-amber-200">
                        <ResourceSprite kind="ore" size={14} />
                        <span>{q.rewardOre}</span>
                      </span>
                    ) : null}
                    {q.rewardSeals ? (
                      <span className="inline-flex items-center gap-1 text-sky-300">
                        <ResourceSprite kind="prayerSeals" size={14} />
                        <span>{q.rewardSeals}</span>
                      </span>
                    ) : null}
                  </div>
                </div>

                {claimed ? (
                  <div className="flex items-center gap-1 text-emerald-400 text-xs font-bold shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Claimed</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!ready}
                    onClick={() => onClaimQuest(q.id)}
                    className={`pixel-btn px-3.5 py-2 rounded-xl text-xs font-extrabold shrink-0 transition ${
                      ready
                        ? 'bg-[#B9D86A] border-2 border-[#0B0E14] text-[#0B0E14]'
                        : 'bg-[#252B3B] border-2 border-[#0B0E14] text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    Claim
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
