import type { FC } from 'react';
import { Mail, ArrowUpRight, Star } from 'lucide-react';
import { EMINENCE_BRAND, EMINENCE_EMAILS } from '../../config/eminenceData';
import { useEminence } from '../../context/EminenceContext';

interface EminenceFooterProps {
  onNavigateSection: (id: string) => void;
}

const CURRENT_YEAR = new Date().getFullYear();

export const EminenceFooter: FC<EminenceFooterProps> = ({ onNavigateSection }) => {
  const { openFeedbackModal } = useEminence();

  return (
    <footer className="bg-[#050507] border-t border-white/10 pt-16 pb-28 md:pb-10 text-zinc-300">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-12 border-b border-white/10">
          {/* Brand Lockup + Strictly 2 Official Email Cards */}
          <div className="md:col-span-5 space-y-4">
            <div className="space-y-2">
              <img
                src="./images/eminence-wordmark-white.png"
                alt="EMINENCE — Elevating Your Digital Presence"
                className="h-12 sm:h-14 w-auto object-contain"
              />
              <div className="text-xs text-zinc-400">{EMINENCE_BRAND.tagline}</div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
              <a
                href="https://mail.google.com/mail/?view=cm&fs=1&to=contact@eminence.com"
                target="_blank"
                rel="noopener noreferrer"
                className="p-3.5 rounded-2xl bg-zinc-950 border border-white/10 hover:border-white/30 transition-all group"
              >
                <div className="flex items-center justify-between text-[11px] text-zinc-500 mb-1">
                  <span>Main Contact</span>
                  <Mail className="w-3.5 h-3.5 text-white group-hover:scale-110 transition-transform" />
                </div>
                <div className="text-xs font-mono font-bold text-white truncate">
                  contact@eminence.com
                </div>
              </a>

              <a
                href="https://mail.google.com/mail/?view=cm&fs=1&to=support@eminence.com&su=Support%20Request%20%E2%80%94%20Eminence%20Agency"
                target="_blank"
                rel="noopener noreferrer"
                className="p-3.5 rounded-2xl bg-zinc-950 border border-white/10 hover:border-white/30 transition-all group"
              >
                <div className="flex items-center justify-between text-[11px] text-zinc-500 mb-1">
                  <span>Support Desk</span>
                  <Mail className="w-3.5 h-3.5 text-white group-hover:scale-110 transition-transform" />
                </div>
                <div className="text-xs font-mono font-bold text-white truncate">
                  support@eminence.com
                </div>
              </a>
            </div>
          </div>

          {/* Navigation Column */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-widest text-white">Navigation</h4>
            <ul className="space-y-2 text-xs">
              {[
                { id: 'hero', label: 'Home' },
                { id: 'services', label: 'Core Services' },
                { id: 'about', label: 'About Eminence' },
                { id: 'scopes', label: 'Packages' },
                { id: 'reviews', label: 'Client Reviews' },
                { id: 'faq', label: 'FAQ' },
                { id: 'contact', label: "Let's Talk" },
              ].map((link) => (
                <li key={link.id}>
                  <button
                    type="button"
                    onClick={() => onNavigateSection(link.id)}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Strictly 2 Official Channels */}
          <div className="md:col-span-4 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-widest text-white">
              Official Contact Channels
            </h4>
            <ul className="space-y-2.5 text-xs">
              {EMINENCE_EMAILS.map((item) => (
                <li key={item.id} className="p-3 rounded-2xl bg-[#0B0B10] border border-white/15">
                  <div className="flex items-center justify-between">
                    <a
                      href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(item.email)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono font-bold text-white hover:underline flex items-center space-x-1"
                    >
                      <span>{item.email}</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </a>
                    <span className="text-[11px] text-zinc-300">{item.role}</span>
                  </div>
                  <p className="text-xs text-zinc-400 mt-1">{item.description}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-zinc-400 gap-3">
          <span>© {CURRENT_YEAR} Eminence. House of New Generation of Influence.</span>
          <div className="flex items-center space-x-4">
            <button
              type="button"
              onClick={() => openFeedbackModal('manual', 5)}
              className="text-zinc-300 hover:text-white flex items-center space-x-1 cursor-pointer transition-colors"
            >
              <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
              <span>Leave Feedback</span>
            </button>
            <a
              href="https://mail.google.com/mail/?view=cm&fs=1&to=support@eminence.com&su=Support%20Request%20%E2%80%94%20Eminence%20Agency"
              target="_blank"
              rel="noopener noreferrer"
              className="text-zinc-300 hover:text-white underline"
            >
              Contact Support →
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
