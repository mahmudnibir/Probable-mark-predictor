'use client';

import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Calculator,
  CheckCircle2,
  ChevronDown,
  HelpCircle,
  Info,
  Minus,
  MinusCircle,
  Percent,
  Plus,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Target,
  X,
} from 'lucide-react';
import CustomSelect, { CustomSelectOption } from '@/components/CustomSelect';
import HowItWorksSection from '@/components/HowItWorksSection';
import {
  AnswerCounts,
  calculateScore,
  DEFAULT_ANSWER_COUNTS,
  DEFAULT_EXAM_SETTINGS,
  ExamSettings,
  MARKS_PER_QUESTION_PRESETS,
  NEGATIVE_MARK_PRESETS,
  OPTIONS_PER_QUESTION_PRESETS,
  parseDecimalInput,
  parseIntegerInput,
  parseOptionsInput,
  ScoreResult,
  TOTAL_QUESTION_PRESETS,
} from '@/lib/calculator';
import {
  ADMISSION_PRESETS_2026_2027,
  resolveUnitPreset,
  UniversityPreset,
  UniversityUnitPreset,
} from '@/lib/presets';

type SelectMode = 'preset' | 'custom';

type SettingFieldState = {
  mode: SelectMode;
  presetValue: string;
  customValue: string;
};

type AnswerInputState = {
  certain: string;
  eliminatedTwo: string;
  eliminatedOne: string;
  blindGuess: string;
};

const INITIAL_SETTINGS_UI = {
  totalQuestions: {
    mode: 'preset' as SelectMode,
    presetValue: String(DEFAULT_EXAM_SETTINGS.totalQuestions),
    customValue: String(DEFAULT_EXAM_SETTINGS.totalQuestions),
  },
  marksPerQuestion: {
    mode: 'preset' as SelectMode,
    presetValue: String(DEFAULT_EXAM_SETTINGS.marksPerQuestion),
    customValue: String(DEFAULT_EXAM_SETTINGS.marksPerQuestion),
  },
  negativeMark: {
    mode: 'preset' as SelectMode,
    presetValue: String(DEFAULT_EXAM_SETTINGS.negativeMark),
    customValue: String(DEFAULT_EXAM_SETTINGS.negativeMark),
  },
  optionsPerQuestion: {
    mode: 'preset' as SelectMode,
    presetValue: String(DEFAULT_EXAM_SETTINGS.optionsPerQuestion),
    customValue: String(DEFAULT_EXAM_SETTINGS.optionsPerQuestion),
  },
};

const INITIAL_ANSWERS_UI: AnswerInputState = {
  certain: String(DEFAULT_ANSWER_COUNTS.certain),
  eliminatedTwo: String(DEFAULT_ANSWER_COUNTS.eliminatedTwo),
  eliminatedOne: String(DEFAULT_ANSWER_COUNTS.eliminatedOne),
  blindGuess: String(DEFAULT_ANSWER_COUNTS.blindGuess),
};

function formatPresetNumber(value: number): string {
  if (value === 0.2) return '0.20';
  if (value === 0.5) return '0.50';
  return String(value);
}

function toFieldState(
  value: number,
  presets: readonly number[]
): SettingFieldState {
  if (presets.includes(value)) {
    return {
      mode: 'preset',
      presetValue: String(value),
      customValue: String(value),
    };
  }
  return {
    mode: 'custom',
    presetValue: 'custom',
    customValue: String(value),
  };
}

