'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, Compass, Target } from 'lucide-react';
import { useSiteContent } from '@/lib/site-content/context';

export default function IdentitySection() {
  const content = useSiteContent();
  const t = (key: string) => content.get<string>(key);
  return (
    <section id="identitas" className="py-24 bg-paper text-ink border-b border-outline relative">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center flex flex-col items-center">
        
        {/* Short Logo Mark */}
        <div className="w-12 h-12 rounded-sm bg-ink text-paper flex items-center justify-center font-black text-base tracking-tighter mb-4">
          {t('identity.logoMark')}
        </div>

        {/* Founding Historic Motto */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#f5f3f0] border border-[#e8e2d5] text-[#785600] text-xs font-mono font-bold tracking-widest uppercase mb-8 shadow-xs">
          <span>{t('identity.mottoBadge')}</span>
          <span className="text-[#785600]/60">✦</span>
          <span className="italic">{t('identity.motto')}</span>
        </div>

        {/* Narrative Description */}
        <div className="space-y-6 max-w-3xl mx-auto mb-16 text-copy text-base sm:text-lg leading-relaxed font-light border border-outline rounded-2xl p-6 sm:p-8 bg-white/60">
          <p>
            {t('identity.narrative1')} <strong className="font-semibold text-ink">{t('identity.motto')}</strong>.
          </p>
          <p className="text-sm sm:text-base">
            {t('identity.narrative2')}
          </p>
        </div>

        {/* Two-Column Visi & Misi Stark Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl mb-16 text-left">
          
          {/* Visi Block */}
          <div className="p-8 rounded-2xl bg-white border border-outline hover:border-gold transition-all flex flex-col justify-between shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-full bg-gold/10 flex items-center justify-center text-gold">
                <Compass className="w-4 h-4" />
              </div>
              <span className="text-xs font-black tracking-widest uppercase text-copy font-mono">
                {t('identity.visiLabel')}
              </span>
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-ink leading-snug">
              {t('identity.visiTitle')}
            </h3>
            <p className="text-copy text-sm sm:text-base mt-3 font-light leading-relaxed">
              {t('identity.visiBody')}
            </p>
          </div>

          {/* Misi Block */}
          <div className="p-8 rounded-2xl bg-white border border-outline hover:border-gold transition-all flex flex-col justify-between shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-full bg-gold/10 flex items-center justify-center text-gold">
                <Target className="w-4 h-4" />
              </div>
              <span className="text-xs font-black tracking-widest uppercase text-copy font-mono">
                {t('identity.misiLabel')}
              </span>
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-ink leading-snug">
              {t('identity.misiTitle')}
            </h3>
            <p className="text-copy text-sm sm:text-base mt-3 font-light leading-relaxed">
              {t('identity.misiBody')}
            </p>
          </div>

        </div>

        {/* Credo CTA Block (Pengakuan Iman) */}
        <div className="w-full max-w-2xl p-6 sm:p-8 rounded-2xl border border-outline bg-white flex flex-col sm:flex-row items-center justify-between gap-6 text-left shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-gold/10 flex items-center justify-center text-gold flex-shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-base font-bold text-ink">
                {t('identity.credoTitle')}
              </h4>
              <p className="text-sm text-copy font-light">
                {t('identity.credoBody')}
              </p>
            </div>
          </div>
          <Link
            href={t('identity.credoHref')}
            className="btn-magnetic inline-flex items-center gap-2 px-6 py-2.5 rounded-full border border-gold hover:border-ink text-xs font-bold tracking-wider uppercase text-paper bg-gold hover:bg-ink transition-all whitespace-nowrap min-h-11"
            aria-label={t('identity.credoAria')}
          >
            <span>{t('identity.credoCta')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

      </div>
    </section>
  );
}
