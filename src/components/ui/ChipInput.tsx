import { useState, type KeyboardEvent } from 'react';
import { Icon } from './Icon';

interface ChipInputProps {
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  addLabel?: string;
  emptyText?: string;
  tone?: 'default' | 'violet';
}

export function ChipInput({ values, onChange, placeholder = 'Add a domain…', addLabel = 'Add', emptyText, tone = 'default' }: ChipInputProps) {
  const [draft, setDraft] = useState('');

  const add = () => {
    const pieces = draft.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean);
    if (!pieces.length) return;
    const next = [...values];
    for (const p of pieces) {
      if (!next.some((v) => v.toLowerCase() === p.toLowerCase())) next.push(p);
    }
    onChange(next);
    setDraft('');
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',' || e.key === ' ') {
      e.preventDefault();
      add();
    } else if (e.key === 'Backspace' && !draft && values.length) {
      onChange(values.slice(0, -1));
    }
  };

  return (
    <div className={`chip-input tone-${tone}`}>
      {values.length > 0 && (
        <div className="chip-list">
          {values.map((value) => (
            <span key={value} className="chip">
              <span>{value}</span>
              <button type="button" aria-label={`Remove ${value}`} onClick={() => onChange(values.filter((v) => v !== value))}>
                <Icon name="x" size={12} />
              </button>
            </span>
          ))}
        </div>
      )}
      {values.length === 0 && emptyText && <div className="chip-empty">{emptyText}</div>}
      <div className="chip-entry">
        <input
          type="text"
          className="text-input"
          value={draft}
          placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => { if (draft.trim()) add(); }}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
        />
        <button type="button" className="chip-add" onClick={add} disabled={!draft.trim()}>
          {addLabel}
        </button>
      </div>
    </div>
  );
}
