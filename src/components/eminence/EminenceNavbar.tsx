import { useState, useEffect, useRef } from 'react';
import type { FC } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { useEminence } from '../../context/EminenceContext';

interface EminenceNavbarProps {
  onNavigateSection: (id: string) => void;
}

const SECTION_NAV_ITEMS = [
  { id: 'hero', label: 'Home' },
  { id: 'services', label: 'Services' },
  { id: 'work', label: 'Work' },
  { id: 'about', label: 'About' },
  { id: 'scopes', label: 'Packages' },
  { id: 'reviews', label: 'Reviews' },
  { id: 'faq', label: 'FAQ' },
  { id: 'contact', label: 'Contact' },
];

export const EminenceNavbar: FC<EminenceNavbarProps> = ({ onNavigateSection }) => {
  const { selectedServices, openQuickModal } = useEminence();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('hero');
  const [scrollProgress, setScrollProgress] = useState<number>(0);

  const mobileStripRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let rafId: number | null = null;

    const updateScrollMetrics = () => {
      rafId = null;
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      setScrollProgress(pct);

      const triggerOffset = window.innerHeight * 0.35;
      let currentActive = 'hero';

      for (const item of SECTION_NAV_ITEMS) {
        const el = document.getElementById(item.id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= triggerOffset) {
            currentActive = item.id;
          }
        }
      }

      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 80) {
        currentActive = 'contact';
      }

      setActiveSection(currentActive);
    };

    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateScrollMetrics);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    updateScrollMetrics();
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Automatically center active pill inside mobile scrollable horizontal bar
  useEffect(() => {
    const strip = mobileStripRef.current;
    if (!strip) return;
    const activeBtn = strip.querySelector(`[data-section="${activeSection}"]`) as HTMLElement | null;
    if (activeBtn) {
      activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [activeSection]);

  const handleLink = (id: string) => {
    setActiveSection(id);
    onNavigateSection(id);
    setMobileOpen(false);
  };

  return (
    <header className="fixed top-0 inset-x-0 z-50 pointer-events-none">
      {/* Top Animated Reading Progress Bar */}
      <div className="h-[2px] w-full bg-white/5 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-zinc-400 via-white to-zinc-300 transition-[width] duration-150 ease-out"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      <div className="px-4 sm:px-6 pt-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between pointer-events-auto">
          {/* Left Brand Mark — Official Eminence 3D Crown + E Arrow */}
          <button
            type="button"
            onClick={() => handleLink('hero')}
            className="flex items-center space-x-2.5 px-3.5 py-1.5 rounded-full bg-zinc-950/90 backdrop-blur-xl border border-white/15 hover:border-white/35 transition-all cursor-pointer group shadow-lg"
          >
            <img
              src="./images/eminence-mark-white.png"
              alt="Eminence Emblem"
              className="w-7 h-7 object-contain group-hover:scale-105 transition-transform drop-shadow-[0_0_8px_rgba(255,255,255,0.25)]"
            />
            <span className="text-sm font-bold tracking-tight text-white">Eminence</span>
          </button>

          {/* Center Floating Glass Pill Menu with Dynamic Scroll-Spy Highlight */}
          <nav className="hidden lg:flex items-center space-x-1 px-1.5 py-1.5 rounded-full bg-zinc-950/85 backdrop-blur-xl border border-white/15 shadow-2xl">
            {SECTION_NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleLink(item.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs transition-all duration-300 cursor-pointer ${
                    isActive
                      ? 'bg-white text-black font-bold shadow-[0_0_20px_rgba(255,255,255,0.3)] scale-105'
                      : 'text-zinc-400 font-medium hover:text-white hover:bg-white/10'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center space-x-2">
            {selectedServices.length > 0 && (
              <button
                type="button"
                onClick={() => openQuickModal('inquiry')}
                className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-2 rounded-full bg-zinc-900/90 border border-white/25 text-[11px] font-semibold text-white hover:bg-zinc-800 transition-all cursor-pointer animate-fade-up"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>{selectedServices.length} Selected</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => openQuickModal('inquiry')}
              className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-full bg-white text-black font-bold text-xs hover:bg-zinc-200 active:scale-95 transition-all shadow-lg shadow-white/10 cursor-pointer group"
            >
              <span>Let&apos;s Talk</span>
              <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle Menu"
              className="lg:hidden p-2 rounded-full bg-zinc-950/90 border border-white/15 text-white cursor-pointer"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Synced Horizontal Sliding Pill Bar */}
        <div
          ref={mobileStripRef}
          className="lg:hidden mt-2.5 max-w-6xl mx-auto flex items-center space-x-1.5 px-2 py-1.5 rounded-full bg-zinc-950/85 backdrop-blur-xl border border-white/12 overflow-x-auto no-scrollbar pointer-events-auto"
        >
          {SECTION_NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                data-section={item.id}
                type="button"
                onClick={() => handleLink(item.id)}
                className={`px-3 py-1 rounded-full text-[11px] whitespace-nowrap shrink-0 transition-all duration-300 cursor-pointer ${
                  isActive
                    ? 'bg-white text-black font-bold shadow-md'
                    : 'text-zinc-400 font-medium hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Mobile Full Drawer */}
        {mobileOpen && (
          <div className="lg:hidden mt-2.5 max-w-6xl mx-auto p-4 rounded-3xl bg-zinc-950/95 backdrop-blur-xl border border-white/15 shadow-2xl space-y-1.5 pointer-events-auto animate-fade-up">
            {SECTION_NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleLink(item.id)}
                  className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-white text-black'
                      : 'text-zinc-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </header>
  );
};
