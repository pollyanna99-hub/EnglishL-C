import { useEffect, useState } from 'react';
import { ImageOff, RefreshCw } from 'lucide-react';

interface ItemImageProps {
  src: string;
  alt: string;
}

export function ItemImage({ src, alt }: ItemImageProps) {
  const [failed, setFailed] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    setFailed(false);
  }, [src, retryCount]);

  if (failed) {
    return (
      <div
        role="alert"
        className="rounded-lg border border-line bg-surface-muted p-4 text-center space-y-2"
      >
        <div className="flex items-center justify-center gap-2 text-sm font-medium text-ink-secondary">
          <ImageOff className="w-4 h-4 text-ink-muted" aria-hidden="true" />
          <span>문항 이미지를 불러오지 못했습니다.</span>
        </div>
        <p className="font-mono text-xs break-all text-ink-muted">{src}</p>
        <button
          type="button"
          onClick={() => setRetryCount((n) => n + 1)}
          className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-white px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          이미지 다시 시도
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-line bg-white overflow-hidden">
      <img
        key={`${src}::${retryCount}`}
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className="block w-full max-h-[360px] object-contain bg-white"
      />
    </div>
  );
}
