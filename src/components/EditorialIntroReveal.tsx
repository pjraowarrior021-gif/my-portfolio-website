import React, { useEffect, useState } from 'react';

interface EditorialIntroRevealProps {
  triggerKey: string;
  name: string;
  role: string;
  bg: string;
  text: string;
  muted: string;
  accent: string;
  border: string;
  displayFont: string;
  monoFont: string;
  reducedMotion: boolean;
}

/**
 * Quiet opening curtain for the preview: a monogram rule, the name and role,
 * and a single progress hairline. Slides away after ~1.1s and unmounts cleanly.
 * Skipped entirely under prefers-reduced-motion.
 */
export const EditorialIntroReveal: React.FC<EditorialIntroRevealProps> = ({
  triggerKey,
  name,
  role,
  bg,
  text,
  muted,
  accent,
  border,
  displayFont,
  monoFont,
  reducedMotion,
}) => {
  const [phase, setPhase] = useState<'enter' | 'exit' | 'done'>(
    reducedMotion ? 'done' : 'enter'
  );

  useEffect(() => {
    if (reducedMotion) {
      setPhase('done');
      return;
    }
    setPhase('enter');
    const exitTimer = window.setTimeout(() => setPhase('exit'), 680);
    const doneTimer = window.setTimeout(() => setPhase('done'), 1160);
    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [triggerKey, reducedMotion]);

  if (phase === 'done') return null;

  const initials = (name || 'FF')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0].toUpperCase())
    .join('');

  return (
    <div
      aria-hidden="true"
      onClick={() => setPhase('exit')}
      className="absolute inset-0 z-20 flex flex-col items-center justify-center px-6 select-none"
      style={{
        backgroundColor: bg,
        color: text,
        borderBottom: `1px solid ${border}`,
        transform: phase === 'exit' ? 'translateY(-100%)' : 'translateY(0%)',
        opacity: phase === 'exit' ? 0.96 : 1,
        pointerEvents: phase === 'exit' ? 'none' : 'auto',
        transition: 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms ease',
      }}
    >
      <div
        className="w-full max-w-sm"
        style={{
          animation: 'folio-intro-in 480ms cubic-bezier(0.22, 1, 0.36, 1) both',
        }}
      >
        <div className="flex items-baseline gap-3">
          <span
            className="text-[12px] leading-none"
            style={{ fontFamily: monoFont, color: accent }}
          >
            {initials}
          </span>
          <span className="h-px flex-1" style={{ backgroundColor: border }} />
        </div>

        <p
          className="mt-6 text-[clamp(1.75rem,4vw,2.5rem)] leading-[1.05]"
          style={{ fontFamily: displayFont, color: text }}
        >
          {name || 'Portfolio'}
        </p>
        {role && (
          <p
            className="mt-2 text-[12px] leading-relaxed"
            style={{ fontFamily: monoFont, color: muted }}
          >
            {role}
          </p>
        )}

        <div className="mt-6 h-px w-full overflow-hidden" style={{ backgroundColor: border }}>
          <div
            className="h-full"
            style={{
              backgroundColor: accent,
              width: '100%',
              transformOrigin: 'left center',
              animation: 'folio-rule-fill 640ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
            }}
          />
        </div>
      </div>

      <style>{`
        @keyframes folio-intro-in {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: none; }
        }
        @keyframes folio-rule-fill {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }
      `}</style>
    </div>
  );
};
