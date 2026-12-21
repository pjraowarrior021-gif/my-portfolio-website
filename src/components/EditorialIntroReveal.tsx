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
 * Restrained editorial opening curtain inspired by motorsport/editorial title reveals:
 * draws a hairline signature curve, reveals name + role, and slides up smoothly in ~1.1s.
 * Unmounts cleanly after exit and skips immediately under prefers-reduced-motion.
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
      className="absolute inset-0 z-30 flex flex-col items-center justify-center px-6 select-none"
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
      <div className="w-full max-w-xs space-y-4 text-center">
        {/* Hairline Signature Stroke */}
        <div className="mx-auto flex items-center justify-center gap-3">
          <span
            className="text-xs font-bold tracking-[0.2em]"
            style={{ fontFamily: monoFont, color: accent }}
          >
            {initials}
          </span>
          <svg
            width="92"
            height="24"
            viewBox="0 0 92 24"
            fill="none"
            className="overflow-visible"
          >
            <path
              d="M2 18 C 18 4, 28 20, 44 10 C 56 3, 66 19, 90 7"
              stroke={accent}
              strokeWidth="1.75"
              strokeLinecap="round"
              style={{
                strokeDasharray: 120,
                strokeDashoffset: phase === 'enter' ? 0 : 0,
                animation: 'folio-sig-draw 560ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
              }}
            />
          </svg>
        </div>

        {/* Name & Role */}
        <div className="space-y-1">
          <p
            className="text-xl font-bold tracking-tight sm:text-2xl"
            style={{ fontFamily: displayFont }}
          >
            {name || 'Portfolio'}
          </p>
          {role && (
            <p
              className="text-[11px] uppercase tracking-[0.18em]"
              style={{ fontFamily: monoFont, color: muted }}
            >
              {role}
            </p>
          )}
        </div>

        {/* 1px Hairline Progress Rule */}
        <div className="mx-auto h-[1px] w-32 overflow-hidden" style={{ backgroundColor: border }}>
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
        @keyframes folio-sig-draw {
          from { stroke-dashoffset: 120; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes folio-rule-fill {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }
      `}</style>
    </div>
  );
};
