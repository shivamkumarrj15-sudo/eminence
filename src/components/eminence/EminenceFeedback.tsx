import { useState } from 'react';
import type { FC } from 'react';
import {
  Star,
  ThumbsUp,
  Plus,
  Sparkles,
  Users,
  MessageSquarePlus,
} from 'lucide-react';
import { useEminence } from '../../context/EminenceContext';
import { Reveal } from './Reveal';

export const EminenceFeedback: FC = () => {
  const {
    feedbacks,
    feedbackMetrics,
    openFeedbackModal,
    lastAddedFeedbackId,
  } = useEminence();

  const [hoveredBottomStar, setHoveredBottomStar] = useState<number>(0);

  const marqueeItems = [...feedbacks, ...feedbacks];

  return (
    <section
      id="reviews"
      className="py-14 sm:py-20 bg-[#050507] border-t border-white/10 overflow-hidden relative"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10">
        {/* Header & Live Dynamic Rating Aggregator */}
        <Reveal animation="fade-up">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-12">
            <div className="space-y-3">
              <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-bold uppercase tracking-widest text-zinc-200">
                <Sparkles className="w-3.5 h-3.5 text-white" />
                <span>Partner &amp; Client Feedback</span>
              </div>
              <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
                Rated{' '}
                <span className="inline-block px-3 py-0.5 bg-white text-black rounded-lg">
                  {feedbackMetrics.averageRating} ★
                </span>{' '}
                by Partners
              </h2>
              <p className="text-sm text-zinc-300 max-w-xl">
                Interactive ratings update live in your session immediately; submitted reviews can also be sent via Gmail backup for team moderation.
              </p>
            </div>

            {/* Live Rating Summary Card + Manual Trigger Button */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div
                key={feedbackMetrics.totalReviews}
                className="px-5 py-3.5 rounded-2xl bg-zinc-950 border border-white/15 flex items-center space-x-4 animate-select-pop"
              >
                <div>
                  <div className="flex items-center space-x-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`w-4 h-4 ${
                          n <= Math.round(feedbackMetrics.numericAverage)
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-zinc-700'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="text-[11px] text-zinc-400 mt-1 flex items-center space-x-2">
                    <Users className="w-3.5 h-3.5 text-white" />
                    <span>
                      <strong className="text-white">{feedbackMetrics.totalReviews}</strong>{' '}
                      Verified Clients •{' '}
                      <strong className="text-emerald-400">
                        {feedbackMetrics.recommendPercentage}% Recommend
                      </strong>
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => openFeedbackModal('manual', 5)}
                className="px-6 py-3.5 rounded-full bg-white text-black font-black text-xs hover:bg-zinc-200 active:scale-95 transition-all shadow-[0_0_25px_rgba(255,255,255,0.2)] flex items-center justify-center space-x-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Give Feedback</span>
              </button>
            </div>
          </div>
        </Reveal>

        {/* Animated Continuous Ticker of Client Messages */}
        <Reveal animation="zoom-in" delayMs={120}>
          <div className="relative overflow-hidden py-2 mb-10">
            <div className="absolute left-0 inset-y-0 w-16 sm:w-28 bg-gradient-to-r from-[#050507] to-transparent z-10 pointer-events-none" />
            <div className="absolute right-0 inset-y-0 w-16 sm:w-28 bg-gradient-to-l from-[#050507] to-transparent z-10 pointer-events-none" />

            <div className="animate-marquee-slow items-stretch gap-4">
              {marqueeItems.map((fb, idx) => {
                const isLatest = fb.id === lastAddedFeedbackId;
                return (
                  <div
                    key={`${fb.id}-${idx}`}
                    className={`w-[300px] sm:w-[360px] mx-2 p-6 rounded-3xl border flex flex-col justify-between shrink-0 transition-all ${
                      isLatest
                        ? 'bg-zinc-900 border-emerald-400/70 shadow-[0_0_30px_rgba(16,185,129,0.18)]'
                        : 'bg-zinc-950/90 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-0.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`w-3.5 h-3.5 ${
                                star <= fb.rating
                                  ? 'text-amber-400 fill-amber-400'
                                  : 'text-zinc-700'
                              }`}
                            />
                          ))}
                        </div>
                        {isLatest || fb.isNew ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-black animate-pulse">
                            NEW LIVE REVIEW
                          </span>
                        ) : (
                          fb.recommend && (
                            <span className="px-2 py-0.5 rounded-full bg-white/5 text-zinc-300 text-[10px] font-semibold flex items-center space-x-1">
                              <ThumbsUp className="w-2.5 h-2.5 text-emerald-400" />
                              <span>Recommends</span>
                            </span>
                          )
                        )}
                      </div>

                      <p className="text-sm text-zinc-200 leading-relaxed line-clamp-4">
                        &ldquo;{fb.message}&rdquo;
                      </p>
                    </div>

                    <div className="pt-4 mt-4 border-t border-white/15 flex items-center justify-between">
                      <div>
                        <div className="text-xs font-bold text-white">{fb.name}</div>
                        <div className="text-xs text-zinc-300">{fb.brandOrRole}</div>
                      </div>
                      <span className="text-[10px] font-mono text-zinc-300 px-2 py-0.5 rounded bg-white/10 border border-white/15">
                        {fb.serviceTag}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </Reveal>

        {/* Dedicated Bottom Quick Rating Bar ("Give Feedback Manually") */}
        <Reveal animation="fade-up" delayMs={150}>
          <div className="rounded-3xl bg-zinc-950 border border-white/15 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-1 text-center sm:text-left">
              <div className="inline-flex items-center space-x-1.5 text-[11px] font-bold uppercase tracking-widest text-zinc-400">
                <MessageSquarePlus className="w-3.5 h-3.5 text-white" />
                <span>Share Your Rating</span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-white">
                How would you rate your experience with Eminence?
              </h3>
              <p className="text-xs text-zinc-400">
                Tap a star below to leave a review — your feedback publishes live immediately.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div
                className="flex items-center space-x-1.5 px-4 py-2.5 rounded-2xl bg-black/80 border border-white/10"
                onMouseLeave={() => setHoveredBottomStar(0)}
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-label={`Rate ${star} stars`}
                    onMouseEnter={() => setHoveredBottomStar(star)}
                    onClick={() => openFeedbackModal('manual', star)}
                    className="p-1 transition-transform hover:scale-125 active:scale-95 cursor-pointer"
                  >
                    <Star
                      className={`w-6 h-6 transition-colors ${
                        hoveredBottomStar >= star
                          ? 'text-amber-400 fill-amber-400'
                          : 'text-zinc-600 hover:text-amber-400'
                      }`}
                    />
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => openFeedbackModal('manual', 5)}
                className="px-6 py-3 rounded-full bg-white text-black font-black text-xs hover:bg-zinc-200 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
              >
                Write Review →
              </button>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
};
