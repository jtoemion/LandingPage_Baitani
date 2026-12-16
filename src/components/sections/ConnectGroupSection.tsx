'use client';

import React, { useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, HeartHandshake, ArrowUpRight } from 'lucide-react';
import { useSiteContent } from '@/lib/site-content/context';

export default function ConnectGroupSection() {
  const content = useSiteContent();
  const t = (key: string) => content.get<string>(key);
  const scrollRef = useRef<HTMLDivElement>(null);

  const cgPhotos = content.get<Array<{ title: string; image: string; category: string }>>('connectGroup.photos');

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const { scrollLeft, clientWidth } = scrollRef.current;
      const scrollAmount = clientWidth * 0.75;
      scrollRef.current.scrollTo({
        left: direction === 'left' ? scrollLeft - scrollAmount : scrollLeft + scrollAmount,
        behavior: 'smooth',
      });
    }
  };

  return (
    <section id="connect-group" className="py-24 bg-zinc-950 text-white border-b border-zinc-800 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header with Controls */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12">
          <div>
            <span className="text-xs font-mono font-bold tracking-widest uppercase text-zinc-400 block mb-2">
              {t('connectGroup.eyebrow')}
            </span>
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-white uppercase">
              {t('connectGroup.title')}
            </h2>
            <p className="text-zinc-400 text-sm mt-1 italic">
              {t('connectGroup.quote')}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => scroll('left')}
              className="w-12 h-12 rounded-full border border-white/20 hover:border-white text-zinc-300 hover:text-white flex items-center justify-center transition-all min-w-11 min-h-11 active:scale-95"
              aria-label={t('connectGroup.prevAria')}
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => scroll('right')}
              className="w-12 h-12 rounded-full border border-white/20 hover:border-white text-zinc-300 hover:text-white flex items-center justify-center transition-all min-w-11 min-h-11 active:scale-95"
              aria-label={t('connectGroup.nextAria')}
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Photo Track */}
        <div
          ref={scrollRef}
          className="flex gap-6 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-8 mb-12"
        >
          {cgPhotos.map((item, idx) => (
            <div
              key={`cg-photo-${idx}`}
              className="flex-shrink-0 w-64 sm:w-80 aspect-square snap-start rounded-2xl overflow-hidden relative group bg-black border border-zinc-800"
            >
              <Image
                src={item.image}
                alt={item.title}
                fill
                sizes="(max-width: 640px) 256px, 320px"
                className="object-cover group-hover:scale-105 transition-transform duration-700 opacity-80 group-hover:opacity-100"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
              
              <div className="absolute bottom-4 left-4 right-4">
                <span className="text-xs font-mono font-bold tracking-widest uppercase text-[#d4af37] block mb-1">
                  {item.category}
                </span>
                <h3 className="text-sm sm:text-base font-bold text-white leading-tight">
                  {item.title}
                </h3>
              </div>
            </div>
          ))}
        </div>

        {/* Narrative & Action Block */}
        <div className="max-w-3xl mx-auto text-center flex flex-col items-center">
          <p className="text-zinc-300 text-base sm:text-lg font-light leading-relaxed mb-8">
            {t('connectGroup.narrative')}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link
              href={t('connectGroup.ctaHref')}
              className="btn-magnetic inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full bg-white hover:bg-[#f3e5ab] text-black font-bold text-xs tracking-wider uppercase transition-all shadow-xl active:scale-95 min-h-12"
            >
              <HeartHandshake className="w-4 h-4" />
              <span>{t('connectGroup.cta')}</span>
              <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.5]" />
            </Link>
          </div>
        </div>

      </div>
    </section>
  );
}
