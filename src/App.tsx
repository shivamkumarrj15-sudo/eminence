import { useState, useEffect } from 'react';
import type { FC } from 'react';
import { ArrowUp } from 'lucide-react';
import { EminenceProvider } from './context/EminenceContext';
import { EminenceNavbar } from './components/eminence/EminenceNavbar';
import { EminenceHero } from './components/eminence/EminenceHero';
import { EminenceServices } from './components/eminence/EminenceServices';
import { EminenceShowcase } from './components/eminence/EminenceShowcase';
import { EminenceProcess } from './components/eminence/EminenceProcess';
import { EminenceBrands } from './components/eminence/EminenceBrands';
import { EminenceAbout } from './components/eminence/EminenceAbout';
import { EminenceScopes } from './components/eminence/EminenceScopes';
import { EminenceFeedback } from './components/eminence/EminenceFeedback';
import { EminenceFaq } from './components/eminence/EminenceFaq';
import { EminenceContactSection } from './components/eminence/EminenceContactSection';
import { EminenceFooter } from './components/eminence/EminenceFooter';
import { EminenceQuickModal } from './components/eminence/EminenceQuickModal';
import { EminenceFeedbackModal } from './components/eminence/EminenceFeedbackModal';
import { EminenceBeaconDock } from './components/eminence/EminenceBeaconDock';

const EminenceMainContent: FC = () => {
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 520);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleScrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#050507] text-white font-sans selection:bg-white selection:text-black overflow-x-hidden">
      <EminenceNavbar onNavigateSection={handleScrollTo} />

      <main className="flex-1 md:pr-16 2xl:pr-0">
        <EminenceHero onScrollTo={handleScrollTo} />
        <EminenceServices />
        <EminenceShowcase />
        <EminenceProcess />
        <EminenceBrands />
        <EminenceAbout />
        <EminenceScopes />
        <EminenceFeedback />
        <EminenceFaq />
        <EminenceContactSection />
      </main>

      <EminenceFooter onNavigateSection={handleScrollTo} />

      <EminenceQuickModal />
      <EminenceFeedbackModal />

      {/* Universal Eye-Catching PC (Right Dock) & Mobile (Bottom Dock) Inquiry Signal */}
      <EminenceBeaconDock onNavigateSection={handleScrollTo} />

      {/* Desktop Back to Top Button */}
      {showBackToTop && (
        <button
          type="button"
          onClick={() => handleScrollTo('hero')}
          aria-label="Scroll to top"
          className="hidden md:flex fixed bottom-6 right-5 z-40 w-11 h-11 rounded-full bg-zinc-900/90 backdrop-blur-md border border-white/20 text-white items-center justify-center hover:bg-white hover:text-black transition-all shadow-xl cursor-pointer animate-fade-up"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};

export function App() {
  return (
    <EminenceProvider>
      <EminenceMainContent />
    </EminenceProvider>
  );
}

export default App;
