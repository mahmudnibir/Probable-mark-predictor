'use client';

import React from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  MinusCircle,
  Scale,
  TrendingUp,
} from 'lucide-react';
import { ExamSettings } from '@/lib/calculator';

type HowItWorksSectionProps = {
  settings: ExamSettings;
};

type TierModelRow = {
  key: string;
  title: string;
  remainingChoices: number;
  formulaText: string;
  expectedPerQuestion: number;
  applicable: boolean;
};

function formatSigned(value: number, decimals = 3): string {
  const fixed = Math.abs(value) < 1e-9 ? (0).toFixed(decimals) : value.toFixed(decimals);
  if (value > 1e-9) return `+${fixed}`;
  if (value < -1e-9) return `-${Math.abs(value).toFixed(decimals)}`;
  return fixed;
}

export default function HowItWorksSection({ settings }: HowItWorksSectionProps) {
  const m = Number.isFinite(settings.marksPerQuestion) ? settings.marksPerQuestion : 0;
  const w = Number.isFinite(settings.negativeMark) ? settings.negativeMark : 0;
  const o =
    Number.isFinite(settings.optionsPerQuestion) && settings.optionsPerQuestion > 0
      ? settings.optionsPerQuestion
      : 4;

  const tiers: TierModelRow[] = [
    {
      key: 'certain',
      title: 'Certain answers',
      remainingChoices: 1,
      formulaText: `${m} (100% certain)`,
      expectedPerQuestion: m,
      applicable: true,
    },
    {
      key: 'eliminatedTwo',
      title: 'Eliminated two options',
      remainingChoices: o - 2,
      formulaText:
        o - 2 > 0 ? `(${m} − ${Math.max(0, o - 3)} × ${w}) ÷ ${o - 2}` : 'N/A',
      expectedPerQuestion:
        o - 2 > 0 ? (m - (o - 3) * w) / (o - 2) : 0,
      applicable: o - 2 > 0,
    },
    {
      key: 'eliminatedOne',
      title: 'Eliminated one option',
      remainingChoices: o - 1,
      formulaText:
        o - 1 > 0 ? `(${m} − ${Math.max(0, o - 2)} × ${w}) ÷ ${o - 1}` : 'N/A',
      expectedPerQuestion:
        o - 1 > 0 ? (m - (o - 2) * w) / (o - 1) : 0,
      applicable: o - 1 > 0,
    },
    {
      key: 'blindGuess',
      title: 'Blind guesses',
      remainingChoices: o,
      formulaText: `(${m} − ${Math.max(0, o - 1)} × ${w}) ÷ ${o}`,
      expectedPerQuestion: (m - (o - 1) * w) / o,
      applicable: true,
    },
  ];

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="mt-10 bg-white border border-zinc-200/80 rounded-2xl p-6 sm:p-8"
    >
      {/* Header */}
      <div className="border-b border-zinc-200/80 pb-5 flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-emerald-700 text-xs font-medium mb-1">
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden={true} />
            <span>Probability Guide</span>
          </div>
          <h2
            id="how-it-works-heading"
            className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-zinc-900"
          >
            How the mark predictor works
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 max-w-2xl">
            Instead of counting every uncertain answer as wrong, this tool calculates the mathematical expected value of each question based on how many wrong options you eliminated.
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-zinc-500">
          Live parameters: M = {m} · W = {w} · O = {o}
        </div>
      </div>

      {/* 3-Step Workflow */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6 pb-6 border-b border-zinc-200/80">
        <div>
          <p className="text-xs font-mono font-medium text-emerald-700">01. Configure rules</p>
          <h3 className="mt-1 text-sm font-semibold text-zinc-900">
            Select a university preset or custom marking
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">
            Pick your target admission test to load its marking scheme automatically, or customize total questions, marks per question, negative penalty, and options.
          </p>
        </div>

        <div>
          <p className="text-xs font-mono font-medium text-emerald-700">02. Group by confidence</p>
          <h3 className="mt-1 text-sm font-semibold text-zinc-900">
            Count questions per elimination tier
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">
            Sort the questions you attempted into four buckets: 100% certain, narrowed down by eliminating 2 options, narrowed down by 1 option, or pure blind guesses.
          </p>
        </div>

        <div>
          <p className="text-xs font-mono font-medium text-emerald-700">03. Compare with skipping</p>
          <h3 className="mt-1 text-sm font-semibold text-zinc-900">
            Spot when guessing beats skipping
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">
            Leaving a question blank always scores <span className="font-mono tabular-nums">0.00</span>. Whenever a tier&apos;s expected value is positive, answering helps your average; if negative, skipping protects marks.
          </p>
        </div>
      </div>

      {/* Live Formula & Interactive Expectation Breakdown */}
      <div className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-display text-base font-semibold text-zinc-900">
              Expected value formula for your current setup
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500">
              Assuming one correct option and equally likely guesses among <span className="font-mono">R</span> remaining options.
            </p>
          </div>
          <div className="rounded-xl bg-zinc-50 border border-zinc-200/80 px-3.5 py-2 font-mono text-xs sm:text-sm text-zinc-800 tabular-nums">
            E = (M − (R − 1) × W) ÷ R
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-zinc-200/80 text-zinc-500">
                <th className="py-2.5 pr-4 font-medium">Confidence tier</th>
                <th className="py-2.5 px-4 font-medium text-right">Remaining (R)</th>
                <th className="py-2.5 px-4 font-medium text-right">Hit chance</th>
                <th className="py-2.5 px-4 font-medium">Current calculation</th>
                <th className="py-2.5 px-4 font-medium text-right">Expected / Q</th>
                <th className="py-2.5 pl-4 font-medium text-right">Strategic signal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {tiers.map((tier) => {
                const isPositive = tier.applicable && tier.expectedPerQuestion > 1e-9;
                const isNegative = tier.applicable && tier.expectedPerQuestion < -1e-9;
                const hitPercent = tier.applicable
                  ? ((1 / tier.remainingChoices) * 100).toFixed(1)
                  : '—';

                return (
                  <tr key={tier.key} className="text-zinc-800">
                    <td className="py-3 pr-4 font-medium text-zinc-900 whitespace-nowrap">
                      {tier.title}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-600">
                      {tier.applicable ? tier.remainingChoices : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-600">
                      {tier.applicable ? `${hitPercent}%` : '—'}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-zinc-600 whitespace-nowrap">
                      {tier.formulaText}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums font-semibold ${
                        !tier.applicable
                          ? 'text-zinc-400'
                          : isPositive
                          ? 'text-emerald-800'
                          : isNegative
                          ? 'text-amber-700'
                          : 'text-zinc-700'
                      }`}
                    >
                      {tier.applicable ? formatSigned(tier.expectedPerQuestion, 3) : '—'}
                    </td>
                    <td className="py-3 pl-4 text-right whitespace-nowrap">
                      {!tier.applicable ? (
                        <span className="inline-flex items-center gap-1.5 text-xs text-zinc-500">
                          <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
                          <span>Not applicable</span>
                        </span>
                      ) : tier.remainingChoices === 1 ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
                          <span>Guaranteed gain</span>
                        </span>
                      ) : isPositive ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                          <TrendingUp className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
                          <span>Net gain</span>
                        </span>
                      ) : isNegative ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
                          <span>Net loss · Skip</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600">
                          <Scale className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
                          <span>Break-even (0.00)</span>
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Concise Rule-of-Thumb & Bengali Summary */}
        <div className="mt-5 pt-4 border-t border-zinc-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs leading-relaxed text-zinc-600">
          <div className="flex items-start gap-2">
            <MinusCircle className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" aria-hidden={true} />
            <span>
              Skipped questions always contribute <span className="font-mono tabular-nums font-medium text-zinc-800">0.00</span> marks with zero variance.
            </span>
          </div>
          <p className="text-zinc-500" lang="bn">
            অপশন বাদ দিতে পারলে সঠিক হওয়ার সম্ভাবনা বাড়ে; সম্ভাব্য নম্বর ঋণাত্মক হলে উত্তর না দেওয়াই নিরাপদ।
          </p>
        </div>
      </div>
    </section>
  );
}
