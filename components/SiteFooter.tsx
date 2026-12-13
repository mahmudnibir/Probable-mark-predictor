'use client';

import React from 'react';
import Link from 'next/link';
import { Language, TRANSLATIONS } from '@/lib/i18n';

function resolveClientGithubUrl(): string | null {
  const raw = process.env.NEXT_PUBLIC_GITHUB_URL?.trim();
  if (!raw || !/^https?:\/\/(www\.)?github\.com\/.+/i.test(raw)) {
    return null;
  }
  return raw;
}

type SiteFooterProps = {
  lang?: Language;
};

export default function SiteFooter({ lang = 'en' }: SiteFooterProps) {
  const githubUrl = resolveClientGithubUrl();
  const t = TRANSLATIONS[lang];

  return (
    <footer className="border-t border-zinc-200/80 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-zinc-500">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-medium text-zinc-700">{t.brand}</span>
          <span aria-hidden="true">·</span>
          <span>{t.footerTagline}</span>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <Link
            href="/how-it-works"
            className="hover:text-zinc-900 transition-colors whitespace-nowrap"
          >
            {t.navHowItWorks}
          </Link>

          {githubUrl && (
            <a
              href={githubUrl}
              target="_blank"
              rel="me noopener noreferrer"
              aria-label="GitHub profile"
              className="inline-flex items-center gap-2 min-h-[36px] px-3 py-1.5 rounded-lg bg-[#24292F] hover:bg-[#1b1f23] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <svg
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="currentColor"
                aria-hidden="true"
                className="shrink-0"
              >
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
              </svg>
              <span>GitHub</span>
            </a>
          )}
        </div>
      </div>
    </footer>
  );
}
