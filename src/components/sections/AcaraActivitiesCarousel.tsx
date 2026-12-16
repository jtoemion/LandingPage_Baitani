'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, MapPin, Calendar, Sparkles, Compass } from 'lucide-react';
import { useSiteContent } from '@/lib/site-content/context';

interface ActivitySlide {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  location: string;
  dateBadge: string;
  description: string;
  imageUrl: string;
  altText: string;
}


export default function AcaraActivitiesCarousel() {
  const content = useSiteContent();
  const t = (key: string) => content.get<string>(key);
  const activitySlides = content.get<ActivitySlide[]>('acara.slides');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const total = activitySlides.length;

  const nextSlide = () => {
    setCurrentIndex((prev) => (prev + 1) % total);
  };

  const prevSlide = () => {
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  };

  const goToSlide = (idx: number) => {
    setCurrentIndex(idx);
  };

  useEffect(() => {
    if (isPaused) return;

    timerRef.current = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % total);
    }, 6000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPaused, total]);

  const active = activitySlides[currentIndex];

  return (
    <section
      className="py-16 md:py-24 bg-[#fff] border-b border-[#e8e2d5]"
      aria-label={t('acara.ariaLabel')}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#785600]/10 border border-[#785600]/25 text-[#785600] text-[11px] font-mono font-bold uppercase tracking-wider mb-3">
              <Compass className="w-3.5 h-3.5" />
              <span>{t('acara.eyebrow')}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-[#1b1c1a] tracking-tight uppercase">
              {t('acara.title')}
            </h2>
            <p className="text-[#625e54] text-xs sm:text-sm font-light mt-2 max-w-2xl leading-relaxed">
              {t('acara.description')}
            </p>
          </div>

          {/* Navigation Controls */}
          <div className="flex items-center gap-3 self-start sm:self-auto">
            <span className="text-xs font-mono text-[#817563] font-semibold tracking-wider mr-2">
              <span className="text-[#785600] font-bold text-sm">0{currentIndex + 1}</span> / 0{total}
            </span>
            <button
              onClick={prevSlide}
              aria-label={t('acara.prevAria')}
              className="w-11 h-11 rounded-full border border-[#e8e2d5] hover:border-[#785600] bg-white hover:bg-[#f5f3f0] text-[#1b1c1a] hover:text-[#785600] flex items-center justify-center transition-all shadow-xs active:scale-95 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={nextSlide}
              aria-label={t('acara.nextAria')}
              className="w-11 h-11 rounded-full border border-[#e8e2d5] hover:border-[#785600] bg-white hover:bg-[#f5f3f0] text-[#1b1c1a] hover:text-[#785600] flex items-center justify-center transition-all shadow-xs active:scale-95 cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Hero Carousel Card (Centerpiece) */}
        <div className="relative rounded-3xl overflow-hidden bg-[#1b1c1a] border border-[#e8e2d5] shadow-2xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[460px] sm:min-h-[520px]">
            
            {/* Visual Photo Area (7 cols on lg) */}
            <div className="relative lg:col-span-7 h-72 sm:h-96 lg:h-auto overflow-hidden bg-zinc-950">
              <Image
                key={active.id}
                src={active.imageUrl}
                alt={active.altText}
                fill
                priority
                className="object-cover object-center transition-transform duration-700 ease-out hover:scale-105"
                sizes="(max-width: 1024px) 100vw, 60vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 lg:hidden" />
              
              {/* Floating Date Badge on Image */}
              <div className="absolute top-4 left-4 z-10">
                <span className="px-3.5 py-1.5 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white font-mono font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-lg">
                  <Calendar className="w-3.5 h-3.5 text-[#ffdea6]" />
                  <span>{active.dateBadge}</span>
                </span>
              </div>
            </div>

            {/* Content Details Area (5 cols on lg) */}
            <div className="lg:col-span-5 p-8 sm:p-10 lg:p-12 flex flex-col justify-between bg-[#1b1c1a] text-white">
              <div className="space-y-5">
                
                {/* Badge */}
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#785600]/30 border border-[#785600]/50 text-[#ffdea6] text-[10px] sm:text-xs font-mono font-bold uppercase tracking-wider">
                  <Sparkles className="w-3 h-3 text-[#ffdea6]" />
                  <span>{active.badge}</span>
                </div>

                {/* Title */}
                <div>
                  <h3 className="text-2xl sm:text-3xl font-bold text-white tracking-tight leading-snug">
                    {active.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#ffdea6] font-medium mt-1">
                    {active.subtitle}
                  </p>
                </div>

                {/* Location metadata */}
                <div className="flex items-center gap-2 text-xs text-zinc-300 font-mono pt-1">
                  <MapPin className="w-4 h-4 text-[#785600] flex-shrink-0" />
                  <span>{active.location}</span>
                </div>

                {/* Narrative Description */}
                <p className="text-xs sm:text-sm text-zinc-300 font-light leading-relaxed pt-2 border-t border-zinc-800">
                  {active.description}
                </p>
              </div>

              {/* Progress & Slide dots */}
              <div className="pt-8 mt-6 border-t border-zinc-800/80 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {activitySlides.map((slide, idx) => (
                    <button
                      key={slide.id}
                      onClick={() => goToSlide(idx)}
                      aria-label={`${t('acara.dotPrefix')} ${idx + 1}: ${slide.title}`}
                      className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                        idx === currentIndex
                          ? 'w-8 bg-[#ffdea6]'
                          : 'w-2 bg-zinc-700 hover:bg-zinc-500'
                      }`}
                    />
                  ))}
                </div>

                <span className="text-[11px] font-mono text-zinc-400 uppercase tracking-widest">
                  {t('acara.footerBrand')}
                </span>
              </div>

            </div>

          </div>
        </div>

        {/* Thumbnail Selector Grid (5 cards) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 mt-6">
          {activitySlides.map((slide, idx) => {
            const isCurrent = idx === currentIndex;
            return (
              <button
                key={`thumb-${slide.id}`}
                onClick={() => goToSlide(idx)}
                className={`text-left p-3 rounded-2xl border transition-all duration-300 flex items-center gap-3 cursor-pointer group ${
                  isCurrent
                    ? 'bg-[#f5f3f0] border-[#785600] shadow-sm'
                    : 'bg-white border-[#e8e2d5] hover:border-[#785600]/40'
                }`}
              >
                <div className="relative w-12 h-12 rounded-xl overflow-hidden flex-shrink-0 bg-zinc-900 border border-[#e8e2d5]">
                  <Image
                    src={slide.imageUrl}
                    alt={slide.title}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform"
                    sizes="48px"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-mono font-bold uppercase text-[#785600] block truncate">
                    0{idx + 1} • {slide.dateBadge}
                  </span>
                  <p className="text-xs font-bold text-[#1b1c1a] truncate leading-tight mt-0.5">
                    {slide.title}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

      </div>
    </section>
  );
}
