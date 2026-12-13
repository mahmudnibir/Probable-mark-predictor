export type ExamSettings = {
  totalQuestions: number;
  marksPerQuestion: number;
  negativeMark: number;
  optionsPerQuestion: number;
};

export type AnswerCounts = {
  certain: number;
  eliminatedTwo: number;
  eliminatedOne: number;
  blindGuess: number;
};

export type CategoryBreakdown = {
  key: keyof AnswerCounts;
  label: string;
  remainingChoices: number;
  count: number;
  expectedPerQuestion: number;
  subtotal: number;
};

export type ScoreResult = {
  expectedScore: number;
  skippedQuestions: number;
  successRate: number;
  attemptedQuestions: number;
  maxPossibleScore: number;
  exceedsTotalQuestions: boolean;
  standardDeviation: number;
  likelyLow: number;
  likelyHigh: number;
  worstPossibleScore: number;
  bestPossibleScore: number;
  breakdown: CategoryBreakdown[];
};

export const DEFAULT_EXAM_SETTINGS: ExamSettings = {
  totalQuestions: 80,
  marksPerQuestion: 1.25,
  negativeMark: 0.2,
  optionsPerQuestion: 4,
};

export const DEFAULT_ANSWER_COUNTS: AnswerCounts = {
  certain: 0,
  eliminatedTwo: 0,
  eliminatedOne: 0,
  blindGuess: 0,
};

export const TOTAL_QUESTION_PRESETS = [40, 60, 80, 100, 120, 150, 200] as const;
export const MARKS_PER_QUESTION_PRESETS = [1, 1.25, 1.5, 2, 3, 4] as const;
export const NEGATIVE_MARK_PRESETS = [0, 0.2, 0.25, 0.33, 0.5, 1] as const;
export const OPTIONS_PER_QUESTION_PRESETS = [4, 5] as const;

