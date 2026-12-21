import React, { useRef } from 'react';
import { X } from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';

export interface ReelTheme {
  overlayBg: string;
  surface: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  bodyFont: string;
  monoFont: string;
}

interface ReelModalProps {
  src: string;
  poster?: string;
  title: string;
  theme: ReelTheme;
  onClose: () => void;
}

export const ReelModal: React.FC<ReelModalProps> = ({ src, poster, title, theme, onClose }) => {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useFocusTrap({ open: true, containerRef: dialogRef, onClose });

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl overflow-hidden rounded-2xl border"
        style={{ borderColor: theme.border, backgroundColor: theme.surface, color: theme.text, fontFamily: theme.bodyFont }}
      >
        <div className="flex items-center justify-between gap-3 border-b px-4 py-3" style={{ borderColor: theme.border }}>
          <p
            className="text-[11px] font-semibold uppercase tracking-[0.16em]"
            style={{ color: theme.accent, fontFamily: theme.monoFont }}
          >
            {title}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close showreel"
            className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-lg border"
            style={{ borderColor: theme.border }}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <video
          controls
          autoPlay
          playsInline
          preload="metadata"
          poster={poster || undefined}
          className="aspect-video w-full bg-black"
        >
          <source src={src} type="video/mp4" />
          Your browser does not support embedded video.
        </video>
      </div>
    </div>
  );
};
