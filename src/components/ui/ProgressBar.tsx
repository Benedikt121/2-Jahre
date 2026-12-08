interface ProgressBarProps {
  total: number;
  current: number;
  onSelect?: (slideId: number) => void;
}

/**
 * Story-Fortschrittsbalken am oberen Rand (wie Instagram/Spotify Wrapped).
 */
export function ProgressBar({ total, current, onSelect }: ProgressBarProps) {
  return (
    <div className="flex w-full gap-1" role="tablist" aria-label="Story-Fortschritt">
      {Array.from({ length: total }, (_, idx) => {
        const slideNumber = idx + 1;
        const isCompleted = slideNumber < current;
        const isActive = slideNumber === current;

        return (
          <button
            key={slideNumber}
            type="button"
            onClick={() => onSelect?.(slideNumber)}
            aria-label={`Slide ${slideNumber}`}
            aria-selected={isActive}
            className="group relative h-1 flex-1 overflow-hidden rounded-full bg-white/20 py-1.5 -my-1.5 cursor-pointer"
          >
            <span className="block h-1 w-full overflow-hidden rounded-full bg-white/20">
              <span
                className={`block h-full rounded-full bg-white transition-all duration-300 ${
                  isCompleted ? 'w-full' : isActive ? 'w-full opacity-95' : 'w-0'
                }`}
              />
            </span>
          </button>
        );
      })}
    </div>
  );
}
