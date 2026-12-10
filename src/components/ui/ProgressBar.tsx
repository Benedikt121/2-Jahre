interface ProgressBarProps {
  total: number;
  current: number;
  /** Höchste bereits besuchte Slide – nur bis hierhin darf gesprungen werden */
  maxVisited?: number;
  onSelect?: (slideId: number) => void;
}

/**
 * Story-Fortschrittsbalken am oberen Rand (wie Instagram/Spotify Wrapped).
 * Klicks sind nur auf bereits besuchte Slides erlaubt (kein Spoilern späterer Slides).
 */
export function ProgressBar({
  total,
  current,
  maxVisited = current,
  onSelect,
}: ProgressBarProps) {
  return (
    <div className="flex w-full gap-1" role="tablist" aria-label="Story-Fortschritt">
      {Array.from({ length: total }, (_, idx) => {
        const slideNumber = idx + 1;
        const isCompleted = slideNumber < current;
        const isActive = slideNumber === current;
        const canSelect = slideNumber <= maxVisited;

        return (
          <button
            key={slideNumber}
            type="button"
            disabled={!canSelect}
            onClick={() => {
              if (canSelect) onSelect?.(slideNumber);
            }}
            aria-label={`Slide ${slideNumber}`}
            aria-selected={isActive}
            className={`group relative flex-1 bg-transparent py-2 -my-2 focus:outline-none ${
              canSelect ? 'cursor-pointer' : 'cursor-default'
            }`}
          >
            <span className="block h-[3px] w-full overflow-hidden rounded-full bg-white/25">
              <span
                className={`block h-full rounded-full bg-white transition-all duration-300 ${
                  isCompleted ? 'w-full' : isActive ? 'w-full' : 'w-0'
                }`}
              />
            </span>
          </button>
        );
      })}
    </div>
  );
}
