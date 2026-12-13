import React, { useState } from 'react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { GameState } from '../types/game';
import { formatCompact } from '../utils/format';
import { RESOURCE_META, ResourceKind, ResourceLogo, ResourceSprite } from './ResourceArt';

interface ResourceHeaderBarProps {
  state: GameState;
}

const UPPER_BAR_RESOURCES: ResourceKind[] = [
  'gold',
  'wood',
  'stone',
  'ore',
  'refinedOre',
  'astralOre',
  'skillEssence',
  'starShards',
];

const VAULT_RESOURCES: ResourceKind[] = [
  'gold',
  'wood',
  'stone',
  'ore',
  'refinedOre',
  'astralOre',
  'skillEssence',
  'starShards',
  'energy',
];

export const ResourceHeaderBar: React.FC<ResourceHeaderBarProps> = ({ state }) => {
  const [vaultOpen, setVaultOpen] = useState(false);

  const amounts: Record<Exclude<ResourceKind, 'prayerSeals'>, number> = {
    gold: state.gold,
    wood: state.materials.wood ?? 0,
    stone: state.materials.stone ?? 0,
    starShards: state.starShards,
    skillEssence: state.skillEssence,
    ore: state.materials.ore,
    refinedOre: state.materials.refinedOre,
    astralOre: state.materials.astralOre,
    energy: state.energy,
  };

  return (
    <>
      <div className="bg-[#0F131B]/95 border-b border-slate-800/90">
        <div className="max-w-xl mx-auto lg:max-w-7xl px-3 lg:px-6 py-1.5 flex items-center justify-between gap-3">
          <div className="grid grid-cols-3 sm:flex sm:items-center sm:flex-wrap gap-x-4 gap-y-1 flex-1 min-w-0">
            {UPPER_BAR_RESOURCES.map((kind, idx) => {
              const meta = RESOURCE_META[kind];
              const val = amounts[kind as Exclude<ResourceKind, 'prayerSeals'>];
              return (
                <button
                  key={kind}
                  type="button"
                  onClick={() => setVaultOpen(true)}
                  title={`${meta.label}: ${val.toLocaleString()}`}
                  className={`inline-flex items-center gap-1.5 text-xs font-bold font-mono-num hover:brightness-125 transition focus-visible:outline-none ${
                    idx === 4 ? 'sm:pl-3 sm:border-l sm:border-slate-800' : ''
                  }`}
                >
                  <ResourceSprite kind={kind} size={16} />
                  <span className={meta.accentClass}>{formatCompact(val)}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setVaultOpen((v) => !v)}
            className="shrink-0 inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 hover:text-white transition whitespace-nowrap"
            title="Resource Vault"
          >
            <span className="hidden sm:inline">Resources</span>
            {vaultOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Resource Vault: Clean Logos, Names & Totals only */}
      {vaultOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-start justify-center pt-14 px-3"
          onClick={() => setVaultOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#161B26] border-2 border-[#0B0E14] shadow-2xl overflow-hidden text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 bg-[#10141C] border-b border-slate-800">
              <h3 className="text-xs sm:text-sm font-extrabold font-pixel text-amber-200">
                Resource Vault
              </h3>
              <button
                type="button"
                onClick={() => setVaultOpen(false)}
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center"
                aria-label="Close Resource Vault"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[75vh] overflow-y-auto">
              {VAULT_RESOURCES.map((kind) => {
                const meta = RESOURCE_META[kind];
                const val = amounts[kind as Exclude<ResourceKind, 'prayerSeals'>];
                return (
                  <div
                    key={kind}
                    className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-[#10141C] border border-slate-800"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ResourceLogo kind={kind} size={38} />
                      <span className="text-xs font-extrabold text-white truncate">
                        {meta.label}
                      </span>
                    </div>
                    <span className={`text-xs font-extrabold font-mono-num shrink-0 ${meta.accentClass}`}>
                      {kind === 'energy' ? `${val}/300` : val.toLocaleString()}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
