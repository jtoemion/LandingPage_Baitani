'use client';

import React, { useState } from 'react';

interface ClaimData {
  scope_key: string;
  scope_label: string;
  owner_id: string;
  owner_nama: string;
  owner_role: string;
  owner_whatsapp: string;
  claimed_at: string | number;
  expires_at: string | number;
}

interface WriteClaimModalProps {
  claim: ClaimData | null;
  isTakenOver: boolean;
  takenOverBy?: string | null;
  onContact: () => void;
  onTakeover: () => void;
  onClose: () => void;
}

function parseTimestamp(ts: string | number | undefined): Date | null {
  if (ts === undefined || ts === null) return null;
  const num = typeof ts === 'string' ? Number(ts) : ts;
  if (isNaN(num)) return null;
  // If it looks like milliseconds (13 digits) use as-is, else if seconds (10 digits) multiply
  const ms = num > 1e12 ? num : num * 1000;
  const d = new Date(ms);
  return isNaN(d.getTime()) ? null : d;
}

function formatTime(timestamp: string | number | undefined): string {
  const d = parseTimestamp(timestamp);
  if (!d) return '—';
  return d.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function formatPhoneForWhatsApp(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.startsWith('62')) return cleaned;
  if (cleaned.startsWith('0')) return '62' + cleaned.slice(1);
  return '62' + cleaned;
}

export function WriteClaimModal({
  claim,
  isTakenOver,
  takenOverBy,
  onContact,
  onTakeover,
  onClose,
}: WriteClaimModalProps) {
  const [takeoverLoading, setTakeoverLoading] = useState(false);

  if (!claim && !isTakenOver) return null;

  const isClaimActive = claim && !isTakenOver;

  const handleTakeover = async () => {
    setTakeoverLoading(true);
    try {
      await onTakeover();
    } finally {
      setTakeoverLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby={isClaimActive ? 'claim-title' : 'takenover-title'}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-[#eae1d9] overflow-hidden animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-[#785600] to-[#a0781a] px-6 py-4">
          <h2
            id={isClaimActive ? 'claim-title' : 'takenover-title'}
            className="text-white font-heading text-lg font-semibold"
          >
            {isTakenOver
              ? `Diambil alih oleh ${takenOverBy || 'pengguna lain'}`
              : `${claim?.owner_nama} sedang menulis ${claim?.scope_label}`}
          </h2>
        </div>

        <div className="p-6 space-y-4">
          {isClaimActive && claim && (
            <>
              <div className="bg-[#faf8f5] rounded-xl p-4 border border-[#eae1d9]">
                <p className="font-body text-[#3d352b] text-sm">
                  <span className="font-semibold">Area:</span> {claim.scope_label}
                </p>
                <p className="font-body text-[#3d352b] text-sm mt-1">
                  <span className="font-semibold">Diklaim sejak:</span>{' '}
                  {formatTime(claim.claimed_at)}
                </p>
                <p className="font-body text-[#3d352b] text-sm mt-1">
                  <span className="font-semibold">Berlaku hingga:</span>{' '}
                  {formatTime(claim.expires_at)}
                </p>
                <p className="font-body text-[#3d352b] text-sm mt-1">
                  <span className="font-semibold">Peran:</span> {claim.owner_role}
                </p>
              </div>

              <div className="space-y-3">
                {claim.owner_whatsapp && (
                  <button
                    type="button"
                    onClick={onContact}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#25d366] text-white font-label font-semibold hover:bg-[#1ebd5a] transition-colors focus:outline-none focus:ring-2 focus:ring-[#25d366] focus:ring-offset-2"
                  >
                    <svg
                      className="w-5 h-5"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.372-.025-.52-.075-.149-.669-1.612-.916-2.207-.247-.579-.487-.5-.669-.51-.173-.008-.372-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.572-.085 1.758-.719 2.006-1.413.247-.695.247-1.29.173-1.414z" />
                      <path
                        fillRule="evenodd"
                        d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 5.514 4.477 9.987 9.998 9.992l-.001-.006.003-.002.008-.003.003-.001.002-.002.006-.004.014-.008.027-.017.047-.033.068-.052.086-.068.1-.078.114-.088.133-.099.144-.105.155-.107.045-.027.063-.042.045-.029.033-.023.02-.014.02-.017.007-.006.008-.007.004-.003.003-.003-.003-.002-.012-.01-.02-.01-.007-.003-.255-.1-.546-.215-.838-.334-.737-.293-1.595-.598l-.065-.023-.034-.012-.058-.024-.056-.022-.065-.027-.042-.016-.004-.002-.004-.002-.005-.002-.008-.003-.009-.003-.026-.01-.032-.01-.05-.013-.056-.013-.076-.016-.064-.012-.086-.016-.05-.009-.058-.01-.05-.008-.08-.014-.074-.011-.114-.016-.096-.012-.13-.016-.092-.01-.052-.003-.07-.006-.1-.007-.06-.003-.14-.008-.104-.004-.09-.002-.047 0-.042 0-.032.002-.038.002-.047-.002-.05-.004-.104-.008-.09-.005-.076-.004-.09-.004-.146-.008-.07-.002-.176-.007-.168-.005-.176-.004-.09-.002-.178-.005-.104-.002-.09-.002z"
                        clipRule="evenodd"
                      />
                    </svg>
                    Hubungi via WhatsApp
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleTakeover}
                  disabled={takeoverLoading}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#785600] text-white font-label font-semibold hover:bg-[#5a4000] transition-colors focus:outline-none focus:ring-2 focus:ring-[#785600] focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <svg
                    className="w-5 h-5"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                    <polyline points="17 21 17 13 7 13 7 3" />
                    <polyline points="7 3 7 8 15 8" />
                  </svg>
                  {takeoverLoading ? 'Mengambil alih...' : 'Ambil Alih'}
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  disabled={takeoverLoading}
                  className="w-full px-4 py-3 rounded-xl border border-[#c9b896] text-[#5d5242] font-label font-medium hover:bg-[#f5f0e8] transition-colors focus:outline-none focus:ring-2 focus:ring-[#785600] focus:ring-offset-2 disabled:opacity-50"
                >
                  Tutup / Baca Saja
                </button>
              </div>
            </>
          )}

          {isTakenOver && (
            <div className="text-center py-4">
              <svg
                className="w-12 h-12 mx-auto text-[#785600]"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
              </svg>
              <p className="mt-3 font-body text-[#3d352b]">
                Area ini telah <span className="font-semibold">diambil alih</span> oleh{' '}
                <span className="font-semibold text-[#785600]">{takenOverBy || 'pengguna lain'}</span>.
              </p>
              <p className="mt-1 font-body-sm text-[#665d52]">
                Anda dapat menunggu atau mencoba mengambil alih kembali nanti.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-4 px-4 py-2 rounded-xl bg-[#785600] text-white font-label font-semibold hover:bg-[#5a4000] transition-colors focus:outline-none focus:ring-2 focus:ring-[#785600] focus:ring-offset-2"
              >
                Tutup
              </button>
            </div>
          )}
        </div>
      </div>

      <style jsx>{`
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: scale(0.95) translateY(10px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
        .animate-fade-in {
          animation: fade-in 0.2s ease-out;
        }
      `}</style>
    </div>
  );
}