export function parseIntegerInput(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) return 0;
  const parsed = Number.parseInt(trimmed, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function parseDecimalInput(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) return 0;
  const parsed = Number.parseFloat(trimmed);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function parseOptionsInput(raw: string): number {
  const parsed = parseIntegerInput(raw);
  return parsed > 0 ? parsed : 4;
}

function expectedMarksForRemainingChoices(
  marksPerQuestion: number,
  negativeMark: number,
  remainingChoices: number
): number {
  if (remainingChoices <= 0) return 0;
  return (marksPerQuestion - (remainingChoices - 1) * negativeMark) / remainingChoices;
}

export function calculateScore(
  settings: ExamSettings,
  answers: AnswerCounts
): ScoreResult {
  const totalQuestions = Number.isFinite(settings.totalQuestions)
    ? settings.totalQuestions
    : 0;
  const marksPerQuestion = Number.isFinite(settings.marksPerQuestion)
    ? settings.marksPerQuestion
    : 0;
  const negativeMark = Number.isFinite(settings.negativeMark)
    ? settings.negativeMark
    : 0;
  const optionsPerQuestion =
    Number.isFinite(settings.optionsPerQuestion) && settings.optionsPerQuestion > 0
      ? settings.optionsPerQuestion
      : 4;

  const certainCount = Number.isFinite(answers.certain) ? Math.trunc(answers.certain) : 0;
  const eliminatedTwoCount = Number.isFinite(answers.eliminatedTwo)
    ? Math.trunc(answers.eliminatedTwo)
    : 0;
  const eliminatedOneCount = Number.isFinite(answers.eliminatedOne)
    ? Math.trunc(answers.eliminatedOne)
    : 0;
  const blindGuessCount = Number.isFinite(answers.blindGuess)
    ? Math.trunc(answers.blindGuess)
    : 0;

  const certainPerQ = marksPerQuestion;
  const eliminatedTwoChoices = optionsPerQuestion - 2;
  const eliminatedOneChoices = optionsPerQuestion - 1;
  const blindGuessChoices = optionsPerQuestion;

  const eliminatedTwoPerQ = expectedMarksForRemainingChoices(
    marksPerQuestion,
    negativeMark,
    eliminatedTwoChoices
  );
  const eliminatedOnePerQ = expectedMarksForRemainingChoices(
    marksPerQuestion,
    negativeMark,
    eliminatedOneChoices
  );
  const blindGuessPerQ = expectedMarksForRemainingChoices(
    marksPerQuestion,
    negativeMark,
    blindGuessChoices
  );

  const certainSubtotal = certainCount * certainPerQ;
  const eliminatedTwoSubtotal = eliminatedTwoCount * eliminatedTwoPerQ;
  const eliminatedOneSubtotal = eliminatedOneCount * eliminatedOnePerQ;
  const blindGuessSubtotal = blindGuessCount * blindGuessPerQ;

  const expectedScore =
    certainSubtotal +
    eliminatedTwoSubtotal +
    eliminatedOneSubtotal +
    blindGuessSubtotal;

  const attemptedQuestions =
    certainCount + eliminatedTwoCount + eliminatedOneCount + blindGuessCount;
  const skippedQuestions = totalQuestions - attemptedQuestions;
  const maxPossibleScore = totalQuestions * marksPerQuestion;
  const successRate =
    maxPossibleScore !== 0 ? (expectedScore / maxPossibleScore) * 100 : 0;

  const tierVariance = (count: number, remainingChoices: number): number => {
    if (count <= 0 || remainingChoices <= 1) return 0;
    const p = 1 / remainingChoices;
    return count * p * (1 - p) * (marksPerQuestion + negativeMark) ** 2;
  };

  const totalVariance =
    tierVariance(eliminatedTwoCount, eliminatedTwoChoices) +
    tierVariance(eliminatedOneCount, eliminatedOneChoices) +
    tierVariance(blindGuessCount, blindGuessChoices);

  const standardDeviation = Math.sqrt(Math.max(0, totalVariance));
  const guessingCount =
    Math.max(0, eliminatedTwoCount) +
    Math.max(0, eliminatedOneCount) +
    Math.max(0, blindGuessCount);
  const certainMarks = Math.max(0, certainCount) * marksPerQuestion;
  const worstPossibleScore = certainMarks - guessingCount * negativeMark;
  const bestPossibleScore = certainMarks + guessingCount * marksPerQuestion;
  const z80 = 1.2816;
  const likelyLow = Math.max(
    worstPossibleScore,
    expectedScore - z80 * standardDeviation
  );
  const likelyHigh = Math.min(
    bestPossibleScore,
    expectedScore + z80 * standardDeviation
  );

  return {
    expectedScore,
    skippedQuestions,
    successRate,
    attemptedQuestions,
    maxPossibleScore,
    exceedsTotalQuestions: attemptedQuestions > totalQuestions,
    standardDeviation,
    likelyLow,
    likelyHigh,
    worstPossibleScore,
    bestPossibleScore,
    breakdown: [
      {
        key: 'certain',
        label: 'Certain answers',
        remainingChoices: 1,
        count: certainCount,
        expectedPerQuestion: certainPerQ,
        subtotal: certainSubtotal,
      },
      {
        key: 'eliminatedTwo',
        label: 'Eliminated two options',
        remainingChoices: eliminatedTwoChoices,
        count: eliminatedTwoCount,
        expectedPerQuestion: eliminatedTwoPerQ,
        subtotal: eliminatedTwoSubtotal,
      },
      {
        key: 'eliminatedOne',
        label: 'Eliminated one option',
        remainingChoices: eliminatedOneChoices,
        count: eliminatedOneCount,
        expectedPerQuestion: eliminatedOnePerQ,
        subtotal: eliminatedOneSubtotal,
      },
      {
        key: 'blindGuess',
        label: 'Blind guesses',
        remainingChoices: blindGuessChoices,
        count: blindGuessCount,
        expectedPerQuestion: blindGuessPerQ,
        subtotal: blindGuessSubtotal,
      },
    ],
  };
}

export type ReverseStrategy = 'balanced' | 'conservative';

export type ReversePlanResult = {
  targetScore: number;
  maxPossibleScore: number;
  totalQuestions: number;
  isTargetExceedsMax: boolean;
  isReachableWithCertain: boolean;
  minCertainNeeded: number;
  suggestedAutoCertain: number;
  counts: AnswerCounts;
  skippedQuestions: number;
  attemptedQuestions: number;
  projectedScore: number;
  maxScoreWithCurrentCertain: number;
  breakdown: CategoryBreakdown[];
};

export function calculateReversePlan(
  settings: ExamSettings,
  rawTargetScore: number,
  customCertainCount: number | null,
  strategy: ReverseStrategy = 'balanced'
): ReversePlanResult {
  const totalQuestions =
    Number.isFinite(settings.totalQuestions) && settings.totalQuestions > 0
      ? Math.floor(settings.totalQuestions)
      : 0;
  const marksPerQuestion = Number.isFinite(settings.marksPerQuestion)
    ? settings.marksPerQuestion
    : 0;
  const negativeMark = Number.isFinite(settings.negativeMark)
    ? settings.negativeMark
    : 0;
  const optionsPerQuestion =
    Number.isFinite(settings.optionsPerQuestion) && settings.optionsPerQuestion > 0
      ? settings.optionsPerQuestion
      : 4;

  const targetScore = Number.isFinite(rawTargetScore) ? Math.max(0, rawTargetScore) : 0;
  const maxPossibleScore = totalQuestions * marksPerQuestion;
  const isTargetExceedsMax = targetScore > maxPossibleScore + 1e-9;

  const eCertain = marksPerQuestion;
  const elim2Choices = optionsPerQuestion - 2;
  const elim1Choices = optionsPerQuestion - 1;
  const blindChoices = optionsPerQuestion;

  const eElim2 =
    elim2Choices > 0
      ? expectedMarksForRemainingChoices(marksPerQuestion, negativeMark, elim2Choices)
      : -Infinity;
  const eElim1 =
    elim1Choices > 0
      ? expectedMarksForRemainingChoices(marksPerQuestion, negativeMark, elim1Choices)
      : -Infinity;
  const eBlind = expectedMarksForRemainingChoices(
    marksPerQuestion,
    negativeMark,
    blindChoices
  );

  const bestGuessRate = Math.max(0, eElim2, eElim1, eBlind);

  // Minimum certain questions needed so that remaining questions at bestGuessRate can reach target
  let minCertainNeeded = totalQuestions;
  if (isTargetExceedsMax) {
    minCertainNeeded = totalQuestions;
  } else {
    for (let c = 0; c <= totalQuestions; c++) {
      const maxWithC = c * eCertain + (totalQuestions - c) * bestGuessRate;
      if (maxWithC >= targetScore - 1e-9) {
        minCertainNeeded = c;
        break;
      }
    }
  }

  // Suggested realistic certain count (~80% of target, clamped between minCertainNeeded and totalQuestions)
  const rawIdealCertain =
    eCertain > 0 ? Math.round((Math.min(targetScore, maxPossibleScore) / eCertain) * 0.8) : 0;
  const suggestedAutoCertain = Math.min(
    totalQuestions,
    Math.max(minCertainNeeded, rawIdealCertain)
  );

  const certainCount =
    customCertainCount === null
      ? suggestedAutoCertain
      : Math.min(totalQuestions, Math.max(0, Math.floor(customCertainCount)));

  const remainingQuestions = Math.max(0, totalQuestions - certainCount);
  const maxScoreWithCurrentCertain =
    certainCount * eCertain + remainingQuestions * bestGuessRate;
  const isReachableWithCertain =
    !isTargetExceedsMax && maxScoreWithCurrentCertain >= targetScore - 1e-9;

  const remainingNeeded = targetScore - certainCount * eCertain;

  let elim2Count = 0;
  let elim1Count = 0;
  let blindCount = 0;

  if (remainingNeeded > 1e-9 && remainingQuestions > 0) {
    const canElim2 = elim2Choices > 0 && eElim2 > 1e-9;
    const canElim1 = elim1Choices > 0 && eElim1 > 1e-9;
    const canBlind = eBlind > 1e-9;

    if (!isReachableWithCertain) {
      // Best-effort fill using the strongest positive guessing tier
      if (canElim2) {
        elim2Count = remainingQuestions;
      } else if (canElim1) {
        elim1Count = remainingQuestions;
      } else if (canBlind) {
        blindCount = remainingQuestions;
      }
    } else if (strategy === 'balanced' && canElim2 && canElim1) {
      // Realistic mix (~60% 2-removed, ~40% 1-removed) tuned to hit remainingNeeded
      const mixRate = 0.6 * eElim2 + 0.4 * eElim1;
      const estTotal = Math.min(
        remainingQuestions,
        Math.max(1, Math.ceil((remainingNeeded - 1e-9) / mixRate))
      );
      elim2Count = Math.round(estTotal * 0.6);
      elim1Count = estTotal - elim2Count;

      while (elim2Count * eElim2 + elim1Count * eElim1 < remainingNeeded - 1e-9) {
        if (elim2Count + elim1Count < remainingQuestions) {
          elim2Count += 1;
        } else if (elim1Count > 0) {
          elim1Count -= 1;
          elim2Count += 1;
        } else {
          break;
        }
      }
    } else {
      // Conservative / minimum total guesses: prioritize highest expected-value tier first
      let leftToCover = remainingNeeded;
      let leftQuestions = remainingQuestions;

      if (canElim2 && leftToCover > 1e-9 && leftQuestions > 0) {
        elim2Count = Math.min(leftQuestions, Math.ceil((leftToCover - 1e-9) / eElim2));
        leftToCover -= elim2Count * eElim2;
        leftQuestions -= elim2Count;
      }
      if (canElim1 && leftToCover > 1e-9 && leftQuestions > 0) {
        elim1Count = Math.min(leftQuestions, Math.ceil((leftToCover - 1e-9) / eElim1));
        leftToCover -= elim1Count * eElim1;
        leftQuestions -= elim1Count;
      }
      if (canBlind && leftToCover > 1e-9 && leftQuestions > 0) {
        blindCount = Math.min(leftQuestions, Math.ceil((leftToCover - 1e-9) / eBlind));
      }
    }
  }

  const counts: AnswerCounts = {
    certain: certainCount,
    eliminatedTwo: elim2Count,
    eliminatedOne: elim1Count,
    blindGuess: blindCount,
  };

  const forward = calculateScore(
    {
      totalQuestions,
      marksPerQuestion,
      negativeMark,
      optionsPerQuestion,
    },
    counts
  );

  return {
    targetScore,
    maxPossibleScore,
    totalQuestions,
    isTargetExceedsMax,
    isReachableWithCertain,
    minCertainNeeded,
    suggestedAutoCertain,
    counts,
    skippedQuestions: forward.skippedQuestions,
    attemptedQuestions: forward.attemptedQuestions,
    projectedScore: forward.expectedScore,
    maxScoreWithCurrentCertain,
    breakdown: forward.breakdown,
  };
}

export type GpaRulePreset = {
  id: string;
  label: string;
  sscMultiplier: number;
  hscMultiplier: number;
};

export const GPA_RULE_PRESETS: GpaRulePreset[] = [
  {
    id: 'bd-100',
    label: 'SSC × 10 + HSC × 10 (100)',
    sscMultiplier: 10,
    hscMultiplier: 10,
  },
  {
    id: 'bd-200',
    label: 'SSC × 15 + HSC × 25 (200)',
    sscMultiplier: 15,
    hscMultiplier: 25,
  },
  {
    id: 'bd-50',
    label: 'SSC × 4 + HSC × 6 (50)',
    sscMultiplier: 4,
    hscMultiplier: 6,
  },
  {
    id: 'bd-20-equal',
    label: 'SSC × 2 + HSC × 2 (20)',
    sscMultiplier: 2,
    hscMultiplier: 2,
  },
  {
    id: 'bd-20-ju',
    label: 'SSC × 1.5 + HSC × 2.5 (20)',
    sscMultiplier: 1.5,
    hscMultiplier: 2.5,
  },
  {
    id: 'custom',
    label: 'Custom multipliers',
    sscMultiplier: 10,
    hscMultiplier: 10,
  },
];

export function getRecommendedGpaRuleId(universityId: string): string {
  if (universityId === 'du' || universityId === 'jnu') return 'bd-20-equal';
  if (universityId === 'ju') return 'bd-20-ju';
  if (universityId === 'agri') return 'bd-50';
  return 'bd-100';
}

export function calculateGpaMerit(
  rawSscGpa: number,
  rawHscGpa: number,
  sscMultiplier: number,
  hscMultiplier: number
): { gpaScore: number; maxGpaScore: number } {
  const ssc = Math.min(5, Math.max(0, Number.isFinite(rawSscGpa) ? rawSscGpa : 0));
  const hsc = Math.min(5, Math.max(0, Number.isFinite(rawHscGpa) ? rawHscGpa : 0));
  const m1 = Math.max(0, Number.isFinite(sscMultiplier) ? sscMultiplier : 0);
  const m2 = Math.max(0, Number.isFinite(hscMultiplier) ? hscMultiplier : 0);

  return {
    gpaScore: ssc * m1 + hsc * m2,
    maxGpaScore: 5 * m1 + 5 * m2,
  };
}

export type SubjectInputRow = {
  id: string;
  name: string;
  certain: string;
  eliminatedTwo: string;
  eliminatedOne: string;
  blindGuess: string;
};

export type SubjectResultRow = {
  id: string;
  name: string;
  attempted: number;
  expectedScore: number;
  likelyLow: number;
  likelyHigh: number;
  certain: number;
  guesses: number;
};

export function getDefaultSubjectsForPreset(universityId: string): SubjectInputRow[] {
  let names: string[];
  if (universityId === 'medical' || universityId === 'afmc' || universityId === 'amc') {
    names = ['Biology', 'Chemistry', 'Physics', 'English', 'General Knowledge'];
  } else if (universityId === 'agri') {
    names = ['Biology', 'Chemistry', 'Physics', 'Mathematics', 'English'];
  } else if (
    universityId === 'ruet' ||
    universityId === 'cuet' ||
    universityId === 'kuet' ||
    universityId === 'buet' ||
    universityId === 'butex' ||
    universityId === 'mist' ||
    universityId === 'iut'
  ) {
    names = ['Physics', 'Chemistry', 'Mathematics', 'English'];
  } else {
    names = ['Physics', 'Chemistry', 'Mathematics', 'Biology'];
  }

  return names.map((name, index) => ({
    id: `sub-${index + 1}`,
    name,
    certain: '0',
    eliminatedTwo: '0',
    eliminatedOne: '0',
    blindGuess: '0',
  }));
}

export function aggregateSubjectCounts(subjects: SubjectInputRow[]): AnswerCounts {
  return subjects.reduce<AnswerCounts>(
    (acc, row) => ({
      certain: acc.certain + parseIntegerInput(row.certain),
      eliminatedTwo: acc.eliminatedTwo + parseIntegerInput(row.eliminatedTwo),
      eliminatedOne: acc.eliminatedOne + parseIntegerInput(row.eliminatedOne),
      blindGuess: acc.blindGuess + parseIntegerInput(row.blindGuess),
    }),
    { certain: 0, eliminatedTwo: 0, eliminatedOne: 0, blindGuess: 0 }
  );
}

export function calculateSubjectResults(
  settings: ExamSettings,
  subjects: SubjectInputRow[]
): SubjectResultRow[] {
  return subjects.map((row) => {
    const counts: AnswerCounts = {
      certain: parseIntegerInput(row.certain),
      eliminatedTwo: parseIntegerInput(row.eliminatedTwo),
      eliminatedOne: parseIntegerInput(row.eliminatedOne),
      blindGuess: parseIntegerInput(row.blindGuess),
    };
    const res = calculateScore(settings, counts);
    return {
      id: row.id,
      name: row.name.trim() || 'Untitled subject',
      attempted: res.attemptedQuestions,
      expectedScore: res.expectedScore,
      likelyLow: res.likelyLow,
      likelyHigh: res.likelyHigh,
      certain: counts.certain,
      guesses: counts.eliminatedTwo + counts.eliminatedOne + counts.blindGuess,
    };
  });
}


