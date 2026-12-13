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

  return {
    expectedScore,
    skippedQuestions,
    successRate,
    attemptedQuestions,
    maxPossibleScore,
    exceedsTotalQuestions: attemptedQuestions > totalQuestions,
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
