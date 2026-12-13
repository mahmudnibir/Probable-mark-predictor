'use client';

import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '@/hooks/usePWAInstall';

type PWAInstallButtonProps = {
  lang?: 'en' | 'bn';
};

export default function PWAInstallButton({ lang = 'en' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-1.5 min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-xl border border-emerald-700/20 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
      >
        <Download className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
        <span>{lang === 'bn' ? 'ইনস্টল' : 'Install'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-700 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
        >
          <Download className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
          <span>{lang === 'bn' ? 'ইনস্টল' : 'Install'}</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/50 p-4"
          >
            <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl">
              <div className="flex items-start justify-between gap-2">
                <h3
                  id="ios-install-title"
                  className="font-display text-base font-semibold text-zinc-900"
                >
                  {lang === 'bn'
                    ? 'হোম স্ক্রিনে ইনস্টল করুন'
                    : 'Install on iPhone / iPad'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close"
                  className="p-1 text-zinc-400 hover:text-zinc-700 rounded cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden={true} />
                </button>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-zinc-600">
                {lang === 'bn' ? (
                  <>
                    ১. সাফারি টুলবারের <strong>Share</strong> বাটনে ট্যাপ করুন।
                    <br />
                    ২. নিচে স্ক্রল করে <strong>Add to Home Screen</strong> নির্বাচন করুন।
                  </>
                ) : (
                  <>
                    1. Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                    <br />
                    2. Scroll down and tap <strong>Add to Home Screen</strong>.
                  </>
                )}
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full min-h-[42px] rounded-xl bg-zinc-100 hover:bg-zinc-200 text-sm font-medium text-zinc-800 transition-colors cursor-pointer"
              >
                {lang === 'bn' ? 'বন্ধ করুন' : 'Close'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
