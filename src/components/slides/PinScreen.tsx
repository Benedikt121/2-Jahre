import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { STORY_CONFIG } from '../../config/storyConfig';

interface PinScreenProps {
  onSuccess: () => void;
  onDevSkip?: () => void;
}

/**
 * Pre-Roll 0b: Bewusst schlichter, unauffälliger 6-stelliger PIN-Screen
 * mit nativer iOS-Zifferntastatur und automatischem Übergang bei richtiger Eingabe.
 */
export function PinScreen({ onSuccess, onDevSkip }: PinScreenProps) {
  const expectedPin = STORY_CONFIG.pinCode;
  const pinLength = expectedPin.length;

  const [value, setValue] = useState('');
  const [status, setStatus] = useState<'idle' | 'error' | 'success'>('idle');
  const [isFocused, setIsFocused] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    // Auf Desktop direkt fokussieren (iOS Safari öffnet Tastatur beim ersten Tap)
    inputRef.current?.focus();
    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const focusInput = () => {
    inputRef.current?.focus();
  };

  const handleChange = (raw: string) => {
    if (status === 'success') return;

    const digits = raw.replace(/\D/g, '').slice(0, pinLength);
    setValue(digits);
    if (status === 'error') {
      setStatus('idle');
    }

    if (digits.length === pinLength) {
      if (digits === expectedPin) {
        setStatus('success');
        inputRef.current?.blur();
        timeoutRef.current = window.setTimeout(() => {
          onSuccess();
        }, 220);
      } else {
        setStatus('error');
        timeoutRef.current = window.setTimeout(() => {
          setValue('');
          setStatus('idle');
          inputRef.current?.focus();
        }, 420);
      }
    }
  };

  return (
    <motion.section
      onClick={focusInput}
      animate={{ opacity: status === 'success' ? 0 : 1 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      className="relative flex h-full w-full flex-col items-center justify-between bg-zinc-950 px-6 pb-safe pt-safe"
    >
      <div className="h-4" aria-hidden="true" />

      {/* Leicht nach oben versetzt, damit die Boxen über der nativen iOS-Tastatur mittig bleiben */}
      <div className="mb-24 flex w-full max-w-xs flex-col items-center">
        <motion.div
          animate={
            status === 'error'
              ? { x: [0, -7, 7, -5, 5, -2, 2, 0] }
              : { x: 0 }
          }
          transition={{ duration: 0.34, ease: 'easeInOut' }}
          className="relative flex w-full justify-center gap-2.5"
        >
          {/* Transparentes natives Input-Feld direkt über den Boxen für zuverlässiges iOS-Tap-Focus */}
          <input
            ref={inputRef}
            type="tel"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            maxLength={pinLength}
            value={value}
            onChange={(e) => handleChange(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            aria-label="PIN eingeben"
            className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
          />

          {Array.from({ length: pinLength }, (_, idx) => {
            const digit = value[idx] ?? '';
            const isActive =
              isFocused &&
              status === 'idle' &&
              (idx === value.length ||
                (value.length === pinLength && idx === pinLength - 1));

            const borderClass =
              status === 'error'
                ? 'border-red-400/60 bg-red-500/5'
                : status === 'success'
                  ? 'border-white/50 bg-white/10'
                  : isActive
                    ? 'border-white/55 bg-white/[0.06]'
                    : digit
                      ? 'border-white/30 bg-white/[0.04]'
                      : 'border-white/15 bg-white/[0.02]';

            return (
              <div
                key={idx}
                className={`tabular-nums flex h-13 w-11 items-center justify-center rounded-xl border text-xl font-medium text-zinc-100 transition-colors duration-150 ${borderClass}`}
              >
                {digit}
              </div>
            );
          })}
        </motion.div>
      </div>

      <div className="w-full max-w-xs pb-2 text-center">
        {import.meta.env.DEV && onDevSkip && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDevSkip();
            }}
            className="rounded-full px-3 py-1.5 text-[11px] text-white/35 transition hover:text-white/65"
          >
            Dev-Skip → Slide 1
          </button>
        )}
      </div>
    </motion.section>
  );
}
