'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import InstagramIcon from '@/components/common/InstagramIcon';
import { useSiteContent } from '@/lib/site-content/context';

export default function PastorProfile() {
  const content = useSiteContent();
  const t = (key: string) => content.get<string>(key);
  return (
    <section id="pastor" className="py-24 bg-black text-white border-b border-zinc-800 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          
          {/* Left Column: Dignified Portrait (~40% width / 5 cols) */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="relative w-full max-w-md aspect-[3/4] sm:aspect-[4/5] rounded-2xl overflow-hidden border border-zinc-800 shadow-2xl bg-zinc-900 group">
              <Image
                src={t('pastor.image')}
                alt={t('pastor.imageAlt')}
                fill
                sizes="(max-width: 768px) 100vw, 500px"
                className="object-cover object-top grayscale-[10%] group-hover:grayscale-0 transition-all duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/25 to-transparent pointer-events-none" />
              
              <div className="absolute bottom-6 left-6 right-6">
                <span className="text-xs font-black tracking-widest uppercase text-[#d4af37] block mb-1">
                  {t('pastor.imageBadge')}
                </span>
                <h3 className="text-xl font-bold text-white tracking-wide">
                  {t('pastor.imageName')}
                </h3>
              </div>
            </div>
          </div>

          {/* Right Column: Bio Narrative & Calling (~60% width / 7 cols) */}
          <div className="lg:col-span-7 flex flex-col justify-center">
            <span className="text-xs font-black tracking-widest uppercase text-zinc-400 block mb-2 font-mono">
              {t('pastor.eyebrow')}
            </span>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-white uppercase mb-6 leading-tight">
              {t('pastor.name')}
            </h2>

            <div className="space-y-4 text-zinc-300 text-sm sm:text-base leading-relaxed font-light mb-8">
              <p>
                {t('pastor.bio1')}
              </p>
              <p>
                {t('pastor.bio2')}
              </p>
            </div>

            {/* Read More & Social Media Row */}
            <div className="flex flex-wrap items-center gap-6 pt-6 border-t border-zinc-800">
              <Link
                href={t('pastor.ctaHref')}
                className="btn-magnetic inline-flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-white hover:text-[#d4af37] transition-colors py-2"
              >
                <span>{t('pastor.ctaText')}</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>

              <div className="flex items-center gap-4 text-xs font-semibold tracking-wider text-zinc-400">
                <span className="text-zinc-600">|</span>
                <a
                  href={t('pastor.instagramUrl')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors flex items-center gap-1.5"
                  aria-label={t('pastor.instagramAria')}
                >
                  <InstagramIcon className="w-4 h-4 text-pink-500" />
                  <span>{t('pastor.instagramHandle')}</span>
                </a>
              </div>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
}
