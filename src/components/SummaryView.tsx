import { AlertCircle, CheckCircle2, RotateCcw } from 'lucide-react';
import type { ListeningItem, RoundState } from '../types/bank';
import { computeStageBreakdown } from '../lib/bank';

interface SummaryViewProps {
  originalItems: ListeningItem[];
  originalState: RoundState;
  reviewItems: ListeningItem[];
  variantState: RoundState;
  onStartNewSet: () => void;
  onBackHome: () => void;
}

interface BarRow {
  label: string;
  sublabel?: string;
  value: number;
  max: number;
  color: string;
  valueSuffix?: string;
}

function HorizontalBarChart({ rows, ariaLabel }: { rows: BarRow[]; ariaLabel: string }) {
  return (
    <div className="space-y-3" role="img" aria-label={ariaLabel}>
      {rows.map((row) => {
        const safeMax = row.max > 0 ? row.max : 1;
        const pct = Math.min(Math.max((row.value / safeMax) * 100, 0), 100);
        return (
          <div key={row.label} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <div className="min-w-0">
                <span className="font-medium text-ink">{row.label}</span>
                {row.sublabel ? (
                  <span className="ml-2 text-xs text-ink-muted">{row.sublabel}</span>
                ) : null}
              </div>
              <span className="font-mono tabular-nums text-xs font-semibold text-ink shrink-0">
                {row.value}
                {row.valueSuffix ?? '문항'}
              </span>
            </div>
            <svg
              className="block w-full h-3 rounded-full overflow-hidden"
              viewBox="0 0 100 12"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <rect x="0" y="0" width="100" height="12" fill="#E2E6EC" />
              <rect x="0" y="0" width={pct} height="12" fill={row.color} />
            </svg>
          </div>
        );
      })}
    </div>
  );
}

