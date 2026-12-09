import { useState } from 'react';
import type { FC, FormEvent } from 'react';
import {
  Mail,
  Send,
  Check,
  Copy,
  Sparkles,
  ExternalLink,
  AlertCircle,
  LifeBuoy,
} from 'lucide-react';
import {
  EMINENCE_EMAILS,
  EMINENCE_PROBLEM_OPTIONS,
  EMINENCE_SERVICES,
} from '../../config/eminenceData';
import type { EminenceEmailAddress } from '../../config/eminenceData';
import { useEminence } from '../../context/EminenceContext';
import { buildEminenceEmailUrls } from '../../utils/eminenceEmail';
import { Reveal } from './Reveal';

export const EminenceContactSection: FC = () => {
  const {
    selectedServices,
    toggleService,
    selectedScope,
    setSelectedScope,
    selectedProblemId,
    setSelectedProblemId,
    openQuickModal,
  } = useEminence();

  const [name, setName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [customRecipient, setCustomRecipient] = useState<EminenceEmailAddress['id'] | null>(null);
  const [copied, setCopied] = useState(false);
  const [dispatched, setDispatched] = useState(false);

  const selectedProblem =
    EMINENCE_PROBLEM_OPTIONS.find((p) => p.id === selectedProblemId) ||
    EMINENCE_PROBLEM_OPTIONS[0];

  const activeTargetId: EminenceEmailAddress['id'] =
    customRecipient || selectedProblem.targetEmail;

  const generated = buildEminenceEmailUrls({
    name,
    clientEmail,
    selectedServices,
    selectedScope,
    problemLabel: selectedProblem.label,
    targetEmailId: activeTargetId,
    notes,
  });

  const handleOpenGmail = (e: FormEvent) => {
    e.preventDefault();
    window.open(generated.gmailUrl, '_blank', 'noopener,noreferrer');
    setDispatched(true);
    setTimeout(() => setDispatched(false), 5000);
  };

  const handleCopyDraft = async () => {
    try {
      await navigator.clipboard.writeText(
        `To: ${generated.toEmail}\nSubject: ${generated.subject}\n\n${generated.body}`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Ignore clipboard failures on restricted contexts
    }
  };

  return (
    <section id="contact" className="py-14 sm:py-20 bg-[#050507] border-t border-white/10 relative overflow-hidden">
      <div className="absolute -bottom-32 right-0 w-[520px] h-[360px] rounded-full bg-white/[0.04] blur-[120px] pointer-events-none" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10">
        <Reveal animation="fade-up">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Column: SychnoX Giant "Let's Talk!" + 5 Custom Email Directory */}
          <div className="lg:col-span-5 space-y-8">
            <div className="space-y-4">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-semibold text-zinc-400">
                <Sparkles className="w-3.5 h-3.5 text-white" />
                <span>Zero-Friction Gmail Composer</span>
              </div>

              <h2 className="text-5xl sm:text-7xl font-black tracking-tight text-white leading-none">
                Let&apos;s
                <br />
                <span className="inline-block px-4 py-1 mt-2 bg-white text-black rounded-2xl">
                  Talk!
                </span>
              </h2>

              <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-md">
                Enter your name &amp; email (all details optional) — we automatically capture every service or scope you picked on the website and open a ready-to-send email straight inside your Gmail.
              </p>
            </div>

            {/* Strictly 2 Official Eminence Business Emails */}
            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-widest text-zinc-300">
                Official Agency Channels (Click to Select)
              </p>
              <div className="grid grid-cols-1 gap-2.5">
                {EMINENCE_EMAILS.map((item) => {
                  const isTarget = activeTargetId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setCustomRecipient(item.id)}
                      className={`w-full text-left px-4 py-3.5 rounded-2xl border transition-all flex items-center justify-between cursor-pointer ${
                        isTarget
                          ? 'bg-[#12121A] border-white text-white shadow-lg shadow-white/5'
                          : 'bg-[#0B0B10] border-white/15 text-zinc-300 hover:border-white/35 hover:text-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-mono font-bold text-white truncate">
                          {item.email}
                        </div>
                        <div className="text-xs text-zinc-400 truncate mt-0.5">{item.role}</div>
                      </div>
                      <span
                        className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold shrink-0 ml-2 ${
                          isTarget ? 'bg-white text-black' : 'bg-white/10 text-zinc-300'
                        }`}
                      >
                        {isTarget ? 'Active To' : 'Select'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => openQuickModal('support')}
                className="mt-3 w-full px-4 py-3 rounded-2xl bg-[#0B0B10] hover:bg-white/10 border border-white/15 text-xs font-semibold text-zinc-200 flex items-center justify-between transition-all cursor-pointer"
              >
                <span className="flex items-center space-x-2">
                  <LifeBuoy className="w-4 h-4 text-emerald-400" />
                  <span>Priority Email Support Desk (support@eminence.com)</span>
                </span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Right Column: Smart Optional Form -> Opens Gmail Directly */}
          <div className="lg:col-span-7">
            <form
              onSubmit={handleOpenGmail}
              className="rounded-3xl bg-[#0B0B10] border border-white/15 p-6 sm:p-8 shadow-2xl space-y-5"
            >
              {/* Auto-Captured Website Selections Summary */}
              <div className="p-4 rounded-2xl bg-black/70 border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Auto-Captured From Website
                  </span>
                  <span className="text-[11px] font-mono text-emerald-400">
                    To: {generated.toEmail}
                  </span>
                </div>

                {/* Quick Service Multi-Select Chips */}
                <div className="flex flex-wrap gap-1.5">
                  {EMINENCE_SERVICES.map((svc) => {
                    const active = selectedServices.includes(svc.title);
                    return (
                      <button
                        key={svc.id}
                        type="button"
                        onClick={() => toggleService(svc.title)}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all flex items-center space-x-1 cursor-pointer ${
                          active
                            ? 'bg-white text-black'
                            : 'bg-zinc-900 text-zinc-400 border border-white/10 hover:text-white'
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                        <span>{svc.title}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Status if nothing selected */}
                {selectedServices.length === 0 && !selectedScope ? (
                  <div className="flex items-start space-x-2 text-[11px] text-zinc-400 bg-white/5 px-3 py-2 rounded-xl border border-white/10">
                    <AlertCircle className="w-3.5 h-3.5 text-zinc-300 shrink-0 mt-0.5" />
                    <span>
                      Nothing selected yet — email automatically composes as a{' '}
                      <strong className="text-white">
                        General Agency Overview Inquiry
                      </strong>.
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-300 pt-1">
                    {selectedScope && (
                      <span className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 flex items-center space-x-1.5">
                        <span>Scope: {selectedScope.name}</span>
                        <button
                          type="button"
                          onClick={() => setSelectedScope(null)}
                          className="text-zinc-400 hover:text-white ml-1 cursor-pointer"
                          title="Clear scope"
                        >
                          ×
                        </button>
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Name & Email Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-semibold text-zinc-200 mb-1.5">
                    Your Name <span className="text-zinc-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Alex / Creator Name"
                    className="w-full px-4 py-3 rounded-xl bg-zinc-900/90 border border-white/15 text-base sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-white transition-colors"
                  />
                </div>

                <div>
                  <label htmlFor="contact-email" className="block text-xs font-semibold text-zinc-200 mb-1.5">
                    Your Email <span className="text-zinc-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full px-4 py-3 rounded-xl bg-zinc-900/90 border border-white/15 text-base sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-white transition-colors"
                  />
                </div>
              </div>

              {/* Problem / Inquiry Quick Selector */}
              <div>
                <label htmlFor="contact-category" className="block text-xs font-semibold text-zinc-200 mb-1.5">
                  Inquiry or Problem Type{' '}
                  <span className="text-zinc-400 font-normal">(Auto-routes department)</span>
                </label>
                <select
                  id="contact-category"
                  value={selectedProblemId}
                  onChange={(e) => {
                    setSelectedProblemId(e.target.value);
                    setCustomRecipient(null);
                  }}
                  className="w-full px-4 py-3 rounded-xl bg-zinc-900/90 border border-white/15 text-base sm:text-sm text-white focus:outline-none focus:border-white transition-colors"
                >
                  {EMINENCE_PROBLEM_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id} className="bg-zinc-950 text-white">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Optional Brief / Message */}
              <div>
                <label htmlFor="contact-notes" className="block text-xs font-semibold text-zinc-200 mb-1.5">
                  Additional Notes <span className="text-zinc-400 font-normal">(Completely Optional — leave blank to auto-fill)</span>
                </label>
                <textarea
                  id="contact-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional: channel link, project brief, or leave empty and we'll auto-write the professional email for you."
                  className="w-full px-4 py-3 rounded-xl bg-zinc-900/90 border border-white/15 text-base sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-white transition-colors resize-none"
                />
              </div>

              {/* Live Preview Box */}
              <div className="p-3.5 rounded-2xl bg-black/70 border border-white/15 text-xs text-zinc-300 space-y-1.5">
                <div className="font-semibold text-zinc-200 flex items-center justify-between">
                  <span>Auto-Generated Email Draft Preview:</span>
                  <button
                    type="button"
                    onClick={handleCopyDraft}
                    className="inline-flex items-center space-x-1 text-zinc-200 hover:text-white cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied Draft!' : 'Copy Full Draft'}</span>
                  </button>
                </div>
                <div className="font-mono text-white truncate">{generated.subject}</div>
                <p className="text-[11px] text-zinc-400 line-clamp-2">{generated.body.replace(/\n+/g, ' ')}</p>
              </div>

              {/* Primary CTA: Create Gmail Draft */}
              <div className="space-y-3 pt-1">
                <button
                  type="submit"
                  className="w-full py-4 rounded-full bg-white text-black font-black text-sm hover:bg-zinc-200 transition-all shadow-[0_0_30px_rgba(255,255,255,0.2)] flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Create Gmail Draft &amp; Open</span>
                </button>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <a
                    href={generated.mailtoUrl}
                    className="py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-zinc-200 hover:text-white flex items-center justify-center space-x-1.5 transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Gmail Blocked? Use Mail App</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyDraft}
                    className="py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-zinc-200 hover:text-white flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied Full Email!' : 'Copy Draft Instead'}</span>
                  </button>
                </div>

                {dispatched && (
                  <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs text-center animate-fade-up">
                    Gmail draft opened in a new tab! Press <strong>Send</strong> inside Gmail to complete your inquiry.
                  </div>
                )}
              </div>
            </form>
          </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
};
