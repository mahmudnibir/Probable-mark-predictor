'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  HelpCircle,
  Info,
  Minus,
  MinusCircle,
  Percent,
  Plus,
  RotateCcw,
  Share2,
  Shuffle,
  SlidersHorizontal,
  Target,
  Trash2,
} from 'lucide-react';
import CustomSelect, { CustomSelectOption } from '@/components/CustomSelect';
import OfflineIndicator from '@/components/OfflineIndicator';
import PWAInstallButton from '@/components/PWAInstallButton';
import SiteFooter from '@/components/SiteFooter';
import {
  aggregateSubjectCounts,
  AnswerCounts,
  calculateGpaMerit,
  calculateReversePlan,
  calculateScore,
  calculateSubjectResults,
  DEFAULT_ANSWER_COUNTS,
  DEFAULT_EXAM_SETTINGS,
  ExamSettings,
  getDefaultSubjectsForPreset,
  getRecommendedGpaRuleId,
  GPA_RULE_PRESETS,
  MARKS_PER_QUESTION_PRESETS,
  NEGATIVE_MARK_PRESETS,
  OPTIONS_PER_QUESTION_PRESETS,
  parseDecimalInput,
  parseIntegerInput,
  parseOptionsInput,
  ReverseStrategy,
  ScoreResult,
  SubjectInputRow,
  SubjectResultRow,
  TOTAL_QUESTION_PRESETS,
} from '@/lib/calculator';
import { TRANSLATIONS, useLanguage } from '@/lib/i18n';
import {
  ADMISSION_PRESETS_2026_2027,
  resolveUnitPreset,
  UniversityPreset,
  UniversityUnitPreset,
} from '@/lib/presets';

type PredictorMode = 'estimate' | 'target';
type EntryMode = 'quick' | 'subjects';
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

type PersistedState = {
  mode: PredictorMode;
  entryMode: EntryMode;
  selectedUniversityId: string;
  selectedUnitName: string;
  isPresetModified: boolean;
  totalQuestionsUI: SettingFieldState;
  marksPerQuestionUI: SettingFieldState;
  negativeMarkUI: SettingFieldState;
  optionsPerQuestionUI: SettingFieldState;
  answersUI: AnswerInputState;
  subjects: SubjectInputRow[];
  isSubjectsCustomized: boolean;
  gpaEnabled: boolean;
  gpaRuleId: string;
  sscGpaInput: string;
  hscGpaInput: string;
  customSscMultInput: string;
  customHscMultInput: string;
  targetScoreInput: string;
  isAutoCertain: boolean;
  customCertainInput: string;
  reverseStrategy: ReverseStrategy;
  hasResult: boolean;
};

const STATE_STORAGE_KEY = 'exam-predictor-state-v1';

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

