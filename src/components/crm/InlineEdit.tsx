import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, Pencil, X } from 'lucide-react';
import { cx } from '@/lib/format';
import s from './InlineEdit.module.css';

interface Props {
  label: string;
  value: string;
  onSave: (v: string) => void;
  display?: ReactNode;
  placeholder?: string;
  multiline?: boolean;
  type?: string;
  readOnly?: boolean;
}

/** Click-to-edit field: quick edits without opening a form. */
export function InlineEdit({ label, value, onSave, display, placeholder = 'Add…', multiline, type = 'text', readOnly }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);

  useEffect(() => {
    setDraft(value);
  }, [value]);
  useEffect(() => {
    if (editing) ref.current?.focus();
  }, [editing]);

  const commit = () => {
    setEditing(false);
    if (draft.trim() !== value) onSave(draft.trim());
  };
  const cancel = () => {
    setDraft(value);
    setEditing(false);
  };

  return (
    <div className={s.row}>
      <span className={s.label}>{label}</span>
      {readOnly ? (
        <span className={s.static}>{value ? display ?? value : '—'}</span>
      ) : editing ? (
        <div className={s.editor}>
          {multiline ? (
            <textarea
              ref={ref}
              rows={3}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && cancel()}
              className={s.input}
              aria-label={label}
            />
          ) : (
            <input
              ref={ref}
              type={type}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commit();
                if (e.key === 'Escape') cancel();
              }}
              className={s.input}
              aria-label={label}
            />
          )}
          <button className={cx(s.act, s.ok)} onClick={commit} aria-label="Save">
            <Check size={15} />
          </button>
          <button className={s.act} onClick={cancel} aria-label="Cancel">
            <X size={15} />
          </button>
        </div>
      ) : (
        <button className={s.value} onClick={() => setEditing(true)} title={`Edit ${label.toLowerCase()}`}>
          <span className={cx(!value && s.placeholder)}>{value ? display ?? value : placeholder}</span>
          <Pencil size={13} className={s.pencil} />
        </button>
      )}
    </div>
  );
}
