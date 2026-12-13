import React from 'react';
import { HeroClassId, SkillDef } from '../types/game';

export interface ActiveSkillVfx {
  id: number;
  color: string;
  element: SkillDef['element'];
  classType: HeroClassId;
  hits: number;
  isUltimate: boolean;
  isCrit: boolean;
}

interface SkillBattleVfxProps {
  vfx: ActiveSkillVfx;
  heroAnchor: { x: number; y: number };
  enemyAnchor: { x: number; y: number };
}

/**
 * Over-the-top SAO-style glowing skill trails, arcane magic circles,
 * celestial beams, starburst flurries, and impact particles.
 */
export const SkillBattleVfx: React.FC<SkillBattleVfxProps> = ({
  vfx,
  heroAnchor,
  enemyAnchor,
}) => {
  const dx = enemyAnchor.x - heroAnchor.x;
  const dy = enemyAnchor.y - heroAnchor.y;
  const distPct = Math.max(18, Math.hypot(dx, dy));
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const isMage = vfx.classType === 'mage';
  const c = vfx.color;

  return (
    <div key={vfx.id} className="absolute inset-0 pointer-events-none z-20 overflow-hidden">
      {/* Ultimate Full-Stage Flash */}
      {vfx.isUltimate && (
        <div
          className="absolute inset-0 opacity-25 animate-pulse"
          style={{
            background: `radial-gradient(circle at ${enemyAnchor.x}% ${enemyAnchor.y}%, #FFFFFF 0%, ${c} 42%, transparent 78%)`,
          }}
        />
      )}

      {/* Mage Arcane Rune Circle at Caster */}
      {isMage && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 animate-sao-rune"
          style={{ left: `${heroAnchor.x}%`, top: `${heroAnchor.y}%` }}
        >
          <svg
            width={vfx.isUltimate ? 140 : 104}
            height={vfx.isUltimate ? 140 : 104}
            viewBox="0 0 64 64"
            style={{ filter: `drop-shadow(0 0 10px ${c})` }}
          >
            <circle cx="32" cy="32" r="26" fill="none" stroke={c} strokeWidth="2.5" strokeDasharray="6 3" />
            <circle cx="32" cy="32" r="19" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
            <polygon
              points="32,6 54,44 10,44"
              fill="none"
              stroke={c}
              strokeWidth="1.8"
            />
            <polygon
              points="32,58 54,20 10,20"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.4"
              opacity="0.85"
            />
          </svg>
        </div>
      )}

      {/* Glowing Beam / Dash Streak from Hero to Enemy */}
      {(isMage || vfx.hits >= 2 || vfx.isUltimate) && (
        <div
          className="absolute -translate-y-1/2 animate-sao-beam"
          style={{
            left: `${heroAnchor.x}%`,
            top: `${heroAnchor.y}%`,
            width: `${distPct}%`,
            height: vfx.isUltimate ? '34px' : isMage ? '22px' : '12px',
            transform: `translateY(-50%) rotate(${angleDeg}deg)`,
            transformOrigin: 'left center',
            filter: `drop-shadow(0 0 10px ${c}) drop-shadow(0 0 20px ${c})`,
          }}
        >
          <div
            className="w-full h-full rounded-full opacity-85"
            style={{
              background: `linear-gradient(90deg, transparent 0%, ${c} 22%, #FFFFFF 60%, ${c} 100%)`,
            }}
          />
          <div
            className="absolute inset-x-0 top-1/2 -translate-y-1/2 rounded-full bg-white"
            style={{ height: vfx.isUltimate ? '10px' : '4px' }}
          />
        </div>
      )}

      {/* Impact Burst & Slash Flurry on Enemy */}
      <div
        className="absolute -translate-x-1/2 -translate-y-1/2"
        style={{ left: `${enemyAnchor.x}%`, top: `${enemyAnchor.y}%` }}
      >
        {/* Expanding Shockwave Halo */}
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 animate-sao-rune"
          style={{ filter: `drop-shadow(0 0 12px ${c})` }}
        >
          <svg
            width={vfx.isUltimate ? 185 : 130}
            height={vfx.isUltimate ? 185 : 130}
            viewBox="0 0 64 64"
          >
            <circle cx="32" cy="32" r="24" fill={c} fillOpacity="0.16" stroke={c} strokeWidth="3" />
            <circle cx="32" cy="32" r="15" fill="none" stroke="#FFFFFF" strokeWidth="2" />
          </svg>
        </div>

        {/* SAO Glowing Slash Arcs (Swordsman or Ultimate Starburst) */}
        {(!isMage || vfx.isUltimate) && (
          <svg
            width={vfx.isUltimate ? 176 : 138}
            height={vfx.isUltimate ? 176 : 138}
            viewBox="0 0 100 100"
            className="relative animate-sao-slash"
            style={{ filter: `drop-shadow(0 0 8px ${c}) drop-shadow(0 0 18px ${c})` }}
          >
            {/* Primary Glowing Slash Crescent */}
            <path
              d="M 14 82 Q 48 44 88 14"
              stroke={c}
              strokeWidth="10"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M 14 82 Q 48 44 88 14"
              stroke="#FFFFFF"
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
            />

            {/* Cross Slash for 2+ Hits */}
            {(vfx.hits >= 2 || vfx.isUltimate) && (
              <>
                <path
                  d="M 16 18 Q 52 50 86 84"
                  stroke={c}
                  strokeWidth="9"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M 16 18 Q 52 50 86 84"
                  stroke="#FFFFFF"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  fill="none"
                />
              </>
            )}

            {/* Starburst Flurry for 3+ Hits or Ultimate */}
            {(vfx.hits >= 3 || vfx.isUltimate) && (
              <>
                <path
                  d="M 6 50 L 94 50"
                  stroke={c}
                  strokeWidth="8"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M 10 50 L 90 50"
                  stroke="#FFFFFF"
                  strokeWidth="3"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M 50 6 L 50 94"
                  stroke="#FEF08A"
                  strokeWidth="6"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M 50 10 L 50 90"
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  fill="none"
                />
              </>
            )}
          </svg>
        )}

        {/* Mage Elemental Detonation Star */}
        {isMage && (
          <svg
            width={vfx.isUltimate ? 168 : 124}
            height={vfx.isUltimate ? 168 : 124}
            viewBox="0 0 64 64"
            shapeRendering="crispEdges"
            className="relative pixelated animate-sao-spark"
            style={{ filter: `drop-shadow(0 0 10px ${c}) drop-shadow(0 0 18px ${c})` }}
          >
            <rect x="29" y="4" width="6" height="56" fill={c} />
            <rect x="4" y="29" width="56" height="6" fill={c} />
            <rect x="16" y="16" width="32" height="32" fill={c} opacity="0.45" />
            <rect x="22" y="22" width="20" height="20" fill="#FFFFFF" />
            <rect x="30" y="10" width="4" height="44" fill="#FFFFFF" />
            <rect x="10" y="30" width="44" height="4" fill="#FFFFFF" />
          </svg>
        )}

        {/* Pixel Spark Shards */}
        <svg
          width="150"
          height="150"
          viewBox="0 0 48 48"
          shapeRendering="crispEdges"
          className="pixelated absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 animate-sao-spark"
        >
          <rect x="6" y="8" width="4" height="4" fill="#FFFFFF" />
          <rect x="38" y="6" width="4" height="4" fill={c} />
          <rect x="4" y="34" width="4" height="4" fill={c} />
          <rect x="38" y="36" width="4" height="4" fill="#FFFFFF" />
          <rect x="22" y="2" width="3" height="5" fill="#FEF08A" />
          <rect x="22" y="41" width="3" height="5" fill={c} />
          <rect x="2" y="22" width="5" height="3" fill="#FFFFFF" />
          <rect x="41" y="22" width="5" height="3" fill="#FEF08A" />
        </svg>
      </div>
    </div>
  );
};
