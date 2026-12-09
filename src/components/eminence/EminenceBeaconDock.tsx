import type { FC } from 'react';
import { Mail, Layers } from 'lucide-react';
import { useEminence } from '../../context/EminenceContext';

interface EminenceBeaconDockProps {
  onNavigateSection?: (id: string) => void;
}

/**
 * Minimal 2-button eye-catching conversion dock:
 *  - INQUIRY  → opens Gmail compose for project/general inquiry
 *  - PRICING  → opens Gmail compose tailored for pricing & budget discussion
 *
 * Animated pulsing dot beacon replaces the old static badge.
 * Desktop: right-edge vertical floating capsule.
 * Mobile:  sticky bottom bar.
 */
export const EminenceBeaconDock: FC<EminenceBeaconDockProps> = ({
  onNavigateSection: _onNavigateSection,
}) => {
  const { openQuickModal, selectedServices, selectedScope } = useEminence();

  return (
    <>
      {/* ══════════════════════════════════════
          DESKTOP / TABLET — Right-Edge Capsule
         ══════════════════════════════════════ */}
      <aside
        aria-label="Quick Inquiry & Pricing"
        className="hidden md:flex fixed right-2.5 top-1/2 -translate-y-1/2 z-40 flex-col items-center p-1.5 rounded-3xl bg-zinc-950/90 backdrop-blur-xl border border-white/20 shadow-[0_0_40px_rgba(0,0,0,0.8)] space-y-1.5 animate-fade-up"
      >
        {/* ── Animated Attention Beacon (Unified Emerald-White Pulse) ── */}
        <div className="px-2 py-1.5 flex flex-col items-center border-b border-white/10 w-full">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.85)]" />
          </span>
          <span className="text-[8px] font-mono font-bold uppercase tracking-widest text-zinc-400 mt-1 leading-none">
            Live
          </span>
        </div>

        {/* ── INQUIRY Button ── */}
        <button
          type="button"
          onClick={() => openQuickModal('inquiry')}
          title="Send Inquiry via Gmail"
          className="group relative w-12 py-2.5 px-1 rounded-2xl bg-white text-black flex flex-col items-center justify-center space-y-1 hover:bg-zinc-100 active:scale-95 transition-all cursor-pointer shadow-[0_0_20px_rgba(255,255,255,0.22)]"
        >
          {selectedServices.length > 0 && (
            <span className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-emerald-500 text-black text-[10px] font-black flex items-center justify-center shadow-md">
              {selectedServices.length}
            </span>
          )}
          <Mail className="w-4 h-4" />
          <span className="text-[9px] font-black leading-none tracking-tight">Inquiry</span>
        </button>

        {/* ── PRICING Button (Opens Pricing Discussion Email) ── */}
        <button
          type="button"
          onClick={() => openQuickModal('pricing')}
          title="Discuss Pricing & Custom Quotation via Gmail"
          className="relative w-12 py-2.5 px-1 rounded-2xl bg-zinc-900/90 hover:bg-white/15 text-zinc-200 hover:text-white border border-white/15 flex flex-col items-center justify-center space-y-1 active:scale-95 transition-all cursor-pointer"
        >
          {selectedScope && (
            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          )}
          <Layers className="w-4 h-4" />
          <span className="text-[9px] font-bold leading-none">Pricing</span>
        </button>
      </aside>

      {/* ══════════════════════════════════════
          MOBILE — Bottom Sticky Bar
         ══════════════════════════════════════ */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 px-3 pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom))] bg-zinc-950/95 backdrop-blur-xl border-t border-white/15 flex items-center gap-2 shadow-[0_-10px_30px_rgba(0,0,0,0.85)]">
        {/* INQUIRY — primary full-width pill */}
        <button
          type="button"
          onClick={() => openQuickModal('inquiry')}
          className="flex-1 py-3 px-3.5 rounded-full bg-white text-black font-black text-xs flex items-center justify-center space-x-2 cursor-pointer active:scale-95 transition-transform shadow-[0_0_20px_rgba(255,255,255,0.2)]"
        >
          {/* Animated dot to signal immediate availability */}
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
          </span>
          <Mail className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">
            {selectedServices.length > 0
              ? `Inquire (${selectedServices.length} selected)`
              : 'Inquiry / Gmail'}
          </span>
        </button>

        {/* PRICING — opens Pricing Discussion via Gmail */}
        <button
          type="button"
          onClick={() => openQuickModal('pricing')}
          className="py-3 px-3.5 rounded-full bg-zinc-900 border border-white/15 text-white font-bold text-xs flex items-center justify-center space-x-1 active:scale-95 transition-transform cursor-pointer"
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Pricing</span>
        </button>
      </div>
    </>
  );
};
