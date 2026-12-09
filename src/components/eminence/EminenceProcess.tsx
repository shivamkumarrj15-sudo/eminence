import type { FC } from 'react';
import { EMINENCE_PROCESS } from '../../config/eminenceData';
import { Reveal } from './Reveal';

export const EminenceProcess: FC = () => {
  return (
    <section className="py-16 sm:py-20 bg-[#050507] border-t border-white/5">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <Reveal animation="fade-up">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.25em] text-zinc-300">
                Execution Blueprint
              </span>
              <h2 className="text-2xl sm:text-4xl font-black text-white mt-2 tracking-tight">
                How Eminence{' '}
                <span className="inline-block px-3 py-0.5 bg-white text-black rounded-lg">
                  Scales You
                </span>
              </h2>
            </div>
            <p className="text-sm text-zinc-300 max-w-sm">
              A disciplined 3-stage system built to eliminate bottlenecks and multiply channel authority.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {EMINENCE_PROCESS.map((item, idx) => (
            <Reveal key={item.step} animation="fade-up" delayMs={idx * 120}>
              <div className="h-full p-7 rounded-3xl bg-[#0B0B10] border border-white/15 hover:border-white/35 hover:-translate-y-1 transition-all duration-300 space-y-4 group">
                <div className="flex items-center justify-between">
                  <span className="text-3xl font-black font-mono text-white/40 group-hover:text-white transition-colors">
                    {item.step}
                  </span>
                  <span className="w-2 h-2 rounded-full bg-white/50 group-hover:bg-white transition-colors" />
                </div>
                <h3 className="text-lg font-bold text-white">{item.title}</h3>
                <p className="text-sm text-zinc-300 leading-relaxed">{item.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
};