export default function ExamPredictor() {
  const [selectedUniversityId, setSelectedUniversityId] = useState<string>('custom');
  const [selectedUnitName, setSelectedUnitName] = useState<string>('');
  const [isPresetModified, setIsPresetModified] = useState(false);
  const [showClusterUniversities, setShowClusterUniversities] = useState(false);

  const [totalQuestionsUI, setTotalQuestionsUI] = useState<SettingFieldState>(
    INITIAL_SETTINGS_UI.totalQuestions
  );
  const [marksPerQuestionUI, setMarksPerQuestionUI] = useState<SettingFieldState>(
    INITIAL_SETTINGS_UI.marksPerQuestion
  );
  const [negativeMarkUI, setNegativeMarkUI] = useState<SettingFieldState>(
    INITIAL_SETTINGS_UI.negativeMark
  );
  const [optionsPerQuestionUI, setOptionsPerQuestionUI] = useState<SettingFieldState>(
    INITIAL_SETTINGS_UI.optionsPerQuestion
  );

  const [answersUI, setAnswersUI] = useState<AnswerInputState>(INITIAL_ANSWERS_UI);
  const [result, setResult] = useState<ScoreResult | null>(null);
  const [isDirtySinceCalculation, setIsDirtySinceCalculation] = useState(false);

  const selectedUniversity: UniversityPreset | null = useMemo(
    () =>
      ADMISSION_PRESETS_2026_2027.universities.find(
        (u) => u.id === selectedUniversityId
      ) ?? null,
    [selectedUniversityId]
  );

  const selectedUnit: UniversityUnitPreset | null = useMemo(() => {
    if (!selectedUniversity) return null;
    return (
      selectedUniversity.units.find((u) => u.unit === selectedUnitName) ??
      selectedUniversity.units[0] ??
      null
    );
  }, [selectedUniversity, selectedUnitName]);

  const resolvedPreset = useMemo(
    () => (selectedUnit ? resolveUnitPreset(selectedUnit) : null),
    [selectedUnit]
  );

  const universityOptions: CustomSelectOption[] = useMemo(() => {
    const customOption: CustomSelectOption = {
      value: 'custom',
      label: 'Custom manual setup',
      description: 'Configure your own questions, marks, and penalty rules',
      keywords: ['custom', 'manual', 'own'],
    };

    const presetOptions: CustomSelectOption[] =
      ADMISSION_PRESETS_2026_2027.universities.map((uni, idx) => {
        const unitCountLabel =
          uni.units.length === 1 ? '1 unit' : `${uni.units.length} units`;
        const clusterSummary = uni.universities
          ? `Includes ${uni.universities.slice(0, 2).join(', ')} + ${
              uni.universities.length - 2
            } more`
          : uni.units.map((u) => u.unit).join(' · ');

        return {
          value: uni.id,
          label: `${uni.short_name} — ${uni.name}`,
          meta: `${uni.admission_system} · ${unitCountLabel}`,
          description: clusterSummary,
          keywords: [
            uni.short_name,
            uni.name,
            uni.admission_system,
            ...uni.units.map((u) => u.unit),
            ...(uni.universities ?? []),
          ],
          dividerBefore: idx === 0,
        };
      });

    return [customOption, ...presetOptions];
  }, []);

  const unitOptions: CustomSelectOption[] = useMemo(() => {
    if (!selectedUniversity) return [];
    return selectedUniversity.units.map((unit) => {
      const details: string[] = [];
      details.push(
        unit.total_marks !== null ? `${unit.total_marks} total marks` : 'Total marks unspecified'
      );
      if (unit.mcq_count !== null) {
        details.push(`${unit.mcq_count} MCQs`);
      }
      if (unit.mcq_marks !== null) {
        details.push(`${unit.mcq_marks} mark/MCQ`);
      }
      return {
        value: unit.unit,
        label: unit.unit,
        meta: `${unit.exam_type} · ${
          unit.negative_marking === 0 ? 'No negative' : `-${unit.negative_marking}`
        }`,
        description: details.join(' · '),
      };
    });
  }, [selectedUniversity]);

  const totalQuestionOptions: CustomSelectOption[] = useMemo(
    () => [
      ...TOTAL_QUESTION_PRESETS.map((preset) => ({
        value: String(preset),
        label: `${preset} questions`,
      })),
      {
        value: 'custom',
        label: 'Custom amount',
        description: 'Enter any number of questions',
        dividerBefore: true,
      },
    ],
    []
  );

  const marksPerQuestionOptions: CustomSelectOption[] = useMemo(
    () => [
      ...MARKS_PER_QUESTION_PRESETS.map((preset) => ({
        value: String(preset),
        label: `${preset} ${preset === 1 ? 'mark' : 'marks'}`,
      })),
      {
        value: 'custom',
        label: 'Custom amount',
        description: 'Enter exact marks per right answer',
        dividerBefore: true,
      },
    ],
    []
  );

  const negativeMarkOptions: CustomSelectOption[] = useMemo(
    () => [
      ...NEGATIVE_MARK_PRESETS.map((preset) => ({
        value: String(preset),
        label:
          preset === 0
            ? '0 (No negative marking)'
            : `-${formatPresetNumber(preset)} per wrong answer`,
      })),
      {
        value: 'custom',
        label: 'Custom amount',
        description: 'Enter exact penalty per wrong answer',
        dividerBefore: true,
      },
    ],
    []
  );

  const optionsPerQuestionOptions: CustomSelectOption[] = useMemo(
    () => [
      ...OPTIONS_PER_QUESTION_PRESETS.map((preset) => ({
        value: String(preset),
        label: `${preset} options`,
      })),
      {
        value: 'custom',
        label: 'Custom amount',
        description: 'Defaults to 4 if invalid or zero',
        dividerBefore: true,
      },
    ],
    []
  );

  const currentSettings: ExamSettings = useMemo(() => {
    const totalQuestions =
      totalQuestionsUI.mode === 'custom'
        ? parseDecimalInput(totalQuestionsUI.customValue)
        : parseDecimalInput(totalQuestionsUI.presetValue);

    const marksPerQuestion =
      marksPerQuestionUI.mode === 'custom'
        ? parseDecimalInput(marksPerQuestionUI.customValue)
        : parseDecimalInput(marksPerQuestionUI.presetValue);

    const negativeMark =
      negativeMarkUI.mode === 'custom'
        ? parseDecimalInput(negativeMarkUI.customValue)
        : parseDecimalInput(negativeMarkUI.presetValue);

    const optionsPerQuestion =
      optionsPerQuestionUI.mode === 'custom'
        ? parseOptionsInput(optionsPerQuestionUI.customValue)
        : parseOptionsInput(optionsPerQuestionUI.presetValue);

    return {
      totalQuestions,
      marksPerQuestion,
      negativeMark,
      optionsPerQuestion,
    };
  }, [totalQuestionsUI, marksPerQuestionUI, negativeMarkUI, optionsPerQuestionUI]);

  const currentAnswers: AnswerCounts = useMemo(
    () => ({
      certain: parseIntegerInput(answersUI.certain),
      eliminatedTwo: parseIntegerInput(answersUI.eliminatedTwo),
      eliminatedOne: parseIntegerInput(answersUI.eliminatedOne),
      blindGuess: parseIntegerInput(answersUI.blindGuess),
    }),
    [answersUI]
  );

  // Live preview of per-question expected marks for each confidence tier
  const livePreview = useMemo(
    () => calculateScore(currentSettings, currentAnswers),
    [currentSettings, currentAnswers]
  );

  const markDirty = () => {
    if (result !== null) {
      setIsDirtySinceCalculation(true);
    }
  };

  const applyUnitToSettings = (unit: UniversityUnitPreset) => {
    const { settingsPatch } = resolveUnitPreset(unit);
    if (settingsPatch.totalQuestions !== undefined) {
      setTotalQuestionsUI(
        toFieldState(settingsPatch.totalQuestions, TOTAL_QUESTION_PRESETS)
      );
    }
    if (settingsPatch.marksPerQuestion !== undefined) {
      setMarksPerQuestionUI(
        toFieldState(settingsPatch.marksPerQuestion, MARKS_PER_QUESTION_PRESETS)
      );
    }
    if (settingsPatch.negativeMark !== undefined) {
      setNegativeMarkUI(
        toFieldState(settingsPatch.negativeMark, NEGATIVE_MARK_PRESETS)
      );
    }
    if (settingsPatch.optionsPerQuestion !== undefined) {
      setOptionsPerQuestionUI(
        toFieldState(settingsPatch.optionsPerQuestion, OPTIONS_PER_QUESTION_PRESETS)
      );
    }
    setIsPresetModified(false);
    markDirty();
  };

  const handleUniversityChange = (uniId: string) => {
    setShowClusterUniversities(false);
    if (uniId === 'custom') {
      setSelectedUniversityId('custom');
      setSelectedUnitName('');
      setIsPresetModified(false);
      return;
    }

    const uni = ADMISSION_PRESETS_2026_2027.universities.find((u) => u.id === uniId);
    if (!uni) return;

    const firstUnit = uni.units[0];
    setSelectedUniversityId(uni.id);
    setSelectedUnitName(firstUnit?.unit ?? '');
    if (firstUnit) {
      applyUnitToSettings(firstUnit);
    }
  };

  const handleUnitChange = (unitName: string) => {
    if (!selectedUniversity) return;
    const unit = selectedUniversity.units.find((u) => u.unit === unitName);
    if (!unit) return;
    setSelectedUnitName(unit.unit);
    applyUnitToSettings(unit);
  };

  const handleClearPreset = () => {
    setSelectedUniversityId('custom');
    setSelectedUnitName('');
    setIsPresetModified(false);
    setShowClusterUniversities(false);
  };

  const handleSelectChange = (
    setter: React.Dispatch<React.SetStateAction<SettingFieldState>>,
    value: string
  ) => {
    markDirty();
    if (selectedUniversityId !== 'custom') {
      setIsPresetModified(true);
    }
    if (value === 'custom') {
      setter((prev) => ({
        ...prev,
        mode: 'custom',
      }));
    } else {
      setter({
        mode: 'preset',
        presetValue: value,
        customValue: value,
      });
    }
  };

  const handleCustomChange = (
    setter: React.Dispatch<React.SetStateAction<SettingFieldState>>,
    value: string
  ) => {
    markDirty();
    if (selectedUniversityId !== 'custom') {
      setIsPresetModified(true);
    }
    setter((prev) => ({
      ...prev,
      customValue: value,
    }));
  };

  const handleAnswerChange = (key: keyof AnswerInputState, value: string) => {
    markDirty();
    setAnswersUI((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const stepAnswer = (key: keyof AnswerInputState, delta: number) => {
    markDirty();
    const current = parseIntegerInput(answersUI[key]);
    const next = Math.max(0, current + delta);
    setAnswersUI((prev) => ({
      ...prev,
      [key]: String(next),
    }));
  };

  const handleCalculate = (e: React.FormEvent) => {
    e.preventDefault();
    const computed = calculateScore(currentSettings, currentAnswers);
    setResult(computed);
    setIsDirtySinceCalculation(false);
  };

  const handleReset = () => {
    setSelectedUniversityId('custom');
    setSelectedUnitName('');
    setIsPresetModified(false);
    setShowClusterUniversities(false);
    setTotalQuestionsUI(INITIAL_SETTINGS_UI.totalQuestions);
    setMarksPerQuestionUI(INITIAL_SETTINGS_UI.marksPerQuestion);
    setNegativeMarkUI(INITIAL_SETTINGS_UI.negativeMark);
    setOptionsPerQuestionUI(INITIAL_SETTINGS_UI.optionsPerQuestion);
    setAnswersUI(INITIAL_ANSWERS_UI);
    setResult(null);
    setIsDirtySinceCalculation(false);
  };

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const confidenceCategories: Array<{
    key: keyof AnswerInputState;
    title: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
    remainingChoices: number;
    expectedPerQ: number;
  }> = [
    {
      key: 'certain',
      title: 'Certain answers',
      subtitle: '100% confident in the correct option',
      icon: CheckCircle2,
      remainingChoices: 1,
      expectedPerQ: livePreview.breakdown[0].expectedPerQuestion,
    },
    {
      key: 'eliminatedTwo',
      title: 'Eliminated two options',
      subtitle: `Narrowed down to ${Math.max(0, currentSettings.optionsPerQuestion - 2)} remaining choices`,
      icon: SlidersHorizontal,
      remainingChoices: livePreview.breakdown[1].remainingChoices,
      expectedPerQ: livePreview.breakdown[1].expectedPerQuestion,
    },
    {
      key: 'eliminatedOne',
      title: 'Eliminated one option',
      subtitle: `Narrowed down to ${Math.max(0, currentSettings.optionsPerQuestion - 1)} remaining choices`,
      icon: HelpCircle,
      remainingChoices: livePreview.breakdown[2].remainingChoices,
      expectedPerQ: livePreview.breakdown[2].expectedPerQuestion,
    },
    {
      key: 'blindGuess',
      title: 'Blind guesses',
      subtitle: `Equal chance among all ${currentSettings.optionsPerQuestion} choices`,
      icon: Shuffle,
      remainingChoices: livePreview.breakdown[3].remainingChoices,
      expectedPerQ: livePreview.breakdown[3].expectedPerQuestion,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 text-zinc-900">
      {/* Three-Zone Header */}
      <header className="bg-white border-b border-zinc-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="flex items-center gap-2.5 min-w-0 whitespace-nowrap shrink-0"
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-700 text-white shrink-0">
              <Calculator className="w-4 h-4" aria-hidden={true} />
            </span>
            <span className="font-display text-base sm:text-lg font-semibold tracking-tight text-zinc-900 whitespace-nowrap">
              Exam Mark Predictor
            </span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-600"
          >
            <button
              type="button"
              onClick={() => scrollToSection('presets-section')}
              className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Presets
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('calculator-section')}
              className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Calculator
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              How it works
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-100 text-xs sm:text-sm font-medium text-zinc-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
            >
              <HelpCircle className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden={true} />
              <span>How it works</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Intro Heading */}
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="mb-8"
        >
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900 text-balance max-w-2xl">
            Estimate your expected exam score
          </h1>
          <p className="mt-2.5 text-base leading-relaxed text-zinc-600 max-w-2xl">
            Choose a 2026–2027 Bangladesh university admission preset or set your own marking scheme, then enter how many questions you answered across each confidence level.
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-zinc-500 max-w-2xl" lang="bn">
            নেগেটিভ মার্কিং এবং অপশন বাদ দেওয়ার সম্ভাব্যতা অনুযায়ী আপনার পরীক্ষার সম্ভাব্য নম্বর হিসাব করুন।
          </p>
        </motion.section>

        {/* University Admission Presets Selector */}
        <motion.section
          id="presets-section"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, delay: 0.02, ease: [0.16, 1, 0.3, 1] }}
          aria-labelledby="presets-heading"
          className="mb-6 bg-white border border-zinc-200/80 rounded-2xl p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-zinc-200/80">
            <div>
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden={true} />
                <h2
                  id="presets-heading"
                  className="font-display text-lg font-semibold text-zinc-900"
                >
                  University admission presets
                </h2>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-zinc-500">
                {ADMISSION_PRESETS_2026_2027.academic_session} Session · {ADMISSION_PRESETS_2026_2027.country} · {ADMISSION_PRESETS_2026_2027.universities.length} admission systems
              </p>
            </div>

            {selectedUniversity && (
              <button
                type="button"
                onClick={handleClearPreset}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-xs font-medium text-zinc-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
              >
                <X className="w-3.5 h-3.5" aria-hidden={true} />
                <span>Clear preset</span>
              </button>
            )}
          </div>

          <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
            <div className="md:col-span-7">
              <label
                id="university-preset-label"
                htmlFor="university-preset-select"
                className="block text-sm font-medium text-zinc-800 mb-1.5"
              >
                University or admission system
              </label>
              <CustomSelect
                id="university-preset-select"
                ariaLabelledBy="university-preset-label"
                value={selectedUniversityId}
                onChange={handleUniversityChange}
                options={universityOptions}
                placeholder="Select university or custom setup"
                searchable={true}
                searchPlaceholder="Search DU, BUET, Medical, GST, Barishal..."
                emptyMessage="No matching university or cluster found"
              />
            </div>

            <div className="md:col-span-5">
              <label
                id="unit-preset-label"
                htmlFor="unit-preset-select"
                className="block text-sm font-medium text-zinc-800 mb-1.5"
              >
                Unit or faculty
              </label>
              <CustomSelect
                id="unit-preset-select"
                ariaLabelledBy="unit-preset-label"
                value={selectedUnit?.unit ?? ''}
                onChange={handleUnitChange}
                options={unitOptions}
                placeholder={
                  selectedUniversity
                    ? 'Select unit'
                    : 'Choose a university preset first'
                }
                disabled={!selectedUniversity}
              />
            </div>
          </div>

          {/* Active Preset Summary & Contextual Notes */}
          {selectedUniversity && selectedUnit && resolvedPreset && (
            <div className="mt-4 pt-4 border-t border-zinc-100 space-y-3">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-zinc-600">
                <span className="font-semibold text-zinc-900">
                  {selectedUniversity.short_name} · {selectedUnit.unit}
                </span>
                <span aria-hidden="true">·</span>
                <span>{selectedUniversity.admission_system}</span>
                <span aria-hidden="true">·</span>
                <span>Format: {selectedUnit.exam_type}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Total marks: {selectedUnit.total_marks ?? 'Not specified'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Negative:{' '}
                  {selectedUnit.negative_marking === 0
                    ? '0 (None)'
                    : `-${selectedUnit.negative_marking}`}
                </span>
                {isPresetModified && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-700 font-medium">
                      Customized locally
                    </span>
                  </>
                )}
              </div>

              {resolvedPreset.notes.map((note, idx) => (
                <div
                  key={idx}
                  className={`rounded-xl px-3.5 py-2.5 flex items-start gap-2.5 text-xs sm:text-sm leading-relaxed border ${
                    resolvedPreset.isWrittenOnly
                      ? 'bg-amber-50/70 border-amber-200/80 text-amber-900'
                      : 'bg-zinc-50 border-zinc-200/80 text-zinc-700'
                  }`}
                >
                  {resolvedPreset.isWrittenOnly ? (
                    <AlertTriangle
                      className="w-4 h-4 text-amber-700 shrink-0 mt-0.5"
                      aria-hidden={true}
                    />
                  ) : (
                    <Info
                      className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5"
                      aria-hidden={true}
                    />
                  )}
                  <span>{note}</span>
                </div>
              ))}

              {selectedUniversity.universities &&
                selectedUniversity.universities.length > 0 && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowClusterUniversities((prev) => !prev)}
                      aria-expanded={showClusterUniversities}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800 hover:text-emerald-900 cursor-pointer"
                    >
                      <span>
                        {showClusterUniversities
                          ? `Hide ${selectedUniversity.universities.length} participating universities`
                          : `View all ${selectedUniversity.universities.length} participating universities`}
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-150 ${
                          showClusterUniversities ? 'rotate-180' : ''
                        }`}
                        aria-hidden={true}
                      />
                    </button>

                    {showClusterUniversities && (
                      <ul className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-1.5 text-xs text-zinc-600 pt-2.5 border-t border-zinc-100">
                        {selectedUniversity.universities.map((uniName) => (
                          <li key={uniName} className="truncate">
                            {uniName}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
            </div>
          )}
        </motion.section>

        {/* Form Panels */}
        <form id="calculator-section" onSubmit={handleCalculate} noValidate>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Panel: Exam Setup */}
            <motion.section
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
              aria-labelledby="exam-setup-heading"
              className="lg:col-span-5 bg-white border border-zinc-200/80 rounded-2xl p-6"
            >
              <div className="border-b border-zinc-200/80 pb-4">
                <h2
                  id="exam-setup-heading"
                  className="font-display text-lg font-semibold text-zinc-900"
                >
                  Exam setup
                </h2>
                <p className="mt-1 text-sm text-zinc-500">
                  Configure total questions, positive marks, and negative penalty.
                </p>
              </div>

              <div className="mt-6 space-y-5">
                {/* Total Questions */}
                <div>
                  <label
                    id="total-questions-label"
                    htmlFor="total-questions-select"
                    className="block text-sm font-medium text-zinc-800 mb-1.5"
                  >
                    Total questions
                  </label>
                  <CustomSelect
                    id="total-questions-select"
                    ariaLabelledBy="total-questions-label"
                    value={
                      totalQuestionsUI.mode === 'custom'
                        ? 'custom'
                        : totalQuestionsUI.presetValue
                    }
                    onChange={(val) => handleSelectChange(setTotalQuestionsUI, val)}
                    options={totalQuestionOptions}
                    tabular={true}
                  />

                  {totalQuestionsUI.mode === 'custom' && (
                    <div className="mt-2.5">
                      <label
                        htmlFor="total-questions-custom"
                        className="block text-xs font-medium text-zinc-600 mb-1"
                      >
                        Custom total questions
                      </label>
                      <input
                        id="total-questions-custom"
                        type="number"
                        step="any"
                        inputMode="decimal"
                        value={totalQuestionsUI.customValue}
                        onChange={(e) =>
                          handleCustomChange(setTotalQuestionsUI, e.target.value)
                        }
                        placeholder="e.g. 90"
                        className="w-full min-h-[44px] rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-sm font-mono tabular-nums text-zinc-900 transition-colors hover:border-zinc-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:border-emerald-700"
                      />
                    </div>
                  )}
                </div>

                {/* Marks per Question */}
                <div>
                  <label
                    id="marks-per-question-label"
                    htmlFor="marks-per-question-select"
                    className="block text-sm font-medium text-zinc-800 mb-1.5"
                  >
                    Marks per question <span className="font-mono text-zinc-500">(M)</span>
                  </label>
                  <CustomSelect
                    id="marks-per-question-select"
                    ariaLabelledBy="marks-per-question-label"
                    value={
                      marksPerQuestionUI.mode === 'custom'
                        ? 'custom'
                        : marksPerQuestionUI.presetValue
                    }
                    onChange={(val) =>
                      handleSelectChange(setMarksPerQuestionUI, val)
                    }
                    options={marksPerQuestionOptions}
                    tabular={true}
                  />

                  {marksPerQuestionUI.mode === 'custom' && (
                    <div className="mt-2.5">
                      <label
                        htmlFor="marks-per-question-custom"
                        className="block text-xs font-medium text-zinc-600 mb-1"
                      >
                        Custom marks per question
                      </label>
                      <input
                        id="marks-per-question-custom"
                        type="number"
                        step="any"
                        inputMode="decimal"
                        value={marksPerQuestionUI.customValue}
                        onChange={(e) =>
                          handleCustomChange(setMarksPerQuestionUI, e.target.value)
                        }
                        placeholder="e.g. 1.25"
                        className="w-full min-h-[44px] rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-sm font-mono tabular-nums text-zinc-900 transition-colors hover:border-zinc-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:border-emerald-700"
                      />
                    </div>
                  )}
                </div>

                {/* Negative Mark per Wrong Answer */}
                <div>
                  <label
                    id="negative-mark-label"
                    htmlFor="negative-mark-select"
                    className="block text-sm font-medium text-zinc-800 mb-1.5"
                  >
                    Negative mark per wrong answer{' '}
                    <span className="font-mono text-zinc-500">(W)</span>
                  </label>
                  <CustomSelect
                    id="negative-mark-select"
                    ariaLabelledBy="negative-mark-label"
                    value={
                      negativeMarkUI.mode === 'custom'
                        ? 'custom'
                        : negativeMarkUI.presetValue
                    }
                    onChange={(val) => handleSelectChange(setNegativeMarkUI, val)}
                    options={negativeMarkOptions}
                    tabular={true}
                  />

                  {negativeMarkUI.mode === 'custom' && (
                    <div className="mt-2.5">
                      <label
                        htmlFor="negative-mark-custom"
                        className="block text-xs font-medium text-zinc-600 mb-1"
                      >
                        Custom negative mark
                      </label>
                      <input
                        id="negative-mark-custom"
                        type="number"
                        step="any"
                        inputMode="decimal"
                        value={negativeMarkUI.customValue}
                        onChange={(e) =>
                          handleCustomChange(setNegativeMarkUI, e.target.value)
                        }
                        placeholder="e.g. 0.25"
                        className="w-full min-h-[44px] rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-sm font-mono tabular-nums text-zinc-900 transition-colors hover:border-zinc-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:border-emerald-700"
                      />
                    </div>
                  )}
                </div>

                {/* Options per Question */}
                <div>
                  <label
                    id="options-per-question-label"
                    htmlFor="options-per-question-select"
                    className="block text-sm font-medium text-zinc-800 mb-1.5"
                  >
                    Options per question{' '}
                    <span className="font-mono text-zinc-500">(O)</span>
                  </label>
                  <CustomSelect
                    id="options-per-question-select"
                    ariaLabelledBy="options-per-question-label"
                    value={
                      optionsPerQuestionUI.mode === 'custom'
                        ? 'custom'
                        : optionsPerQuestionUI.presetValue
                    }
                    onChange={(val) =>
                      handleSelectChange(setOptionsPerQuestionUI, val)
                    }
                    options={optionsPerQuestionOptions}
                    tabular={true}
                  />

                  {optionsPerQuestionUI.mode === 'custom' && (
                    <div className="mt-2.5">
                      <label
                        htmlFor="options-per-question-custom"
                        className="block text-xs font-medium text-zinc-600 mb-1"
                      >
                        Custom options per question (falls back to 4 if invalid/zero)
                      </label>
                      <input
                        id="options-per-question-custom"
                        type="number"
                        step="1"
                        inputMode="numeric"
                        value={optionsPerQuestionUI.customValue}
                        onChange={(e) =>
                          handleCustomChange(setOptionsPerQuestionUI, e.target.value)
                        }
                        placeholder="e.g. 4"
                        className="w-full min-h-[44px] rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-sm font-mono tabular-nums text-zinc-900 transition-colors hover:border-zinc-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:border-emerald-700"
                      />
                    </div>
                  )}
                </div>
              </div>
            </motion.section>

            {/* Right Panel: Your Answers */}
            <motion.section
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              aria-labelledby="your-answers-heading"
              className="lg:col-span-7 bg-white border border-zinc-200/80 rounded-2xl p-6"
            >
              <div className="border-b border-zinc-200/80 pb-4 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2
                    id="your-answers-heading"
                    className="font-display text-lg font-semibold text-zinc-900"
                  >
                    Your answers
                  </h2>
                  <p className="mt-1 text-sm text-zinc-500">
                    Enter question counts for each confidence category.
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums text-zinc-500">
                  Max score: {livePreview.maxPossibleScore.toFixed(2)}
                </span>
              </div>

              {/* Four Answer-Confidence Groups (2 columns, flat structure without nested cards) */}
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-6">
                {confidenceCategories.map((cat) => {
                  const Icon = cat.icon;
                  const inputId = `answer-${cat.key}`;
                  return (
                    <div
                      key={cat.key}
                      className="flex flex-col justify-between pb-4 border-b border-zinc-100"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <Icon
                            className="w-4 h-4 text-emerald-700 shrink-0"
                            aria-hidden={true}
                          />
                          <h3 className="text-sm font-semibold text-zinc-900">
                            {cat.title}
                          </h3>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                          {cat.subtitle}
                        </p>
                      </div>

                      <div className="mt-3.5">
                        <div className="flex items-center justify-between mb-1.5">
                          <label
                            htmlFor={inputId}
                            className="text-xs font-medium text-zinc-700"
                          >
                            Questions
                          </label>
                          <span
                            className={`text-xs font-mono tabular-nums ${
                              cat.expectedPerQ < 0
                                ? 'text-amber-700 font-medium'
                                : 'text-zinc-500'
                            }`}
                          >
                            {cat.expectedPerQ >= 0 ? '+' : ''}
                            {cat.expectedPerQ.toFixed(2)} / Q
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => stepAnswer(cat.key, -1)}
                            aria-label={`Decrease ${cat.title}`}
                            className="inline-flex items-center justify-center w-11 h-11 shrink-0 rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                          >
                            <Minus className="w-4 h-4" aria-hidden={true} />
                          </button>

                          <input
                            id={inputId}
                            type="number"
                            step="1"
                            inputMode="numeric"
                            value={answersUI[cat.key]}
                            onChange={(e) => handleAnswerChange(cat.key, e.target.value)}
                            className="w-full min-h-[44px] rounded-lg border border-zinc-200 bg-white px-3 py-2 text-center text-sm font-mono font-medium tabular-nums text-zinc-900 transition-colors hover:border-zinc-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:border-emerald-700"
                          />

                          <button
                            type="button"
                            onClick={() => stepAnswer(cat.key, 1)}
                            aria-label={`Increase ${cat.title}`}
                            className="inline-flex items-center justify-center w-11 h-11 shrink-0 rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                          >
                            <Plus className="w-4 h-4" aria-hidden={true} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Attempt Summary + Action Bar */}
              <div className="mt-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-zinc-600 mb-4">
                  <span>
                    Attempted:{' '}
                    <strong className="font-mono tabular-nums font-semibold text-zinc-900">
                      {livePreview.attemptedQuestions}
                    </strong>{' '}
                    of{' '}
                    <span className="font-mono tabular-nums">
                      {currentSettings.totalQuestions}
                    </span>{' '}
                    questions
                  </span>
                  <span className="text-xs text-zinc-500 font-mono tabular-nums">
                    Remaining:{' '}
                    {currentSettings.totalQuestions - livePreview.attemptedQuestions}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <button
                    type="submit"
                    className="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] text-white text-sm font-medium transition-all whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2"
                  >
                    <span>Calculate score estimate</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden={true} />
                  </button>

                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-100 active:scale-[0.98] text-zinc-700 text-sm font-medium transition-all whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2"
                  >
                    <RotateCcw className="w-4 h-4 shrink-0" aria-hidden={true} />
                    <span>Reset</span>
                  </button>
                </div>
              </div>
            </motion.section>
          </div>
        </form>

        {/* Results Live Region (Hidden until calculation) */}
        <section
          aria-live="polite"
          aria-atomic="true"
          aria-label="Score estimate results"
          className="mt-8"
        >
          <AnimatePresence mode="wait">
            {result !== null && (
              <motion.div
                key="results-panel"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-4"
              >
                {/* Section Header */}
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-display text-lg font-semibold text-zinc-900">
                    Estimated results
                  </h2>
                  {isDirtySinceCalculation && (
                    <span className="text-xs font-medium text-amber-700">
                      Inputs changed — click Calculate score estimate to update
                    </span>
                  )}
                </div>

                {/* Overflow Warning */}
                {result.exceedsTotalQuestions && (
                  <div
                    role="status"
                    className="bg-amber-50 border border-amber-200/80 rounded-xl p-4 flex items-start gap-3 text-amber-900"
                  >
                    <AlertTriangle
                      className="w-5 h-5 text-amber-700 shrink-0 mt-0.5"
                      aria-hidden={true}
                    />
                    <div className="text-sm leading-relaxed">
                      <p className="font-medium">
                        Attempted questions exceed total exam questions
                      </p>
                      <p className="text-amber-800 mt-0.5">
                        You entered{' '}
                        <span className="font-mono tabular-nums font-medium">
                          {result.attemptedQuestions}
                        </span>{' '}
                        attempted answers out of{' '}
                        <span className="font-mono tabular-nums font-medium">
                          {currentSettings.totalQuestions}
                        </span>{' '}
                        total questions, producing a negative skipped count.
                      </p>
                    </div>
                  </div>
                )}

                {/* Three Responsive Result Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Expected Score */}
                  <div className="bg-white border border-zinc-200/80 rounded-2xl p-6">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-medium text-zinc-600">
                        Expected score
                      </h3>
                      <Target
                        className="w-4 h-4 text-emerald-700 shrink-0"
                        aria-hidden={true}
                      />
                    </div>
                    <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold tabular-nums tracking-tight text-emerald-800">
                      {result.expectedScore.toFixed(2)}
                    </p>
                    <p className="mt-1.5 text-sm text-zinc-500">
                      Out of{' '}
                      <span className="font-mono tabular-nums">
                        {result.maxPossibleScore.toFixed(2)}
                      </span>{' '}
                      possible marks
                    </p>
                  </div>

                  {/* Skipped Questions */}
                  <div className="bg-white border border-zinc-200/80 rounded-2xl p-6">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-medium text-zinc-600">
                        Skipped questions
                      </h3>
                      <MinusCircle
                        className={`w-4 h-4 shrink-0 ${
                          result.skippedQuestions < 0
                            ? 'text-amber-700'
                            : 'text-zinc-500'
                        }`}
                        aria-hidden={true}
                      />
                    </div>
                    <p
                      className={`mt-2 font-mono text-2xl sm:text-3xl font-semibold tabular-nums tracking-tight ${
                        result.skippedQuestions < 0
                          ? 'text-amber-700'
                          : 'text-zinc-900'
                      }`}
                    >
                      {result.skippedQuestions}
                    </p>
                    <p className="mt-1.5 text-sm text-zinc-500">
                      <span className="font-mono tabular-nums">
                        {result.attemptedQuestions}
                      </span>{' '}
                      questions attempted
                    </p>
                  </div>

                  {/* Success Rate */}
                  <div className="bg-white border border-zinc-200/80 rounded-2xl p-6">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-medium text-zinc-600">
                        Success rate
                      </h3>
                      <Percent
                        className="w-4 h-4 text-zinc-500 shrink-0"
                        aria-hidden={true}
                      />
                    </div>
                    <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold tabular-nums tracking-tight text-zinc-900">
                      {result.successRate.toFixed(1)}%
                    </p>
                    <p className="mt-1.5 text-sm text-zinc-500">
                      Expected score vs. total maximum marks
                    </p>
                  </div>
                </div>

                {/* Category Breakdown Table */}
                <div className="bg-white border border-zinc-200/80 rounded-2xl p-6 overflow-x-auto">
                  <h3 className="font-display text-base font-semibold text-zinc-900 mb-4">
                    Score breakdown by confidence category
                  </h3>
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-zinc-200/80 text-zinc-500">
                        <th className="py-2.5 pr-4 font-medium">Category</th>
                        <th className="py-2.5 px-4 font-medium text-right">
                          Remaining choices
                        </th>
                        <th className="py-2.5 px-4 font-medium text-right">Count</th>
                        <th className="py-2.5 px-4 font-medium text-right">
                          Expected / Q
                        </th>
                        <th className="py-2.5 pl-4 font-medium text-right">
                          Net contribution
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {result.breakdown.map((row) => (
                        <tr key={row.key} className="text-zinc-800">
                          <td className="py-3 pr-4 font-medium">{row.label}</td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-600">
                            {row.remainingChoices}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            {row.count}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-600">
                            {row.expectedPerQuestion >= 0 ? '+' : ''}
                            {row.expectedPerQuestion.toFixed(2)}
                          </td>
                          <td className="py-3 pl-4 text-right font-mono tabular-nums font-medium text-zinc-900">
                            {row.subtotal >= 0 ? '+' : ''}
                            {row.subtotal.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t border-zinc-200/80 font-semibold text-zinc-900">
                        <td className="pt-3 pr-4">Total expected score</td>
                        <td className="pt-3 px-4" />
                        <td className="pt-3 px-4 text-right font-mono tabular-nums">
                          {result.attemptedQuestions}
                        </td>
                        <td className="pt-3 px-4" />
                        <td className="pt-3 pl-4 text-right font-mono tabular-nums text-emerald-800">
                          {result.expectedScore.toFixed(2)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Live-Linked How It Works Section */}
        <HowItWorksSection settings={currentSettings} />
      </main>
    </div>
  );
}
