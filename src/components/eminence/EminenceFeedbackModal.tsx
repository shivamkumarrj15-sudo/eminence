import { useState, useEffect, useRef } from 'react';
import type { FC, FormEvent } from 'react';
import {
  X,
  Star,
  ThumbsUp,
  ThumbsDown,
  Send,
  CheckCircle2,
  Mail,
  Sparkles,
} from 'lucide-react';
import { EMINENCE_SERVICES } from '../../config/eminenceData';
import { useEminence } from '../../context/EminenceContext';
import { buildEminenceEmailUrls } from '../../utils/eminenceEmail';

interface FeedbackModalBodyProps {
  initialRating: number;
  feedbackTriggerReason: 'returning' | 'duration' | 'manual';
  onClose: () => void;
}

const FeedbackModalBody: FC<FeedbackModalBodyProps> = ({
  initialRating,
  feedbackTriggerReason,
  onClose,
}) => {
  const { submitFeedback, feedbackMetrics } = useEminence();

  const [name, setName] = useState('');
  const [brandOrRole, setBrandOrRole] = useState('');
  const [rating, setRating] = useState<number>(initialRating);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [recommend, setRecommend] = useState<boolean>(true);
  const [serviceTag, setServiceTag] = useState<string>('Sponsorships');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const triggerSubtitle =
    feedbackTriggerReason === 'returning'
      ? 'Welcome back to Eminence! Share a quick rating & review of your experience.'
      : feedbackTriggerReason === 'duration'
      ? "Thanks for spending time with Eminence! Mind sharing a quick rating?"
      : 'Your rating updates our live partner score automatically on the website.';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      setError('Please enter a brief feedback message before submitting.');
      return;
    }
    setError('');
    submitFeedback({
      name: name.trim() || 'Verified Creator',
      brandOrRole: brandOrRole.trim() || 'Partner Client',
      rating,
      recommend,
      serviceTag,
      message: message.trim(),
    });
    setSubmitted(true);
  };

  const gmailBackup = buildEminenceEmailUrls({
    name: name.trim() || undefined,
    selectedServices: [serviceTag],
    problemLabel: `Client Rating (${rating}/5 Stars • ${recommend ? 'Recommended' : 'Feedback'})`,
    targetEmailId: 'contact',
    notes: `Rating: ${rating}/5 Stars\nRecommend: ${recommend ? 'Yes' : 'No'}\nRole/Brand: ${brandOrRole || 'Partner'}\n\nFeedback:\n${message}`,
  });

  return (
    <div className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl bg-zinc-950 border border-white/15 p-6 sm:p-7 shadow-2xl space-y-5 animate-fade-up">
      <div className="flex items-start justify-between">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-white/10 text-[10px] font-bold uppercase tracking-wider text-zinc-300 mb-2">
            <Sparkles className="w-3 h-3 text-white" />
            <span>Live Client Rating</span>
          </div>
          <h3 className="text-xl font-black text-white">Rate Your Experience</h3>
          <p className="text-xs text-zinc-400 mt-0.5">{triggerSubtitle}</p>
        </div>
        <button
          type="button"
          aria-label="Close feedback modal"
          onClick={onClose}
          className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-zinc-300 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {submitted ? (
        <div className="py-5 text-center space-y-4 animate-fade-up">
          <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div>
            <h4 className="text-xl font-black text-white">
              Thank You! Review Published Live
            </h4>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1">
              Updated Score:{' '}
              <strong className="text-white">{feedbackMetrics.averageRating} ★</strong> across{' '}
              <strong className="text-white">{feedbackMetrics.totalReviews} Clients</strong>
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
            <a
              href={gmailBackup.gmailUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto py-3 px-6 rounded-full bg-white text-black font-bold text-xs flex items-center justify-center space-x-1.5 hover:bg-zinc-200 transition-colors"
            >
              <Mail className="w-4 h-4" />
              <span>Share Copy via Gmail</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto py-3 px-6 rounded-full bg-zinc-900 border border-white/15 text-white font-semibold text-xs hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              Done &amp; View Review
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Animated 5-Star Selector */}
          <div className="p-4 rounded-2xl bg-black/70 border border-white/10 text-center space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">
              Select Star Rating ({hoverRating || rating} / 5)
            </div>
            <div className="flex items-center justify-center space-x-2">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = (hoverRating || rating) >= star;
                return (
                  <button
                    key={star}
                    type="button"
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(star)}
                    className="p-1.5 transition-transform hover:scale-125 active:scale-95 cursor-pointer"
                  >
                    <Star
                      className={`w-7 h-7 transition-colors ${
                        active
                          ? 'text-amber-400 fill-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.5)]'
                          : 'text-zinc-700'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Recommend Toggle */}
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
              Would you recommend Eminence?
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setRecommend(true)}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                  recommend
                    ? 'bg-white text-black border-white'
                    : 'bg-zinc-900 text-zinc-400 border-white/10 hover:text-white'
                }`}
              >
                <ThumbsUp className="w-3.5 h-3.5" />
                <span>Yes, Recommend</span>
              </button>
              <button
                type="button"
                onClick={() => setRecommend(false)}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                  !recommend
                    ? 'bg-white text-black border-white'
                    : 'bg-zinc-900 text-zinc-400 border-white/10 hover:text-white'
                }`}
              >
                <ThumbsDown className="w-3.5 h-3.5" />
                <span>Needs Improvement</span>
              </button>
            </div>
          </div>

          {/* Name & Role */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="feedback-name" className="block text-xs font-semibold text-zinc-200 mb-1">
                Your Name <span className="text-zinc-400 font-normal">(Optional)</span>
              </label>
              <input
                id="feedback-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rohan Verma"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-white/15 text-base sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-white"
              />
            </div>
            <div>
              <label htmlFor="feedback-role" className="block text-xs font-semibold text-zinc-200 mb-1">
                Channel / Brand <span className="text-zinc-400 font-normal">(Optional)</span>
              </label>
              <input
                id="feedback-role"
                type="text"
                value={brandOrRole}
                onChange={(e) => setBrandOrRole(e.target.value)}
                placeholder="e.g. Tech Creator"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-white/15 text-base sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-white"
              />
            </div>
          </div>

          {/* Service Tag Chips */}
          <div>
            <span className="block text-xs font-semibold text-zinc-200 mb-1.5">
              Service Experience
            </span>
            <div className="flex flex-wrap gap-1.5">
              {EMINENCE_SERVICES.map((svc) => (
                <button
                  key={svc.id}
                  type="button"
                  aria-pressed={serviceTag === svc.title}
                  onClick={() => setServiceTag(svc.title)}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                    serviceTag === svc.title
                      ? 'bg-white text-black'
                      : 'bg-zinc-900 text-zinc-300 border border-white/15 hover:text-white'
                  }`}
                >
                  {svc.title}
                </button>
              ))}
            </div>
          </div>

          {/* Detailed Feedback Message */}
          <div>
            <label htmlFor="feedback-message" className="block text-xs font-semibold text-zinc-200 mb-1">
              Your Feedback Message *
            </label>
            <textarea
              id="feedback-message"
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share what you liked about our thumbnails, editing, sponsorships, or team..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-white/15 text-base sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-white resize-none"
            />
          </div>

          {error && <p className="text-xs text-amber-400 font-medium">{error}</p>}

          <button
            type="submit"
            className="w-full py-3.5 rounded-full bg-white text-black font-black text-sm hover:bg-zinc-200 transition-all flex items-center justify-center space-x-2 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>Publish Rating Live</span>
          </button>
        </form>
      )}
    </div>
  );
};

export const EminenceFeedbackModal: FC = () => {
  const {
    isFeedbackModalOpen,
    closeFeedbackModal,
    feedbackTriggerReason,
    feedbackInitialRating,
  } = useEminence();

  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isFeedbackModalOpen) return undefined;
    const prevFocus = document.activeElement as HTMLElement | null;
    const container = dialogRef.current;
    const focusables = container?.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    focusables?.[0]?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeFeedbackModal();
        return;
      }
      if (e.key === 'Tab' && focusables && focusables.length > 0) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      prevFocus?.focus();
    };
  }, [isFeedbackModalOpen, closeFeedbackModal]);

  if (!isFeedbackModalOpen) return null;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Client Feedback"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md"
    >
      <FeedbackModalBody
        key={`${feedbackTriggerReason}-${feedbackInitialRating}`}
        initialRating={feedbackInitialRating}
        feedbackTriggerReason={feedbackTriggerReason}
        onClose={closeFeedbackModal}
      />
    </div>
  );
};
