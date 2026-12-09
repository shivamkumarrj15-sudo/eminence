import { useState } from 'react';
import type { FC } from 'react';
import {
  Handshake,
  Image,
  Film,
  Sparkles,
  Check,
  ArrowUpRight,
  Plus,
} from 'lucide-react';
import { EMINENCE_SERVICES } from '../../config/eminenceData';
import type { EminenceService } from '../../config/eminenceData';
import { useEminence } from '../../context/EminenceContext';
import { Reveal } from './Reveal';

const ServiceIcon: FC<{ icon: EminenceService['icon'] }> = ({ icon }) => {
  switch (icon) {
    case 'Handshake':
      return <Handshake className="w-5 h-5" />;
    case 'Image':
      return <Image className="w-5 h-5" />;
    case 'Film':
      return <Film className="w-5 h-5" />;
    default:
      return <Sparkles className="w-5 h-5" />;
  }
};

export const EminenceServices: FC = () => {
  const { selectedServices, toggleService, openQuickModal } = useEminence();
  const [popId, setPopId] = useState<string | null>(null);

  const handleCardClick = (service: EminenceService) => {
    toggleService(service.title);
    setPopId(service.id);
    setTimeout(() => setPopId(null), 400);
  };

  return (
    <section id="services" className="py-14 sm:py-20 bg-[#050507] relative border-t border-white/10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Section Header with Scroll Reveal */}
        <Reveal animation="fade-up">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div className="space-y-3">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold uppercase tracking-widest text-zinc-200">
                <span>Our Core Services</span>
              </div>
              <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
                What we are{' '}
                <span className="inline-block px-3 py-0.5 bg-white text-black rounded-lg">
                  offering
                </span>
              </h2>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <p className="text-sm text-zinc-300 max-w-xs">
                Click any service below to automatically pre-load it into your Gmail inquiry — zero typing needed.
              </p>
              <button
                type="button"
                onClick={() => openQuickModal('inquiry')}
                className="inline-flex items-center space-x-1.5 px-5 py-2.5 rounded-full bg-white text-black text-xs font-bold hover:bg-zinc-200 active:scale-95 transition-all cursor-pointer shrink-0 self-start sm:self-auto"
              >
                <span>
                  {selectedServices.length > 0
                    ? `Email Selected (${selectedServices.length})`
                    : 'Request Overview'}
                </span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </Reveal>

        {/* 2x2 Animated Dark Glass Cards with Staggered Scroll Reveals */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {EMINENCE_SERVICES.map((service, idx) => {
            const isSelected = selectedServices.includes(service.title);
            const isPop = popId === service.id;
            return (
              <Reveal
                key={service.id}
                animation={idx % 2 === 0 ? 'fade-left' : 'fade-right'}
                delayMs={idx * 100}
              >
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleCardClick(service)}
                  className={`w-full text-left h-full group relative rounded-3xl p-7 sm:p-8 border transition-all duration-300 cursor-pointer overflow-hidden active:scale-[0.98] flex flex-col justify-between ${
                    isPop ? 'animate-select-pop' : ''
                  } ${
                    isSelected
                      ? 'bg-[#12121A] border-white shadow-[0_0_40px_rgba(255,255,255,0.16)] -translate-y-1'
                      : 'bg-[#0B0B10] border-white/15 hover:border-white/35 hover:bg-[#101016] hover:-translate-y-1'
                  }`}
                >
                  <div>
                    {/* Top highlight shimmer */}
                    <div
                      className={`absolute top-0 inset-x-0 h-px transition-opacity duration-300 ${
                        isSelected
                          ? 'bg-gradient-to-r from-transparent via-white to-transparent opacity-100'
                          : 'bg-gradient-to-r from-transparent via-white/30 to-transparent opacity-0 group-hover:opacity-100'
                      }`}
                    />

                    <div className="flex items-start justify-between mb-6 w-full">
                      <div className="flex items-center space-x-3">
                        <div
                          className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-300 shrink-0 ${
                            isSelected
                              ? 'bg-white text-black scale-105'
                              : 'bg-white/5 text-white border border-white/10 group-hover:bg-white/15 group-hover:scale-105'
                          }`}
                        >
                          <ServiceIcon icon={service.icon} />
                        </div>
                        <div>
                          <span className="text-[11px] font-mono uppercase tracking-widest text-zinc-300">
                            0{idx + 1} / {service.shortTag}
                          </span>
                          <h3 className="text-xl font-bold text-white">{service.title}</h3>
                        </div>
                      </div>

                      {/* Selection Toggle Badge */}
                      <span
                        className={`px-3 py-1 rounded-full text-[11px] font-bold flex items-center space-x-1 transition-all shrink-0 ${
                          isSelected
                            ? 'bg-white text-black shadow-md'
                            : 'bg-white/10 text-zinc-200 border border-white/15 group-hover:text-white'
                        }`}
                      >
                        {isSelected ? (
                          <>
                            <Check className="w-3 h-3" />
                            <span>Selected</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3 h-3" />
                            <span>Select</span>
                          </>
                        )}
                      </span>
                    </div>

                    <p className="text-sm text-zinc-300 leading-relaxed mb-6">
                      {service.description}
                    </p>

                    <ul className="space-y-2 border-t border-white/15 pt-5 w-full">
                      {service.highlights.map((item) => (
                        <li key={item} className="flex items-center space-x-2.5 text-xs sm:text-sm text-zinc-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-white/80 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </button>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
};
