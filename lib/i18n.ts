'use client';

import { useEffect, useState } from 'react';

export type Language = 'en' | 'bn';

export const LANG_STORAGE_KEY = 'exam-predictor-lang-v1';

export function useLanguage(): [Language, (lang: Language) => void] {
  const [lang, setLangState] = useState<Language>('en');

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
        if (stored === 'bn' || stored === 'en') {
          setLangState(stored);
        }
      } catch {
        // Ignore storage errors
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const setLang = (next: Language) => {
    setLangState(next);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  return [lang, setLang];
}

export const TRANSLATIONS = {
  en: {
    brand: 'Exam Mark Predictor',
    navCalculator: 'Calculator',
    navHowItWorks: 'How it works',
    navGuideShort: 'Guide',
    reset: 'Reset',
    estimateHeading: 'Predict your expected score',
    estimateSubtitle:
      'Select a preset or custom rules, then count your answers by confidence.',
    targetHeading: 'Plan your target score',
    targetSubtitle:
      'Enter a target score to see how many questions to mark per confidence tier.',
    examSetup: 'Exam setup',
    presetsTag: '2026–2027 BD Presets',
    universityPreset: 'University preset',
    customSetup: 'Custom setup',
    searchPresetPlaceholder: 'Search DU, BUET, Medical, GST...',
    noMatchingUni: 'No matching university found',
    unitFaculty: 'Unit / faculty',
    selectUnit: 'Select unit',
    edited: 'Edited',
    totalQuestions: 'Total questions',
    marksPerQ: 'Marks / Q',
    negativeMark: 'Negative mark',
    optionsPerQ: 'Options / Q',
    includeGpa: 'Include SSC + HSC GPA merit',
    gpaRule: 'GPA rule',
    sscGpa: 'SSC GPA',
    hscGpa: 'HSC GPA',
    sscMult: 'SSC ×',
    hscMult: 'HSC ×',
    gpaMeritPreview: 'GPA merit',
    modeEstimate: 'Estimate score',
    modeTarget: 'Target score',
    maxScore: 'Max score',
    entryQuick: 'Quick total',
    entryBySubject: 'By subject',
    certainTitle: 'Certain answers',
    certainSubtitle: '100% sure of the answer',
    elimTwoTitle: 'Eliminated two',
    elimOneTitle: 'Eliminated one',
    blindTitle: 'Blind guesses',
    choicesLeft: 'choices left',
    allChoicesLeft: 'All {n} choices left',
    addSubject: 'Add subject',
    subjectNamePlaceholder: 'Subject name',
    removeSubject: 'Remove',
    attempted: 'Attempted',
    skipped: 'Skipped',
    calculateBtn: 'Calculate score estimate',
    targetScoreLabel: 'Target score',
    outOfMarks: 'Out of {n} marks',
    certainAnswersLabel: 'Certain answers',
    autoLabel: 'Auto',
    useAutoLabel: 'Use auto',
    minCertainNeeded: 'Min certain needed',
    guessingMix: 'Guessing mix',
    balancedMix: 'Balanced (2 & 1)',
    conservativeMix: '2-removed first',
    questionsToMark: 'Questions to mark',
    expectedLabel: 'Expected',
    markLabel: 'Mark',
    skipLabel: 'Skip',
    loadIntoEstimator: 'Load into estimator',
    estimatedResults: 'Estimated results',
    inputsChanged: 'Inputs changed — calculate again to refresh',
    exceedsWarning:
      'Attempted count ({a}) exceeds total questions ({t}).',
    expectedScoreCard: 'Expected score',
    likelyRange: 'Likely range',
    skippedCard: 'Skipped questions',
    attemptedShort: 'attempted',
    successRateCard: 'Success rate',
    expectedVsMax: 'Expected vs. max score',
    combinedMeritCard: 'Combined merit',
    mcqPlusGpa: 'MCQ {m} + GPA {g}',
    outOfTotal: 'Out of {n}',
    breakdownByCategory: 'Breakdown by category',
    breakdownBySubject: 'Breakdown by subject',
    categoryCol: 'Category',
    subjectCol: 'Subject',
    choicesCol: 'Choices',
    countCol: 'Count',
    expectedPerQCol: 'Expected / Q',
    contributionCol: 'Contribution',
    totalExpectedRow: 'Total expected score',
    copySummary: 'Copy summary',
    copyShareLink: 'Copy share link',
    copied: 'Copied',
    howTitle: 'How it works',
    howSubtitle:
      'Option elimination raises your odds. Here is how each confidence tier turns into an expected score.',
    backToCalculator: 'Back to calculator',
    step1Tag: '01. Rules',
    step1Title: 'Load a preset or custom scheme',
    step1Desc:
      'Pick a 2026–2027 admission preset or set total questions, marks per question, and negative penalty.',
    step2Tag: '02. Tiers',
    step2Title: 'Sort answers by confidence',
    step2Desc:
      'Group attempted questions into certain, 2 eliminated, 1 eliminated, or blind guesses.',
    step3Tag: '03. Decision',
    step3Title: 'Compare guessing vs. skipping',
    step3Desc:
      'Skipped items score 0.00. Positive expected marks add up; negative ones lower your average.',
    formulaTitle: 'Expected value formula',
    formulaLegend:
      'M = mark per right answer · W = negative penalty · R = remaining choices',
    supportedPresetsTitle: 'Supported 2026–2027 admission presets',
    footerTagline: 'Negative marking & 2026–2027 admission score calculator',
  },
  bn: {
    brand: 'পরীক্ষার নম্বর প্রেডিক্টর',
    navCalculator: 'ক্যালকুলেটর',
    navHowItWorks: 'কীভাবে কাজ করে',
    navGuideShort: 'নিয়ম',
    reset: 'রিসেট',
    estimateHeading: 'সম্ভাব্য নম্বর হিসাব করুন',
    estimateSubtitle:
      'বিশ্ববিদ্যালয়ের প্রিসেট বা নিজস্ব নিয়ম বেছে নিন, তারপর আত্মবিশ্বাস অনুযায়ী উত্তর লিখুন।',
    targetHeading: 'টার্গেট স্কোর পরিকল্পনা',
    targetSubtitle:
      'আপনার কাঙ্ক্ষিত নম্বর লিখুন এবং কোন স্তরে কয়টি দাগাতে হবে তা দেখুন।',
    examSetup: 'পরীক্ষার সেটআপ',
    presetsTag: '২০২৬–২০২৭ ভর্তি প্রিসেট',
    universityPreset: 'বিশ্ববিদ্যালয় প্রিসেট',
    customSetup: 'নিজস্ব সেটআপ',
    searchPresetPlaceholder: 'DU, BUET, Medical, GST খুঁজুন...',
    noMatchingUni: 'কোনো বিশ্ববিদ্যালয় পাওয়া যায়নি',
    unitFaculty: 'ইউনিট / অনুষদ',
    selectUnit: 'ইউনিট বেছে নিন',
    edited: 'সম্পাদিত',
    totalQuestions: 'মোট প্রশ্ন',
    marksPerQ: 'প্রতি প্রশ্নে নম্বর',
    negativeMark: 'নেগেটিভ মার্ক',
    optionsPerQ: 'মোট অপশন',
    includeGpa: 'SSC + HSC জিপিএ নম্বর যোগ করুন',
    gpaRule: 'জিপিএ নিয়ম',
    sscGpa: 'SSC জিপিএ',
    hscGpa: 'HSC জিপিএ',
    sscMult: 'SSC গুণিতক',
    hscMult: 'HSC গুণিতক',
    gpaMeritPreview: 'জিপিএ নম্বর',
    modeEstimate: 'নম্বর হিসাব',
    modeTarget: 'টার্গেট স্কোর',
    maxScore: 'সর্বোচ্চ নম্বর',
    entryQuick: 'একসাথে মোট',
    entryBySubject: 'বিষয়ভিত্তিক',
    certainTitle: 'নিশ্চিত সঠিক',
    certainSubtitle: '১০০% নিশ্চিত উত্তর',
    elimTwoTitle: '২টি অপশন বাদ',
    elimOneTitle: '১টি অপশন বাদ',
    blindTitle: 'পুরোপুরি অনুমান',
    choicesLeft: 'টি অপশন বাকি',
    allChoicesLeft: 'সবগুলো ({n}টি) অপশন বাকি',
    addSubject: 'বিষয় যোগ করুন',
    subjectNamePlaceholder: 'বিষয়ের নাম',
    removeSubject: 'বাদ দিন',
    attempted: 'দাগানো হয়েছে',
    skipped: 'ছেড়ে দেওয়া',
    calculateBtn: 'সম্ভাব্য নম্বর হিসাব করুন',
    targetScoreLabel: 'টার্গেট স্কোর',
    outOfMarks: 'মোট {n} নম্বরের মধ্যে',
    certainAnswersLabel: 'নিশ্চিত উত্তর',
    autoLabel: 'অটো',
    useAutoLabel: 'অটো ব্যবহার',
    minCertainNeeded: 'ন্যূনতম নিশ্চিত প্রয়োজন',
    guessingMix: 'অনুমানের ধরন',
    balancedMix: 'সুষম (২ ও ১ বাদ)',
    conservativeMix: '২টি বাদ অগ্রাধিকার',
    questionsToMark: 'কয়টি প্রশ্ন দাগাবেন',
    expectedLabel: 'সম্ভাব্য',
    markLabel: 'দাগান',
    skipLabel: 'ছেড়ে দিন',
    loadIntoEstimator: 'হিসাবে লোড করুন',
    estimatedResults: 'সম্ভাব্য ফলাফল',
    inputsChanged: 'তথ্য বদলেছে — হালনাগাদ করতে আবার হিসাব করুন',
    exceedsWarning:
      'দাগানো প্রশ্ন ({a}) মোট প্রশ্নের ({t}) চেয়ে বেশি হয়েছে।',
    expectedScoreCard: 'সম্ভাব্য MCQ নম্বর',
    likelyRange: 'সম্ভাব্য সীমা',
    skippedCard: 'ছেড়ে দেওয়া প্রশ্ন',
    attemptedShort: 'টি দাগানো',
    successRateCard: 'সাফল্যের হার',
    expectedVsMax: 'মোট নম্বরের তুলনায়',
    combinedMeritCard: 'মোট মেরিট স্কোর',
    mcqPlusGpa: 'MCQ {m} + GPA {g}',
    outOfTotal: 'মোট {n} এর মধ্যে',
    breakdownByCategory: 'স্তরভিত্তিক বিশ্লেষণ',
    breakdownBySubject: 'বিষয়ভিত্তিক বিশ্লেষণ',
    categoryCol: 'ধরন',
    subjectCol: 'বিষয়',
    choicesCol: 'অপশন',
    countCol: 'সংখ্যা',
    expectedPerQCol: 'গড় / প্রশ্ন',
    contributionCol: 'অবদান',
    totalExpectedRow: 'মোট সম্ভাব্য নম্বর',
    copySummary: 'ফলাফল কপি',
    copyShareLink: 'শেয়ার লিংক কপি',
    copied: 'কপি হয়েছে',
    howTitle: 'কীভাবে কাজ করে',
    howSubtitle:
      'ভুল অপশন বাদ দিতে পারলে সঠিক হওয়ার সম্ভাবনা বাড়ে। প্রতিটি স্তরে কীভাবে সম্ভাব্য নম্বর হিসাব হয় তা নিচে দেখুন।',
    backToCalculator: 'ক্যালকুলেটরে ফিরুন',
    step1Tag: '০১. নিয়ম',
    step1Title: 'প্রিসেট বা নিজস্ব নিয়ম বেছে নিন',
    step1Desc:
      '২০২৬–২০২৭ ভর্তি প্রিসেট নির্বাচন করুন অথবা মোট প্রশ্ন, নম্বর ও নেগেটিভ মার্ক সেট করুন।',
    step2Tag: '০২. স্তর',
    step2Title: 'আত্মবিশ্বাস অনুযায়ী ভাগ করুন',
    step2Desc:
      'নিশ্চিত, ২টি অপশন বাদ, ১টি অপশন বাদ এবং অনুমান—এই ৪ ভাগে উত্তর সংখ্যা বসান।',
    step3Tag: '০৩. সিদ্ধান্ত',
    step3Title: 'অনুমান বনাম স্কিপ তুলনা',
    step3Desc:
      'ছেড়ে দিলে ০.০০ পাওয়া যায়। সম্ভাব্য লাভ ধনাত্মক হলে দাগানো যায়, ঋণাত্মক হলে ছেড়ে দেওয়াই নিরাপদ।',
    formulaTitle: 'সম্ভাব্য নম্বরের সূত্র',
    formulaLegend:
      'M = সঠিক উত্তরে নম্বর · W = ভুল উত্তরে কাটা নম্বর · R = বাকি অপশন সংখ্যা',
    supportedPresetsTitle: 'যুক্ত ২০২৬–২০২৭ ভর্তি প্রিসেটসমূহ',
    footerTagline: 'নেগেটিভ মার্কিং ও ২০২৬–২০২৭ ভর্তি নম্বর ক্যালকুলেটর',
  },
} as const;
