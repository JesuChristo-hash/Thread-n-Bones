import React from 'react';
import { createPortal } from 'react-dom';
import {
  Flame,
  Crown,
  Droplet,
  Skull,
  Swords,
  Shield,
  Sparkles,
  Scissors,
  Hammer,
  Infinity as InfinityIcon,
  BookOpen,
  Eye,
  Award,
  Star,
  Zap,
  Compass,
} from 'lucide-react';
import type { AchievementDef, AchievementIconKey } from '../data/achievements';

export function renderAchievementIcon(icon: AchievementIconKey, className = 'w-4 h-4') {
  switch (icon) {
    case 'flame':
      return <Flame className={className} />;
    case 'crown':
      return <Crown className={className} />;
    case 'droplet':
      return <Droplet className={className} />;
    case 'skull':
      return <Skull className={className} />;
    case 'swords':
      return <Swords className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'scissors':
      return <Scissors className={className} />;
    case 'hammer':
      return <Hammer className={className} />;
    case 'infinity':
      return <InfinityIcon className={className} />;
    case 'book':
      return <BookOpen className={className} />;
    case 'eye':
      return <Eye className={className} />;
    case 'award':
      return <Award className={className} />;
    case 'star':
      return <Star className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'compass':
      return <Compass className={className} />;
    default:
      return <Award className={className} />;
  }
}

export interface AchievementToastPayload {
  id: string;
  title: string;
  description: string;
  icon: AchievementIconKey;
  isAscensionFinale?: boolean;
  /** Replaces the "Achievement Unsealed" line for notices that are not achievements. */
  label?: string;
}

export function toToastPayload(def: AchievementDef): AchievementToastPayload {
  return {
    id: def.id,
    title: def.title,
    description: def.description,
    icon: def.icon,
  };
}

interface AchievementToastProps {
  toast: AchievementToastPayload | null;
}

export const AchievementToast: React.FC<AchievementToastProps> = ({ toast }) => {
  if (!toast) return null;
  const isFinale = Boolean(toast.isAscensionFinale);

  const node = (
    <div
      data-achievement-toast="true"
      data-achievement-id={toast.id}
      className="fixed top-3.5 sm:top-5 left-1/2 -translate-x-1/2 z-[340] pointer-events-none select-none px-3 w-full max-w-[390px]"
      style={{ animation: 'achievementToastSlide 4.1s cubic-bezier(0.18, 0.88, 0.24, 1) forwards' }}
    >
      <div
        className={`relative overflow-hidden border px-3.5 py-2.5 flex items-center gap-3 shadow-[0_14px_38px_rgba(0,0,0,0.92)] ${
          isFinale
            ? 'bg-gradient-to-b from-[#2b1709]/96 via-[#1a0c06]/96 to-[#0e0604]/96 border-[#f5c86b]'
            : 'bg-gradient-to-b from-[#1a1116]/96 via-[#110b0e]/96 to-[#090608]/96 border-[#b08749]/85'
        }`}
        style={{
          boxShadow: isFinale
            ? '0 16px 44px rgba(0,0,0,0.95), 0 0 28px rgba(245,198,92,0.42), inset 0 1px 0 rgba(255,235,170,0.35)'
            : '0 14px 36px rgba(0,0,0,0.92), 0 0 18px rgba(185,28,28,0.28), inset 0 1px 0 rgba(244,215,155,0.18)',
        }}
      >
        {/* Engraved corner ticks */}
        <span className={`pointer-events-none absolute top-1 left-1 w-2 h-2 border-t border-l ${isFinale ? 'border-[#fde68a]' : 'border-[#d4af6a]/75'}`} />
        <span className={`pointer-events-none absolute top-1 right-1 w-2 h-2 border-t border-r ${isFinale ? 'border-[#fde68a]' : 'border-[#d4af6a]/75'}`} />
        <span className={`pointer-events-none absolute bottom-1 left-1 w-2 h-2 border-b border-l ${isFinale ? 'border-[#fde68a]' : 'border-[#d4af6a]/75'}`} />
        <span className={`pointer-events-none absolute bottom-1 right-1 w-2 h-2 border-b border-r ${isFinale ? 'border-[#fde68a]' : 'border-[#d4af6a]/75'}`} />

        {/* Subtle crimson/gold seal emblem */}
        <div
          className={`relative shrink-0 w-10 h-10 flex items-center justify-center border ${
            isFinale
              ? 'bg-gradient-to-br from-[#5c2c0b] to-[#261005] border-[#fbbf24] text-[#fef08a] shadow-[0_0_16px_rgba(251,191,36,0.5)]'
              : 'bg-gradient-to-br from-[#3a0d11] to-[#1a0608] border-[#c49a5c]/80 text-[#f3dfb8] shadow-[inset_0_0_10px_rgba(185,28,28,0.45)]'
          }`}
        >
          {renderAchievementIcon(toast.icon, 'w-5 h-5')}
        </div>

        <div className="min-w-0 flex-1 text-left">
          <div className="flex items-center gap-1.5">
            <span
              className={`w-1.5 h-1.5 rotate-45 shrink-0 ${
                isFinale ? 'bg-[#fde047]' : 'bg-[#dc2626]'
              }`}
            />
            <span
              className={`font-mono text-[10.5px] font-bold uppercase tracking-[0.26em] ${
                isFinale ? 'text-[#fde68a]' : 'text-[#d4af6a]'
              }`}
            >
              {isFinale ? '100% Ascended · Final Seal Broken' : toast.label || 'Achievement Unsealed'}
            </span>
          </div>
          <div
            className="mt-0.5 font-['Cinzel',_serif] font-black text-xs sm:text-[13px] uppercase tracking-[0.12em] text-[#faf0dc] truncate"
            style={{ textShadow: '0 1px 6px rgba(0,0,0,0.95)' }}
          >
            {toast.title}
          </div>
          <div className="mt-0.5 font-mono text-[11.5px] leading-snug text-[#c5b5a0] line-clamp-2">
            {toast.description}
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(node, document.body);
  }
  return node;
};

export default AchievementToast;
