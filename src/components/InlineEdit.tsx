import React, { useEffect, useRef, useState } from 'react';
import { Camera } from 'lucide-react';

interface InlineTextProps {
  value: string;
  onSave?: (next: string) => void;
  as?: 'span' | 'p' | 'h2' | 'h3' | 'h4';
  multiline?: boolean;
  placeholder?: string;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Renders text that becomes an inline input/textarea on a single click when `onSave` is provided.
 * Enter (or blur) commits; Escape cancels.
 */
export const InlineText: React.FC<InlineTextProps> = ({
  value,
  onSave,
  as = 'span',
  multiline = false,
  placeholder = 'Click to edit',
  className = '',
  style,
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const areaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  useEffect(() => {
    if (!editing) return;
    const el = multiline ? areaRef.current : inputRef.current;
    if (el) {
      el.focus();
      el.select();
    }
  }, [editing, multiline]);

  if (!onSave) {
    const Tag = as;
    return (
      <Tag className={className} style={style}>
        {value || placeholder}
      </Tag>
    );
  }

  const commit = () => {
    setEditing(false);
    if (draft !== value) {
      onSave(draft);
    }
  };

  const cancel = () => {
    setDraft(value);
    setEditing(false);
  };

  if (editing) {
    if (multiline) {
      return (
        <textarea
          ref={areaRef}
          rows={3}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onClick={(e) => e.stopPropagation()}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              cancel();
            } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
              e.preventDefault();
              commit();
            }
          }}
          className={`w-full rounded-[2px] border border-dashed border-current bg-transparent px-2 py-1 text-inherit focus:outline-none ${className}`}
          style={style}
        />
      );
    }

    return (
      <input
        ref={inputRef}
        type="text"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onClick={(e) => e.stopPropagation()}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commit();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            cancel();
          }
        }}
        className={`w-full rounded-[2px] border border-dashed border-current bg-transparent px-2 py-0.5 text-inherit focus:outline-none ${className}`}
        style={style}
      />
    );
  }

  const Tag = as;
  return (
    <Tag
      role="button"
      tabIndex={0}
      title="Click to edit inline"
      onClick={(e: React.MouseEvent) => {
        e.stopPropagation();
        setEditing(true);
      }}
      onKeyDown={(e: React.KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          setEditing(true);
        }
      }}
      className={`touch-manipulation cursor-text rounded-[2px] transition-colors hover:underline hover:decoration-current/35 hover:decoration-1 hover:underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current ${className}`}
      style={style}
    >
      {value || placeholder}
    </Tag>
  );
};

interface InlineImageTriggerProps {
  onSelectImage: (dataUrl: string) => void;
  label: string;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}

export const InlineImageTrigger: React.FC<InlineImageTriggerProps> = ({
  onSelectImage,
  label,
  className = '',
  style,
  children,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  return (
    <>
      {children ? (
        <div
          role="button"
          tabIndex={0}
          aria-label={label}
          title="Click or tap to replace image"
          onClick={(e) => {
            e.stopPropagation();
            inputRef.current?.click();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              e.stopPropagation();
              inputRef.current?.click();
            }
          }}
          className={`touch-manipulation cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current ${className}`}
          style={style}
        >
          {children}
        </div>
      ) : (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            inputRef.current?.click();
          }}
          className={`inline-flex min-h-[34px] touch-manipulation cursor-pointer items-center gap-1.5 rounded-[4px] border bg-transparent px-2.5 py-1 text-[11px] font-medium transition-[transform,opacity] hover:opacity-80 active:scale-[0.98] ${className}`}
          style={style}
          title="Click to upload or replace image"
        >
          <Camera className="h-3 w-3" aria-hidden="true" />
          <span>{label}</span>
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label={label}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file || !file.type.startsWith('image/')) {
            e.target.value = '';
            return;
          }
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === 'string') {
              onSelectImage(reader.result);
            }
          };
          reader.readAsDataURL(file);
          e.target.value = '';
        }}
      />
    </>
  );
};
