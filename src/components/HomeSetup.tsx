import { ArrowRight, ListFilter, RotateCcw } from 'lucide-react';
import type {
  DifficultyFilter,
  GradeFilter,
  ListeningItem,
} from '../types/bank';
import {
  PRACTICE_SET_SIZE,
  formatItemMeta,
  resolveAudioUrl,
  resolveImageUrl,
} from '../lib/bank';
import { AudioPlayer } from './AudioPlayer';
import { ItemImage } from './ItemImage';

interface HomeSetupProps {
  bankSource: string;
  allItems: ListeningItem[];
  filteredItems: ListeningItem[];
  grade: GradeFilter;
  difficulty: DifficultyFilter;
  onChangeGrade: (next: GradeFilter) => void;
  onChangeDifficulty: (next: DifficultyFilter) => void;
  onStartPractice: () => void;
  onOpenCatalog: () => void;
}

const GRADE_OPTIONS: Array<{ value: GradeFilter; label: string }> = [
  { value: 'all', label: '전체 학년' },
  { value: 1, label: '고1' },
  { value: 2, label: '고2' },
];

const DIFFICULTY_OPTIONS: Array<{ value: DifficultyFilter; label: string }> = [
  { value: 'all', label: '전체' },
  { value: '하', label: '하' },
  { value: '상', label: '상' },
];

