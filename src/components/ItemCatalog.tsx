import { ArrowRight } from 'lucide-react';
import type { ListeningItem } from '../types/bank';

interface ItemCatalogProps {
  items: ListeningItem[];
  answers: Record<string, number>;
  onOpenItem: (itemId: string) => void;
  onBackHome: () => void;
}

export function ItemCatalog({
  items,
  answers,
  onOpenItem,
  onBackHome,
}: ItemCatalogProps) {
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            선택 문항 목록
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted tabular-nums">
            현재 필터 조건에 맞는 {items.length}문항
          </p>
        </div>
        <button
          type="button"
          onClick={onBackHome}
          className="text-sm font-medium text-accent hover:text-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          학년·난이도 다시 선택
        </button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-line bg-surface p-10 text-center text-sm text-ink-muted">
          표시할 문항이 없습니다. 첫 화면에서 학년이나 난이도를 변경해 주세요.
        </div>
      ) : (
        <div className="rounded-xl border border-line bg-surface overflow-hidden">
          <div className="divide-y divide-line">
            {items.map((item) => {
              const picked = answers[item.id];
              const isSolved = picked !== undefined;
              const isCorrect = picked === item.original.answer;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenItem(item.id)}
                  className="w-full px-5 py-4 text-left hover:bg-surface-muted/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs text-ink-muted tabular-nums">
                      {item.year}년 {item.month}월 · 고{item.grade} · {item.number}번 · {item.type} · 난이도 {item.difficulty}
                      {item.image ? ' · 그림 포함' : ''}
                    </p>
                    <p className="text-sm sm:text-[15px] font-medium text-ink truncate">
                      {item.original.question}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0 text-xs">
                    {isSolved ? (
                      <span
                        className={
                          isCorrect
                            ? 'font-medium text-emerald-700'
                            : 'font-medium text-rose-700'
                        }
                      >
                        {isCorrect ? '원문 정답' : '원문 오답'}
                      </span>
                    ) : (
                      <span className="text-ink-muted">미풀이</span>
                    )}
                    <ArrowRight className="w-4 h-4 text-ink-muted" aria-hidden="true" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
