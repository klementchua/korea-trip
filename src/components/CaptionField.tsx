import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { setCaption } from '../db/photos';
import type { Photo } from '../types';

const MAX = 500;
/** ~6 lines of text-base / leading-snug, plus the field's vertical padding */
const MAX_PX = 6 * 22 + 16;

/** Debounced save plus a flush when the field unmounts, so a caption is never lost if blur doesn't fire. */
export function useCaptionDraft(photo: { id: string; caption?: string } | undefined) {
  const [draft, setDraft] = useState<string>();
  const ref = useRef(draft);
  ref.current = draft;
  const id = photo?.id;

  useEffect(() => {
    if (draft === undefined || !id) return;
    const t = window.setTimeout(() => void setCaption(id, draft), 600);
    return () => window.clearTimeout(t);
  }, [draft, id]);

  useEffect(
    () => () => {
      if (ref.current !== undefined && id) void setCaption(id, ref.current);
    },
    [id],
  );

  return { text: draft ?? photo?.caption ?? '', setText: setDraft };
}

export function CaptionField({
  photo,
  tone,
  placeholder,
}: {
  photo: Photo;
  tone: 'light' | 'dark';
  placeholder: string;
}) {
  const { text, setText } = useCaptionDraft(photo);
  const area = useRef<HTMLTextAreaElement>(null);
  const showCount = text.length > 400;

  useLayoutEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = 'auto';
    const next = Math.min(el.scrollHeight, MAX_PX);
    el.style.height = `${next}px`;
    el.style.overflowY = el.scrollHeight > MAX_PX ? 'auto' : 'hidden';
  }, [text, showCount]);

  return (
    <div className="relative">
      <textarea
        ref={area}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onFocus={(e) => {
          const el = e.currentTarget;
          window.setTimeout(() => el.scrollIntoView({ block: 'nearest' }), 300);
        }}
        placeholder={placeholder}
        aria-label={placeholder}
        rows={2}
        maxLength={MAX}
        enterKeyHint="enter"
        className={`w-full resize-none px-3 py-2 text-base leading-snug ${showCount ? 'pb-6' : ''} ${
          tone === 'dark' ? 'text-ink bg-white' : 'bg-page'
        }`}
      />
      {showCount && (
        <span className="text-muted pointer-events-none absolute right-2 bottom-1 text-xs tabular-nums">
          {text.length}/{MAX}
        </span>
      )}
    </div>
  );
}
