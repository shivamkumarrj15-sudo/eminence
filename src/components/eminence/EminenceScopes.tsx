import { useState } from 'react';
import type { FC } from 'react';
import { Check, ArrowUpRight, Sparkles } from 'lucide-react';
import { EMINENCE_SCOPES } from '../../config/eminenceData';
import { useEminence } from '../../context/EminenceContext';
import { Reveal } from './Reveal';

export const EminenceScopes: FC = () => {
  const { selectedScope, setSelectedScope, openQuickModal } = useEminence();
  const [animatedId, setAnimatedId] = useState<string | null>(null);

  const handleSelectScope = (id: string, scope: { name: string; priceTag: string }) => {
    setAnimatedId(id);
    setTimeout(() => setAnimatedId(null), 400);

    if (selectedScope?.name === scope.name) {
      setSelectedScope(null);
    } else {
      setSelectedScope(scope);
    }
  };

  return (
    <section id="scopes" className="py-14 sm:py-20 bg-[#050507] border-t border-white/10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <Reveal animation="fade-up">
          <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-bold uppercase tracking-widest text-zinc-200">
              <span>Engagement Models (Optional)</span>
            </div>
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
              Choose Your{' '}
              <span className="inline-block px-3 py-0.5 bg-white text-black rounded-lg">
                Scope
              </span>
            </h2>
            <p className="text-sm text-zinc-300">
              Click any plan card to animate &amp; lock it into your Gmail inquiry, or skip straight to &ldquo;Let&apos;s Talk&rdquo; for general information.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {EMINENCE_SCOPES.map((scope, idx) => {
            const isActive = selectedScope?.name === scope.name;
            const isPop = animatedId === scope.id;
            return (
              <Reveal key={scope.id} animation="zoom-in" delayMs={idx * 120}>
                <div
                  onClick={() =>
                    handleSelectScope(scope.id, { name: scope.name, priceTag: scope.priceTag })
                  }
                  className={`h-full relative rounded-3xl p-7 border transition-all duration-300 cursor-pointer flex flex-col justify-between active:scale-[0.97] group overflow-hidden ${
                    isPop ? 'animate-select-pop' : ''
                  } ${
                    isActive
                      ? 'bg-zinc-900 border-white shadow-[0_0_45px_rgba(255,255,255,0.18)] -translate-y-2'
                      : selectedScope === null && scope.popular
                      ? 'bg-zinc-950 border-white/25 hover:border-white/60 hover:-translate-y-1.5'
                      : 'bg-zinc-950 border-white/10 hover:border-white/35 hover:-translate-y-1.5'
                  }`}
                >
                  {/* Top animated light rim on active/hover */}
                  <div
                    className={`absolute top-0 inset-x-0 h-px transition-opacity duration-300 ${
                      isActive
                        ? 'bg-gradient-to-r from-transparent via-white to-transparent opacity-100'
                        : 'bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100'
                    }`}
                  />

                  <div>
                    <div className="flex items-center justify-between mb-4 gap-2">
                      <span className="px-3 py-1 rounded-full bg-white/10 text-[11px] font-semibold text-zinc-200 flex items-center space-x-1">
                        {scope.popular && <Sparkles className="w-3 h-3" />}
                        <span>{scope.badge}</span>
                      </span>
                      <button
                        type="button"
                        aria-pressed={isActive}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectScope(scope.id, { name: scope.name, priceTag: scope.priceTag });
                        }}
                        className={`px-3 py-1 rounded-full text-[10px] font-black flex items-center space-x-1 transition-all cursor-pointer ${
                          isActive
                            ? 'bg-white text-black animate-select-pop shadow-sm'
                            : 'bg-white/5 text-zinc-300 border border-white/15 hover:bg-white/15 hover:text-white'
                        }`}
                      >
                        {isActive && <Check className="w-3 h-3" />}
                        <span>{isActive ? 'Selected' : 'Select Plan'}</span>
                      </button>
                    </div>

                    <h3 className="text-xl font-bold text-white mb-1">{scope.name}</h3>
                    <div className="text-sm font-mono font-semibold text-emerald-400 mb-2">{scope.priceTag}</div>

                    {/* Clear Scope Terms: Billing, Turnaround, Revisions */}
                    <div className="mb-4 p-3 rounded-2xl bg-black/60 border border-white/10 text-xs text-zinc-300 space-y-1">
                      <div><strong className="text-white">Billing:</strong> {scope.billingModel}</div>
                      <div><strong className="text-white">Timeline:</strong> {scope.timeline}</div>
                      <div><strong className="text-white">Revisions:</strong> {scope.revisions}</div>
                    </div>

                    <p className="text-sm text-zinc-300 leading-relaxed mb-6">
                      {scope.description}
                    </p>

                    <ul className="space-y-2.5 border-t border-white/15 pt-5 mb-6">
                      {scope.deliverables.map((item) => (
                        <li key={item} className="flex items-start space-x-2.5 text-xs sm:text-sm text-zinc-200">
                          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      // Always unconditionally lock the clicked scope (fixes accidental toggle-clear bug)
                      setAnimatedId(scope.id);
                      setTimeout(() => setAnimatedId(null), 400);
                      setSelectedScope({ name: scope.name, priceTag: scope.priceTag });
                      openQuickModal('pricing');
                    }}
                    className={`w-full py-3 rounded-full text-xs font-bold flex items-center justify-center space-x-1.5 transition-all active:scale-95 cursor-pointer ${
                      isActive
                        ? 'bg-white text-black hover:bg-zinc-200 shadow-[0_0_25px_rgba(255,255,255,0.25)]'
                        : selectedScope === null && scope.popular
                        ? 'bg-zinc-800 text-white border border-white/20 hover:bg-zinc-700'
                        : 'bg-white/10 text-zinc-200 hover:bg-white/20 hover:text-white'
                    }`}
                  >
                    <span>
                      {isActive
                        ? 'Selected • Discuss Pricing'
                        : `Discuss ${scope.name}`}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
};