export function HomeSetup({
  bankSource,
  allItems,
  filteredItems,
  grade,
  difficulty,
  onChangeGrade,
  onChangeDifficulty,
  onStartPractice,
  onOpenCatalog,
}: HomeSetupProps) {
  const firstItem = filteredItems[0] ?? null;
  const firstItemAudioUrl = firstItem ? resolveAudioUrl(firstItem) : null;
  const firstItemImageUrl = firstItem ? resolveImageUrl(firstItem) : null;
  const sessionSize = Math.min(filteredItems.length, PRACTICE_SET_SIZE);

  const monthCounts = filteredItems.reduce<Record<number, number>>((acc, item) => {
    acc[item.month] = (acc[item.month] ?? 0) + 1;
    return acc;
  }, {});
  const sortedMonths = Object.keys(monthCounts)
    .map(Number)
    .sort((a, b) => a - b);

  const countForGrade = (value: GradeFilter) =>
    allItems.filter((item) => {
      const gOk = value === 'all' || item.grade === value;
      const dOk = difficulty === 'all' || item.difficulty === difficulty;
      return gOk && dOk;
    }).length;

  const countForDifficulty = (value: DifficultyFilter) =>
    allItems.filter((item) => {
      const gOk = grade === 'all' || item.grade === grade;
      const dOk = value === 'all' || item.difficulty === value;
      return gOk && dOk;
    }).length;

  const handleResetFilters = () => {
    onChangeGrade('all');
    onChangeDifficulty('all');
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="mb-8 sm:mb-10 max-w-3xl">
        <p className="text-sm text-ink-muted mb-2">{bankSource}</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-ink leading-tight [text-wrap:balance]">
          학년과 난이도를 고르고 영어 듣기 연습을 시작하세요
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        <div className="lg:col-span-5 rounded-xl border border-line bg-surface p-6 sm:p-8 flex flex-col justify-between gap-8">
          <div className="space-y-6">
            <div>
              <span className="block text-sm font-semibold text-ink mb-2.5">
                학년 선택
              </span>
              <div
                role="group"
                aria-label="학년 선택"
                className="grid grid-cols-3 gap-1.5 rounded-lg bg-surface-muted p-1"
              >
                {GRADE_OPTIONS.map((option) => {
                  const active = grade === option.value;
                  const optionCount = countForGrade(option.value);
                  return (
                    <button
                      key={String(option.value)}
                      type="button"
                      onClick={() => onChangeGrade(option.value)}
                      aria-pressed={active}
                      className={`h-11 rounded-md px-3 text-sm transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-surface text-ink font-semibold shadow-sm'
                          : 'text-ink-secondary hover:text-ink'
                      }`}
                    >
                      <span>{option.label}</span>
                      <span className="text-xs font-mono tabular-nums text-ink-muted">
                        {optionCount}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-sm font-semibold text-ink mb-2.5">
                난이도 선택
              </span>
              <div
                role="group"
                aria-label="난이도 선택"
                className="grid grid-cols-3 gap-1.5 rounded-lg bg-surface-muted p-1"
              >
                {DIFFICULTY_OPTIONS.map((option) => {
                  const active = difficulty === option.value;
                  const optionCount = countForDifficulty(option.value);
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => onChangeDifficulty(option.value)}
                      aria-pressed={active}
                      className={`h-11 rounded-md px-3 text-sm transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-surface text-ink font-semibold shadow-sm'
                          : 'text-ink-secondary hover:text-ink'
                      }`}
                    >
                      <span>{option.label}</span>
                      <span className="text-xs font-mono tabular-nums text-ink-muted">
                        {optionCount}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-5 border-t border-line">
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-sm font-medium text-ink-secondary">
                  해당 문항 수
                </span>
                <p className="font-mono tabular-nums text-ink">
                  <span className="text-4xl font-bold tracking-tight">
                    {filteredItems.length}
                  </span>
                  <span className="ml-1.5 text-sm font-sans text-ink-secondary">
                    문항
                  </span>
                </p>
              </div>
              {sortedMonths.length > 0 ? (
                <div className="mt-2.5 space-y-1 text-xs text-ink-muted tabular-nums">
                  <p>
                    {sortedMonths
                      .map((month) => `${month}월 ${monthCounts[month]}문항`)
                      .join(' · ')}
                  </p>
                  <p>
                    연습 시 매번 새로 섞어 {sessionSize}문항 출제 · 같은 음원(16·17번) 중복 제외
                  </p>
                </div>
              ) : (
                <p className="mt-2.5 text-xs text-ink-muted">
                  조건에 맞는 문항이 없습니다.
                </p>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              disabled={filteredItems.length === 0}
              onClick={onStartPractice}
              className="w-full h-12 rounded-lg bg-accent px-5 text-sm font-semibold text-white hover:bg-accent-hover transition-colors flex items-center justify-center gap-2 disabled:bg-slate-300 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
            >
              <span>연습 시작</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={filteredItems.length === 0}
              onClick={onOpenCatalog}
              className="w-full h-10 rounded-lg border border-line bg-surface px-4 text-sm font-medium text-ink-secondary hover:text-ink hover:bg-surface-muted transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
            >
              <ListFilter className="w-4 h-4" aria-hidden="true" />
              <span>선택 문항 목록 보기</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl border border-line bg-surface p-6 sm:p-8 flex flex-col justify-between gap-6">
          {firstItem && firstItemAudioUrl ? (
            <>
              <div className="space-y-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-line">
                  <span className="text-sm font-semibold text-ink">
                    연결 확인 · 선택된 첫 문항
                  </span>
                  <span className="text-xs font-mono text-ink-muted">
                    {firstItem.id}
                  </span>
                </div>

                <div className="space-y-2.5">
                  <p className="text-xs text-ink-muted tabular-nums">
                    {formatItemMeta(firstItem)}
                  </p>
                  <h2 className="text-lg sm:text-xl font-semibold text-ink leading-relaxed [text-wrap:balance]">
                    {firstItem.original.question}
                  </h2>
                </div>

                {firstItemImageUrl ? (
                  <ItemImage
                    src={firstItemImageUrl}
                    alt={`${formatItemMeta(firstItem)} 그림 자료`}
                  />
                ) : null}

                <AudioPlayer
                  src={firstItemAudioUrl}
                  label="선택된 첫 문항 음원"
                />
              </div>

              <div className="pt-4 border-t border-line flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-mono text-ink-muted break-all">
                  {firstItemAudioUrl}
                </p>
                <button
                  type="button"
                  onClick={onStartPractice}
                  className="text-sm font-medium text-accent hover:text-accent-hover transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{sessionSize}문제 연습 시작</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-12 space-y-4">
              <p className="text-base font-medium text-ink">
                선택한 조건에 해당하는 문항이 없습니다.
              </p>
              <p className="text-sm text-ink-muted">
                학년 또는 난이도를 변경하거나 필터를 초기화해 주세요.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-2 rounded-lg border border-line-strong bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-muted transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>필터 초기화</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
