'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { usePortalAuth } from '@/context/PortalAuthContext';
import { toLocalWhatsapp } from '@/lib/portal/phone';

export default function PortalLoginPage() {
  const router = useRouter();
  const { user, isLoadingAuth, login } = usePortalAuth();

  const [whatsapp, setWhatsapp] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // If already logged in, redirect straight to portal dashboard
  React.useEffect(() => {
    if (!isLoadingAuth && user) {
      router.replace('/portal');
    }
  }, [isLoadingAuth, user, router]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setIsLoading(true);

    try {
      const cleanWa = toLocalWhatsapp(whatsapp);
      const cleanPin = pin.replace(/\D/g, '');

      if (!cleanWa || cleanPin.length !== 6) {
        setErrorMessage('Nomor WhatsApp dan PIN 6 digit wajib diisi.');
        setIsLoading(false);
        return;
      }

      const res = await login(cleanWa, cleanPin);

      if (!res.success) {
        setErrorMessage(res.message || 'Gagal masuk. Periksa nomor dan PIN.');
        setIsLoading(false);
        return;
      }

      router.replace('/portal');
    } catch {
      setErrorMessage('Terjadi kesalahan jaringan. Coba lagi sebentar.');
      setIsLoading(false);
    }
  };

  const promptResetPin = () => {
    const cleanWa = toLocalWhatsapp(whatsapp);
    const message = cleanWa
      ? `Syalom Sekretariat Baitani, saya ingin melakukan verifikasi pembaruan PIN akses untuk nomor terdaftar ${cleanWa}.`
      : `Syalom Sekretariat Baitani, mohon panduan untuk ganti PIN mandiri Portal Jemaat.`;
    window.open(`https://wa.me/6281295859490?text=${encodeURIComponent(message)}`, '_blank');
  };

  return (
    <div className="relative min-h-screen bg-[#fff8f3] text-[#1f1b16] font-body-md flex flex-col justify-center items-center py-12 px-4 overflow-hidden">
      {/* Sacred Aura Ambient Background Gradients */}
      <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[720px] h-[720px] bg-gradient-to-b from-[#eec067]/20 via-[#f0e7de]/40 to-transparent rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute -bottom-24 left-1/4 w-[480px] h-[480px] bg-[#ffdea5]/20 rounded-full blur-2xl pointer-events-none -z-10" />

      {/* Decorative Liturgical Watermark Motif (Sacred Cross & Radiance) */}
      <div className="absolute top-12 left-1/2 -translate-x-1/2 opacity-5 pointer-events-none -z-10">
        <svg className="text-[#785600]" fill="none" height="420" viewBox="0 0 200 200" width="420">
          <circle cx="100" cy="100" r="92" stroke="currentColor" strokeDasharray="4 4" strokeWidth="1.5" />
          <circle cx="100" cy="100" r="76" stroke="currentColor" strokeWidth="1" />
          <path d="M100 20V180M40 80H160" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
          <circle cx="100" cy="80" r="16" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </div>

      {/* Skip to main content - accessible */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:top-4 focus:left-4 focus:px-4 focus:py-2 focus:bg-[#785600] focus:text-white focus:rounded-lg focus:font-semibold focus:shadow-lg"
      >
        Lewati ke Konten Utama
      </a>

      {/* Back to Home Link */}
      <div className="w-full max-w-md mx-auto mb-4 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#665d52] hover:text-[#785600] transition-colors px-3 py-2.5 rounded-lg"
        >
          <span className="material-symbols-outlined text-[16px]">arrow_back</span>
          <span>Kembali ke Beranda Utama</span>
        </Link>
        <span className="text-[12px] font-mono text-[#807666]">GBI Baitani Sukabumi</span>
      </div>

      {/* Central Authentication Card Container */}
      <div className="w-full max-w-md mx-auto">
        <div className="bg-white rounded-2xl shadow-xl shadow-[#1f1b16]/5 p-6 sm:p-8 relative border border-[#eae1d9] transition-all">
          {/* Top Arch Rim Accent */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-1 bg-gradient-to-r from-transparent via-[#eec067] to-transparent rounded-full" />

          {/* Header & Church Emblem */}
          <div className="flex flex-col items-center text-center">
            <div className="relative mb-3 group">
              <div className="absolute -inset-1.5 rounded-full bg-gradient-to-tr from-[#ffdea5] to-[#fdce73] opacity-40 blur-sm group-hover:opacity-70 transition duration-500" />
              <div className="relative w-20 h-20 rounded-full p-1 bg-[#fbf2ea] shadow-sm flex items-center justify-center overflow-hidden border border-[#d2c5b2]">
                <Image
                  src="/images/logo/logo-baitani.jpeg"
                  alt="Logo GBI Baitani Sukabumi"
                  width={72}
                  height={72}
                  className="w-full h-full object-cover rounded-full"
                  priority
                />
              </div>
            </div>

            {/* Overline Tagline */}
            <p className="font-label-sm text-xs text-[#785600] tracking-widest uppercase mb-1 font-bold">
              Gereja Baptis Indonesia Baitani
            </p>

            {/* Main Title */}
            <h1 className="font-headline-md text-2xl text-[#1f1b16] tracking-tight mb-2 font-bold">
              Portal Penggembalaan &amp; Warga Jemaat
            </h1>

            {/* Subtitle Context */}
            <p className="font-body-sm text-xs text-[#4e4637] leading-relaxed max-w-sm mb-6">
              Ruang persekutuan digital, presensi 11 kelas kategorial, warta jemaat, dan penggembalaan Baitani Sukabumi.
            </p>
          </div>

          {/* Error Message Toast */}
          {errorMessage && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <span className="material-symbols-outlined text-rose-600 text-[18px]">error</span>
              <span>{errorMessage}</span>
            </div>
          )}

          <form method="post" className="space-y-4" onSubmit={handleLoginSubmit} id="main-content">
            {/* Field 1: WhatsApp Number */}
            <div className="space-y-1.5 text-left">
              <label className="block font-label-md text-xs font-semibold text-[#1f1b16]" htmlFor="waPhoneInput">
                Nomor WhatsApp Terdaftar
              </label>
              <div className="relative flex items-center">
                <div className="absolute left-2.5 flex items-center gap-1 px-2 py-1 bg-[#f6ece4] rounded-lg text-[#4e4637] font-label-md text-xs select-none pointer-events-none">
                  <span className="material-symbols-outlined text-[15px] text-[#785600]">phone</span>
                  <span>+62</span>
                </div>
                <input
                  id="waPhoneInput"
                  name="wa_phone"
                  type="tel"
                  required
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="812xxxx"
                  className="w-full pl-20 pr-4 py-3 bg-[#fbf2ea] rounded-xl font-body-md text-sm text-[#1f1b16] placeholder:text-[#807666] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#785600]/30 border border-transparent focus:border-[#d2c5b2] transition-all min-h-[44px]"
                />
              </div>
              <p className="font-body-sm text-[12px] text-[#665d52] flex items-center gap-1 pt-0.5">
                <span className="material-symbols-outlined text-[14px] text-[#807666]">info</span>
                <span>Masukkan nomor WhatsApp yang tercatat pada sensus jemaat 2026.</span>
              </p>
            </div>

            {/* Field 2: PIN Akses (6 Digit) */}
            <div className="space-y-1.5 text-left pt-1">
              <div className="flex items-center justify-between">
                <label className="block font-label-md text-xs font-semibold text-[#1f1b16]" htmlFor="pinInput">
                  PIN Akses (6 Digit)
                </label>
                <span className="font-label-sm text-[12px] text-[#665d52] font-mono">DDMMYY</span>
              </div>
              <div className="relative flex items-center">
                <div className="absolute left-3 text-[#807666] pointer-events-none flex items-center">
                  <span className="material-symbols-outlined text-[18px]">key</span>
                </div>
                <input
                  id="pinInput"
                  name="pin_access"
                  type={showPin ? 'text' : 'password'}
                  inputMode="numeric"
                  maxLength={6}
                  pattern="[0-9]{6}"
                  required
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="••••••"
                  className="w-full pl-10 pr-16 py-3 bg-[#fbf2ea] rounded-xl font-body-md text-sm text-[#1f1b16] tracking-widest placeholder:text-[#807666] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#785600]/30 border border-transparent focus:border-[#d2c5b2] transition-all min-h-[44px]"
                />
                <button
                  type="button"
                  id="togglePinBtn"
                  onClick={() => setShowPin(!showPin)}
                  aria-label="Tampilkan atau sembunyikan PIN"
                  className="absolute right-1 p-3 text-[#807666] hover:text-[#1f1b16] hover:bg-[#f6ece4] transition-colors rounded-lg focus:outline-none focus:ring-2 focus:ring-[#785600]/30 min-w-[44px] min-h-[44px] flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {showPin ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>

            </div>

            {/* Utility Row - wrap to prevent overlap */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-1 text-xs text-left">
              <label className="flex items-center gap-2 cursor-pointer select-none min-h-[44px]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-5 h-5 rounded text-[#785600] focus:ring-[#785600]/20 accent-[#785600] cursor-pointer"
                />
                <span className="text-[#665d52]">Ingat Perangkat Ini</span>
              </label>
              <button
                type="button"
                onClick={promptResetPin}
                className="text-[#785600] hover:underline font-semibold py-2.5 px-3 rounded-lg min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                Ganti PIN Mandiri
              </button>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 bg-[#785600] hover:bg-[#5a4000] text-white font-label-md text-xs font-bold rounded-xl shadow-md shadow-[#785600]/20 flex items-center justify-center gap-2 transition-all transform active:scale-[0.99] group mt-3 disabled:opacity-60 cursor-pointer min-h-[44px]"
            >
              {isLoading ? (
                <>
                  <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
                  <span>Memverifikasi Sensus...</span>
                </>
              ) : (
                <>
                  <span>Masuk ke Portal Baitani</span>
                  <span className="material-symbols-outlined text-[18px] group-hover:translate-x-1 transition-transform">
                    arrow_forward
                  </span>
                </>
              )}
            </button>
          </form>

        </div>

        {/* Pastoral Support Link Footer */}
        <div className="mt-6 flex flex-col items-center text-center space-y-3">
          <div className="flex flex-col items-center gap-1.5">
            <p className="font-body-sm text-xs text-[#665d52]">
              Belum terdaftar atau nomor sensus jemaat berganti?
            </p>
            <a
              href="https://wa.me/6281295859490?text=Syalom%20Sekretariat%20GBI%20Baitani,%20saya%20butuh%20bantuan%20akses%20Portal%20Penggembalaan."
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#785600] hover:underline py-2.5 px-3 rounded-lg min-h-[44px]"
            >
              <span className="material-symbols-outlined text-[16px]">chat</span>
              <span>Hubungi Sekretariat Gereja (0812-9585-9490)</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}