export function SummaryView({
  originalItems,
  originalState,
  reviewItems,
  variantState,
  onStartNewSet,
  onBackHome,
}: SummaryViewProps) {
  const originalStats = computeStageBreakdown(originalItems, originalState);
  const variantStats = computeStageBreakdown(reviewItems, variantState);
  const isSumMatch = originalStats.sum === originalStats.total;
  const originalScorePct =
    originalStats.total > 0
      ? Math.round((originalStats.stage1 / originalStats.total) * 100)
      : 0;
  const variantScorePct =
    variantStats.total > 0
      ? Math.round((variantStats.stage1 / variantStats.total) * 100)
      : 0;

  const originalScoreRows: BarRow[] = [
    {
      label: '첫 시도 정답 점수',
      sublabel: `${originalScorePct}점 (100점 만점 기준)`,
      value: originalStats.stage1,
      max: originalStats.total,
      color: '#1D4ED8',
      valueSuffix: ` / ${originalStats.total}`,
    },
    {
      label: '최종 정답 해결',
      sublabel: '1~4단계 안에 맞힘',
      value: originalStats.clearedTotal,
      max: originalStats.total,
      color: '#047857',
      valueSuffix: ` / ${originalStats.total}`,
    },
    {
      label: '정답 공개',
      sublabel: '4회 오답',
      value: originalStats.revealed,
      max: originalStats.total,
      color: '#BE123C',
      valueSuffix: ` / ${originalStats.total}`,
    },
  ];

  const originalStageRows: BarRow[] = [
    {
      label: '1단계 해결',
      sublabel: '1.0배속 · 첫 시도 정답',
      value: originalStats.stage1,
      max: originalStats.total,
      color: '#1D4ED8',
    },
    {
      label: '2단계 해결',
      sublabel: '0.8배속 다시 듣기',
      value: originalStats.stage2,
      max: originalStats.total,
      color: '#0284C7',
    },
    {
      label: '3단계 해결',
      sublabel: '0.8배속 + 영어 대본',
      value: originalStats.stage3,
      max: originalStats.total,
      color: '#0F766E',
    },
    {
      label: '4단계 해결',
      sublabel: '0.8배속 + 한글 해석',
      value: originalStats.stage4,
      max: originalStats.total,
      color: '#B45309',
    },
    {
      label: '정답 공개',
      sublabel: '4회 오답',
      value: originalStats.revealed,
      max: originalStats.total,
      color: '#BE123C',
    },
  ];

  const variantScoreRows: BarRow[] = [
    {
      label: '첫 시도 정답 점수',
      sublabel: `${variantScorePct}점 (복습 문항 기준)`,
      value: variantStats.stage1,
      max: variantStats.total,
      color: '#1D4ED8',
      valueSuffix: ` / ${variantStats.total}`,
    },
    {
      label: '최종 정답 해결',
      sublabel: '1~4단계 안에 맞힘',
      value: variantStats.clearedTotal,
      max: variantStats.total,
      color: '#047857',
      valueSuffix: ` / ${variantStats.total}`,
    },
    {
      label: '정답 공개',
      sublabel: '4회 오답',
      value: variantStats.revealed,
      max: variantStats.total,
      color: '#BE123C',
      valueSuffix: ` / ${variantStats.total}`,
    },
  ];

  const variantStageRows: BarRow[] = [
    {
      label: '1단계 해결',
      sublabel: '1.0배속 · 첫 시도 정답',
      value: variantStats.stage1,
      max: variantStats.total,
      color: '#1D4ED8',
    },
    {
      label: '2단계 해결',
      sublabel: '0.8배속 다시 듣기',
      value: variantStats.stage2,
      max: variantStats.total,
      color: '#0284C7',
    },
    {
      label: '3단계 해결',
      sublabel: '0.8배속 + 영어 대본',
      value: variantStats.stage3,
      max: variantStats.total,
      color: '#0F766E',
    },
    {
      label: '4단계 해결',
      sublabel: '0.8배속 + 한글 해석',
      value: variantStats.stage4,
      max: variantStats.total,
      color: '#B45309',
    },
    {
      label: '정답 공개',
      sublabel: '4회 오답',
      value: variantStats.revealed,
      max: variantStats.total,
      color: '#BE123C',
    },
  ];

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-medium text-emerald-700 inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            <span>연습 완료</span>
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            기출 및 변형 복습 결과
          </h1>
          <p className="text-sm text-ink-secondary">
            기출 {originalStats.total}문항의 단계별 해결 결과와 변형 복습 결과를 분리해 보여 줍니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onStartNewSet}
            className="h-11 px-5 rounded-lg bg-accent text-sm font-semibold text-white hover:bg-accent-hover transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>새 세트 시작</span>
          </button>
          <button
            type="button"
            onClick={onBackHome}
            className="h-11 px-4 rounded-lg border border-line-strong bg-surface text-sm font-medium text-ink hover:bg-surface-muted transition-colors cursor-pointer whitespace-nowrap"
          >
            학년·난이도 선택
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-line bg-surface p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3 pb-4 border-b border-line">
          <div>
            <h2 className="text-lg font-bold text-ink">기출 {originalStats.total}문항 결과</h2>
            <p className="mt-1 text-xs text-ink-muted tabular-nums">
              첫 시도 정답 {originalStats.stage1}문항 ({originalScorePct}점) · 오답 재시도 총 {originalStats.wrongAttemptTotal}회
            </p>
          </div>
          <div
            className={`inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums ${
              isSumMatch ? 'text-emerald-800' : 'text-rose-800'
            }`}
          >
            {isSumMatch ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-700" aria-hidden="true" />
            )}
            <span>
              단계 합계 {originalStats.sum} / {originalStats.total}
              {isSumMatch ? ' 확인됨' : ' 불일치'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-ink">점수 요약 막대그래프</h3>
            <HorizontalBarChart
              rows={originalScoreRows}
              ariaLabel="기출 점수 요약 막대그래프"
            />
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-ink">
              1~4단계별 해결 수 및 정답 공개 수
            </h3>
            <HorizontalBarChart
              rows={originalStageRows}
              ariaLabel="기출 1~4단계별 해결 수 및 정답 공개 수 막대그래프"
            />
            <p className="pt-2 border-t border-line text-xs font-mono tabular-nums text-ink-secondary">
              {originalStats.stage1} + {originalStats.stage2} + {originalStats.stage3} + {originalStats.stage4} + {originalStats.revealed} = {originalStats.sum}
              {originalStats.total === 10 && originalStats.sum === 10 ? ' (10문항 일치)' : ''}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-line bg-surface p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3 pb-4 border-b border-line">
          <div>
            <h2 className="text-lg font-bold text-ink">변형 복습 결과</h2>
            <p className="mt-1 text-xs text-ink-muted tabular-nums">
              {reviewItems.length === 0
                ? '기출 첫 시도 오답 문항 없음'
                : `기출 첫 시도 오답 ${reviewItems.length}문항 각 1회 복습 · 기출 기록과 분리 집계`}
            </p>
          </div>
          {reviewItems.length > 0 ? (
            <span className="text-xs font-semibold tabular-nums text-ink-secondary">
              합계 {variantStats.sum} / {variantStats.total}
            </span>
          ) : null}
        </div>

        {reviewItems.length === 0 ? (
          <div className="py-4 space-y-1.5">
            <p className="text-sm font-medium text-emerald-800">
              기출 {originalStats.total}문항을 전부 첫 시도에 맞혀 변형 복습을 생략했습니다.
            </p>
            <p className="text-xs text-ink-muted">
              새 세트를 시작하면 다른 10문항을 무작위로 다시 출제합니다.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-ink">변형 점수 막대그래프</h3>
              <HorizontalBarChart
                rows={variantScoreRows}
                ariaLabel="변형 복습 점수 막대그래프"
              />
            </div>

            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-ink">
                변형 1~4단계별 해결 수 및 정답 공개 수
              </h3>
              <HorizontalBarChart
                rows={variantStageRows}
                ariaLabel="변형 복습 단계별 해결 수 막대그래프"
              />
              <p className="pt-2 border-t border-line text-xs font-mono tabular-nums text-ink-secondary">
                {variantStats.stage1} + {variantStats.stage2} + {variantStats.stage3} + {variantStats.stage4} + {variantStats.revealed} = {variantStats.sum}
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
