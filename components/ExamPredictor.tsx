'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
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
} from 'lucide-react';
import CustomSelect, { CustomSelectOption } from '@/components/CustomSelect';
import SiteFooter from '@/components/SiteFooter';
import {
  AnswerCounts,
  calculateReversePlan,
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
  ReverseStrategy,
  ScoreResult,
  TOTAL_QUESTION_PRESETS,
} from '@/lib/calculator';
import {
  ADMISSION_PRESETS_2026_2027,
  resolveUnitPreset,
  UniversityPreset,
  UniversityUnitPreset,
} from '@/lib/presets';

type PredictorMode = 'estimate' | 'target';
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

const DEFAULT_TARGET_SCORE = '75';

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
  const [mode, setMode] = useState<PredictorMode>('estimate');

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

  // Reverse / Target Score mode state
  const [targetScoreInput, setTargetScoreInput] = useState<string>(DEFAULT_TARGET_SCORE);
  const [isAutoCertain, setIsAutoCertain] = useState<boolean>(true);
  const [customCertainInput, setCustomCertainInput] = useState<string>('60');
  const [reverseStrategy, setReverseStrategy] = useState<ReverseStrategy>('balanced');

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
      label: 'Custom setup',
      description: 'Set your own rules manually',
      keywords: ['custom', 'manual', 'own'],
    };

    const presetOptions: CustomSelectOption[] =
      ADMISSION_PRESETS_2026_2027.universities.map((uni, idx) => {
        const unitCountLabel =
          uni.units.length === 1 ? '1 unit' : `${uni.units.length} units`;
        const clusterSummary = uni.universities
          ? `${uni.universities.length} universities · ${uni.admission_system}`
          : uni.units.map((u) => u.unit).join(' · ');

        return {
          value: uni.id,
          label: `${uni.short_name} — ${uni.name}`,
          meta: unitCountLabel,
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
      const parts: string[] = [unit.exam_type];
      if (unit.total_marks !== null) parts.push(`${unit.total_marks} marks`);
      if (unit.mcq_count !== null) parts.push(`${unit.mcq_count} MCQs`);
      return {
        value: unit.unit,
        label: unit.unit,
        meta: unit.negative_marking === 0 ? '0 neg' : `-${unit.negative_marking}`,
        description: parts.join(' · '),
      };
    });
  }, [selectedUniversity]);

  const totalQuestionOptions: CustomSelectOption[] = useMemo(
    () => [
      ...TOTAL_QUESTION_PRESETS.map((preset) => ({
        value: String(preset),
        label: `${preset} Qs`,
      })),
      {
        value: 'custom',
        label: 'Custom',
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
        label: 'Custom',
        dividerBefore: true,
      },
    ],
    []
  );

  const negativeMarkOptions: CustomSelectOption[] = useMemo(
    () => [
      ...NEGATIVE_MARK_PRESETS.map((preset) => ({
        value: String(preset),
        label: preset === 0 ? '0 (None)' : `-${formatPresetNumber(preset)}`,
      })),
      {
        value: 'custom',
        label: 'Custom',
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
        label: 'Custom',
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

  const livePreview = useMemo(
    () => calculateScore(currentSettings, currentAnswers),
    [currentSettings, currentAnswers]
  );

  const reversePlan = useMemo(() => {
    const targetScore = parseDecimalInput(targetScoreInput);
    const customCertain = isAutoCertain ? null : parseIntegerInput(customCertainInput);
    return calculateReversePlan(
      currentSettings,
      targetScore,
      customCertain,
      reverseStrategy
    );
  }, [
    currentSettings,
    targetScoreInput,
    isAutoCertain,
    customCertainInput,
    reverseStrategy,
  ]);

  const markDirty = () => {
    if (result !== null) {
      setIsDirtySinceCalculation(true);
    }
  };

  const applyUnitToSettings = (unit: UniversityUnitPreset) => {
    const { settingsPatch } = resolveUnitPreset(unit);
    const nextTotal = settingsPatch.totalQuestions ?? currentSettings.totalQuestions;
    const nextMarks = settingsPatch.marksPerQuestion ?? currentSettings.marksPerQuestion;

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

    // Keep target score reasonable if max score drops below current target
    const nextMax = nextTotal * nextMarks;
    if (nextMax > 0 && parseDecimalInput(targetScoreInput) > nextMax) {
      setTargetScoreInput(String(Math.round(nextMax * 0.75)));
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

  const stepCustomCertain = (delta: number) => {
    const base = isAutoCertain
      ? reversePlan.suggestedAutoCertain
      : parseIntegerInput(customCertainInput);
    const maxQ = Math.max(0, Math.floor(currentSettings.totalQuestions));
    const next = Math.min(maxQ, Math.max(0, base + delta));
    setIsAutoCertain(false);
    setCustomCertainInput(String(next));
  };

  const handleApplyPlanToEstimator = () => {
    const nextAnswers: AnswerCounts = reversePlan.counts;
    setAnswersUI({
      certain: String(nextAnswers.certain),
      eliminatedTwo: String(nextAnswers.eliminatedTwo),
      eliminatedOne: String(nextAnswers.eliminatedOne),
      blindGuess: String(nextAnswers.blindGuess),
    });
    const computed = calculateScore(currentSettings, nextAnswers);
    setResult(computed);
    setIsDirtySinceCalculation(false);
    setMode('estimate');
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
    setTargetScoreInput(DEFAULT_TARGET_SCORE);
    setIsAutoCertain(true);
    setCustomCertainInput('60');
    setReverseStrategy('balanced');
  };

  const confidenceCategories: Array<{
    key: keyof AnswerInputState;
    title: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
    expectedPerQ: number;
  }> = [
    {
      key: 'certain',
      title: 'Certain answers',
      subtitle: '100% sure of the answer',
      icon: CheckCircle2,
      expectedPerQ: livePreview.breakdown[0].expectedPerQuestion,
    },
    {
      key: 'eliminatedTwo',
      title: 'Eliminated two',
      subtitle: `${Math.max(0, currentSettings.optionsPerQuestion - 2)} choices left`,
      icon: SlidersHorizontal,
      expectedPerQ: livePreview.breakdown[1].expectedPerQuestion,
    },
    {
      key: 'eliminatedOne',
      title: 'Eliminated one',
      subtitle: `${Math.max(0, currentSettings.optionsPerQuestion - 1)} choices left`,
      icon: HelpCircle,
      expectedPerQ: livePreview.breakdown[2].expectedPerQuestion,
    },
    {
      key: 'blindGuess',
      title: 'Blind guesses',
      subtitle: `All ${currentSettings.optionsPerQuestion} choices left`,
      icon: Shuffle,
      expectedPerQ: livePreview.breakdown[3].expectedPerQuestion,
    },
  ];

  const categoryIcons: Record<
    keyof AnswerCounts,
    React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>
  > = {
    certain: CheckCircle2,
    eliminatedTwo: SlidersHorizontal,
    eliminatedOne: HelpCircle,
    blindGuess: Shuffle,
  };

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 text-zinc-900 overflow-x-clip">
      {/* Three-Zone Header */}
      <header className="bg-white border-b border-zinc-200/80">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-8">
          <Link
            href="/"
            className="flex items-center gap-2 min-w-0 shrink"
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-700 text-white shrink-0">
              <Calculator className="w-4 h-4" aria-hidden={true} />
            </span>
            <span className="font-display text-sm sm:text-lg font-semibold tracking-tight text-zinc-900 truncate">
              Exam Mark Predictor
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden sm:flex items-center gap-6 text-sm font-medium text-zinc-600"
          >
            <Link href="/" className="text-zinc-900 whitespace-nowrap shrink-0">
              Calculator
            </Link>
            <Link
              href="/how-it-works"
              className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0"
            >
              How it works
            </Link>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Link
              href="/how-it-works"
              className="sm:hidden inline-flex items-center gap-1 min-h-[40px] px-2.5 py-2 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-100 text-xs font-medium text-zinc-700 transition-colors whitespace-nowrap shrink-0"
            >
              <HelpCircle className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden={true} />
              <span>Guide</span>
            </Link>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-2.5 sm:px-3.5 py-2 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-100 text-xs sm:text-sm font-medium text-zinc-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Core Workspace */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-9">
        {/* Compact Intro */}
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3"
        >
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900 text-balance">
              {mode === 'estimate'
                ? 'Predict your expected score'
                : 'Plan your target score'}
            </h1>
            <p className="mt-1 text-sm sm:text-base text-zinc-600">
              {mode === 'estimate'
                ? 'Select a preset or custom rules, then count your answers by confidence.'
                : 'Enter a target score to see how many questions to mark per confidence tier.'}
            </p>
          </div>
          <Link
            href="/how-it-works"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-800 hover:text-emerald-900 whitespace-nowrap shrink-0"
          >
            <span>How it works</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden={true} />
          </Link>
        </motion.div>

        {/* Core Calculator Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Preset + Exam Setup */}
          <motion.section
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: 0.03, ease: [0.16, 1, 0.3, 1] }}
            aria-labelledby="exam-setup-heading"
            className="lg:col-span-5 bg-white border border-zinc-200/80 rounded-2xl p-5 sm:p-6"
          >
            <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-zinc-200/80">
              <h2
                id="exam-setup-heading"
                className="font-display text-lg font-semibold text-zinc-900"
              >
                Exam setup
              </h2>
              <span className="text-xs text-zinc-500 whitespace-nowrap">
                2026–2027 BD Presets
              </span>
            </div>

            {/* University & Unit Presets */}
            <div className="mt-4 space-y-3.5">
              <div>
                <label
                  id="university-preset-label"
                  htmlFor="university-preset-select"
                  className="block text-sm font-medium text-zinc-800 mb-1.5"
                >
                  University preset
                </label>
                <CustomSelect
                  id="university-preset-select"
                  ariaLabelledBy="university-preset-label"
                  value={selectedUniversityId}
                  onChange={handleUniversityChange}
                  options={universityOptions}
                  placeholder="Custom setup"
                  searchable={true}
                  searchPlaceholder="Search DU, BUET, Medical, GST..."
                  emptyMessage="No matching university found"
                />
              </div>

              {selectedUniversity && (
                <div>
                  <label
                    id="unit-preset-label"
                    htmlFor="unit-preset-select"
                    className="block text-sm font-medium text-zinc-800 mb-1.5"
                  >
                    Unit / faculty
                  </label>
                  <CustomSelect
                    id="unit-preset-select"
                    ariaLabelledBy="unit-preset-label"
                    value={selectedUnit?.unit ?? ''}
                    onChange={handleUnitChange}
                    options={unitOptions}
                    placeholder="Select unit"
                  />
                </div>
              )}

              {selectedUniversity && selectedUnit && resolvedPreset && (
                <div className="space-y-2 pt-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-600">
                    <span className="font-medium text-zinc-900">
                      {selectedUniversity.short_name} · {selectedUnit.unit}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedUnit.exam_type}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {selectedUnit.total_marks !== null
                        ? `${selectedUnit.total_marks} marks`
                        : 'Marks N/A'}
                    </span>
                    {isPresetModified && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-700 font-medium">Edited</span>
                      </>
                    )}
                  </div>

                  {resolvedPreset.notes.length > 0 && (
                    <p
                      className={`text-xs leading-relaxed flex items-start gap-1.5 ${
                        resolvedPreset.isWrittenOnly ? 'text-amber-800' : 'text-zinc-500'
                      }`}
                    >
                      {resolvedPreset.isWrittenOnly ? (
                        <AlertTriangle
                          className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5"
                          aria-hidden={true}
                        />
                      ) : (
                        <Info
                          className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5"
                          aria-hidden={true}
                        />
                      )}
                      <span>{resolvedPreset.notes[0]}</span>
                    </p>
                  )}

                  {selectedUniversity.universities &&
                    selectedUniversity.universities.length > 0 && (
                      <div>
                        <button
                          type="button"
                          onClick={() =>
                            setShowClusterUniversities((prev) => !prev)
                          }
                          aria-expanded={showClusterUniversities}
                          className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800 hover:text-emerald-900 cursor-pointer"
                        >
                          <span>
                            {showClusterUniversities
                              ? `Hide ${selectedUniversity.universities.length} cluster universities`
                              : `View ${selectedUniversity.universities.length} cluster universities`}
                          </span>
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform duration-150 ${
                              showClusterUniversities ? 'rotate-180' : ''
                            }`}
                            aria-hidden={true}
                          />
                        </button>

                        {showClusterUniversities && (
                          <ul className="mt-2 max-h-36 overflow-y-auto grid grid-cols-1 gap-1 text-xs text-zinc-600 pt-2 border-t border-zinc-100">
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
            </div>

            {/* 2x2 Marking Rules */}
            <div className="mt-5 pt-5 border-t border-zinc-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Total Questions */}
              <div>
                <label
                  id="total-questions-label"
                  htmlFor="total-questions-select"
                  className="block text-xs font-medium text-zinc-700 mb-1.5"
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
                  <input
                    id="total-questions-custom"
                    aria-label="Custom total questions"
                    type="number"
                    step="any"
                    inputMode="decimal"
                    value={totalQuestionsUI.customValue}
                    onChange={(e) =>
                      handleCustomChange(setTotalQuestionsUI, e.target.value)
                    }
                    placeholder="e.g. 90"
                    className="mt-2 w-full min-h-[40px] rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-sm font-mono tabular-nums text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                  />
                )}
              </div>

              {/* Marks per Question */}
              <div>
                <label
                  id="marks-per-question-label"
                  htmlFor="marks-per-question-select"
                  className="block text-xs font-medium text-zinc-700 mb-1.5"
                >
                  Marks / Q <span className="font-mono text-zinc-400">(M)</span>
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
                  <input
                    id="marks-per-question-custom"
                    aria-label="Custom marks per question"
                    type="number"
                    step="any"
                    inputMode="decimal"
                    value={marksPerQuestionUI.customValue}
                    onChange={(e) =>
                      handleCustomChange(setMarksPerQuestionUI, e.target.value)
                    }
                    placeholder="e.g. 1.25"
                    className="mt-2 w-full min-h-[40px] rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-sm font-mono tabular-nums text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                  />
                )}
              </div>

              {/* Negative Mark */}
              <div>
                <label
                  id="negative-mark-label"
                  htmlFor="negative-mark-select"
                  className="block text-xs font-medium text-zinc-700 mb-1.5"
                >
                  Negative mark <span className="font-mono text-zinc-400">(W)</span>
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
                  <input
                    id="negative-mark-custom"
                    aria-label="Custom negative mark"
                    type="number"
                    step="any"
                    inputMode="decimal"
                    value={negativeMarkUI.customValue}
                    onChange={(e) =>
                      handleCustomChange(setNegativeMarkUI, e.target.value)
                    }
                    placeholder="e.g. 0.25"
                    className="mt-2 w-full min-h-[40px] rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-sm font-mono tabular-nums text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                  />
                )}
              </div>

              {/* Options per Question */}
              <div>
                <label
                  id="options-per-question-label"
                  htmlFor="options-per-question-select"
                  className="block text-xs font-medium text-zinc-700 mb-1.5"
                >
                  Options / Q <span className="font-mono text-zinc-400">(O)</span>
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
                  <input
                    id="options-per-question-custom"
                    aria-label="Custom options per question"
                    type="number"
                    step="1"
                    inputMode="numeric"
                    value={optionsPerQuestionUI.customValue}
                    onChange={(e) =>
                      handleCustomChange(setOptionsPerQuestionUI, e.target.value)
                    }
                    placeholder="e.g. 4"
                    className="mt-2 w-full min-h-[40px] rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-sm font-mono tabular-nums text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                  />
                )}
              </div>
            </div>
          </motion.section>

          {/* Right Column: Estimate Score OR Target Score */}
          <motion.section
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Calculator workspace"
            className="lg:col-span-7 bg-white border border-zinc-200/80 rounded-2xl p-5 sm:p-6"
          >
            {/* Mode Switch Header */}
            <div className="border-b border-zinc-200/80 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3">
              <div
                role="tablist"
                aria-label="Calculator mode"
                className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex items-center p-1 bg-zinc-100 rounded-xl"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'estimate'}
                  onClick={() => setMode('estimate')}
                  className={`min-h-[38px] px-3 sm:px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap text-center cursor-pointer ${
                    mode === 'estimate'
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  Estimate score
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'target'}
                  onClick={() => setMode('target')}
                  className={`min-h-[38px] px-3 sm:px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap text-center cursor-pointer ${
                    mode === 'target'
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  Target score
                </button>
              </div>

              <span className="text-xs font-mono tabular-nums text-zinc-500">
                Max score: {livePreview.maxPossibleScore.toFixed(2)}
              </span>
            </div>

            {mode === 'estimate' ? (
              <form onSubmit={handleCalculate} noValidate>
                <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
                  {confidenceCategories.map((cat) => {
                    const Icon = cat.icon;
                    const inputId = `answer-${cat.key}`;
                    return (
                      <div
                        key={cat.key}
                        className="flex flex-col justify-between pb-4 border-b border-zinc-100"
                      >
                        <div className="flex items-start justify-between gap-2">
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
                            <p className="mt-0.5 text-xs text-zinc-500">
                              {cat.subtitle}
                            </p>
                          </div>

                          <span
                            className={`text-xs font-mono tabular-nums shrink-0 ${
                              cat.expectedPerQ < 0
                                ? 'text-amber-700 font-medium'
                                : 'text-zinc-500'
                            }`}
                          >
                            {cat.expectedPerQ >= 0 ? '+' : ''}
                            {cat.expectedPerQ.toFixed(2)}/Q
                          </span>
                        </div>

                        <div className="mt-3 flex items-center gap-1.5">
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
                            aria-label={`${cat.title} question count`}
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
                    );
                  })}
                </div>

                {/* Attempt Summary + Primary CTA */}
                <div className="mt-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-zinc-600 mb-3.5">
                    <span>
                      Attempted:{' '}
                      <strong className="font-mono tabular-nums font-semibold text-zinc-900">
                        {livePreview.attemptedQuestions}
                      </strong>{' '}
                      /{' '}
                      <span className="font-mono tabular-nums">
                        {currentSettings.totalQuestions}
                      </span>
                    </span>
                    <span className="text-xs text-zinc-500 font-mono tabular-nums">
                      Skipped:{' '}
                      {currentSettings.totalQuestions - livePreview.attemptedQuestions}
                    </span>
                  </div>

                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 active:scale-[0.99] text-white text-sm font-medium transition-all whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2"
                  >
                    <span>Calculate score estimate</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden={true} />
                  </button>
                </div>
              </form>
            ) : (
              /* Reverse / Target Score Planner */
              <div className="mt-5 space-y-5">
                {/* Target Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Target Score Input */}
                  <div>
                    <label
                      htmlFor="target-score-input"
                      className="block text-sm font-medium text-zinc-800 mb-1.5"
                    >
                      Target score
                    </label>
                    <input
                      id="target-score-input"
                      type="number"
                      step="any"
                      inputMode="decimal"
                      value={targetScoreInput}
                      onChange={(e) => setTargetScoreInput(e.target.value)}
                      placeholder="e.g. 75"
                      className="w-full min-h-[44px] rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-sm font-mono font-medium tabular-nums text-zinc-900 hover:border-zinc-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                    />
                    <p className="mt-1 text-xs text-zinc-500 font-mono tabular-nums">
                      Out of {reversePlan.maxPossibleScore.toFixed(2)} marks
                    </p>
                  </div>

                  {/* Known Certain Answers */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="reverse-certain-input"
                        className="text-sm font-medium text-zinc-800"
                      >
                        Certain answers
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setIsAutoCertain((prev) => {
                            const next = !prev;
                            if (!next) {
                              setCustomCertainInput(
                                String(reversePlan.suggestedAutoCertain)
                              );
                            }
                            return next;
                          });
                        }}
                        className={`text-xs font-medium cursor-pointer ${
                          isAutoCertain
                            ? 'text-emerald-700'
                            : 'text-zinc-500 hover:text-zinc-800'
                        }`}
                      >
                        {isAutoCertain ? 'Auto' : 'Use auto'}
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => stepCustomCertain(-1)}
                        aria-label="Decrease certain answers"
                        className="inline-flex items-center justify-center w-11 h-11 shrink-0 rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                      >
                        <Minus className="w-4 h-4" aria-hidden={true} />
                      </button>

                      <input
                        id="reverse-certain-input"
                        type="number"
                        step="1"
                        inputMode="numeric"
                        value={
                          isAutoCertain
                            ? String(reversePlan.suggestedAutoCertain)
                            : customCertainInput
                        }
                        onChange={(e) => {
                          setIsAutoCertain(false);
                          setCustomCertainInput(e.target.value);
                        }}
                        className="w-full min-h-[44px] rounded-lg border border-zinc-200 bg-white px-3 py-2 text-center text-sm font-mono font-medium tabular-nums text-zinc-900 hover:border-zinc-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                      />

                      <button
                        type="button"
                        onClick={() => stepCustomCertain(1)}
                        aria-label="Increase certain answers"
                        className="inline-flex items-center justify-center w-11 h-11 shrink-0 rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                      >
                        <Plus className="w-4 h-4" aria-hidden={true} />
                      </button>
                    </div>

                    <p className="mt-1 text-xs text-zinc-500 font-mono tabular-nums">
                      Min certain needed: {reversePlan.minCertainNeeded}
                    </p>
                  </div>
                </div>

                {/* Mix Strategy Switch */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                  <span className="text-xs font-medium text-zinc-600">
                    Guessing mix
                  </span>
                  <div className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex items-center p-1 bg-zinc-100 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setReverseStrategy('balanced')}
                      className={`min-h-[36px] px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap text-center cursor-pointer ${
                        reverseStrategy === 'balanced'
                          ? 'bg-white text-zinc-900 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      Balanced (2 & 1)
                    </button>
                    <button
                      type="button"
                      onClick={() => setReverseStrategy('conservative')}
                      className={`min-h-[36px] px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap text-center cursor-pointer ${
                        reverseStrategy === 'conservative'
                          ? 'bg-white text-zinc-900 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      2-removed first
                    </button>
                  </div>
                </div>

                {/* Reachability Warning if needed */}
                {(reversePlan.isTargetExceedsMax ||
                  !reversePlan.isReachableWithCertain) && (
                  <div
                    role="status"
                    className="bg-amber-50 border border-amber-200/80 rounded-xl p-3 flex items-start gap-2.5 text-amber-900 text-xs sm:text-sm"
                  >
                    <AlertTriangle
                      className="w-4 h-4 text-amber-700 shrink-0 mt-0.5"
                      aria-hidden={true}
                    />
                    <span>
                      {reversePlan.isTargetExceedsMax
                        ? `Target exceeds maximum possible score (${reversePlan.maxPossibleScore.toFixed(
                            2
                          )}).`
                        : `With ${reversePlan.counts.certain} certain answers, max expected score is ${reversePlan.maxScoreWithCurrentCertain.toFixed(
                            2
                          )}. Need at least ${reversePlan.minCertainNeeded} certain answers.`}
                    </span>
                  </div>
                )}

                {/* Reverse Plan Output */}
                <div className="pt-4 border-t border-zinc-100">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                    <h3 className="text-sm font-semibold text-zinc-900">
                      Questions to mark
                    </h3>
                    <span className="text-xs font-mono tabular-nums text-emerald-800 font-medium">
                      Expected: {reversePlan.projectedScore.toFixed(2)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {reversePlan.breakdown.map((row) => {
                      const Icon = categoryIcons[row.key];
                      const shortLabel =
                        row.key === 'certain'
                          ? 'Certain'
                          : row.key === 'eliminatedTwo'
                          ? '2 removed'
                          : row.key === 'eliminatedOne'
                          ? '1 removed'
                          : 'Blind guess';
                      return (
                        <div
                          key={row.key}
                          className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3"
                        >
                          <div className="flex items-center gap-1.5 text-xs text-zinc-600">
                            <Icon
                              className="w-3.5 h-3.5 text-emerald-700 shrink-0"
                              aria-hidden={true}
                            />
                            <span className="truncate">{shortLabel}</span>
                          </div>
                          <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-zinc-900">
                            {row.count}
                          </p>
                          <p className="mt-0.5 font-mono text-xs tabular-nums text-zinc-500">
                            {row.subtotal >= 0 ? '+' : ''}
                            {row.subtotal.toFixed(2)}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                    <div className="text-xs sm:text-sm text-zinc-600 font-mono tabular-nums">
                      Mark{' '}
                      <strong className="text-zinc-900">
                        {reversePlan.attemptedQuestions}
                      </strong>{' '}
                      / {reversePlan.totalQuestions} · Skip{' '}
                      <strong className="text-zinc-900">
                        {reversePlan.skippedQuestions}
                      </strong>
                    </div>

                    <button
                      type="button"
                      onClick={handleApplyPlanToEstimator}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                    >
                      <span>Load into estimator</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </motion.section>
        </div>

        {/* Results Live Region (Estimate Mode) */}
        {mode === 'estimate' && (
          <section
            aria-live="polite"
            aria-atomic="true"
            aria-label="Score estimate results"
            className="mt-6"
          >
            <AnimatePresence mode="wait">
              {result !== null && (
                <motion.div
                  key="results-panel"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-4"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="font-display text-lg font-semibold text-zinc-900">
                      Estimated results
                    </h2>
                    {isDirtySinceCalculation && (
                      <span className="text-xs font-medium text-amber-700">
                        Inputs changed — calculate again to refresh
                      </span>
                    )}
                  </div>

                  {result.exceedsTotalQuestions && (
                    <div
                      role="status"
                      className="bg-amber-50 border border-amber-200/80 rounded-xl p-3.5 flex items-start gap-2.5 text-amber-900 text-sm"
                    >
                      <AlertTriangle
                        className="w-4 h-4 text-amber-700 shrink-0 mt-0.5"
                        aria-hidden={true}
                      />
                      <span>
                        Attempted count (
                        <span className="font-mono tabular-nums font-medium">
                          {result.attemptedQuestions}
                        </span>
                        ) exceeds total questions (
                        <span className="font-mono tabular-nums font-medium">
                          {currentSettings.totalQuestions}
                        </span>
                        ).
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-white border border-zinc-200/80 rounded-2xl p-5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-medium text-zinc-600">
                          Expected score
                        </h3>
                        <Target
                          className="w-4 h-4 text-emerald-700 shrink-0"
                          aria-hidden={true}
                        />
                      </div>
                      <p className="mt-1.5 font-mono text-2xl sm:text-3xl font-semibold tabular-nums tracking-tight text-emerald-800">
                        {result.expectedScore.toFixed(2)}
                      </p>
                      <p className="mt-1 text-xs sm:text-sm text-zinc-500">
                        Out of{' '}
                        <span className="font-mono tabular-nums">
                          {result.maxPossibleScore.toFixed(2)}
                        </span>{' '}
                        marks
                      </p>
                    </div>

                    <div className="bg-white border border-zinc-200/80 rounded-2xl p-5">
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
                        className={`mt-1.5 font-mono text-2xl sm:text-3xl font-semibold tabular-nums tracking-tight ${
                          result.skippedQuestions < 0
                            ? 'text-amber-700'
                            : 'text-zinc-900'
                        }`}
                      >
                        {result.skippedQuestions}
                      </p>
                      <p className="mt-1 text-xs sm:text-sm text-zinc-500">
                        <span className="font-mono tabular-nums">
                          {result.attemptedQuestions}
                        </span>{' '}
                        attempted
                      </p>
                    </div>

                    <div className="bg-white border border-zinc-200/80 rounded-2xl p-5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-medium text-zinc-600">
                          Success rate
                        </h3>
                        <Percent
                          className="w-4 h-4 text-zinc-500 shrink-0"
                          aria-hidden={true}
                        />
                      </div>
                      <p className="mt-1.5 font-mono text-2xl sm:text-3xl font-semibold tabular-nums tracking-tight text-zinc-900">
                        {result.successRate.toFixed(1)}%
                      </p>
                      <p className="mt-1 text-xs sm:text-sm text-zinc-500">
                        Expected vs. max score
                      </p>
                    </div>
                  </div>

                  <div className="bg-white border border-zinc-200/80 rounded-2xl p-5 sm:p-6">
                    <h3 className="font-display text-base font-semibold text-zinc-900 mb-3">
                      Breakdown by category
                    </h3>

                    {/* Mobile Stacked List */}
                    <div className="sm:hidden divide-y divide-zinc-100 text-sm">
                      {result.breakdown.map((row) => (
                        <div key={row.key} className="py-3 first:pt-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-medium text-zinc-900">
                              {row.label}
                            </span>
                            <span className="font-mono tabular-nums font-semibold text-zinc-900">
                              {row.subtotal >= 0 ? '+' : ''}
                              {row.subtotal.toFixed(2)}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center justify-between text-xs text-zinc-500 font-mono tabular-nums">
                            <span>
                              {row.count} Qs · {row.remainingChoices}{' '}
                              {row.remainingChoices === 1 ? 'choice' : 'choices'}
                            </span>
                            <span>
                              {row.expectedPerQuestion >= 0 ? '+' : ''}
                              {row.expectedPerQuestion.toFixed(2)} / Q
                            </span>
                          </div>
                        </div>
                      ))}
                      <div className="pt-3 flex items-baseline justify-between font-semibold text-zinc-900">
                        <span>Total ({result.attemptedQuestions} Qs)</span>
                        <span className="font-mono tabular-nums text-emerald-800">
                          {result.expectedScore.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    {/* Desktop Table */}
                    <div className="hidden sm:block overflow-x-auto">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-zinc-200/80 text-zinc-500">
                            <th className="py-2 pr-4 font-medium">Category</th>
                            <th className="py-2 px-4 font-medium text-right">Choices</th>
                            <th className="py-2 px-4 font-medium text-right">Count</th>
                            <th className="py-2 px-4 font-medium text-right">Expected / Q</th>
                            <th className="py-2 pl-4 font-medium text-right">Contribution</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                          {result.breakdown.map((row) => (
                            <tr key={row.key} className="text-zinc-800">
                              <td className="py-2.5 pr-4 font-medium">{row.label}</td>
                              <td className="py-2.5 px-4 text-right font-mono tabular-nums text-zinc-600">
                                {row.remainingChoices}
                              </td>
                              <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                                {row.count}
                              </td>
                              <td className="py-2.5 px-4 text-right font-mono tabular-nums text-zinc-600">
                                {row.expectedPerQuestion >= 0 ? '+' : ''}
                                {row.expectedPerQuestion.toFixed(2)}
                              </td>
                              <td className="py-2.5 pl-4 text-right font-mono tabular-nums font-medium text-zinc-900">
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
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
