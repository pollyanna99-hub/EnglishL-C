import type {
  BankData,
  DifficultyFilter,
  GradeFilter,
  ListeningItem,
  RoundState,
  StageBreakdown,
} from '../types/bank';

export const DATA_BASE_URL = 'https://guil-listening-2026.pages.dev/data/';
export const BANK_JSON_URL = new URL('bank.json', DATA_BASE_URL).href;
export const SOURCE_ZIP_URL = 'https://guil-listening-2026.pages.dev/listenup-2026.zip';

export const PRACTICE_SET_SIZE = 10;
export const CIRCLED_NUMBERS = ['①', '②', '③', '④', '⑤'] as const;

export function resolveAssetUrl(relativePath: string): string {
  return new URL(relativePath, DATA_BASE_URL).href;
}

export function resolveAudioUrl(item: ListeningItem): string {
  return resolveAssetUrl(item.audio);
}

export function resolveImageUrl(item: ListeningItem): string | null {
  if (!item.image) {
    return null;
  }
  return resolveAssetUrl(item.image);
}

export function formatItemMeta(item: ListeningItem): string {
  return `${item.year}년 ${item.month}월 · 고${item.grade} · ${item.number}번 · ${item.type} · 난이도 ${item.difficulty}`;
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return '0:00';
  }
  const whole = Math.floor(seconds);
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatChoiceDisplay(
  choiceNumber: number,
  rawText: string
): { marker: string; text: string } {
  const trimmed = rawText.trim();
  const fallbackMarker = CIRCLED_NUMBERS[choiceNumber - 1] ?? `${choiceNumber}`;
  const leadingCircledMatch = trimmed.match(/^([①②③④⑤])\s*(.*)$/s);

  if (leadingCircledMatch) {
    return {
      marker: leadingCircledMatch[1],
      text: leadingCircledMatch[2].trim(),
    };
  }

  return {
    marker: fallbackMarker,
    text: trimmed,
  };
}

export function formatSpeaker(speaker: string): string {
  if (speaker === 'M') return '남자';
  if (speaker === 'W') return '여자';
  return speaker;
}

export function shuffleArray<T>(list: readonly T[]): T[] {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Picks up to `size` freshly shuffled items with distinct `id`s.
 * Prefers distinct `audio` URLs so paired items sharing an audio track
 * (such as questions 16 and 17) appear at most once in a set whenever possible.
 */
export function pickPracticeSet(
  items: readonly ListeningItem[],
  size = PRACTICE_SET_SIZE,
  pinFirstItemId?: string
): ListeningItem[] {
  const shuffled = shuffleArray(items);
  const ordered = pinFirstItemId
    ? [
        ...shuffled.filter((item) => item.id === pinFirstItemId),
        ...shuffled.filter((item) => item.id !== pinFirstItemId),
      ]
    : shuffled;

  const picked: ListeningItem[] = [];
  const usedIds = new Set<string>();
  const usedAudios = new Set<string>();

  for (const item of ordered) {
    if (picked.length >= size) break;
    if (usedIds.has(item.id) || usedAudios.has(item.audio)) continue;
    picked.push(item);
    usedIds.add(item.id);
    usedAudios.add(item.audio);
  }

  // Fallback only if unique-audio pool is smaller than requested set size
  if (picked.length < size) {
    for (const item of ordered) {
      if (picked.length >= size) break;
      if (usedIds.has(item.id)) continue;
      picked.push(item);
      usedIds.add(item.id);
    }
  }

  return picked;
}

export function filterItems(
  items: ListeningItem[],
  grade: GradeFilter,
  difficulty: DifficultyFilter
): ListeningItem[] {
  return items.filter((item) => {
    const matchesGrade = grade === 'all' || item.grade === grade;
    const matchesDifficulty =
      difficulty === 'all' || item.difficulty === difficulty;
    return matchesGrade && matchesDifficulty;
  });
}

export async function fetchBank(signal?: AbortSignal): Promise<BankData> {
  const response = await fetch(BANK_JSON_URL, {
    signal,
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} (${response.statusText || '요청 실패'})`);
  }

  const data: unknown = await response.json();

  if (
    !data ||
    typeof data !== 'object' ||
    !Array.isArray((data as Partial<BankData>).items)
  ) {
    throw new Error('문제은행 JSON 형식에 items 배열이 없습니다.');
  }

  return data as BankData;
}

export function createEmptyRoundState(): RoundState {
  return {
    clearedIds: {},
    failedIds: {},
    firstTryIds: {},
    wrongAttempts: {},
  };
}

export function computeStageBreakdown(
  items: readonly ListeningItem[],
  roundState: RoundState
): StageBreakdown {
  let stage1 = 0;
  let stage2 = 0;
  let stage3 = 0;
  let stage4 = 0;
  let revealed = 0;
  let wrongAttemptTotal = 0;

  for (const item of items) {
    const wrongCount = roundState.wrongAttempts[item.id]?.length ?? 0;
    wrongAttemptTotal += wrongCount;

    if (roundState.clearedIds[item.id]) {
      if (wrongCount === 0) stage1 += 1;
      else if (wrongCount === 1) stage2 += 1;
      else if (wrongCount === 2) stage3 += 1;
      else stage4 += 1;
    } else if (roundState.failedIds[item.id] || wrongCount >= 4) {
      revealed += 1;
    }
  }

  const clearedTotal = stage1 + stage2 + stage3 + stage4;
  const sum = clearedTotal + revealed;

  return {
    total: items.length,
    stage1,
    stage2,
    stage3,
    stage4,
    revealed,
    clearedTotal,
    wrongAttemptTotal,
    sum,
  };
}
