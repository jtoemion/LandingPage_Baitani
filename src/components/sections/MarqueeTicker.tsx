'use client';

import React from 'react';
import { useSiteContent } from '@/lib/site-content/context';

interface MarqueeTickerProps {
  campaignTheme?: string;
}

export default function MarqueeTicker({
  campaignTheme,
}: MarqueeTickerProps) {
  const content = useSiteContent();
  const theme = campaignTheme ?? content.get<string>('marquee.theme');
  // Repeat the theme string to seamlessly loop
  const repeatedText = Array(12).fill(theme);
  return (
    <aside
      className="bg-[#efeeeb] border-y border-[#e8e2d5] text-[#1b1c1a] py-3.5 overflow-hidden select-none relative z-20"
      aria-label={content.get<string>('marquee.ariaLabel')}
    >
      <span className="sr-only">{theme}</span>
      <div className="overflow-hidden flex items-center" aria-hidden="true">
        <div className="animate-marquee-gms flex items-center gap-6 text-xs sm:text-sm font-bold tracking-[0.22em] uppercase text-[#625e54]">
          {repeatedText.map((text, idx) => (
            <span key={`theme-item-${idx}`} className="flex items-center gap-6 flex-shrink-0">
              <span className="hover:text-[#1b1c1a] transition-colors">
                {text}
              </span>
              <span className="text-[#785600] font-normal">✦</span>
            </span>
          ))}
        </div>
      </div>
    </aside>
  );
}
