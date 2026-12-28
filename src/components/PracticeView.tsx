import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Play,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { ListeningItem, RoundState } from '../types/bank';
import {
  formatChoiceDisplay,
  formatItemMeta,
  formatSpeaker,
  resolveAudioUrl,
  resolveImageUrl,
} from '../lib/bank';
import { AudioPlayer, type AudioPlayerHandle } from './AudioPlayer';
import { ItemImage } from './ItemImage';

const SLOW_DOWN_MESSAGE =
  '너무 빨라서 알아듣기 어려운가요? 속도를 조금 낮춰서 천천히 들어보세요.';
const REVIEW_ALOUD_MESSAGE =
  '근거를 읽고 이해했으면 왜 틀렸는지, 잘못들은 부분이 있다면 그 부분을 소리내서 읽어봐.';

interface PracticeViewProps {
  phase: 'original' | 'variant';
  items: ListeningItem[];
  currentIndex: number;
  roundState: RoundState;
  pendingReviewCount?: number;
  onSelectIndex: (index: number) => void;
  onAttemptChoice: (item: ListeningItem, choiceNumber: number) => void;
  onFinishPhase: () => void;
  onRestart: () => void;
  onBackHome: () => void;
}

export function PracticeView({
  phase,
  items,
  currentIndex,
  roundState,
  pendingReviewCount = 0,
  onSelectIndex,
  onAttemptChoice,
  onFinishPhase,
  onRestart,
  onBackHome,
}: PracticeViewProps) {
  const audioPlayerRef = useRef<AudioPlayerHandle | null>(null);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [replayBlocked, setReplayBlocked] = useState(false);

  const isVariant = phase === 'variant';
  const safeIndex = Math.min(Math.max(currentIndex, 0), Math.max(items.length - 1, 0));
  const item = items[safeIndex] ?? null;

  useEffect(() => {
    setPlaybackRate(1);
    setReplayBlocked(false);
  }, [item?.id, phase]);

  useEffect(() => {
    setPlaybackRate(1);
    setReplayBlocked(false);
  }, [items]);

  if (!item) {
    return (
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <p className="text-lg font-semibold text-ink">
          연습할 문항이 선택되지 않았습니다.
        </p>
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>첫 화면으로 돌아가기</span>
        </button>
      </section>
    );
  }

  const questionBlock = isVariant ? item.variant : item.original;
  const wrongList = roundState.wrongAttempts[item.id] ?? [];
  const wrongCount = wrongList.length;
  const isCleared = Boolean(roundState.clearedIds[item.id]);
  const isFailedOut =
    Boolean(roundState.failedIds[item.id]) || (!isCleared && wrongCount >= 4);
  const isResolved = isCleared || isFailedOut;

  const lastWrongChoice = wrongCount > 0 ? wrongList[wrongCount - 1] : null;
  const answerChoiceObj =
    questionBlock.choices.find((choice) => choice.number === questionBlock.answer) ?? null;
  const answerDisplay = answerChoiceObj
    ? formatChoiceDisplay(answerChoiceObj.number, answerChoiceObj.text)
    : null;
  const pickedWrongChoices = wrongList
    .map((num) => questionBlock.choices.find((choice) => choice.number === num) ?? null)
    .filter((choice): choice is NonNullable<typeof choice> => choice !== null);

  const showEnScript = isResolved || wrongCount >= 2;
  const showKoScript = isResolved || wrongCount >= 3;
  const stageLabel = isResolved
    ? isCleared
      ? '5단계 · 정답 완료'
      : '5단계 · 정답 공개'
    : wrongCount === 0
      ? '1단계 · 1.0배속'
      : wrongCount === 1
        ? '2단계 · 0.8배속'
        : wrongCount === 2
          ? '3단계 · 영어 대본'
          : '4단계 · 한글 해석';

  const resolvedCount = items.filter(
    (entry) =>
      Boolean(roundState.clearedIds[entry.id]) ||
      Boolean(roundState.failedIds[entry.id])
  ).length;
  const progressRatio = items.length > 0 ? resolvedCount / items.length : 0;

  const nextUnresolvedIndex = items.findIndex(
    (entry) =>
      !roundState.clearedIds[entry.id] && !roundState.failedIds[entry.id]
  );
  const frontierIndex =
    nextUnresolvedIndex === -1 ? items.length - 1 : nextUnresolvedIndex;
  const isLastItem = safeIndex >= items.length - 1;

  const audioUrl = resolveAudioUrl(item);
  // Strictly hide original exam image during variant review
  const imageUrl = isVariant ? null : resolveImageUrl(item);

  const formattedChoices = questionBlock.choices.map((choice) => ({
    choice,
    display: formatChoiceDisplay(choice.number, choice.text),
  }));
  const areMarkerOnlyChoices =
    formattedChoices.length > 0 &&
    formattedChoices.every((entry) => entry.display.text === '');

  const handleChoiceClick = (choiceNumber: number) => {
    if (isResolved || wrongList.includes(choiceNumber)) {
      return;
    }

    const isCorrect = choiceNumber === questionBlock.answer;
    const nextWrongCount = isCorrect ? wrongCount : wrongCount + 1;

    onAttemptChoice(item, choiceNumber);

    if (isCorrect || nextWrongCount >= 4) {
      audioPlayerRef.current?.stop();
      return;
    }

    setPlaybackRate(0.8);
    audioPlayerRef.current?.replayFromStart(0.8);
  };

  const handleReplayClick = () => {
    const targetRate = wrongCount >= 1 && !isResolved ? 0.8 : playbackRate;
    setPlaybackRate(targetRate);
    audioPlayerRef.current?.replayFromStart(targetRate);
  };

  const handleFullAudioReplay = () => {
    audioPlayerRef.current?.replayFromStart(playbackRate);
  };

  const handleChangeQuestion = (targetIndex: number) => {
    audioPlayerRef.current?.stop();
    setPlaybackRate(1);
    setReplayBlocked(false);
    onSelectIndex(targetIndex);
  };

  const nextButtonLabel = isLastItem
    ? isVariant
      ? '결과 보기'
      : pendingReviewCount > 0
        ? `변형 복습 시작 (${pendingReviewCount}문항)`
        : '결과 보기'
    : '다음 문제';

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="space-y-4 pb-5 border-b border-line">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>학년·난이도 선택</span>
            </button>
            <span className="hidden sm:inline text-line-strong" aria-hidden="true">
              |
            </span>
            <p className="text-sm font-mono tabular-nums text-ink whitespace-nowrap shrink-0">
              <span className="font-sans font-semibold mr-2">
                {isVariant ? '변형 복습' : '기출'}
              </span>
              <span>
                {safeIndex + 1} / {items.length}
              </span>
              <span className="ml-3 text-xs font-sans text-ink-muted">
                진행 {resolvedCount} / {items.length}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              audioPlayerRef.current?.stop();
              onRestart();
            }}
            className="h-9 px-3.5 rounded-lg border border-line-strong bg-surface text-xs font-semibold text-ink hover:bg-surface-muted transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>새 세트 시작</span>
          </button>
        </div>

        <div className="space-y-2.5">
          <svg
            className="block w-full h-1.5 rounded-full overflow-hidden"
            viewBox="0 0 100 6"
            preserveAspectRatio="none"
            role="progressbar"
            aria-label={isVariant ? '변형 복습 진행도' : '기출 연습 진행도'}
            aria-valuemin={0}
            aria-valuemax={items.length}
            aria-valuenow={resolvedCount}
          >
            <rect x="0" y="0" width="100" height="6" fill="#E2E6EC" />
            <rect x="0" y="0" width={progressRatio * 100} height="6" fill="#1D4ED8" />
          </svg>

          <div
            className="flex flex-wrap items-center gap-1.5"
            role="navigation"
            aria-label="문항 진행 단계"
          >
            {items.map((entry, idx) => {
              const entryCleared = Boolean(roundState.clearedIds[entry.id]);
              const entryFailed = Boolean(roundState.failedIds[entry.id]);
              const isCurrent = idx === safeIndex;
              const isReachable = idx <= frontierIndex;

              let buttonClass =
                'border-line bg-surface-muted/60 text-ink-muted cursor-not-allowed';

              if (entryCleared) {
                buttonClass =
                  'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 cursor-pointer';
              } else if (entryFailed) {
                buttonClass =
                  'border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-100 cursor-pointer';
              } else if (isCurrent) {
                buttonClass =
                  'border-accent bg-accent-soft text-accent font-semibold cursor-pointer';
              } else if (isReachable) {
                buttonClass =
                  'border-line-strong bg-surface text-ink hover:bg-surface-muted cursor-pointer';
              }

              if (isCurrent && (entryCleared || entryFailed)) {
                buttonClass = `${buttonClass} ring-2 ring-accent border-accent`;
              }

              return (
                <button
                  key={`${phase}-${entry.id}`}
                  type="button"
                  disabled={!isReachable}
                  onClick={() => handleChangeQuestion(idx)}
                  aria-current={isCurrent ? 'step' : undefined}
                  aria-label={`${idx + 1}번 문항${entryCleared ? ' (정답)' : entryFailed ? ' (정답 공개)' : isCurrent ? ' (현재 문항)' : ' (잠김)'}`}
                  className={`h-8 min-w-[36px] px-2 rounded-md border text-xs font-mono tabular-nums transition-colors ${buttonClass}`}
                >
                  {entryCleared ? `${idx + 1}✓` : entryFailed ? `${idx + 1}!` : idx + 1}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <div className="lg:col-span-7 rounded-xl border border-line bg-surface p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <p className="text-xs text-ink-muted tabular-nums">
              {formatItemMeta(item)}
              <span aria-hidden="true"> · </span>
              <span>{isVariant ? '변형 복습' : '기출 원문'}</span>
            </p>
            <h1 className="text-xl sm:text-2xl font-semibold text-ink leading-snug [text-wrap:balance]">
              {questionBlock.question}
            </h1>
          </div>

          <AudioPlayer
            key={`${phase}::${item.id}`}
            ref={audioPlayerRef}
            src={audioUrl}
            label={`${item.month}월 고${item.grade} ${item.number}번 음원`}
            playbackRate={playbackRate}
            onPlaybackRateChange={setPlaybackRate}
            onBlockedChange={setReplayBlocked}
          />

          {imageUrl ? (
            <ItemImage
              src={imageUrl}
              alt={`${formatItemMeta(item)} 그림 또는 표 자료`}
            />
          ) : null}

          <div
            role="group"
            aria-label="선택지"
            className={
              areMarkerOnlyChoices
                ? 'grid grid-cols-5 gap-2.5'
                : 'space-y-2.5'
            }
          >
            {formattedChoices.map(({ choice, display }) => {
              const isRightChoice = choice.number === questionBlock.answer;
              const isWrongPicked = wrongList.includes(choice.number);

              let rowClass =
                'border-line bg-surface text-ink hover:bg-surface-muted hover:border-line-strong cursor-pointer';
              let statusLabel: string | null = null;

              if (isResolved && isRightChoice) {
                rowClass = 'border-emerald-300 bg-emerald-50 text-emerald-950 cursor-default';
                statusLabel = '정답';
              } else if (isWrongPicked) {
                rowClass = 'border-rose-300 bg-rose-50 text-rose-950 opacity-85 cursor-not-allowed';
                statusLabel = '오답';
              } else if (isResolved) {
                rowClass = 'border-line bg-surface text-ink-secondary cursor-default';
              }

              return (
                <button
                  key={`${phase}-${item.id}-${choice.number}`}
                  type="button"
                  disabled={isResolved || isWrongPicked}
                  aria-label={
                    display.text
                      ? `${choice.number}번 ${display.text}`
                      : `${choice.number}번`
                  }
                  onClick={() => handleChoiceClick(choice.number)}
                  className={
                    areMarkerOnlyChoices
                      ? `min-h-[56px] rounded-lg border px-2 py-2.5 flex flex-col items-center justify-center gap-1 transition-colors ${rowClass}`
                      : `w-full min-h-[48px] rounded-lg border px-4 py-3 text-left transition-colors flex items-start justify-between gap-3 ${rowClass}`
                  }
                >
                  {areMarkerOnlyChoices ? (
                    <>
                      <span className="text-lg font-medium leading-none">
                        {display.marker}
                      </span>
                      {statusLabel ? (
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold">
                          {isRightChoice ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-rose-700" aria-hidden="true" />
                          )}
                          <span>{statusLabel}</span>
                        </span>
                      ) : null}
                    </>
                  ) : (
                    <>
                      <span className="flex items-start gap-2.5 text-sm sm:text-[15px] leading-relaxed">
                        <span className="shrink-0 font-medium">{display.marker}</span>
                        <span>{display.text}</span>
                      </span>
                      {statusLabel ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap shrink-0 mt-0.5">
                          {isRightChoice ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                          ) : (
                            <XCircle className="w-4 h-4 text-rose-700" aria-hidden="true" />
                          )}
                          <span>{statusLabel}</span>
                        </span>
                      ) : null}
                    </>
                  )}
                </button>
              );
            })}
          </div>

          {!isResolved && lastWrongChoice !== null ? (
            <div
              role="status"
              className="rounded-lg border border-rose-200 bg-rose-50/70 px-4 py-3.5 text-sm text-rose-950 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-semibold text-rose-800">
                  <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {wrongCount}회 오답 · {lastWrongChoice}번은 정답이 아닙니다
                  </span>
                </span>
                <button
                  type="button"
                  onClick={handleReplayClick}
                  className="inline-flex items-center gap-1.5 rounded-md border border-rose-300 bg-white px-2.5 py-1 text-xs font-medium text-rose-900 hover:bg-rose-100 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3 h-3" aria-hidden="true" />
                  <span>0.8배속 다시 듣기</span>
                </button>
              </div>
              {wrongCount === 1 ? (
                <p className="font-medium text-ink">{SLOW_DOWN_MESSAGE}</p>
              ) : null}
            </div>
          ) : null}

          {isResolved ? (
            <div
              role="status"
              className={`rounded-lg border px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm font-semibold ${
                isCleared
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-rose-200 bg-rose-50 text-rose-900'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                {isCleared ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" aria-hidden="true" />
                    <span>정답입니다 · 오른쪽 해설을 확인하세요</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 text-rose-700 shrink-0" aria-hidden="true" />
                    <span>네 번째 오답입니다 · 오른쪽 해설을 확인하세요</span>
                  </>
                )}
              </span>
              <button
                type="button"
                onClick={handleFullAudioReplay}
                className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted transition-colors cursor-pointer whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>전체 음원 다시 듣기</span>
              </button>
            </div>
          ) : null}

          <div className="pt-5 border-t border-line flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={safeIndex === 0}
              onClick={() => handleChangeQuestion(safeIndex - 1)}
              className="h-11 rounded-lg border border-line bg-surface px-4 text-sm font-medium text-ink hover:bg-surface-muted transition-colors inline-flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              <span>이전 문제</span>
            </button>

            <div className="flex items-center gap-3">
              {!isResolved ? (
                <span className="hidden sm:inline text-xs text-ink-muted">
                  정답 또는 4회 오답 후 이동
                </span>
              ) : null}
              <button
                type="button"
                disabled={!isResolved}
                onClick={() => {
                  if (isLastItem) {
                    audioPlayerRef.current?.stop();
                    onFinishPhase();
                  } else {
                    handleChangeQuestion(safeIndex + 1);
                  }
                }}
                className="h-11 rounded-lg bg-accent px-5 text-sm font-semibold text-white hover:bg-accent-hover transition-colors inline-flex items-center gap-1.5 disabled:bg-slate-300 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
              >
                <span>{nextButtonLabel}</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <aside className="lg:col-span-5 rounded-xl border border-line bg-surface p-6 space-y-5">
          {isResolved ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line">
                <h2 className="text-base font-semibold text-ink">
                  {isVariant ? '변형 해설' : '해설'}
                </h2>
                <button
                  type="button"
                  onClick={handleFullAudioReplay}
                  className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>전체 음원 다시 듣기</span>
                </button>
              </div>

              <div className="space-y-4 text-sm leading-relaxed">
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-3 space-y-1">
                  <span className="block text-xs font-semibold text-emerald-800">
                    정답
                  </span>
                  <p className="font-semibold text-emerald-950">
                    <span>{questionBlock.answer}번</span>
                    {answerDisplay ? (
                      <span className="ml-2 font-medium">
                        {answerDisplay.text
                          ? `${answerDisplay.marker} ${answerDisplay.text}`
                          : answerDisplay.marker}
                      </span>
                    ) : null}
                  </p>
                </div>

                <div className="space-y-1">
                  <h3 className="text-xs font-semibold text-ink-muted">대화 상황</h3>
                  <p className="text-ink-secondary">{item.summary}</p>
                </div>

                <div className="pt-3 border-t border-line space-y-1">
                  <h3 className="text-xs font-semibold text-ink-muted">근거 문장</h3>
                  <p className="font-medium text-ink">{questionBlock.evidence.en}</p>
                  <p className="text-xs text-ink-secondary leading-relaxed">
                    {questionBlock.evidence.ko}
                  </p>
                </div>

                <div className="pt-3 border-t border-line space-y-1">
                  <h3 className="text-xs font-semibold text-ink-muted">해설</h3>
                  <p className="text-ink-secondary">{questionBlock.explanation}</p>
                </div>

                {pickedWrongChoices.length > 0 ? (
                  <div className="pt-3 border-t border-line space-y-2.5">
                    <h3 className="text-xs font-semibold text-ink-muted">
                      내가 고른 오답
                    </h3>
                    <ol className="space-y-2.5">
                      {pickedWrongChoices.map((wrongChoice) => {
                        const wrongDisplay = formatChoiceDisplay(
                          wrongChoice.number,
                          wrongChoice.text
                        );
                        return (
                          <li
                            key={wrongChoice.number}
                            className="rounded-lg border border-rose-200 bg-rose-50/50 px-3.5 py-2.5 space-y-1"
                          >
                            <p className="text-sm font-medium text-rose-950">
                              <span className="font-mono text-xs text-rose-800 mr-1.5">
                                {wrongChoice.number}번
                              </span>
                              <span>
                                {wrongDisplay.text
                                  ? `${wrongDisplay.marker} ${wrongDisplay.text}`
                                  : wrongDisplay.marker}
                              </span>
                            </p>
                            {wrongChoice.feedback ? (
                              <p className="text-xs text-rose-900 leading-relaxed">
                                {wrongChoice.feedback}
                              </p>
                            ) : null}
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                ) : null}

                <div className="rounded-lg border border-line bg-surface-muted/70 px-4 py-3">
                  <p className="text-sm font-medium text-ink leading-relaxed">
                    {REVIEW_ALOUD_MESSAGE}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-baseline justify-between gap-3 pb-3 border-b border-line">
                <h2 className="text-base font-semibold text-ink">단계별 도움</h2>
                <span className="text-xs font-mono tabular-nums text-ink-muted">
                  {stageLabel}
                </span>
              </div>

              <ol className="divide-y divide-line text-xs">
                <li className="py-2.5 flex items-baseline justify-between gap-3">
                  <span className={wrongCount === 0 ? 'font-semibold text-ink' : 'text-ink-secondary'}>
                    1단계 · 1.0배속 듣기 (대본 없음)
                  </span>
                  <span className="font-mono text-ink-muted shrink-0">
                    {wrongCount === 0 ? '현재' : '완료'}
                  </span>
                </li>
                <li className="py-2.5 flex items-baseline justify-between gap-3">
                  <span className={wrongCount === 1 ? 'font-semibold text-ink' : 'text-ink-secondary'}>
                    2단계 · 0.8배속 다시 듣기 (대본 없음)
                  </span>
                  <span className="font-mono text-ink-muted shrink-0">
                    {wrongCount === 1 ? '현재' : wrongCount >= 2 ? '완료' : '대기'}
                  </span>
                </li>
                <li className="py-2.5 flex items-baseline justify-between gap-3">
                  <span className={wrongCount === 2 ? 'font-semibold text-ink' : 'text-ink-secondary'}>
                    3단계 · 0.8배속 + 영어 대본
                  </span>
                  <span className="font-mono text-ink-muted shrink-0">
                    {wrongCount === 2 ? '현재' : wrongCount >= 3 ? '완료' : '대기'}
                  </span>
                </li>
                <li className="py-2.5 flex items-baseline justify-between gap-3">
                  <span className={wrongCount === 3 ? 'font-semibold text-ink' : 'text-ink-secondary'}>
                    4단계 · 0.8배속 + 한글 해석
                  </span>
                  <span className="font-mono text-ink-muted shrink-0">
                    {wrongCount === 3 ? '현재' : '대기'}
                  </span>
                </li>
                <li className="py-2.5 flex items-baseline justify-between gap-3">
                  <span className="text-ink-secondary">
                    5단계 · 정답 또는 4회 오답 해설 공개
                  </span>
                  <span className="font-mono text-ink-muted shrink-0">대기</span>
                </li>
              </ol>

              {wrongCount >= 1 ? (
                <div className="rounded-lg border border-line bg-surface-muted/70 px-4 py-3.5 space-y-2.5">
                  <p className="text-sm font-medium text-ink leading-relaxed">
                    {SLOW_DOWN_MESSAGE}
                  </p>
                  {replayBlocked ? (
                    <button
                      type="button"
                      onClick={handleReplayClick}
                      className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover transition-colors cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>다시 듣기 (0.8배속)</span>
                    </button>
                  ) : null}
                </div>
              ) : null}
            </>
          )}

          <div className="pt-3 border-t border-line space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink">대본</h3>
              <span className="text-xs text-ink-muted">
                {showKoScript
                  ? '영어 + 한글 해석'
                  : showEnScript
                    ? '영어만 표시'
                    : '대본 숨김'}
              </span>
            </div>

            {showEnScript ? (
              <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                {item.script.map((line, lineIdx) => (
                  <div key={`${phase}-${item.id}-script-${lineIdx}`} className="space-y-0.5">
                    <p className="text-sm text-ink leading-relaxed">
                      <span className="text-xs font-semibold text-ink-muted mr-2">
                        {formatSpeaker(line.speaker)}
                      </span>
                      <span>{line.en}</span>
                    </p>
                    {showKoScript ? (
                      <p className="text-xs text-ink-secondary pl-8 leading-relaxed">
                        {line.ko}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-ink-muted leading-relaxed py-3">
                {wrongCount === 0
                  ? '먼저 1.0배속으로 대본 없이 들어 보세요. 틀리면 0.8배속으로 천천히 다시 듣고, 두 번째 오답부터 영어 대본이 열립니다.'
                  : '첫 오답은 대본 없이 0.8배속으로 다시 들어 보세요. 한 번 더 틀리면 전체 영어 대본이 열립니다.'}
              </p>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
