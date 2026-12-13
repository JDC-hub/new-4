import React from 'react';
import { EquipSlot, GearItem, HeroClassId, NavTab } from '../types/game';
import { HeroSprite } from './GameArt';

interface BottomDockProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  heroClass: HeroClassId;
  outfitId: string;
  equipped?: Record<EquipSlot, GearItem | null>;
  hasSanctuaryAlert: boolean;
  hasQuestAlert: boolean;
}

export const BottomDock: React.FC<BottomDockProps> = ({
  activeTab,
  onSelectTab,
  heroClass,
  outfitId,
  equipped,
  hasSanctuaryAlert,
  hasQuestAlert,
}) => {
  return (
    <nav
      aria-label="Primary Game Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 lg:static lg:mt-4"
    >
      <div className="max-w-xl mx-auto lg:max-w-none bg-[#10141C] border-t-2 lg:border-2 border-[#2B3345] lg:rounded-2xl px-2 pt-1.5 pb-2 shadow-2xl">
        <div className="grid grid-cols-5 items-end relative">
          {/* 1. Hero Character */}
          <button
            type="button"
            onClick={() => onSelectTab('character')}
            className="flex flex-col items-center justify-center min-h-[48px] relative focus-visible:outline-none"
          >
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-transform border-2 ${
                activeTab === 'character'
                  ? 'bg-[#B9D86A] border-[#0B0E14] scale-105'
                  : 'bg-[#1C2230] border-slate-700 opacity-85 hover:opacity-100'
              }`}
            >
              <div className="w-9 h-9 overflow-hidden flex items-center justify-center pt-1">
                <HeroSprite heroClass={heroClass} outfitId={outfitId} equipped={equipped} size={42} />
              </div>
            </div>
            <span
              className={`mt-1 text-[9px] font-bold font-pixel whitespace-nowrap ${
                activeTab === 'character' ? 'text-[#B9D86A]' : 'text-slate-400'
              }`}
            >
              Hero
            </span>
          </button>

          {/* 2. 3D Kingdom World Map */}
          <button
            type="button"
            onClick={() => onSelectTab('map')}
            className="flex flex-col items-center justify-center min-h-[48px] relative focus-visible:outline-none"
          >
            <div
              className={`relative w-10 h-10 rounded-xl flex items-center justify-center transition-transform ${
                activeTab === 'map' ? 'bg-sky-400/20 scale-105' : 'opacity-85 hover:opacity-100'
              }`}
            >
              <svg width="28" height="28" viewBox="0 0 16 16" shapeRendering="crispEdges" className="pixelated">
                <rect x="4" y="2" width="8" height="12" fill="#1E3A8A" />
                <rect x="2" y="4" width="12" height="8" fill="#1E3A8A" />
                <rect x="3" y="5" width="4" height="4" fill="#4ADE80" />
                <rect x="9" y="4" width="4" height="3" fill="#F97316" />
                <rect x="8" y="8" width="5" height="4" fill="#A855F7" />
                <rect x="6" y="6" width="3" height="3" fill="#F43F5E" />
              </svg>
            </div>
            <span
              className={`mt-1 text-[9px] font-bold font-pixel whitespace-nowrap ${
                activeTab === 'map' ? 'text-sky-300' : 'text-slate-400'
              }`}
            >
              World
            </span>
          </button>

          {/* 3. Center Settlement Cottage */}
          <button
            type="button"
            onClick={() => onSelectTab('settlement')}
            className="flex flex-col items-center justify-center min-h-[52px] -mt-4 relative focus-visible:outline-none"
          >
            <div
              className={`relative w-14 h-14 rounded-2xl border-2 flex items-center justify-center shadow-lg transition-transform ${
                activeTab === 'settlement' || activeTab === 'sanctuary'
                  ? 'bg-[#282F3F] border-pink-400 scale-105'
                  : 'bg-[#1D2330] border-slate-600 hover:scale-105'
              }`}
            >
              <svg width="38" height="38" viewBox="0 0 16 16" shapeRendering="crispEdges" className="pixelated">
                <rect x="4" y="1" width="8" height="5" fill="#F9A8D4" />
                <rect x="3" y="2" width="10" height="3" fill="#FBCFE8" />
                <rect x="3" y="6" width="10" height="2" fill="#B45309" />
                <rect x="4" y="8" width="8" height="6" fill="#D97706" />
                <rect x="7" y="10" width="2" height="4" fill="#451A03" />
                <rect x="5" y="9" width="2" height="2" fill="#FEF08A" />
              </svg>
              {hasSanctuaryAlert && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded bg-rose-500 border-2 border-[#10141C] text-[9px] font-bold text-white flex items-center justify-center">
                  !
                </span>
              )}
            </div>
            <span
              className={`mt-1 text-[9px] font-bold font-pixel whitespace-nowrap ${
                activeTab === 'settlement' || activeTab === 'sanctuary'
                  ? 'text-pink-300'
                  : 'text-slate-300'
              }`}
            >
              Settlement
            </span>
          </button>

          {/* 4. Quests & Trials Tome */}
          <button
            type="button"
            onClick={() => onSelectTab('tome')}
            className="flex flex-col items-center justify-center min-h-[48px] relative focus-visible:outline-none"
          >
            <div
              className={`relative w-10 h-10 rounded-xl flex items-center justify-center transition-transform ${
                activeTab === 'tome' || activeTab === 'arena' || activeTab === 'codex'
                  ? 'bg-[#B9D86A]/20 scale-105'
                  : 'opacity-85 hover:opacity-100'
              }`}
            >
              <svg width="28" height="28" viewBox="0 0 16 16" shapeRendering="crispEdges" className="pixelated">
                <rect x="2" y="3" width="12" height="10" fill="#0B0E14" />
                <rect x="3" y="4" width="4" height="8" fill="#FDE68A" />
                <rect x="9" y="4" width="4" height="8" fill="#FEF3C7" />
                <rect x="7" y="4" width="2" height="8" fill="#92400E" />
                <rect x="4" y="6" width="2" height="1" fill="#65A30D" />
                <rect x="10" y="6" width="2" height="1" fill="#65A30D" />
              </svg>
              {hasQuestAlert && (
                <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded bg-rose-500 border border-[#0B0E14] text-[8px] font-bold text-white flex items-center justify-center">
                  !
                </span>
              )}
            </div>
            <span
              className={`mt-1 text-[9px] font-bold font-pixel whitespace-nowrap ${
                activeTab === 'tome' || activeTab === 'arena' || activeTab === 'codex'
                  ? 'text-[#B9D86A]'
                  : 'text-slate-400'
              }`}
            >
              Tome
            </span>
          </button>

          {/* 5. Battle Portal */}
          <button
            type="button"
            onClick={() => onSelectTab('portal')}
            className="flex flex-col items-center justify-center min-h-[48px] relative focus-visible:outline-none"
          >
            <div
              className={`relative w-10 h-10 rounded-xl flex items-center justify-center transition-transform ${
                activeTab === 'portal' ? 'bg-amber-400/20 scale-105' : 'opacity-90 hover:opacity-100'
              }`}
            >
              <svg width="28" height="28" viewBox="0 0 16 16" shapeRendering="crispEdges" className="pixelated">
                <rect x="3" y="3" width="10" height="11" fill="#64748B" />
                <rect x="4" y="2" width="8" height="2" fill="#94A3B8" />
                <rect x="5" y="5" width="6" height="9" fill="#0EA5E9" />
                <rect x="7" y="7" width="2" height="5" fill="#E0F2FE" />
              </svg>
            </div>
            <span
              className={`mt-1 text-[9px] font-bold font-pixel whitespace-nowrap ${
                activeTab === 'portal' ? 'text-amber-300' : 'text-slate-400'
              }`}
            >
              Fight
            </span>
          </button>
        </div>
      </div>
    </nav>
  );
};
