import { useState, useEffect, useRef } from 'react';
import type { FC, FormEvent } from 'react';
import { X, Send, Mail, Check, Copy, Sparkles } from 'lucide-react';
import { useEminence } from '../../context/EminenceContext';
import {
  EMINENCE_EMAILS,
  EMINENCE_PROBLEM_OPTIONS,
  EMINENCE_SERVICES,
  EMINENCE_SCOPES,
} from '../../config/eminenceData';
import type { EminenceEmailAddress } from '../../config/eminenceData';
import { buildEminenceEmailUrls } from '../../utils/eminenceEmail';

export const EminenceQuickModal: FC = () => {
  const {
    isQuickModalOpen,
    closeQuickModal,
    modalMode,
    selectedServices,
    toggleService,
    selectedScope,
    setSelectedScope,
    selectedProblemId,
    setSelectedProblemId,
  } = useEminence();

  const [name, setName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [customRecipient, setCustomRecipient] = useState<EminenceEmailAddress['id'] | null>(null);
  const [copied, setCopied] = useState(false);
  const [dispatched, setDispatched] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isQuickModalOpen) return undefined;
    const prevFocus = document.activeElement as HTMLElement | null;
    const container = modalRef.current;
    const focusables = container?.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    focusables?.[0]?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeQuickModal();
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
  }, [isQuickModalOpen, closeQuickModal]);

  if (!isQuickModalOpen) return null;

  const selectedProblem =
    EMINENCE_PROBLEM_OPTIONS.find((p) => p.id === selectedProblemId) ||
    EMINENCE_PROBLEM_OPTIONS[0];

  const targetEmailId: EminenceEmailAddress['id'] =
    customRecipient ||
    (modalMode === 'support' && selectedProblem.targetEmail === 'contact'
      ? 'support'
      : selectedProblem.targetEmail);

  const generated = buildEminenceEmailUrls({
    name,
    clientEmail,
    selectedServices,
    selectedScope,
    problemLabel: selectedProblem.label,
    targetEmailId,
    notes,
    isSupportContext: modalMode === 'support',
    isPricingContext: modalMode === 'pricing',
  });

  const handleOpenGmail = (e: FormEvent) => {
    e.preventDefault();
    window.open(generated.gmailUrl, '_blank', 'noopener,noreferrer');
    setDispatched(true);
    setTimeout(() => setDispatched(false), 6000);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(
        `To: ${generated.toEmail}\nSubject: ${generated.subject}\n\n${generated.body}`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Gmail Inquiry Composer"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md"
    >
      <div
        ref={modalRef}
        className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl bg-[#0B0B10] border border-white/15 p-6 sm:p-7 shadow-2xl space-y-5 animate-fade-up"
      >
        <div className="flex items-start justify-between">
          <div>
            <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-white/10 text-[10px] font-bold uppercase tracking-wider text-zinc-200 mb-2">
              <Sparkles className="w-3 h-3" />
              <span>Instant Gmail Draft Composer</span>
            </div>
            <h3 className="text-xl font-black text-white">
              {modalMode === 'pricing'
                ? 'Pricing & Custom Quotation via Gmail'
                : modalMode === 'support'
                ? 'Customer Support & Escalation'
                : 'Create Smart Inquiry Draft'}
            </h3>
            <p className="text-xs text-zinc-300 mt-0.5">
              {modalMode === 'pricing'
                ? 'Select your target scope and services — prepares a commercial quote draft inside Gmail.'
                : 'Zero typing hassle — select options below and create your pre-filled Gmail draft.'}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close inquiry modal"
            onClick={closeQuickModal}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-zinc-300 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleOpenGmail} className="space-y-4">
          {/* Quick Recipient Selector */}
          <div>
            <span className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
              Department Email
            </span>
            <div className="flex flex-wrap gap-1.5">
              {EMINENCE_EMAILS.map((addr) => (
                <button
                  key={addr.id}
                  type="button"
                  aria-pressed={targetEmailId === addr.id}
                  onClick={() => setCustomRecipient(addr.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition-colors cursor-pointer ${
                    targetEmailId === addr.id
                      ? 'bg-white text-black font-bold'
                      : 'bg-zinc-900 text-zinc-300 border border-white/15 hover:text-white'
                  }`}
                >
                  {addr.email}
                </button>
              ))}
            </div>
          </div>

          {/* Target Pricing Scope / Tier (Responsive 1-col mobile, 3-col desktop) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                Target Scope / Tier (Optional)
              </span>
              {selectedScope && (
                <button
                  type="button"
                  onClick={() => setSelectedScope(null)}
                  className="text-[11px] text-zinc-300 hover:text-white underline cursor-pointer"
                >
                  Clear Tier
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {EMINENCE_SCOPES.map((scope) => {
                const isSelected = selectedScope?.name === scope.name;
                return (
                  <button
                    key={scope.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() =>
                      setSelectedScope(
                        isSelected ? null : { name: scope.name, priceTag: scope.priceTag }
                      )
                    }
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-white text-black border-white shadow-md'
                        : 'bg-zinc-900/90 text-zinc-200 border-white/15 hover:border-white/35'
                    }`}
                  >
                    <div className="text-xs font-bold leading-snug">{scope.name}</div>
                    <div
                      className={`text-[11px] font-mono mt-0.5 ${
                        isSelected ? 'text-zinc-800 font-bold' : 'text-zinc-300'
                      }`}
                    >
                      {scope.priceTag}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Services Chips */}
          <div>
            <span className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
              Services (Optional — auto-synced)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {EMINENCE_SERVICES.map((svc) => {
                const active = selectedServices.includes(svc.title);
                return (
                  <button
                    key={svc.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleService(svc.title)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center space-x-1 transition-all cursor-pointer ${
                      active
                        ? 'bg-white text-black'
                        : 'bg-zinc-900 text-zinc-300 border border-white/15 hover:text-white'
                    }`}
                  >
                    {active && <Check className="w-3 h-3" />}
                    <span>{svc.title}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="quick-modal-name" className="block text-xs font-semibold text-zinc-200 mb-1">
                Name <span className="text-zinc-400 font-normal">(Optional)</span>
              </label>
              <input
                id="quick-modal-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-white/15 text-base sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-white"
              />
            </div>

            <div>
              <label htmlFor="quick-modal-email" className="block text-xs font-semibold text-zinc-200 mb-1">
                Email <span className="text-zinc-400 font-normal">(Optional)</span>
              </label>
              <input
                id="quick-modal-email"
                type="email"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                placeholder="you@email.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-white/15 text-base sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="quick-modal-category" className="block text-xs font-semibold text-zinc-200 mb-1">
              Inquiry / Problem Category
            </label>
            <select
              id="quick-modal-category"
              value={selectedProblemId}
              onChange={(e) => {
                setSelectedProblemId(e.target.value);
                setCustomRecipient(null);
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-white/15 text-base sm:text-sm text-white focus:outline-none focus:border-white"
            >
              {EMINENCE_PROBLEM_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id} className="bg-zinc-950">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="quick-modal-notes" className="block text-xs font-semibold text-zinc-200 mb-1">
              Message <span className="text-zinc-400 font-normal">(Optional)</span>
            </label>
            <textarea
              id="quick-modal-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Leave empty for an auto-written professional email..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-white/15 text-base sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-white resize-none"
            />
          </div>

          {/* Live Subject + Short Preview */}
          <div className="p-3 rounded-2xl bg-black/70 border border-white/15 space-y-1 text-xs">
            <div className="flex items-center justify-between text-zinc-300">
              <span className="font-bold">Draft Preview</span>
              <span className="font-mono text-emerald-400">To: {generated.toEmail}</span>
            </div>
            <div className="font-mono text-white truncate">{generated.subject}</div>
            <p className="text-[11px] text-zinc-400 line-clamp-2">{generated.body.replace(/\n+/g, ' ')}</p>
          </div>

          <button
            type="submit"
            className="w-full py-3.5 rounded-full bg-white text-black font-black text-sm hover:bg-zinc-200 transition-all flex items-center justify-center space-x-2 cursor-pointer shadow-[0_0_25px_rgba(255,255,255,0.2)]"
          >
            <Send className="w-4 h-4" />
            <span>
              {modalMode === 'pricing'
                ? 'Create Gmail Pricing Draft'
                : 'Create Gmail Draft & Open'}
            </span>
          </button>

          {dispatched && (
            <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs text-center animate-fade-up">
              Gmail tab opened with your draft — press <strong>Send</strong> inside Gmail, or use Default Mail / Copy Draft below if blocked.
            </div>
          )}

          {/* Prominent Fallback Bar if Gmail Web doesn't open */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <a
              href={generated.mailtoUrl}
              className="py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-zinc-200 hover:text-white flex items-center justify-center space-x-1.5 transition-colors"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Default Mail App</span>
            </a>

            <button
              type="button"
              onClick={handleCopy}
              className="py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-zinc-200 hover:text-white flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Draft Copied!' : 'Copy Full Draft'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
