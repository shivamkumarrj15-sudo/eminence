import type { FC } from 'react';
import { ArrowRight, Mail, CheckCircle2, Star } from 'lucide-react';
import { EMINENCE_BRAND } from '../../config/eminenceData';
import { useEminence } from '../../context/EminenceContext';
import { Reveal } from './Reveal';

interface EminenceHeroProps {
  onScrollTo: (id: string) => void;
}

export const EminenceHero: FC<EminenceHeroProps> = ({ onScrollTo }) => {
  const { openQuickModal, selectedServices, feedbackMetrics } = useEminence();

  return (
    <section
      id="hero"
      className="relative pt-36 lg:pt-32 pb-10 sm:pb-14 overflow-hidden bg-[#050507]"
    >
      {/* Animated Architectural Grid & Dual Orbiting Spotlights */}
      <div className="absolute inset-0 bg-architectural-grid opacity-75 pointer-events-none" />
      <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[720px] h-[440px] rounded-full bg-white/[0.09] blur-[120px] animate-spotlight pointer-events-none" />
      <div
        className="absolute top-1/3 -left-24 w-72 h-72 rounded-full bg-white/[0.04] blur-[100px] animate-float pointer-events-none"
        style={{ animationDelay: '1.2s' }}
      />
      <div
        className="absolute top-1/3 -right-24 w-72 h-72 rounded-full bg-white/[0.04] blur-[100px] animate-float pointer-events-none"
        style={{ animationDelay: '2.4s' }}
      />
      <div className="absolute bottom-0 inset-x-0 h-40 bg-gradient-to-t from-[#050507] to-transparent pointer-events-none" />

      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 text-center space-y-7">
        {/* Eyebrow Pill with Official Eminence Emblem & Staggered Entrance */}
        <div
          className="inline-flex items-center space-x-2.5 px-4 py-1.5 rounded-full bg-white/[0.07] border border-white/20 backdrop-blur-md text-xs font-medium text-zinc-200 opacity-0 animate-fade-up"
          style={{ animationDelay: '80ms' }}
        >
          <img
            src="./images/eminence-mark-white.png"
            alt=""
            className="w-4 h-4 object-contain"
          />
          <span>{EMINENCE_BRAND.tagline}</span>
        </div>

        {/* High-Contrast Choreographed Display Headline */}
        <h1
          className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight text-white leading-[1.08] opacity-0 animate-fade-up"
          style={{ animationDelay: '200ms' }}
        >
          <span>The House of </span>
          <span className="inline-block px-3 sm:px-4 py-0.5 mx-1 bg-white text-black rounded-xl -rotate-1 hover:rotate-0 transition-transform duration-300 shadow-[0_0_35px_rgba(255,255,255,0.28)]">
            New Generation
          </span>
          <br className="hidden sm:block" />
          <span> of Influence.</span>
        </h1>

        {/* Mission Subheading */}
        <p
          className="max-w-2xl mx-auto text-base sm:text-lg text-zinc-300 leading-relaxed font-normal opacity-0 animate-fade-up"
          style={{ animationDelay: '340ms' }}
        >
          We architect bespoke digital solutions for high-tier creators, brands, and modern media ventures — transforming concepts into commanding creative authority.
        </p>

        {/* Action Buttons */}
        <div
          className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2 opacity-0 animate-fade-up"
          style={{ animationDelay: '460ms' }}
        >
          <button
            type="button"
            onClick={() => openQuickModal('inquiry')}
            className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-white text-black font-bold text-sm hover:bg-zinc-200 transition-all active:scale-95 shadow-[0_0_30px_rgba(255,255,255,0.22)] flex items-center justify-center space-x-2 cursor-pointer group"
          >
            <Mail className="w-4 h-4" />
            <span>
              {selectedServices.length > 0
                ? `Start With ${selectedServices.length} Selected`
                : "Let's Talk via Gmail"}
            </span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>

          <button
            type="button"
            onClick={() => onScrollTo('services')}
            className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-zinc-900/90 text-white border border-white/15 hover:border-white/35 hover:bg-zinc-800/80 active:scale-95 font-semibold text-sm transition-all flex items-center justify-center space-x-2 cursor-pointer"
          >
            <span>Explore Capabilities</span>
          </button>
        </div>

        {/* Hero Animated Studio Photo & Command Stage (Reverse-scroll animated too) */}
        <Reveal animation="zoom-in" delayMs={120}>
          <div className="pt-5 sm:pt-9">
            <div className="relative max-w-4xl mx-auto rounded-3xl border border-white/20 bg-gradient-to-b from-zinc-900/90 via-zinc-950 to-[#050507] overflow-hidden shadow-[0_0_60px_rgba(0,0,0,0.85)] group hover:border-white/35 transition-colors duration-500">
              <div className="relative h-72 sm:h-[420px] overflow-hidden flex items-end justify-center">
                {/* Clean Studio White Ambient Spotlight Glow */}
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(255,255,255,0.20)_0%,_rgba(255,255,255,0.05)_48%,_transparent_80%)] pointer-events-none" />
                <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#050507] via-[#050507]/60 to-transparent pointer-events-none" />

                {/* Ultra HD Transparent SychnoX-Style Agency Creative Trio */}
                <img
                  src="./images/hero-agency.png"
                  alt="Eminence creative strategists and media production directors"
                  decoding="async"
                  fetchPriority="high"
                  className="w-full h-full object-contain object-bottom drop-shadow-[0_18px_40px_rgba(255,255,255,0.14)] group-hover:scale-[1.02] transition-transform duration-700"
                />

                {/* Animated Top Rim Glaze */}
                <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-white/80 to-transparent" />

                {/* Overlaid Floating Kinetic Rating Pill */}
                <button
                  type="button"
                  onClick={() => onScrollTo('reviews')}
                  className="absolute bottom-4 left-4 sm:bottom-6 sm:left-6 px-4 py-2.5 rounded-2xl bg-zinc-950/90 backdrop-blur-xl border border-white/20 flex items-center space-x-3 shadow-2xl animate-float cursor-pointer hover:border-white/45 transition-colors z-10"
                >
                  <div className="flex items-center space-x-1 text-amber-400">
                    <Star className="w-4 h-4 fill-amber-400" />
                    <span className="text-sm font-black text-white">
                      {feedbackMetrics.averageRating}
                    </span>
                  </div>
                  <span className="h-4 w-px bg-white/15" />
                  <div className="text-left">
                    <div className="text-xs font-bold text-white leading-tight">
                      Trusted by 80+ Creators &amp; Brands
                    </div>
                    <div className="text-[11px] text-zinc-300">
                      {feedbackMetrics.totalReviews} Client Reviews • {feedbackMetrics.recommendPercentage}% Recommend
                    </div>
                  </div>
                </button>

                {/* Overlaid Tag Chips */}
                <div className="hidden sm:flex absolute bottom-6 right-6 flex-wrap gap-1.5 justify-end z-10">
                  {['Sponsorships', 'Thumbnails', 'Video Editing', 'Creative'].map((tag) => (
                    <span
                      key={tag}
                      className="px-3 py-1.5 rounded-full bg-zinc-950/90 backdrop-blur-md border border-white/15 text-[11px] font-semibold text-zinc-200 flex items-center space-x-1.5"
                    >
                      <CheckCircle2 className="w-3 h-3 text-white" />
                      <span>{tag}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
};
