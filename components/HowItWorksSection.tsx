'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  Calculator,
  CheckCircle2,
  Scale,
  TrendingUp,
} from 'lucide-react';
import OfflineIndicator from '@/components/OfflineIndicator';
import PWAInstallButton from '@/components/PWAInstallButton';
import SiteFooter from '@/components/SiteFooter';
import { TRANSLATIONS, useLanguage } from '@/lib/i18n';
import { ADMISSION_PRESETS_2026_2027 } from '@/lib/presets';

type ExampleScheme = {
  id: string;
  label: string;
  labelBn: string;
  marksPerQ: number;
  negativeMark: number;
  options: number;
};

const EXAMPLE_SCHEMES: ExampleScheme[] = [
  {
    id: 'standard-quarter',
    label: '1 mark · -0.25 (Medical / DU / GST)',
    labelBn: '১ নম্বর · -০.২৫ (মেডিকেল / ঢাবি / GST)',
    marksPerQ: 1,
    negativeMark: 0.25,
    options: 4,
  },
  {
    id: 'bup-half',
    label: '1 mark · -0.50 (BUP)',
    labelBn: '১ নম্বর · -০.৫০ (BUP)',
    marksPerQ: 1,
    negativeMark: 0.5,
    options: 4,
  },
  {
    id: 'ju-80',
    label: '1.125 marks · -0.20 (JU Unit A)',
    labelBn: '১.১২৫ নম্বর · -০.২০ (জাবি A ইউনিট)',
    marksPerQ: 1.125,
    negativeMark: 0.2,
    options: 4,
  },
  {
    id: 'no-neg',
    label: '1 mark · 0 negative (NU / KUET)',
    labelBn: '১ নম্বর · ০ নেগেটিভ (জাতীয় / কুয়েট)',
    marksPerQ: 1,
    negativeMark: 0,
    options: 4,
  },
];

function formatSigned(value: number): string {
  if (Math.abs(value) < 1e-9) return '0.000';
  return value > 0 ? `+${value.toFixed(3)}` : `-${Math.abs(value).toFixed(3)}`;
}