function fieldToSettings(
  tq: SettingFieldState,
  mq: SettingFieldState,
  nm: SettingFieldState,
  oq: SettingFieldState
): ExamSettings {
  return {
    totalQuestions:
      tq.mode === 'custom'
        ? parseDecimalInput(tq.customValue)
        : parseDecimalInput(tq.presetValue),
    marksPerQuestion:
      mq.mode === 'custom'
        ? parseDecimalInput(mq.customValue)
        : parseDecimalInput(mq.presetValue),
    negativeMark:
      nm.mode === 'custom'
        ? parseDecimalInput(nm.customValue)
        : parseDecimalInput(nm.presetValue),
    optionsPerQuestion:
      oq.mode === 'custom'
        ? parseOptionsInput(oq.customValue)
        : parseOptionsInput(oq.presetValue),
  };
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export default function ExamPredictor() {
  const [lang, setLang] = useLanguage();
  const t = TRANSLATIONS[lang];

  const [isHydrated, setIsHydrated] = useState(false);
  const [mode, setMode] = useState<PredictorMode>('estimate');
  const [entryMode, setEntryMode] = useState<EntryMode>('quick');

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
  const [subjects, setSubjects] = useState<SubjectInputRow[]>(() =>
    getDefaultSubjectsForPreset('custom')
  );
  const [isSubjectsCustomized, setIsSubjectsCustomized] = useState(false);

  // Optional GPA merit state
  const [gpaEnabled, setGpaEnabled] = useState(false);
  const [gpaRuleId, setGpaRuleId] = useState<string>('bd-100');
  const [sscGpaInput, setSscGpaInput] = useState<string>('5.00');
  const [hscGpaInput, setHscGpaInput] = useState<string>('5.00');
  const [customSscMultInput, setCustomSscMultInput] = useState<string>('10');
  const [customHscMultInput, setCustomHscMultInput] = useState<string>('10');

  const [result, setResult] = useState<ScoreResult | null>(null);
  const [calculatedSubjects, setCalculatedSubjects] = useState<SubjectResultRow[] | null>(
    null
  );
  const [isDirtySinceCalculation, setIsDirtySinceCalculation] = useState(false);

  // Reverse / Target Score mode state
  const [targetScoreInput, setTargetScoreInput] = useState<string>(DEFAULT_TARGET_SCORE);
  const [isAutoCertain, setIsAutoCertain] = useState<boolean>(true);
  const [customCertainInput, setCustomCertainInput] = useState<string>('60');
  const [reverseStrategy, setReverseStrategy] = useState<ReverseStrategy>('balanced');

  // Copy feedback
  const [copiedType, setCopiedType] = useState<'summary' | 'link' | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  // Hydrate from URL query params first, then localStorage
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const search = window.location.search;
        const params = new URLSearchParams(search);
        const hasShareParams =
          params.has('tq') ||
          params.has('c') ||
          params.has('subs') ||
          params.has('u') ||
          params.has('ts');

        if (hasShareParams) {
          const uniId = params.get('u') || 'custom';
          const unitName = params.get('un') || '';
          const nextMode: PredictorMode = params.get('m') === 'target' ? 'target' : 'estimate';
          const nextEntryMode: EntryMode =
            params.get('em') === 'subjects' ? 'subjects' : 'quick';

          const tq = toFieldState(
            parseDecimalInput(params.get('tq') || String(DEFAULT_EXAM_SETTINGS.totalQuestions)),
            TOTAL_QUESTION_PRESETS
          );
          const mq = toFieldState(
            parseDecimalInput(
              params.get('mq') || String(DEFAULT_EXAM_SETTINGS.marksPerQuestion)
            ),
            MARKS_PER_QUESTION_PRESETS
          );
          const nm = toFieldState(
            parseDecimalInput(params.get('nm') || String(DEFAULT_EXAM_SETTINGS.negativeMark)),
            NEGATIVE_MARK_PRESETS
          );
          const oq = toFieldState(
            parseOptionsInput(
              params.get('oq') || String(DEFAULT_EXAM_SETTINGS.optionsPerQuestion)
            ),
            OPTIONS_PER_QUESTION_PRESETS
          );

          const nextAnswers: AnswerInputState = {
            certain: String(parseIntegerInput(params.get('c') || '0')),
            eliminatedTwo: String(parseIntegerInput(params.get('e2') || '0')),
            eliminatedOne: String(parseIntegerInput(params.get('e1') || '0')),
            blindGuess: String(parseIntegerInput(params.get('b') || '0')),
          };

          let nextSubjects = getDefaultSubjectsForPreset(uniId);
          let subjectsCustom = false;
          const rawSubs = params.get('subs');
          if (rawSubs) {
            try {
              const parsed = JSON.parse(rawSubs);
              if (Array.isArray(parsed) && parsed.length > 0) {
                nextSubjects = parsed.map((item, idx) => ({
                  id: `sub-${idx + 1}`,
                  name: typeof item?.[0] === 'string' ? item[0] : `Subject ${idx + 1}`,
                  certain: String(parseIntegerInput(String(item?.[1] ?? '0'))),
                  eliminatedTwo: String(parseIntegerInput(String(item?.[2] ?? '0'))),
                  eliminatedOne: String(parseIntegerInput(String(item?.[3] ?? '0'))),
                  blindGuess: String(parseIntegerInput(String(item?.[4] ?? '0'))),
                }));
                subjectsCustom = true;
              }
            } catch {
              // Ignore malformed subs param
            }
          }

          setSelectedUniversityId(uniId);
          setSelectedUnitName(unitName);
          setMode(nextMode);
          setEntryMode(nextEntryMode);
          setTotalQuestionsUI(tq);
          setMarksPerQuestionUI(mq);
          setNegativeMarkUI(nm);
          setOptionsPerQuestionUI(oq);
          setAnswersUI(nextAnswers);
          setSubjects(nextSubjects);
          setIsSubjectsCustomized(subjectsCustom);

          if (params.get('ge') === '1') {
            setGpaEnabled(true);
            setGpaRuleId(params.get('gr') || getRecommendedGpaRuleId(uniId));
            setSscGpaInput(params.get('sg') || '5.00');
            setHscGpaInput(params.get('hg') || '5.00');
            if (params.get('sm')) setCustomSscMultInput(params.get('sm') || '10');
            if (params.get('hm')) setCustomHscMultInput(params.get('hm') || '10');
          }

          if (params.has('ts')) setTargetScoreInput(params.get('ts') || DEFAULT_TARGET_SCORE);
          if (params.has('ac')) setIsAutoCertain(params.get('ac') !== '0');
          if (params.has('cc')) setCustomCertainInput(params.get('cc') || '60');
          if (params.get('rs') === 'conservative') setReverseStrategy('conservative');

          const settings = fieldToSettings(tq, mq, nm, oq);
          const counts: AnswerCounts =
            nextEntryMode === 'subjects'
              ? aggregateSubjectCounts(nextSubjects)
              : {
                  certain: parseIntegerInput(nextAnswers.certain),
                  eliminatedTwo: parseIntegerInput(nextAnswers.eliminatedTwo),
                  eliminatedOne: parseIntegerInput(nextAnswers.eliminatedOne),
                  blindGuess: parseIntegerInput(nextAnswers.blindGuess),
                };

          if (nextMode === 'estimate') {
            setResult(calculateScore(settings, counts));
            setCalculatedSubjects(
              nextEntryMode === 'subjects'
                ? calculateSubjectResults(settings, nextSubjects)
                : null
            );
          }

          setIsHydrated(true);
          return;
        }

        const rawSaved = window.localStorage.getItem(STATE_STORAGE_KEY);
        if (rawSaved) {
          const saved = JSON.parse(rawSaved) as Partial<PersistedState>;
          if (saved.mode === 'estimate' || saved.mode === 'target') setMode(saved.mode);
          if (saved.entryMode === 'quick' || saved.entryMode === 'subjects') {
            setEntryMode(saved.entryMode);
          }
          if (typeof saved.selectedUniversityId === 'string') {
            setSelectedUniversityId(saved.selectedUniversityId);
          }
          if (typeof saved.selectedUnitName === 'string') {
            setSelectedUnitName(saved.selectedUnitName);
          }
          if (typeof saved.isPresetModified === 'boolean') {
            setIsPresetModified(saved.isPresetModified);
          }
          if (saved.totalQuestionsUI) setTotalQuestionsUI(saved.totalQuestionsUI);
          if (saved.marksPerQuestionUI) setMarksPerQuestionUI(saved.marksPerQuestionUI);
          if (saved.negativeMarkUI) setNegativeMarkUI(saved.negativeMarkUI);
          if (saved.optionsPerQuestionUI) setOptionsPerQuestionUI(saved.optionsPerQuestionUI);
          if (saved.answersUI) setAnswersUI(saved.answersUI);
          if (Array.isArray(saved.subjects) && saved.subjects.length > 0) {
            setSubjects(saved.subjects);
          }
          if (typeof saved.isSubjectsCustomized === 'boolean') {
            setIsSubjectsCustomized(saved.isSubjectsCustomized);
          }
          if (typeof saved.gpaEnabled === 'boolean') setGpaEnabled(saved.gpaEnabled);
          if (typeof saved.gpaRuleId === 'string') setGpaRuleId(saved.gpaRuleId);
          if (typeof saved.sscGpaInput === 'string') setSscGpaInput(saved.sscGpaInput);
          if (typeof saved.hscGpaInput === 'string') setHscGpaInput(saved.hscGpaInput);
          if (typeof saved.customSscMultInput === 'string') {
            setCustomSscMultInput(saved.customSscMultInput);
          }
          if (typeof saved.customHscMultInput === 'string') {
            setCustomHscMultInput(saved.customHscMultInput);
          }
          if (typeof saved.targetScoreInput === 'string') {
            setTargetScoreInput(saved.targetScoreInput);
          }
          if (typeof saved.isAutoCertain === 'boolean') {
            setIsAutoCertain(saved.isAutoCertain);
          }
          if (typeof saved.customCertainInput === 'string') {
            setCustomCertainInput(saved.customCertainInput);
          }
          if (
            saved.reverseStrategy === 'balanced' ||
            saved.reverseStrategy === 'conservative'
          ) {
            setReverseStrategy(saved.reverseStrategy);
          }

          if (saved.hasResult && saved.totalQuestionsUI && saved.marksPerQuestionUI && saved.negativeMarkUI && saved.optionsPerQuestionUI) {
            const settings = fieldToSettings(
              saved.totalQuestionsUI,
              saved.marksPerQuestionUI,
              saved.negativeMarkUI,
              saved.optionsPerQuestionUI
            );
            const savedEntryMode = saved.entryMode === 'subjects' ? 'subjects' : 'quick';
            const savedSubjects =
              Array.isArray(saved.subjects) && saved.subjects.length > 0
                ? saved.subjects
                : getDefaultSubjectsForPreset('custom');
            const savedAnswers = saved.answersUI ?? INITIAL_ANSWERS_UI;
            const counts: AnswerCounts =
              savedEntryMode === 'subjects'
                ? aggregateSubjectCounts(savedSubjects)
                : {
                    certain: parseIntegerInput(savedAnswers.certain),
                    eliminatedTwo: parseIntegerInput(savedAnswers.eliminatedTwo),
                    eliminatedOne: parseIntegerInput(savedAnswers.eliminatedOne),
                    blindGuess: parseIntegerInput(savedAnswers.blindGuess),
                  };

            setResult(calculateScore(settings, counts));
            setCalculatedSubjects(
              savedEntryMode === 'subjects'
                ? calculateSubjectResults(settings, savedSubjects)
                : null
            );
          }
        }
      } catch {
        // Ignore invalid storage/URL payloads
      }
      setIsHydrated(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  // Auto-save to localStorage once hydrated
  useEffect(() => {
    if (!isHydrated) return;
    const payload: PersistedState = {
      mode,
      entryMode,
      selectedUniversityId,
      selectedUnitName,
      isPresetModified,
      totalQuestionsUI,
      marksPerQuestionUI,
      negativeMarkUI,
      optionsPerQuestionUI,
      answersUI,
      subjects,
      isSubjectsCustomized,
      gpaEnabled,
      gpaRuleId,
      sscGpaInput,
      hscGpaInput,
      customSscMultInput,
      customHscMultInput,
      targetScoreInput,
      isAutoCertain,
      customCertainInput,
      reverseStrategy,
      hasResult: result !== null,
    };
    try {
      window.localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    isHydrated,
    mode,
    entryMode,
    selectedUniversityId,
    selectedUnitName,
    isPresetModified,
    totalQuestionsUI,
    marksPerQuestionUI,
    negativeMarkUI,
    optionsPerQuestionUI,
    answersUI,
    subjects,
    isSubjectsCustomized,
    gpaEnabled,
    gpaRuleId,
    sscGpaInput,
    hscGpaInput,
    customSscMultInput,
    customHscMultInput,
    targetScoreInput,
    isAutoCertain,
    customCertainInput,
    reverseStrategy,
    result,
  ]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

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
      label: t.customSetup,
      description:
        lang === 'bn'
          ? 'নিজস্ব প্রশ্ন সংখ্যা ও নেগেটিভ মার্ক সেট করুন'
          : 'Set your own rules manually',
      keywords: ['custom', 'manual', 'own'],
    };

    const presetOptions: CustomSelectOption[] =
      ADMISSION_PRESETS_2026_2027.universities.map((uni, idx) => {
        const unitCountLabel =
          lang === 'bn'
            ? `${uni.units.length} ইউনিট`
            : uni.units.length === 1
            ? '1 unit'
            : `${uni.units.length} units`;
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
  }, [lang, t.customSetup]);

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
        label: lang === 'bn' ? `${preset}টি প্রশ্ন` : `${preset} Qs`,
      })),
      {
        value: 'custom',
        label: lang === 'bn' ? 'নিজস্ব' : 'Custom',
        dividerBefore: true,
      },
    ],
    [lang]
  );

  const marksPerQuestionOptions: CustomSelectOption[] = useMemo(
    () => [
      ...MARKS_PER_QUESTION_PRESETS.map((preset) => ({
        value: String(preset),
        label:
          lang === 'bn'
            ? `${preset} নম্বর`
            : `${preset} ${preset === 1 ? 'mark' : 'marks'}`,
      })),
      {
        value: 'custom',
        label: lang === 'bn' ? 'নিজস্ব' : 'Custom',
        dividerBefore: true,
      },
    ],
    [lang]
  );

  const negativeMarkOptions: CustomSelectOption[] = useMemo(
    () => [
      ...NEGATIVE_MARK_PRESETS.map((preset) => ({
        value: String(preset),
        label:
          preset === 0
            ? lang === 'bn'
              ? '০ (নেই)'
              : '0 (None)'
            : `-${formatPresetNumber(preset)}`,
      })),
      {
        value: 'custom',
        label: lang === 'bn' ? 'নিজস্ব' : 'Custom',
        dividerBefore: true,
      },
    ],
    [lang]
  );

  const optionsPerQuestionOptions: CustomSelectOption[] = useMemo(
    () => [
      ...OPTIONS_PER_QUESTION_PRESETS.map((preset) => ({
        value: String(preset),
        label: lang === 'bn' ? `${preset}টি অপশন` : `${preset} options`,
      })),
      {
        value: 'custom',
        label: lang === 'bn' ? 'নিজস্ব' : 'Custom',
        dividerBefore: true,
      },
    ],
    [lang]
  );

  const gpaRuleOptions: CustomSelectOption[] = useMemo(
    () =>
      GPA_RULE_PRESETS.map((rule) => ({
        value: rule.id,
        label:
          rule.id === 'custom' && lang === 'bn' ? 'নিজস্ব গুণিতক' : rule.label,
        dividerBefore: rule.id === 'custom',
      })),
    [lang]
  );

  const currentSettings: ExamSettings = useMemo(
    () =>
      fieldToSettings(
        totalQuestionsUI,
        marksPerQuestionUI,
        negativeMarkUI,
        optionsPerQuestionUI
      ),
    [totalQuestionsUI, marksPerQuestionUI, negativeMarkUI, optionsPerQuestionUI]
  );

  const currentAnswers: AnswerCounts = useMemo(() => {
    if (entryMode === 'subjects') {
      return aggregateSubjectCounts(subjects);
    }
    return {
      certain: parseIntegerInput(answersUI.certain),
      eliminatedTwo: parseIntegerInput(answersUI.eliminatedTwo),
      eliminatedOne: parseIntegerInput(answersUI.eliminatedOne),
      blindGuess: parseIntegerInput(answersUI.blindGuess),
    };
  }, [entryMode, answersUI, subjects]);

  const livePreview = useMemo(
    () => calculateScore(currentSettings, currentAnswers),
    [currentSettings, currentAnswers]
  );

  const liveSubjectPreviews = useMemo(
    () => calculateSubjectResults(currentSettings, subjects),
    [currentSettings, subjects]
  );

  const gpaMerit = useMemo(() => {
    const activeRule =
      GPA_RULE_PRESETS.find((r) => r.id === gpaRuleId) ?? GPA_RULE_PRESETS[0];
    const m1 =
      gpaRuleId === 'custom'
        ? parseDecimalInput(customSscMultInput)
        : activeRule.sscMultiplier;
    const m2 =
      gpaRuleId === 'custom'
        ? parseDecimalInput(customHscMultInput)
        : activeRule.hscMultiplier;

    return calculateGpaMerit(
      parseDecimalInput(sscGpaInput),
      parseDecimalInput(hscGpaInput),
      m1,
      m2
    );
  }, [gpaRuleId, sscGpaInput, hscGpaInput, customSscMultInput, customHscMultInput]);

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
      if (!isSubjectsCustomized) {
        setSubjects(getDefaultSubjectsForPreset('custom'));
      }
      if (gpaRuleId !== 'custom') {
        setGpaRuleId('bd-100');
      }
      return;
    }

    const uni = ADMISSION_PRESETS_2026_2027.universities.find((u) => u.id === uniId);
    if (!uni) return;

    const firstUnit = uni.units[0];
    setSelectedUniversityId(uni.id);
    setSelectedUnitName(firstUnit?.unit ?? '');
    if (!isSubjectsCustomized) {
      setSubjects(getDefaultSubjectsForPreset(uni.id));
    }
    if (gpaRuleId !== 'custom') {
      setGpaRuleId(getRecommendedGpaRuleId(uni.id));
    }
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

  const handleSubjectFieldChange = (
    id: string,
    field: keyof Omit<SubjectInputRow, 'id'>,
    value: string
  ) => {
    markDirty();
    setIsSubjectsCustomized(true);
    setSubjects((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  };

  const handleAddSubject = () => {
    markDirty();
    setIsSubjectsCustomized(true);
    const nextNumber = subjects.length + 1;
    setSubjects((prev) => [
      ...prev,
      {
        id: `sub-${Date.now()}-${nextNumber}`,
        name: lang === 'bn' ? `বিষয় ${nextNumber}` : `Subject ${nextNumber}`,
        certain: '0',
        eliminatedTwo: '0',
        eliminatedOne: '0',
        blindGuess: '0',
      },
    ]);
  };

  const handleRemoveSubject = (id: string) => {
    if (subjects.length <= 1) return;
    markDirty();
    setIsSubjectsCustomized(true);
    setSubjects((prev) => prev.filter((row) => row.id !== id));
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
    setEntryMode('quick');
    setAnswersUI({
      certain: String(nextAnswers.certain),
      eliminatedTwo: String(nextAnswers.eliminatedTwo),
      eliminatedOne: String(nextAnswers.eliminatedOne),
      blindGuess: String(nextAnswers.blindGuess),
    });
    const computed = calculateScore(currentSettings, nextAnswers);
    setResult(computed);
    setCalculatedSubjects(null);
    setIsDirtySinceCalculation(false);
    setMode('estimate');
  };

  const handleCalculate = (e: React.FormEvent) => {
    e.preventDefault();
    const computed = calculateScore(currentSettings, currentAnswers);
    setResult(computed);
    setCalculatedSubjects(
      entryMode === 'subjects'
        ? calculateSubjectResults(currentSettings, subjects)
        : null
    );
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
    setEntryMode('quick');
    setAnswersUI(INITIAL_ANSWERS_UI);
    setSubjects(getDefaultSubjectsForPreset('custom'));
    setIsSubjectsCustomized(false);
    setGpaEnabled(false);
    setGpaRuleId('bd-100');
    setSscGpaInput('5.00');
    setHscGpaInput('5.00');
    setCustomSscMultInput('10');
    setCustomHscMultInput('10');
    setResult(null);
    setCalculatedSubjects(null);
    setIsDirtySinceCalculation(false);
    setTargetScoreInput(DEFAULT_TARGET_SCORE);
    setIsAutoCertain(true);
    setCustomCertainInput('60');
    setReverseStrategy('balanced');
    setCopiedType(null);
    try {
      window.localStorage.removeItem(STATE_STORAGE_KEY);
      if (window.location.search) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    } catch {
      // Ignore storage/history errors
    }
  };

  const triggerCopiedState = (type: 'summary' | 'link') => {
    setCopiedType(type);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedType(null);
    }, 2000);
  };

  const handleCopySummary = async () => {
    if (!result) return;
    const presetLine =
      selectedUniversity && selectedUnit
        ? `${selectedUniversity.short_name} · ${selectedUnit.unit}`
        : t.customSetup;

    const lines: string[] = [
      `${t.brand} (${presetLine})`,
      `${t.expectedScoreCard}: ${result.expectedScore.toFixed(2)} / ${result.maxPossibleScore.toFixed(2)}`,
    ];

    if (result.standardDeviation > 0) {
      lines.push(
        `${t.likelyRange}: ${result.likelyLow.toFixed(2)} – ${result.likelyHigh.toFixed(2)}`
      );
    }

    lines.push(
      `${t.attempted}: ${result.attemptedQuestions} / ${currentSettings.totalQuestions} · ${t.skipped}: ${result.skippedQuestions}`,
      `${t.successRateCard}: ${result.successRate.toFixed(1)}%`
    );

    if (gpaEnabled) {
      const combined = result.expectedScore + gpaMerit.gpaScore;
      const combinedMax = result.maxPossibleScore + gpaMerit.maxGpaScore;
      lines.push(
        `${t.combinedMeritCard}: ${combined.toFixed(2)} / ${combinedMax.toFixed(2)} (${t.mcqPlusGpa
          .replace('{m}', result.expectedScore.toFixed(2))
          .replace('{g}', gpaMerit.gpaScore.toFixed(2))})`
      );
    }

    if (calculatedSubjects && calculatedSubjects.length > 0) {
      lines.push('', `${t.breakdownBySubject}:`);
      for (const sub of calculatedSubjects) {
        lines.push(
          `- ${sub.name}: ${sub.expectedScore.toFixed(2)} (${sub.attempted} Qs)`
        );
      }
    }

    const ok = await copyTextToClipboard(lines.join('\n'));
    if (ok) triggerCopiedState('summary');
  };

  const handleCopyShareLink = async () => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    if (selectedUniversityId !== 'custom') {
      params.set('u', selectedUniversityId);
      if (selectedUnitName) params.set('un', selectedUnitName);
    }
    params.set('m', mode);
    params.set('em', entryMode);
    params.set('tq', String(currentSettings.totalQuestions));
    params.set('mq', String(currentSettings.marksPerQuestion));
    params.set('nm', String(currentSettings.negativeMark));
    params.set('oq', String(currentSettings.optionsPerQuestion));

    if (entryMode === 'subjects') {
      const compactSubs = subjects.map((s) => [
        s.name,
        parseIntegerInput(s.certain),
        parseIntegerInput(s.eliminatedTwo),
        parseIntegerInput(s.eliminatedOne),
        parseIntegerInput(s.blindGuess),
      ]);
      params.set('subs', JSON.stringify(compactSubs));
    } else {
      params.set('c', String(parseIntegerInput(answersUI.certain)));
      params.set('e2', String(parseIntegerInput(answersUI.eliminatedTwo)));
      params.set('e1', String(parseIntegerInput(answersUI.eliminatedOne)));
      params.set('b', String(parseIntegerInput(answersUI.blindGuess)));
    }

    if (gpaEnabled) {
      params.set('ge', '1');
      params.set('gr', gpaRuleId);
      params.set('sg', sscGpaInput);
      params.set('hg', hscGpaInput);
      if (gpaRuleId === 'custom') {
        params.set('sm', customSscMultInput);
        params.set('hm', customHscMultInput);
      }
    }

    if (mode === 'target') {
      params.set('ts', targetScoreInput);
      params.set('ac', isAutoCertain ? '1' : '0');
      params.set('cc', customCertainInput);
      params.set('rs', reverseStrategy);
    }

    const shareUrl = `${window.location.origin}${window.location.pathname}?${params.toString()}`;
    const ok = await copyTextToClipboard(shareUrl);
    if (ok) triggerCopiedState('link');
  };

  const categoryTitles: Record<keyof AnswerCounts, string> = {
    certain: t.certainTitle,
    eliminatedTwo: t.elimTwoTitle,
    eliminatedOne: t.elimOneTitle,
    blindGuess: t.blindTitle,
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
      title: t.certainTitle,
      subtitle: t.certainSubtitle,
      icon: CheckCircle2,
      expectedPerQ: livePreview.breakdown[0].expectedPerQuestion,
    },
    {
      key: 'eliminatedTwo',
      title: t.elimTwoTitle,
      subtitle: `${Math.max(0, currentSettings.optionsPerQuestion - 2)} ${t.choicesLeft}`,
      icon: SlidersHorizontal,
      expectedPerQ: livePreview.breakdown[1].expectedPerQuestion,
    },
    {
      key: 'eliminatedOne',
      title: t.elimOneTitle,
      subtitle: `${Math.max(0, currentSettings.optionsPerQuestion - 1)} ${t.choicesLeft}`,
      icon: HelpCircle,
      expectedPerQ: livePreview.breakdown[2].expectedPerQuestion,
    },
    {
      key: 'blindGuess',
      title: t.blindTitle,
      subtitle: t.allChoicesLeft.replace(
        '{n}',
        String(currentSettings.optionsPerQuestion)
      ),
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
        <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-6">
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
            <Link href="/" className="text-zinc-900 whitespace-nowrap shrink-0">
              {t.navCalculator}
            </Link>
            <Link
              href="/how-it-works"
              className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navHowItWorks}
            </Link>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'bn' : 'en')}
              aria-label="Switch language"
              className="inline-flex items-center justify-center min-h-[38px] px-2.5 py-1.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-100 text-xs font-medium text-zinc-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
            >
              {lang === 'en' ? 'বাং' : 'EN'}
            </button>

            <PWAInstallButton lang={lang} />

            <Link
              href="/how-it-works"
              aria-label={t.navHowItWorks}
              title={t.navHowItWorks}
              className="md:hidden inline-flex items-center justify-center min-w-[38px] min-h-[38px] px-2 sm:px-2.5 py-1.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-100 text-xs font-medium text-zinc-700 transition-colors whitespace-nowrap shrink-0"
            >
              <HelpCircle className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden={true} />
              <span className="hidden sm:inline ml-1">{t.navGuideShort}</span>
            </Link>

            <button
              type="button"
              onClick={handleReset}
              aria-label={t.reset}
              title={t.reset}
              className="inline-flex items-center justify-center gap-1.5 min-w-[38px] min-h-[38px] px-2.5 sm:px-3.5 py-1.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-100 text-xs sm:text-sm font-medium text-zinc-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
              <span className="hidden sm:inline">{t.reset}</span>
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
              {mode === 'estimate' ? t.estimateHeading : t.targetHeading}
            </h1>
            <p className="mt-1 text-sm sm:text-base text-zinc-600">
              {mode === 'estimate' ? t.estimateSubtitle : t.targetSubtitle}
            </p>
          </div>
          <Link
            href="/how-it-works"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-800 hover:text-emerald-900 whitespace-nowrap shrink-0"
          >
            <span>{t.navHowItWorks}</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden={true} />
          </Link>
        </motion.div>

        {/* Core Calculator Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Preset + Exam Setup + Optional GPA Merit */}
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
                {t.examSetup}
              </h2>
              <span className="text-xs text-zinc-500 whitespace-nowrap">
                {t.presetsTag}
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
                  {t.universityPreset}
                </label>
                <CustomSelect
                  id="university-preset-select"
                  ariaLabelledBy="university-preset-label"
                  value={selectedUniversityId}
                  onChange={handleUniversityChange}
                  options={universityOptions}
                  placeholder={t.customSetup}
                  searchable={true}
                  searchPlaceholder={t.searchPresetPlaceholder}
                  emptyMessage={t.noMatchingUni}
                />
              </div>

              {selectedUniversity && (
                <div>
                  <label
                    id="unit-preset-label"
                    htmlFor="unit-preset-select"
                    className="block text-sm font-medium text-zinc-800 mb-1.5"
                  >
                    {t.unitFaculty}
                  </label>
                  <CustomSelect
                    id="unit-preset-select"
                    ariaLabelledBy="unit-preset-label"
                    value={selectedUnit?.unit ?? ''}
                    onChange={handleUnitChange}
                    options={unitOptions}
                    placeholder={t.selectUnit}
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
                        <span className="text-amber-700 font-medium">{t.edited}</span>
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
                              ? lang === 'bn'
                                ? `${selectedUniversity.universities.length}টি গুচ্ছ বিশ্ববিদ্যালয় লুকান`
                                : `Hide ${selectedUniversity.universities.length} cluster universities`
                              : lang === 'bn'
                              ? `${selectedUniversity.universities.length}টি গুচ্ছ বিশ্ববিদ্যালয় দেখুন`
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
                  {t.totalQuestions}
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
                    aria-label={t.totalQuestions}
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
                  {t.marksPerQ} <span className="font-mono text-zinc-400">(M)</span>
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
                    aria-label={t.marksPerQ}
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
                  {t.negativeMark} <span className="font-mono text-zinc-400">(W)</span>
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
                    aria-label={t.negativeMark}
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
                  {t.optionsPerQ} <span className="font-mono text-zinc-400">(O)</span>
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
                    aria-label={t.optionsPerQ}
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

            {/* Optional SSC + HSC GPA Merit */}
            <div className="mt-5 pt-4 border-t border-zinc-100">
              <label
                htmlFor="include-gpa-checkbox"
                className="flex items-center justify-between gap-3 cursor-pointer select-none"
              >
                <span className="text-xs sm:text-sm font-medium text-zinc-800">
                  {t.includeGpa}
                </span>
                <input
                  id="include-gpa-checkbox"
                  type="checkbox"
                  checked={gpaEnabled}
                  onChange={(e) => setGpaEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-300 text-emerald-700 accent-emerald-700 cursor-pointer"
                />
              </label>

              {gpaEnabled && (
                <div className="mt-3.5 space-y-3">
                  <div>
                    <label
                      id="gpa-rule-label"
                      htmlFor="gpa-rule-select"
                      className="block text-xs font-medium text-zinc-700 mb-1.5"
                    >
                      {t.gpaRule}
                    </label>
                    <CustomSelect
                      id="gpa-rule-select"
                      ariaLabelledBy="gpa-rule-label"
                      value={gpaRuleId}
                      onChange={setGpaRuleId}
                      options={gpaRuleOptions}
                      tabular={true}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="ssc-gpa-input"
                        className="block text-xs font-medium text-zinc-700 mb-1"
                      >
                        {t.sscGpa}
                      </label>
                      <input
                        id="ssc-gpa-input"
                        type="number"
                        min="0"
                        max="5"
                        step="0.01"
                        inputMode="decimal"
                        value={sscGpaInput}
                        onChange={(e) => setSscGpaInput(e.target.value)}
                        className="w-full min-h-[40px] rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-sm font-mono tabular-nums text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="hsc-gpa-input"
                        className="block text-xs font-medium text-zinc-700 mb-1"
                      >
                        {t.hscGpa}
                      </label>
                      <input
                        id="hsc-gpa-input"
                        type="number"
                        min="0"
                        max="5"
                        step="0.01"
                        inputMode="decimal"
                        value={hscGpaInput}
                        onChange={(e) => setHscGpaInput(e.target.value)}
                        className="w-full min-h-[40px] rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-sm font-mono tabular-nums text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                      />
                    </div>
                  </div>

                  {gpaRuleId === 'custom' && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="custom-ssc-mult"
                          className="block text-xs font-medium text-zinc-700 mb-1"
                        >
                          {t.sscMult}
                        </label>
                        <input
                          id="custom-ssc-mult"
                          type="number"
                          min="0"
                          step="any"
                          inputMode="decimal"
                          value={customSscMultInput}
                          onChange={(e) => setCustomSscMultInput(e.target.value)}
                          className="w-full min-h-[40px] rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-sm font-mono tabular-nums text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="custom-hsc-mult"
                          className="block text-xs font-medium text-zinc-700 mb-1"
                        >
                          {t.hscMult}
                        </label>
                        <input
                          id="custom-hsc-mult"
                          type="number"
                          min="0"
                          step="any"
                          inputMode="decimal"
                          value={customHscMultInput}
                          onChange={(e) => setCustomHscMultInput(e.target.value)}
                          className="w-full min-h-[40px] rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-sm font-mono tabular-nums text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-xs text-zinc-600 pt-1">
                    <span>{t.gpaMeritPreview}</span>
                    <span className="font-mono tabular-nums font-semibold text-emerald-800">
                      {gpaMerit.gpaScore.toFixed(2)} / {gpaMerit.maxGpaScore.toFixed(2)}
                    </span>
                  </div>
                </div>
              )}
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
                  {t.modeEstimate}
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
                  {t.modeTarget}
                </button>
              </div>

              <span className="text-xs font-mono tabular-nums text-zinc-500">
                {t.maxScore}: {livePreview.maxPossibleScore.toFixed(2)}
              </span>
            </div>

            {mode === 'estimate' ? (
              <form onSubmit={handleCalculate} noValidate>
                {/* Quick Total vs By Subject Switch */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="grid grid-cols-2 sm:inline-flex items-center p-1 bg-zinc-100 rounded-xl w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => {
                        markDirty();
                        setEntryMode('quick');
                      }}
                      className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap text-center cursor-pointer ${
                        entryMode === 'quick'
                          ? 'bg-white text-zinc-900 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      {t.entryQuick}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        markDirty();
                        setEntryMode('subjects');
                      }}
                      className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap text-center cursor-pointer ${
                        entryMode === 'subjects'
                          ? 'bg-white text-zinc-900 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      {t.entryBySubject}
                    </button>
                  </div>
                </div>

                {entryMode === 'quick' ? (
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
                ) : (
                  /* Subject-by-Subject Entry */
                  <div className="mt-4 space-y-3">
                    {subjects.map((sub, idx) => {
                      const subPreview = liveSubjectPreviews[idx];
                      return (
                        <div
                          key={sub.id}
                          className="rounded-xl border border-zinc-200/80 bg-zinc-50/50 p-3.5 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <input
                              type="text"
                              aria-label={t.subjectNamePlaceholder}
                              value={sub.name}
                              onChange={(e) =>
                                handleSubjectFieldChange(sub.id, 'name', e.target.value)
                              }
                              placeholder={t.subjectNamePlaceholder}
                              className="min-w-0 flex-1 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm font-medium text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                            />
                            <span className="text-xs font-mono tabular-nums font-semibold text-emerald-800 whitespace-nowrap shrink-0">
                              {subPreview
                                ? `${subPreview.expectedScore >= 0 ? '+' : ''}${subPreview.expectedScore.toFixed(2)}`
                                : '0.00'}
                            </span>
                            {subjects.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveSubject(sub.id)}
                                aria-label={`${t.removeSubject} ${sub.name}`}
                                title={t.removeSubject}
                                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-zinc-400 hover:text-amber-700 hover:bg-amber-50 transition-colors shrink-0 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden={true} />
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                            <div>
                              <label
                                htmlFor={`sub-${sub.id}-certain`}
                                className="block text-[11px] font-medium text-zinc-600 mb-1 truncate"
                              >
                                {lang === 'bn' ? 'নিশ্চিত' : 'Certain'}
                              </label>
                              <input
                                id={`sub-${sub.id}-certain`}
                                type="number"
                                step="1"
                                min="0"
                                inputMode="numeric"
                                value={sub.certain}
                                onChange={(e) =>
                                  handleSubjectFieldChange(sub.id, 'certain', e.target.value)
                                }
                                className="w-full min-h-[38px] rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-center text-sm font-mono tabular-nums text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                              />
                            </div>
                            <div>
                              <label
                                htmlFor={`sub-${sub.id}-e2`}
                                className="block text-[11px] font-medium text-zinc-600 mb-1 truncate"
                              >
                                {lang === 'bn' ? '২ অপশন বাদ' : '2 removed'}
                              </label>
                              <input
                                id={`sub-${sub.id}-e2`}
                                type="number"
                                step="1"
                                min="0"
                                inputMode="numeric"
                                value={sub.eliminatedTwo}
                                onChange={(e) =>
                                  handleSubjectFieldChange(
                                    sub.id,
                                    'eliminatedTwo',
                                    e.target.value
                                  )
                                }
                                className="w-full min-h-[38px] rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-center text-sm font-mono tabular-nums text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                              />
                            </div>
                            <div>
                              <label
                                htmlFor={`sub-${sub.id}-e1`}
                                className="block text-[11px] font-medium text-zinc-600 mb-1 truncate"
                              >
                                {lang === 'bn' ? '১ অপশন বাদ' : '1 removed'}
                              </label>
                              <input
                                id={`sub-${sub.id}-e1`}
                                type="number"
                                step="1"
                                min="0"
                                inputMode="numeric"
                                value={sub.eliminatedOne}
                                onChange={(e) =>
                                  handleSubjectFieldChange(
                                    sub.id,
                                    'eliminatedOne',
                                    e.target.value
                                  )
                                }
                                className="w-full min-h-[38px] rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-center text-sm font-mono tabular-nums text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                              />
                            </div>
                            <div>
                              <label
                                htmlFor={`sub-${sub.id}-blind`}
                                className="block text-[11px] font-medium text-zinc-600 mb-1 truncate"
                              >
                                {lang === 'bn' ? 'অনুমান' : 'Blind'}
                              </label>
                              <input
                                id={`sub-${sub.id}-blind`}
                                type="number"
                                step="1"
                                min="0"
                                inputMode="numeric"
                                value={sub.blindGuess}
                                onChange={(e) =>
                                  handleSubjectFieldChange(
                                    sub.id,
                                    'blindGuess',
                                    e.target.value
                                  )
                                }
                                className="w-full min-h-[38px] rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-center text-sm font-mono tabular-nums text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    <button
                      type="button"
                      onClick={handleAddSubject}
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-100 text-xs font-medium text-zinc-700 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
                      <span>{t.addSubject}</span>
                    </button>
                  </div>
                )}

                {/* Attempt Summary + Primary CTA */}
                <div className="mt-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-zinc-600 mb-3.5">
                    <span>
                      {t.attempted}:{' '}
                      <strong className="font-mono tabular-nums font-semibold text-zinc-900">
                        {livePreview.attemptedQuestions}
                      </strong>{' '}
                      /{' '}
                      <span className="font-mono tabular-nums">
                        {currentSettings.totalQuestions}
                      </span>
                    </span>
                    <span className="text-xs text-zinc-500 font-mono tabular-nums">
                      {t.skipped}:{' '}
                      {currentSettings.totalQuestions - livePreview.attemptedQuestions}
                    </span>
                  </div>

                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 active:scale-[0.99] text-white text-sm font-medium transition-all whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2"
                  >
                    <span>{t.calculateBtn}</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden={true} />
                  </button>
                </div>
              </form>
            ) : (
              /* Reverse / Target Score Planner */
              <div className="mt-5 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Target Score Input */}
                  <div>
                    <label
                      htmlFor="target-score-input"
                      className="block text-sm font-medium text-zinc-800 mb-1.5"
                    >
                      {t.targetScoreLabel}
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
                      {t.outOfMarks.replace(
                        '{n}',
                        reversePlan.maxPossibleScore.toFixed(2)
                      )}
                    </p>
                  </div>

                  {/* Known Certain Answers */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="reverse-certain-input"
                        className="text-sm font-medium text-zinc-800"
                      >
                        {t.certainAnswersLabel}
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
                        {isAutoCertain ? t.autoLabel : t.useAutoLabel}
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => stepCustomCertain(-1)}
                        aria-label={`Decrease ${t.certainAnswersLabel}`}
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
                        aria-label={`Increase ${t.certainAnswersLabel}`}
                        className="inline-flex items-center justify-center w-11 h-11 shrink-0 rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                      >
                        <Plus className="w-4 h-4" aria-hidden={true} />
                      </button>
                    </div>

                    <p className="mt-1 text-xs text-zinc-500 font-mono tabular-nums">
                      {t.minCertainNeeded}: {reversePlan.minCertainNeeded}
                    </p>
                  </div>
                </div>

                {/* Mix Strategy Switch */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                  <span className="text-xs font-medium text-zinc-600">
                    {t.guessingMix}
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
                      {t.balancedMix}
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
                      {t.conservativeMix}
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
                        ? lang === 'bn'
                          ? `টার্গেট সর্বোচ্চ নম্বর (${reversePlan.maxPossibleScore.toFixed(
                              2
                            )}) অতিক্রম করেছে।`
                          : `Target exceeds maximum possible score (${reversePlan.maxPossibleScore.toFixed(
                              2
                            )}).`
                        : lang === 'bn'
                        ? `${reversePlan.counts.certain}টি নিশ্চিত উত্তরে সর্বোচ্চ সম্ভাব্য নম্বর ${reversePlan.maxScoreWithCurrentCertain.toFixed(
                            2
                          )}। কমপক্ষে ${reversePlan.minCertainNeeded}টি নিশ্চিত উত্তর প্রয়োজন।`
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
                      {t.questionsToMark}
                    </h3>
                    <span className="text-xs font-mono tabular-nums text-emerald-800 font-medium">
                      {t.expectedLabel}: {reversePlan.projectedScore.toFixed(2)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {reversePlan.breakdown.map((row) => {
                      const Icon = categoryIcons[row.key];
                      const shortLabel =
                        row.key === 'certain'
                          ? lang === 'bn'
                            ? 'নিশ্চিত'
                            : 'Certain'
                          : row.key === 'eliminatedTwo'
                          ? lang === 'bn'
                            ? '২ বাদ'
                            : '2 removed'
                          : row.key === 'eliminatedOne'
                          ? lang === 'bn'
                            ? '১ বাদ'
                            : '1 removed'
                          : lang === 'bn'
                          ? 'অনুমান'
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
                      {t.markLabel}{' '}
                      <strong className="text-zinc-900">
                        {reversePlan.attemptedQuestions}
                      </strong>{' '}
                      / {reversePlan.totalQuestions} · {t.skipLabel}{' '}
                      <strong className="text-zinc-900">
                        {reversePlan.skippedQuestions}
                      </strong>
                    </div>

                    <button
                      type="button"
                      onClick={handleApplyPlanToEstimator}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                    >
                      <span>{t.loadIntoEstimator}</span>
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
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <h2 className="font-display text-lg font-semibold text-zinc-900">
                        {t.estimatedResults}
                      </h2>
                      {isDirtySinceCalculation && (
                        <span className="text-xs font-medium text-amber-700">
                          {t.inputsChanged}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCopySummary}
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-100 text-xs font-medium text-zinc-700 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                      >
                        {copiedType === 'summary' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden={true} />
                        ) : (
                          <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
                        )}
                        <span>{copiedType === 'summary' ? t.copied : t.copySummary}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleCopyShareLink}
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-100 text-xs font-medium text-zinc-700 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                      >
                        {copiedType === 'link' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden={true} />
                        ) : (
                          <Share2 className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
                        )}
                        <span>{copiedType === 'link' ? t.copied : t.copyShareLink}</span>
                      </button>
                    </div>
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
                        {t.exceedsWarning
                          .replace('{a}', String(result.attemptedQuestions))
                          .replace('{t}', String(currentSettings.totalQuestions))}
                      </span>
                    </div>
                  )}

                  <div
                    className={`grid gap-4 ${
                      gpaEnabled
                        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                        : 'grid-cols-1 md:grid-cols-3'
                    }`}
                  >
                    <div className="bg-white border border-zinc-200/80 rounded-2xl p-5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-medium text-zinc-600">
                          {t.expectedScoreCard}
                        </h3>
                        <Target
                          className="w-4 h-4 text-emerald-700 shrink-0"
                          aria-hidden={true}
                        />
                      </div>
                      <p className="mt-1.5 font-mono text-2xl sm:text-3xl font-semibold tabular-nums tracking-tight text-emerald-800">
                        {result.expectedScore.toFixed(2)}
                      </p>
                      {result.standardDeviation > 0 && (
                        <p className="mt-1 text-xs text-zinc-600 font-mono tabular-nums">
                          {t.likelyRange}: {result.likelyLow.toFixed(2)} –{' '}
                          {result.likelyHigh.toFixed(2)}
                        </p>
                      )}
                      <p className="mt-0.5 text-xs sm:text-sm text-zinc-500">
                        {t.outOfMarks.replace(
                          '{n}',
                          result.maxPossibleScore.toFixed(2)
                        )}
                      </p>
                    </div>

                    <div className="bg-white border border-zinc-200/80 rounded-2xl p-5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-medium text-zinc-600">
                          {t.skippedCard}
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
                        {t.attemptedShort}
                      </p>
                    </div>

                    <div className="bg-white border border-zinc-200/80 rounded-2xl p-5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-medium text-zinc-600">
                          {t.successRateCard}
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
                        {t.expectedVsMax}
                      </p>
                    </div>

                    {gpaEnabled && (
                      <div className="bg-white border border-zinc-200/80 rounded-2xl p-5">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-medium text-zinc-600">
                            {t.combinedMeritCard}
                          </h3>
                          <CheckCircle2
                            className="w-4 h-4 text-emerald-700 shrink-0"
                            aria-hidden={true}
                          />
                        </div>
                        <p className="mt-1.5 font-mono text-2xl sm:text-3xl font-semibold tabular-nums tracking-tight text-emerald-800">
                          {(result.expectedScore + gpaMerit.gpaScore).toFixed(2)}
                        </p>
                        <p className="mt-1 text-xs text-zinc-600 font-mono tabular-nums">
                          {t.mcqPlusGpa
                            .replace('{m}', result.expectedScore.toFixed(2))
                            .replace('{g}', gpaMerit.gpaScore.toFixed(2))}
                        </p>
                        <p className="mt-0.5 text-xs text-zinc-500 font-mono tabular-nums">
                          {t.outOfTotal.replace(
                            '{n}',
                            (result.maxPossibleScore + gpaMerit.maxGpaScore).toFixed(2)
                          )}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Subject Breakdown (when calculated in By Subject mode) */}
                  {calculatedSubjects && calculatedSubjects.length > 0 && (
                    <div className="bg-white border border-zinc-200/80 rounded-2xl p-5 sm:p-6">
                      <h3 className="font-display text-base font-semibold text-zinc-900 mb-3">
                        {t.breakdownBySubject}
                      </h3>

                      {/* Mobile Stacked List */}
                      <div className="sm:hidden divide-y divide-zinc-100 text-sm">
                        {calculatedSubjects.map((sub) => (
                          <div key={sub.id} className="py-3 first:pt-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="font-medium text-zinc-900">
                                {sub.name}
                              </span>
                              <span className="font-mono tabular-nums font-semibold text-emerald-800">
                                {sub.expectedScore >= 0 ? '+' : ''}
                                {sub.expectedScore.toFixed(2)}
                              </span>
                            </div>
                            <div className="mt-1 flex items-center justify-between text-xs text-zinc-500 font-mono tabular-nums">
                              <span>
                                {sub.attempted} {t.attemptedShort}
                              </span>
                              <span>
                                {sub.likelyLow.toFixed(2)} – {sub.likelyHigh.toFixed(2)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Desktop Table */}
                      <div className="hidden sm:block overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                          <thead>
                            <tr className="border-b border-zinc-200/80 text-zinc-500">
                              <th className="py-2 pr-4 font-medium">{t.subjectCol}</th>
                              <th className="py-2 px-4 font-medium text-right">
                                {t.attempted}
                              </th>
                              <th className="py-2 px-4 font-medium text-right">
                                {t.likelyRange}
                              </th>
                              <th className="py-2 pl-4 font-medium text-right">
                                {t.expectedLabel}
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-100">
                            {calculatedSubjects.map((sub) => (
                              <tr key={sub.id} className="text-zinc-800">
                                <td className="py-2.5 pr-4 font-medium">{sub.name}</td>
                                <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                                  {sub.attempted}
                                </td>
                                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-zinc-600">
                                  {sub.likelyLow.toFixed(2)} – {sub.likelyHigh.toFixed(2)}
                                </td>
                                <td className="py-2.5 pl-4 text-right font-mono tabular-nums font-semibold text-emerald-800">
                                  {sub.expectedScore >= 0 ? '+' : ''}
                                  {sub.expectedScore.toFixed(2)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Category Breakdown */}
                  <div className="bg-white border border-zinc-200/80 rounded-2xl p-5 sm:p-6">
                    <h3 className="font-display text-base font-semibold text-zinc-900 mb-3">
                      {t.breakdownByCategory}
                    </h3>

                    {/* Mobile Stacked List */}
                    <div className="sm:hidden divide-y divide-zinc-100 text-sm">
                      {result.breakdown.map((row) => (
                        <div key={row.key} className="py-3 first:pt-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-medium text-zinc-900">
                              {categoryTitles[row.key]}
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
                        <span>
                          {t.totalExpectedRow} ({result.attemptedQuestions})
                        </span>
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
                            <th className="py-2 pr-4 font-medium">{t.categoryCol}</th>
                            <th className="py-2 px-4 font-medium text-right">
                              {t.choicesCol}
                            </th>
                            <th className="py-2 px-4 font-medium text-right">
                              {t.countCol}
                            </th>
                            <th className="py-2 px-4 font-medium text-right">
                              {t.expectedPerQCol}
                            </th>
                            <th className="py-2 pl-4 font-medium text-right">
                              {t.contributionCol}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                          {result.breakdown.map((row) => (
                            <tr key={row.key} className="text-zinc-800">
                              <td className="py-2.5 pr-4 font-medium">
                                {categoryTitles[row.key]}
                              </td>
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
                            <td className="pt-3 pr-4">{t.totalExpectedRow}</td>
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
      <SiteFooter lang={lang} />
      <OfflineIndicator lang={lang} />
    </div>
  );
}
