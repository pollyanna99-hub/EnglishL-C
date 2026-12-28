import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  AlertCircle,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import { formatTime } from '../lib/bank';

export interface AudioPlayerHandle {
  replayFromStart: (rate?: number) => void;
  stop: () => void;
}

interface AudioPlayerProps {
  src: string;
  label: string;
  playbackRate?: number;
  onPlaybackRateChange?: (rate: number) => void;
  onBlockedChange?: (blocked: boolean) => void;
}

const SPEED_OPTIONS = [0.8, 1, 1.2] as const;

export const AudioPlayer = forwardRef<AudioPlayerHandle, AudioPlayerProps>(
  function AudioPlayer(
    { src, label, playbackRate: controlledRate, onPlaybackRateChange, onBlockedChange },
    ref
  ) {
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const [internalRate, setInternalRate] = useState<number>(1);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [replayBlocked, setReplayBlocked] = useState(false);
    const [retryCount, setRetryCount] = useState(0);

    const activeRate = controlledRate ?? internalRate;
    const rateRef = useRef(activeRate);
    rateRef.current = activeRate;

    const updateBlocked = (blocked: boolean) => {
      setReplayBlocked(blocked);
      onBlockedChange?.(blocked);
    };

    const setRateValue = (nextRate: number) => {
      if (controlledRate === undefined) {
        setInternalRate(nextRate);
      }
      onPlaybackRateChange?.(nextRate);
      rateRef.current = nextRate;
      if (audioRef.current) {
        audioRef.current.playbackRate = nextRate;
      }
    };

    const replayFromStart = (rateOverride?: number) => {
      const el = audioRef.current;
      const targetRate = rateOverride ?? rateRef.current;
      setRateValue(targetRate);

      if (!el) {
        updateBlocked(true);
        return;
      }

      setErrorMessage(null);
      updateBlocked(false);

      try {
        if (el.readyState >= 1) {
          el.currentTime = 0;
        }
      } catch {
        // Ignore seek errors before metadata is ready
      }

      el.playbackRate = targetRate;
      setCurrentTime(0);
      setIsLoading(true);

      const playPromise = el.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            el.playbackRate = targetRate;
            setIsPlaying(true);
            setIsLoading(false);
            updateBlocked(false);
          })
          .catch(() => {
            setIsLoading(false);
            setIsPlaying(false);
            updateBlocked(true);
          });
      }
    };

    const stop = () => {
      const el = audioRef.current;
      if (el) {
        el.pause();
      }
      setIsPlaying(false);
      setIsLoading(false);
      updateBlocked(false);
    };

    useImperativeHandle(ref, () => ({
      replayFromStart,
      stop,
    }));

    useEffect(() => {
      setIsPlaying(false);
      setIsLoading(false);
      setCurrentTime(0);
      setDuration(0);
      setErrorMessage(null);
      updateBlocked(false);

      const el = audioRef.current;
      if (el) {
        el.pause();
        if (el.readyState >= 1) {
          el.currentTime = 0;
        }
        el.playbackRate = rateRef.current;
      }
      // Reset state only when source URL or explicit retry changes
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [src, retryCount]);

    useEffect(() => {
      if (audioRef.current) {
        audioRef.current.playbackRate = activeRate;
      }
    }, [activeRate]);

    const handleTogglePlay = async () => {
      const el = audioRef.current;
      if (!el) return;

      if (isPlaying) {
        el.pause();
        return;
      }

      setErrorMessage(null);
      updateBlocked(false);
      setIsLoading(true);
      el.playbackRate = rateRef.current;

      try {
        await el.play();
        el.playbackRate = rateRef.current;
      } catch {
        setIsLoading(false);
        setIsPlaying(false);
        updateBlocked(true);
      }
    };

    const handleSkip = (deltaSeconds: number) => {
      const el = audioRef.current;
      if (!el || !Number.isFinite(duration) || duration <= 0) return;
      const next = Math.min(Math.max(el.currentTime + deltaSeconds, 0), duration);
      el.currentTime = next;
      setCurrentTime(next);
    };

    const handleSeek = (value: number) => {
      const el = audioRef.current;
      if (!el) return;
      el.currentTime = value;
      setCurrentTime(value);
    };

    const handleRetry = () => {
      setErrorMessage(null);
      updateBlocked(false);
      setRetryCount((prev) => prev + 1);
    };

    const progressRatio = duration > 0 ? Math.min(Math.max(currentTime / duration, 0), 1) : 0;
    const audioKey = `${src}::${retryCount}`;

    return (
      <div className="rounded-lg border border-line bg-surface-muted/70 p-4">
        <audio
          key={audioKey}
          ref={audioRef}
          src={src}
          preload="metadata"
          onLoadedMetadata={(e) => {
            const el = e.currentTarget;
            el.playbackRate = rateRef.current;
            setDuration(Number.isFinite(el.duration) ? el.duration : 0);
            setIsLoading(false);
          }}
          onLoadStart={() => {
            setIsLoading(true);
            setErrorMessage(null);
          }}
          onCanPlay={(e) => {
            e.currentTarget.playbackRate = rateRef.current;
            setIsLoading(false);
          }}
          onPlay={(e) => {
            e.currentTarget.playbackRate = rateRef.current;
          }}
          onWaiting={() => {
            setIsLoading(true);
          }}
          onPlaying={(e) => {
            e.currentTarget.playbackRate = rateRef.current;
            setIsLoading(false);
            setIsPlaying(true);
            setErrorMessage(null);
            updateBlocked(false);
          }}
          onPause={() => {
            setIsPlaying(false);
          }}
          onTimeUpdate={(e) => {
            setCurrentTime(e.currentTarget.currentTime);
          }}
          onEnded={() => {
            setIsPlaying(false);
            setCurrentTime(0);
          }}
          onError={() => {
            setIsPlaying(false);
            setIsLoading(false);
            updateBlocked(false);
            setErrorMessage('음원 파일을 불러오지 못했습니다.');
          }}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-xs font-medium text-ink-secondary truncate">
            {label}
            <span className="ml-2 font-mono tabular-nums text-ink-muted">
              {activeRate.toFixed(1)}배속
            </span>
          </span>
          <div className="flex items-center gap-1" role="group" aria-label="재생 속도">
            {SPEED_OPTIONS.map((rate) => {
              const active = activeRate === rate;
              return (
                <button
                  key={rate}
                  type="button"
                  onClick={() => setRateValue(rate)}
                  className={`px-2 py-1 text-xs font-mono tabular-nums rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-accent text-white font-medium'
                      : 'text-ink-secondary hover:bg-white hover:text-ink'
                  }`}
                  aria-pressed={active}
                >
                  {rate.toFixed(1)}x
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleTogglePlay}
            disabled={Boolean(errorMessage)}
            aria-label={isPlaying ? '음원 일시정지' : '음원 재생'}
            className="h-11 w-11 shrink-0 rounded-full bg-accent text-white flex items-center justify-center hover:bg-accent-hover transition-colors disabled:bg-slate-300 disabled:cursor-not-allowed cursor-pointer"
          >
            {isPlaying ? (
              <Pause className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Play className="w-5 h-5 ml-0.5" aria-hidden="true" />
            )}
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => handleSkip(-5)}
              disabled={duration <= 0 || Boolean(errorMessage)}
              aria-label="5초 뒤로 이동"
              className="h-10 w-10 rounded-md text-ink-secondary hover:bg-white hover:text-ink transition-colors flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => handleSkip(5)}
              disabled={duration <= 0 || Boolean(errorMessage)}
              aria-label="5초 앞으로 이동"
              className="h-10 w-10 rounded-md text-ink-secondary hover:bg-white hover:text-ink transition-colors flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <RotateCw className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 min-w-0 flex flex-col gap-1.5">
            <div className="relative h-5 flex items-center">
              <svg
                className="pointer-events-none absolute inset-x-0 h-1 w-full rounded-full overflow-hidden"
                viewBox="0 0 100 4"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <rect x="0" y="0" width="100" height="4" fill="#CBD5E1" />
                <rect
                  x="0"
                  y="0"
                  width={progressRatio * 100}
                  height="4"
                  fill="#1D4ED8"
                />
              </svg>
              <input
                type="range"
                min={0}
                max={duration > 0 ? duration : 1}
                step={0.1}
                value={Math.min(currentTime, duration > 0 ? duration : 1)}
                disabled={duration <= 0 || Boolean(errorMessage)}
                onChange={(e) => handleSeek(Number(e.target.value))}
                aria-label="음원 재생 위치"
                className="audio-range relative z-10 w-full h-5"
              />
            </div>
            <div className="flex items-center justify-between text-xs font-mono tabular-nums text-ink-muted">
              <span>{formatTime(currentTime)}</span>
              <span>
                {isLoading && duration === 0
                  ? '불러오는 중'
                  : duration > 0
                    ? formatTime(duration)
                    : '--:--'}
              </span>
            </div>
          </div>
        </div>

        {replayBlocked && !errorMessage ? (
          <div
            role="status"
            className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950"
          >
            <span>자동 재생이 차단되었습니다. 버튼을 눌러 다시 들어보세요.</span>
            <button
              type="button"
              onClick={() => replayFromStart(rateRef.current)}
              className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span>다시 듣기</span>
            </button>
          </div>
        ) : null}

        {errorMessage ? (
          <div
            role="alert"
            className="mt-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-900"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-700 mt-0.5" aria-hidden="true" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="font-medium">{errorMessage}</p>
                <p className="font-mono text-[11px] break-all text-rose-800">
                  요청 주소: {src}
                </p>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="inline-flex items-center gap-1.5 rounded-md border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-900 hover:bg-rose-100 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  음원 다시 시도
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    );
  }
);