export default function HowItWorksSection() {
  const [lang, setLang] = useLanguage();
  const [selectedSchemeId, setSelectedSchemeId] = useState<string>('standard-quarter');
  const t = TRANSLATIONS[lang];

  const scheme =
    EXAMPLE_SCHEMES.find((s) => s.id === selectedSchemeId) ?? EXAMPLE_SCHEMES[0];

  const m = scheme.marksPerQ;
  const w = scheme.negativeMark;
  const o = scheme.options;

  const tiers = [
    {
      key: 'certain',
      title: t.certainTitle,
      remainingChoices: 1,
      expectedPerQ: m,
    },
    {
      key: 'elim2',
      title: t.elimTwoTitle,
      remainingChoices: o - 2,
      expectedPerQ: (m - (o - 3) * w) / (o - 2),
    },
    {
      key: 'elim1',
      title: t.elimOneTitle,
      remainingChoices: o - 1,
      expectedPerQ: (m - (o - 2) * w) / (o - 1),
    },
    {
      key: 'blind',
      title: t.blindTitle,
      remainingChoices: o,
      expectedPerQ: (m - (o - 1) * w) / o,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 text-zinc-900 overflow-x-clip">
      {/* Three-Zone Header */}
      <header className="bg-white border-b border-zinc-200/80">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-8">
          <Link href="/" className="flex items-center gap-2 min-w-0 shrink">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-700 text-white shrink-0">
              <Calculator className="w-4 h-4" aria-hidden={true} />
            </span>
            <span className="font-display text-sm sm:text-lg font-semibold tracking-tight text-zinc-900 truncate">
              {t.brand}
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-600"
          >
            <Link
              href="/"
              className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navCalculator}
            </Link>
            <Link href="/how-it-works" className="text-zinc-900 whitespace-nowrap shrink-0">
              {t.navHowItWorks}
            </Link>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'bn' : 'en')}
              aria-label="Switch language"
              className="inline-flex items-center justify-center min-h-[38px] px-2.5 py-1.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-100 text-xs font-medium text-zinc-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {lang === 'en' ? 'বাং' : 'EN'}
            </button>
            <PWAInstallButton lang={lang} />
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3 sm:px-4 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
              <span className="sm:hidden">{t.navCalculator}</span>
              <span className="hidden sm:inline">{t.backToCalculator}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-12 space-y-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900">
            {t.howTitle}
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-zinc-600">
            {t.howSubtitle}
          </p>
        </div>

        {/* 3 Concise Steps */}
        <section className="bg-white border border-zinc-200/80 rounded-2xl p-5 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
          <div>
            <p className="text-xs font-mono font-medium text-emerald-700">{t.step1Tag}</p>
            <h2 className="mt-1 text-sm font-semibold text-zinc-900">{t.step1Title}</h2>
            <p className="mt-1 text-xs sm:text-sm leading-relaxed text-zinc-600">
              {t.step1Desc}
            </p>
          </div>
          <div>
            <p className="text-xs font-mono font-medium text-emerald-700">{t.step2Tag}</p>
            <h2 className="mt-1 text-sm font-semibold text-zinc-900">{t.step2Title}</h2>
            <p className="mt-1 text-xs sm:text-sm leading-relaxed text-zinc-600">
              {t.step2Desc}
            </p>
          </div>
          <div>
            <p className="text-xs font-mono font-medium text-emerald-700">{t.step3Tag}</p>
            <h2 className="mt-1 text-sm font-semibold text-zinc-900">{t.step3Title}</h2>
            <p className="mt-1 text-xs sm:text-sm leading-relaxed text-zinc-600">
              {t.step3Desc}
            </p>
          </div>
        </section>

        {/* Formula & Interactive Example Table */}
        <section className="bg-white border border-zinc-200/80 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-200/80">
            <div>
              <h2 className="font-display text-base sm:text-lg font-semibold text-zinc-900">
                {t.formulaTitle}
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500">{t.formulaLegend}</p>
            </div>
            <div className="w-full sm:w-auto rounded-xl bg-zinc-50 border border-zinc-200/80 px-3.5 py-2 font-mono text-xs sm:text-sm text-zinc-800 tabular-nums text-center">
              E = (M − (R − 1) × W) ÷ R
            </div>
          </div>

          {/* Interactive Scheme Selector Tabs */}
          <div className="mt-4 grid grid-cols-1 sm:flex sm:flex-wrap gap-1.5 p-1 bg-zinc-100 rounded-xl w-full sm:w-fit">
            {EXAMPLE_SCHEMES.map((item) => {
              const active = item.id === scheme.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedSchemeId(item.id)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors text-left sm:text-center sm:whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {lang === 'bn' ? item.labelBn : item.label}
                </button>
              );
            })}
          </div>

          {/* Mobile Stacked List */}
          <div className="mt-4 sm:hidden divide-y divide-zinc-100 text-sm">
            {tiers.map((tier) => {
              const isPositive = tier.expectedPerQ > 1e-9;
              const isNegative = tier.expectedPerQ < -1e-9;
              const hitPct = ((1 / tier.remainingChoices) * 100).toFixed(1);
              return (
                <div key={tier.key} className="py-3 first:pt-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-medium text-zinc-900">{tier.title}</span>
                    <span
                      className={`font-mono tabular-nums font-semibold ${
                        isPositive
                          ? 'text-emerald-800'
                          : isNegative
                          ? 'text-amber-700'
                          : 'text-zinc-700'
                      }`}
                    >
                      {formatSigned(tier.expectedPerQ)} / Q
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs text-zinc-500">
                    <span className="font-mono tabular-nums">
                      R = {tier.remainingChoices} · {hitPct}%
                    </span>
                    {tier.remainingChoices === 1 ? (
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-800">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden={true} />
                        <span>{lang === 'bn' ? 'নিশ্চিত' : 'Certain'}</span>
                      </span>
                    ) : isPositive ? (
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-800">
                        <TrendingUp className="w-3.5 h-3.5" aria-hidden={true} />
                        <span>{lang === 'bn' ? 'লাভজনক' : 'Net gain'}</span>
                      </span>
                    ) : isNegative ? (
                      <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden={true} />
                        <span>{lang === 'bn' ? 'ক্ষতি · স্কিপ' : 'Net loss · Skip'}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-medium text-zinc-600">
                        <Scale className="w-3.5 h-3.5" aria-hidden={true} />
                        <span>{lang === 'bn' ? 'সমান-সমান' : 'Break-even'}</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="mt-4 hidden sm:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-zinc-200/80 text-zinc-500">
                  <th className="py-2 pr-4 font-medium">{t.categoryCol}</th>
                  <th className="py-2 px-4 font-medium text-right">{t.choicesCol} (R)</th>
                  <th className="py-2 px-4 font-medium text-right">
                    {lang === 'bn' ? 'সঠিক হওয়ার হার' : 'Hit odds'}
                  </th>
                  <th className="py-2 px-4 font-medium text-right">{t.expectedPerQCol}</th>
                  <th className="py-2 pl-4 font-medium text-right">
                    {lang === 'bn' ? 'সংকেত' : 'Signal'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {tiers.map((tier) => {
                  const isPositive = tier.expectedPerQ > 1e-9;
                  const isNegative = tier.expectedPerQ < -1e-9;
                  const hitPct = ((1 / tier.remainingChoices) * 100).toFixed(1);
                  return (
                    <tr key={tier.key} className="text-zinc-800">
                      <td className="py-2.5 pr-4 font-medium whitespace-nowrap">
                        {tier.title}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-zinc-600">
                        {tier.remainingChoices}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-zinc-600">
                        {hitPct}%
                      </td>
                      <td
                        className={`py-2.5 px-4 text-right font-mono tabular-nums font-semibold ${
                          isPositive
                            ? 'text-emerald-800'
                            : isNegative
                            ? 'text-amber-700'
                            : 'text-zinc-700'
                        }`}
                      >
                        {formatSigned(tier.expectedPerQ)}
                      </td>
                      <td className="py-2.5 pl-4 text-right whitespace-nowrap">
                        {tier.remainingChoices === 1 ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden={true} />
                            <span>{lang === 'bn' ? 'নিশ্চিত' : 'Certain'}</span>
                          </span>
                        ) : isPositive ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                            <TrendingUp className="w-3.5 h-3.5" aria-hidden={true} />
                            <span>{lang === 'bn' ? 'লাভজনক' : 'Net gain'}</span>
                          </span>
                        ) : isNegative ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
                            <AlertTriangle className="w-3.5 h-3.5" aria-hidden={true} />
                            <span>{lang === 'bn' ? 'ক্ষতি · স্কিপ' : 'Net loss · Skip'}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600">
                            <Scale className="w-3.5 h-3.5" aria-hidden={true} />
                            <span>{lang === 'bn' ? 'সমান-সমান' : 'Break-even'}</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Crawlable Supported Admission Presets Index */}
        <section className="bg-white border border-zinc-200/80 rounded-2xl p-5 sm:p-6">
          <div className="pb-3 border-b border-zinc-200/80 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-base sm:text-lg font-semibold text-zinc-900">
              {t.supportedPresetsTitle}
            </h2>
            <span className="text-xs text-zinc-500">
              {ADMISSION_PRESETS_2026_2027.country} ·{' '}
              {ADMISSION_PRESETS_2026_2027.universities.length}{' '}
              {lang === 'bn' ? 'টি সিস্টেম' : 'systems'}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-xs">
            {ADMISSION_PRESETS_2026_2027.universities.map((uni) => (
              <div
                key={uni.id}
                className="pb-2.5 border-b border-zinc-100 flex flex-col gap-0.5"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold text-zinc-900">
                    {uni.short_name} — {uni.name}
                  </span>
                  <span className="text-zinc-500 shrink-0">
                    {uni.admission_system}
                  </span>
                </div>
                <p className="text-zinc-500 font-mono tabular-nums">
                  {uni.units
                    .map(
                      (u) =>
                        `${u.unit}: ${u.exam_type}${
                          u.total_marks !== null ? ` (${u.total_marks})` : ''
                        }${
                          u.negative_marking > 0
                            ? ` · -${u.negative_marking}`
                            : ' · 0 neg'
                        }`
                    )
                    .join(' | ')}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter lang={lang} />
      <OfflineIndicator lang={lang} />
    </div>
  );
}
