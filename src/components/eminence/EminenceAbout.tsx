import type { FC } from 'react';
import { Award, Layers, Zap, Users } from 'lucide-react';
import { EMINENCE_BRAND, EMINENCE_LEADERSHIP_PODS } from '../../config/eminenceData';
import { Reveal } from './Reveal';

export const EminenceAbout: FC = () => {
  const pillars = [
    {
      icon: <Award className="w-5 h-5" />,
      title: 'Proven Track Record',
      desc: 'Built for high-tier creators and modern ventures demanding measurable CTR, sponsorship ROI, and audience retention.',
    },
    {
      icon: <Layers className="w-5 h-5" />,
      title: 'Tailored Production',
      desc: 'Zero templates. Every thumbnail, edit, and sponsorship integration is engineered around your distinct voice.',
    },
    {
      icon: <Zap className="w-5 h-5" />,
      title: 'End-to-End Execution',
      desc: 'From creative asset pipelines to commercial brand matchmaking, our team handles the heavy lifting seamlessly.',
    },
  ];

  return (
    <section id="about" className="py-14 sm:py-20 bg-[#050507] relative overflow-hidden">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] rounded-full bg-white/[0.04] blur-[120px] pointer-events-none" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10 space-y-16">
        {/* About Statement Block with Animated Studio Production Photo Banner */}
        <Reveal animation="fade-up">
          <div className="rounded-3xl bg-zinc-950 border border-white/10 overflow-hidden shadow-2xl">
            {/* Cinematic Full HD Studio Production Image Header */}
            <div className="relative h-64 sm:h-96 overflow-hidden group">
              <img
                src="./images/studio-production.jpg"
                alt="Eminence post-production suite and creative director workstation"
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover object-center animate-ken-burns opacity-95 group-hover:opacity-100 transition-opacity duration-700"
              />
              {/* Subtle cinematic gradient preserving Full HD studio clarity */}
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/40 to-transparent pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-b from-[#050507]/40 via-transparent to-transparent pointer-events-none" />

              {/* Animated Top Rim Glaze */}
              <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent" />

              <div className="absolute bottom-6 inset-x-6 flex flex-col items-center text-center z-10">
                <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-black/75 backdrop-blur-md border border-white/20 text-[11px] font-bold uppercase tracking-widest text-zinc-200 mb-3 shadow-lg">
                  <img
                    src="./images/eminence-mark-white.png"
                    alt=""
                    className="w-3.5 h-3.5 object-contain"
                  />
                  <span>About Eminence</span>
                </div>
                <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight drop-shadow-md">
                  Operating at the Forefront of Digital Production
                </h2>
              </div>
            </div>

            <div className="p-6 sm:p-10 text-center space-y-8">
              <p className="max-w-3xl mx-auto text-sm sm:text-base text-zinc-300 leading-relaxed">
                {EMINENCE_BRAND.aboutParagraph}
              </p>

              {/* 3-Pillar Strip */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
                {pillars.map((pillar, idx) => (
                  <Reveal key={pillar.title} animation="fade-up" delayMs={idx * 120}>
                    <div className="h-full p-6 rounded-2xl bg-black/70 border border-white/10 hover:border-white/30 hover:-translate-y-1 transition-all duration-300 space-y-3 group">
                      <div className="w-9 h-9 rounded-xl bg-white/10 group-hover:bg-white group-hover:text-black text-white flex items-center justify-center transition-colors">
                        {pillar.icon}
                      </div>
                      <h3 className="text-base font-bold text-white">{pillar.title}</h3>
                      <p className="text-sm text-zinc-300 leading-relaxed">{pillar.desc}</p>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </div>
        </Reveal>

        {/* Dedicated Leadership & Production Pod Structure (Real Team Accountability) */}
        <Reveal animation="fade-up" delayMs={100}>
          <div className="rounded-3xl bg-[#0B0B10] border border-white/15 p-6 sm:p-10 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
              <div className="space-y-1">
                <div className="inline-flex items-center space-x-2 text-xs font-bold uppercase tracking-widest text-emerald-400">
                  <Users className="w-3.5 h-3.5" />
                  <span>Who Executes Your Work</span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  Dedicated In-House Production Pods
                </h3>
              </div>
              <span className="text-xs font-mono text-zinc-300 px-3.5 py-2 rounded-full bg-white/5 border border-white/15 self-start sm:self-auto">
                Direct Desk: contact@eminence.com
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {EMINENCE_LEADERSHIP_PODS.map((pod) => (
                <div
                  key={pod.role}
                  className="p-5 rounded-2xl bg-black/70 border border-white/10 hover:border-white/25 transition-colors space-y-2"
                >
                  <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-300">
                    {pod.lead}
                  </div>
                  <div className="text-base font-bold text-white">{pod.role}</div>
                  <p className="text-sm text-zinc-300 leading-relaxed">{pod.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </Reveal>

        {/* Big Stats Cards (80+ & 1M+) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {EMINENCE_BRAND.stats.map((stat, idx) => (
            <Reveal
              key={stat.label}
              animation={idx === 0 ? 'fade-left' : 'fade-right'}
              delayMs={idx * 120}
            >
              <div className="relative rounded-3xl p-8 sm:p-10 bg-[#0B0B10] border border-white/15 hover:border-white/35 hover:-translate-y-1 transition-all duration-300 overflow-hidden group">
                <div className="absolute -right-8 -bottom-8 w-40 h-40 rounded-full bg-white/[0.04] blur-2xl group-hover:bg-white/[0.1] transition-colors" />
                <div className="text-5xl sm:text-7xl font-black tracking-tighter text-white mb-3 group-hover:scale-105 origin-left transition-transform duration-300">
                  {stat.value}
                </div>
                <p className="text-sm sm:text-base font-medium text-zinc-300">{stat.label}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
};
