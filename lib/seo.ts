export function getSiteUrl(): URL {
  const rawUrl = process.env.APP_URL?.trim();
  if (rawUrl && /^https?:\/\//i.test(rawUrl)) {
    try {
      return new URL(rawUrl);
    } catch {
      return new URL('http://localhost:3000');
    }
  }
  return new URL('http://localhost:3000');
}

export function getGithubUrl(): string | null {
  const raw = process.env.NEXT_PUBLIC_GITHUB_URL?.trim();
  if (!raw || !/^https?:\/\/(www\.)?github\.com\/.+/i.test(raw)) {
    return null;
  }
  try {
    return new URL(raw).toString();
  } catch {
    return null;
  }
}

export const SITE_NAME = 'Exam Mark Predictor';
export const SITE_TITLE = 'Exam Mark Predictor – Expected Score & Target Planner';
export const SITE_DESCRIPTION =
  'Estimate your expected MCQ exam score with negative marking and option elimination, load 2026–2027 Bangladesh university admission presets, or plan a target score.';
