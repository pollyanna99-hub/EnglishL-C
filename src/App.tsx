import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, ExternalLink, RefreshCw } from 'lucide-react';
import type {
  AppView,
  BankData,
  BankFetchError,
  DifficultyFilter,
  GradeFilter,
  ListeningItem,
  PracticePhase,
  RoundState,
} from './types/bank';
import {
  BANK_JSON_URL,
  PRACTICE_SET_SIZE,
  SOURCE_ZIP_URL,
  createEmptyRoundState,
  fetchBank,
  filterItems,
  pickPracticeSet,
} from './lib/bank';
import { HomeSetup } from './components/HomeSetup';
import { PracticeView } from './components/PracticeView';
import { SummaryView } from './components/SummaryView';
import { ItemCatalog } from './components/ItemCatalog';

const STORAGE_KEY = 'tr-monica-listening-answers-v1';

function loadSavedAnswers(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    return parsed as Record<string, number>;
  } catch {
    return {};
  }
}

export default function App() {
  const [bank, setBank] = useState<BankData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<BankFetchError | null>(null);

  const [view, setView] = useState<AppView>('home');
  const [grade, setGrade] = useState<GradeFilter>(1);
  const [difficulty, setDifficulty] = useState<DifficultyFilter>('all');

  const [practicePhase, setPracticePhase] = useState<PracticePhase>('original');
  const [originalItems, setOriginalItems] = useState<ListeningItem[]>([]);
  const [reviewItems, setReviewItems] = useState<ListeningItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Completely separated selection histories for original and variant rounds
  const [originalState, setOriginalState] = useState<RoundState>(createEmptyRoundState);
  const [variantState, setVariantState] = useState<RoundState>(createEmptyRoundState);

  // Catalog display history (original attempts only)
  const [answers, setAnswers] = useState<Record<string, number>>(loadSavedAnswers);

  const loadBankData = useCallback((signal?: AbortSignal) => {
    setIsLoading(true);
    setFetchError(null);

    fetchBank(signal)
      .then((data) => {
        setBank(data);
        setIsLoading(false);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        const message =
          error instanceof Error
            ? error.message
            : '알 수 없는 오류가 발생했습니다.';
        setFetchError({
          url: BANK_JSON_URL,
          message,
        });
        setIsLoading(false);
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadBankData(controller.signal);
    return () => controller.abort();
  }, [loadBankData]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(answers));
    } catch {
      // Ignore storage quota or iframe privacy restrictions
    }
  }, [answers]);

  const filteredItems = useMemo(() => {
    if (!bank) return [];
    return filterItems(bank.items, grade, difficulty);
  }, [bank, grade, difficulty]);

  // First-try wrong items from original round (each reviewed at most once)
  const pendingReviewItems = useMemo(() => {
    return originalItems.filter(
      (item) => (originalState.wrongAttempts[item.id]?.length ?? 0) > 0
    );
  }, [originalItems, originalState.wrongAttempts]);

  const startNewPracticeSet = useCallback(
    (pinFirstItemId?: string) => {
      if (filteredItems.length === 0) return;
      const nextSet = pickPracticeSet(
        filteredItems,
        PRACTICE_SET_SIZE,
        pinFirstItemId
      );
      setOriginalItems(nextSet);
      setReviewItems([]);
      setPracticePhase('original');
      setCurrentIndex(0);
      setOriginalState(createEmptyRoundState());
      setVariantState(createEmptyRoundState());
      setView('practice');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [filteredItems]
  );

  const handleChangeGrade = (next: GradeFilter) => {
    setGrade(next);
    setCurrentIndex(0);
  };

  const handleChangeDifficulty = (next: DifficultyFilter) => {
    setDifficulty(next);
    setCurrentIndex(0);
  };

  const handleAttemptChoice = (item: ListeningItem, choiceNumber: number) => {
    if (practicePhase === 'summary') return;

    const isVariant = practicePhase === 'variant';
    const currentRound = isVariant ? variantState : originalState;
    const setCurrentRound = isVariant ? setVariantState : setOriginalState;
    const correctAnswer = isVariant ? item.variant.answer : item.original.answer;

    if (currentRound.clearedIds[item.id] || currentRound.failedIds[item.id]) {
      return;
    }

    const existingWrong = currentRound.wrongAttempts[item.id] ?? [];
    if (existingWrong.includes(choiceNumber)) {
      return;
    }

    if (!isVariant) {
      setAnswers((prev) => ({
        ...prev,
        [item.id]: choiceNumber,
      }));
    }

    const isCorrect = choiceNumber === correctAnswer;

    if (isCorrect) {
      setCurrentRound((prev) => ({
        ...prev,
        clearedIds: { ...prev.clearedIds, [item.id]: true },
        firstTryIds:
          existingWrong.length === 0
            ? { ...prev.firstTryIds, [item.id]: true }
            : prev.firstTryIds,
      }));
      return;
    }

    const updatedWrong = [...existingWrong, choiceNumber];
    setCurrentRound((prev) => ({
      ...prev,
      wrongAttempts: {
        ...prev.wrongAttempts,
        [item.id]: updatedWrong,
      },
      failedIds:
        updatedWrong.length >= 4
          ? { ...prev.failedIds, [item.id]: true }
          : prev.failedIds,
    }));
  };

  const handleFinishPhase = () => {
    if (practicePhase === 'original') {
      if (pendingReviewItems.length === 0) {
        // Skip variant review when all original items were answered right on first try
        setReviewItems([]);
        setPracticePhase('summary');
      } else {
        setReviewItems(pendingReviewItems);
        setVariantState(createEmptyRoundState());
        setCurrentIndex(0);
        setPracticePhase('variant');
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    if (practicePhase === 'variant') {
      // Never loop infinitely into another variant round
      setPracticePhase('summary');
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const handleNavigate = (nextView: AppView) => {
    if (nextView === 'practice') {
      if (originalItems.length > 0) {
        setView('practice');
        window.scrollTo({ top: 0, behavior: 'auto' });
      } else {
        startNewPracticeSet();
      }
      return;
    }
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="text-base sm:text-lg font-bold tracking-tight text-ink whitespace-nowrap shrink-0 truncate max-w-[65vw] sm:max-w-none cursor-pointer"
          >
            Tr.Monica와 함께하는 예비고3 영어듣기
          </button>

          <nav
            aria-label="주요 메뉴"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-ink-secondary"
          >
            <button
              type="button"
              onClick={() => handleNavigate('home')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'home'
                  ? 'border-accent text-ink font-semibold'
                  : 'border-transparent hover:text-ink'
              }`}
            >
              첫 화면
            </button>
            <button
              type="button"
              disabled={!bank || filteredItems.length === 0}
              onClick={() => handleNavigate('practice')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${
                view === 'practice'
                  ? 'border-accent text-ink font-semibold'
                  : 'border-transparent hover:text-ink'
              }`}
            >
              연습
            </button>
            <button
              type="button"
              disabled={!bank || filteredItems.length === 0}
              onClick={() => handleNavigate('catalog')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${
                view === 'catalog'
                  ? 'border-accent text-ink font-semibold'
                  : 'border-transparent hover:text-ink'
              }`}
            >
              문항 목록
            </button>
          </nav>

          <div className="shrink-0">
            {view === 'practice' ? (
              <button
                type="button"
                onClick={() => handleNavigate('home')}
                className="h-9 px-4 rounded-lg border border-line-strong bg-surface text-xs font-semibold text-ink hover:bg-surface-muted transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                첫 화면
              </button>
            ) : (
              <button
                type="button"
                disabled={!bank || filteredItems.length === 0}
                onClick={() => startNewPracticeSet()}
                className="h-9 px-4 rounded-lg bg-accent text-xs font-semibold text-white hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 disabled:bg-slate-300 disabled:cursor-not-allowed cursor-pointer"
              >
                연습 시작
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {isLoading ? (
          <section
            aria-busy="true"
            aria-live="polite"
            className="max-w-6xl mx-auto px-4 sm:px-6 py-12"
          >
            <div className="rounded-xl border border-line bg-surface p-8 sm:p-10 space-y-4 max-w-2xl">
              <p className="text-base font-semibold text-ink">
                문제은행 데이터를 불러오는 중입니다
              </p>
              <p className="text-xs font-mono text-ink-muted break-all">
                {BANK_JSON_URL}
              </p>
              <div className="h-1.5 w-full rounded-full bg-surface-muted overflow-hidden">
                <div className="h-full w-1/3 rounded-full bg-accent animate-pulse" />
              </div>
            </div>
          </section>
        ) : fetchError ? (
          <section
            role="alert"
            className="max-w-6xl mx-auto px-4 sm:px-6 py-12"
          >
            <div className="rounded-xl border border-rose-200 bg-surface p-8 sm:p-10 max-w-2xl space-y-5">
              <div className="flex items-start gap-3">
                <AlertCircle
                  className="w-5 h-5 text-rose-700 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-1.5 min-w-0">
                  <h1 className="text-lg font-bold text-ink">
                    문제은행 데이터를 불러오지 못했습니다
                  </h1>
                  <p className="text-sm text-ink-secondary">
                    {fetchError.message}
                  </p>
                </div>
              </div>

              <div className="rounded-lg bg-surface-muted border border-line px-4 py-3 space-y-1">
                <span className="block text-xs font-medium text-ink-muted">
                  요청 주소
                </span>
                <p className="font-mono text-xs text-ink break-all">
                  {fetchError.url}
                </p>
              </div>

              <button
                type="button"
                onClick={() => loadBankData()}
                className="h-11 px-5 rounded-lg bg-accent text-sm font-semibold text-white hover:bg-accent-hover transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>다시 시도</span>
              </button>
            </div>
          </section>
        ) : bank ? (
          <>
            {view === 'home' ? (
              <HomeSetup
                bankSource={bank.source}
                allItems={bank.items}
                filteredItems={filteredItems}
                grade={grade}
                difficulty={difficulty}
                onChangeGrade={handleChangeGrade}
                onChangeDifficulty={handleChangeDifficulty}
                onStartPractice={() => startNewPracticeSet()}
                onOpenCatalog={() => handleNavigate('catalog')}
              />
            ) : null}

            {view === 'practice' && practicePhase === 'summary' ? (
              <SummaryView
                originalItems={originalItems}
                originalState={originalState}
                reviewItems={reviewItems}
                variantState={variantState}
                onStartNewSet={() => startNewPracticeSet()}
                onBackHome={() => handleNavigate('home')}
              />
            ) : null}

            {view === 'practice' &&
            (practicePhase === 'original' || practicePhase === 'variant') ? (
              <PracticeView
                phase={practicePhase}
                items={practicePhase === 'variant' ? reviewItems : originalItems}
                currentIndex={currentIndex}
                roundState={
                  practicePhase === 'variant' ? variantState : originalState
                }
                pendingReviewCount={pendingReviewItems.length}
                onSelectIndex={setCurrentIndex}
                onAttemptChoice={handleAttemptChoice}
                onFinishPhase={handleFinishPhase}
                onRestart={() => startNewPracticeSet()}
                onBackHome={() => handleNavigate('home')}
              />
            ) : null}

            {view === 'catalog' ? (
              <ItemCatalog
                items={filteredItems}
                answers={answers}
                onOpenItem={(itemId) => startNewPracticeSet(itemId)}
                onBackHome={() => handleNavigate('home')}
              />
            ) : null}
          </>
        ) : null}
      </main>

      <footer className="border-t border-line bg-surface mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted">
          <span>Tr.Monica와 함께하는 예비고3 영어듣기</span>
          <a
            href={SOURCE_ZIP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-ink-secondary hover:text-ink transition-colors whitespace-nowrap"
          >
            <span>문제은행 ZIP 원본 확인</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </footer>
    </div>
  );
}
