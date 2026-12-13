'use client';

import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';

type OfflineIndicatorProps = {
  lang?: 'en' | 'bn';
};

export default function OfflineIndicator({ lang = 'en' }: OfflineIndicatorProps) {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 right-4 sm:right-auto z-50 inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-900 shadow-lg"
    >
      <WifiOff className="w-4 h-4 text-amber-700 shrink-0" aria-hidden={true} />
      <span>
        {lang === 'bn'
          ? 'অফলাইন মোড — সংরক্ষিত ডেটা দিয়ে কাজ করছে'
          : 'Offline mode — using saved local data'}
      </span>
    </div>
  );
}
