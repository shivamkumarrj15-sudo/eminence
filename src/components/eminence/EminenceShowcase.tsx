import type { FC } from 'react';
import { ArrowUpRight, Layers, Play, TrendingUp, CheckCircle2, Sparkles } from 'lucide-react';
import { useEminence } from '../../context/EminenceContext';
import { Reveal } from './Reveal';

/**
 * Clean, easy-to-scan Production Showcase displaying Eminence's 3 flagship work pillars
 * with zero clipped labels and clear plain-English explanations.
 */
export const EminenceShowcase: FC = () => {
  const { setSelectedServices, openQuickModal } = useEminence();

  const handleInquireWork = (serviceTitle: string) => {
    setSelectedServices([serviceTitle]);
    openQuickModal('inquiry');
  };

  return (
    <section id="work" className="py-14 sm:py-20 bg-[#050507] border-t border-white/10 relative">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
        <Reveal animation="fade-up">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2.5">
              <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-bold uppercase tracking-widest text-zinc-200">
                <Sparkles className="w-3.5 h-3.5 text-white" />
                <span>Our Work Systems</span>
              </div>
              <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
                Built for Real{' '}
                <span className="inline-block px-3 py-0.5 bg-white text-black rounded-lg">
                  Results
                </span>
              </h2>
            </div>
            <p className="text-sm sm:text-base text-zinc-300 max-w-md leading-relaxed">
              See exactly how we help creators grow: clickable thumbnails, engaging video edits, and well-managed brand sponsorships.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Card 1: Thumbnail Design */}
          <Reveal animation="fade-up" delayMs={80}>
            <div className="h-full rounded-3xl bg-[#0B0B10] border border-white/15 hover:border-white/35 p-6 flex flex-col justify-between transition-all group space-y-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400">
                    01 · Thumbnails
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-semibold text-zinc-200 whitespace-nowrap">
                    24–48h Delivery
                  </span>
                </div>

                {/* Clean CTR Visual Box */}
                <div className="rounded-2xl bg-black/80 border border-white/10 p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs text-zinc-200">
                    <span className="font-bold">Click-Through Rate Goal</span>
                    <span className="inline-flex items-center space-x-1 text-emerald-400 font-mono font-bold">
                      <TrendingUp className="w-3.5 h-3.5" />
                      <span>2x Clicks</span>
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-zinc-400">
                      <span>Before (Plain Design)</span>
                      <span className="font-mono">4.4%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-zinc-800 overflow-hidden">
                      <div className="h-full w-[44%] rounded-full bg-zinc-500" />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-white font-semibold">
                      <span>With Eminence (A/B)</span>
                      <span className="font-mono text-emerald-400">9.1%</span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                      <div className="h-full w-[91%] rounded-full bg-gradient-to-r from-emerald-400 to-white" />
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h3 className="text-lg sm:text-xl font-bold text-white">
                    More Clicks on Every Video
                  </h3>
                  <p className="text-sm text-zinc-300 leading-relaxed">
                    We test multiple strong thumbnail ideas so your video immediately stands out on both phone and TV screens.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleInquireWork('Thumbnail Design')}
                className="w-full py-3 rounded-full bg-white/10 hover:bg-white hover:text-black text-white text-xs font-bold flex items-center justify-center space-x-1.5 transition-all cursor-pointer"
              >
                <span>Request Thumbnail Package</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </Reveal>

          {/* Card 2: Video Editing */}
          <Reveal animation="fade-up" delayMs={160}>
            <div className="h-full rounded-3xl bg-[#0B0B10] border border-white/15 hover:border-white/35 p-6 flex flex-col justify-between transition-all group space-y-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400">
                    02 · Video Editing
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-semibold text-zinc-200 whitespace-nowrap">
                    4K Ready
                  </span>
                </div>

                {/* Clean Editing Workflow Rows (Zero overlapping text) */}
                <div className="rounded-2xl bg-black/80 border border-white/10 p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-zinc-200 pb-1">
                    <span className="inline-flex items-center space-x-1.5 font-bold">
                      <Play className="w-3.5 h-3.5 text-white fill-white" />
                      <span>Editing Structure</span>
                    </span>
                    <span className="font-mono text-emerald-400 font-semibold">High Retention</span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-zinc-900 border border-white/10">
                      <span className="font-mono text-zinc-400">Step 1</span>
                      <span className="text-white font-semibold">Strong First 30s Hook</span>
                    </div>
                    <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-zinc-900 border border-white/10">
                      <span className="font-mono text-zinc-400">Step 2</span>
                      <span className="text-white font-semibold">Smooth Cuts &amp; Motion</span>
                    </div>
                    <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/30">
                      <span className="font-mono text-emerald-300">Audio</span>
                      <span className="text-emerald-200 font-semibold">Clean Sound &amp; SFX Mix</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h3 className="text-lg sm:text-xl font-bold text-white">
                    Keep Viewers Watching Longer
                  </h3>
                  <p className="text-sm text-zinc-300 leading-relaxed">
                    Clean storytelling, engaging animations, and balanced sound design built to keep audience attention from start to finish.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleInquireWork('Video Editing')}
                className="w-full py-3 rounded-full bg-white/10 hover:bg-white hover:text-black text-white text-xs font-bold flex items-center justify-center space-x-1.5 transition-all cursor-pointer"
              >
                <span>Request Editing Retainer</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </Reveal>

          {/* Card 3: Brand Sponsorships */}
          <Reveal animation="fade-up" delayMs={240}>
            <div className="h-full rounded-3xl bg-[#0B0B10] border border-white/15 hover:border-white/35 p-6 flex flex-col justify-between transition-all group space-y-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400">
                    03 · Sponsorships
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-semibold text-zinc-200 whitespace-nowrap">
                    Full Deal Care
                  </span>
                </div>

                {/* Clean 4-Step Deal Box (Zero clipping or ellipsis) */}
                <div className="rounded-2xl bg-black/80 border border-white/10 p-4 space-y-2">
                  {[
                    'Right Brand Match',
                    'Fair Rate Negotiation',
                    'Natural Video Script',
                    'Complete Deal Tracking',
                  ].map((stage, i) => (
                    <div
                      key={stage}
                      className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-zinc-900 border border-white/10 text-xs text-white"
                    >
                      <span className="flex items-center space-x-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>{stage}</span>
                      </span>
                      <span className="text-[11px] font-mono text-zinc-400 shrink-0">0{i + 1}</span>
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <h3 className="text-lg sm:text-xl font-bold text-white">
                    Seamless Brand Partnerships
                  </h3>
                  <p className="text-sm text-zinc-300 leading-relaxed">
                    We find trusted sponsors that fit your audience, negotiate fair payouts, and manage the entire deal for you.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleInquireWork('Sponsorships')}
                className="w-full py-3 rounded-full bg-white/10 hover:bg-white hover:text-black text-white text-xs font-bold flex items-center justify-center space-x-1.5 transition-all cursor-pointer"
              >
                <span>Explore Sponsorship Deals</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </Reveal>
        </div>

        {/* Bottom quick alignment banner */}
        <Reveal animation="fade-up" delayMs={120}>
          <div className="rounded-2xl bg-[#0B0B10] border border-white/15 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center space-x-3 text-sm text-zinc-200">
              <Layers className="w-4 h-4 text-white shrink-0" />
              <span>Want custom channel examples or a quick rate estimate?</span>
            </div>
            <button
              type="button"
              onClick={() => openQuickModal('inquiry')}
              className="px-5 py-2.5 rounded-full bg-white text-black font-bold text-xs hover:bg-zinc-200 transition-colors cursor-pointer shrink-0 flex items-center space-x-1.5"
            >
              <span>Ask via Gmail</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </Reveal>
      </div>
    </section>
  );
};
