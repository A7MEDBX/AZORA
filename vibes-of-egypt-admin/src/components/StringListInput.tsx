import React, { useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';

interface StringListInputProps {
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  error?: string;
}

const BULLET_PREFIX_RE = /^\s*(?:[-*•–—]|\d+[.)])\s*/;

export const StringListInput: React.FC<StringListInputProps> = ({
  label,
  values,
  onChange,
  placeholder = 'Add item...',
  error,
}) => {
  const safeValues = Array.isArray(values) ? values : [];
  const [draft, setDraft] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingDraft, setEditingDraft] = useState('');

  const handleAdd = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    onChange([...safeValues, trimmed]);
    setDraft('');
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData('text');
    if (!text || (!text.includes('\n') && !text.includes('\r'))) return;

    e.preventDefault();
    const lines = text
      .split(/\r?\n/)
      .map((line) => line.replace(BULLET_PREFIX_RE, '').trim())
      .filter(Boolean);

    if (lines.length === 0) return;

    const existingDraft = draft.trim();
    onChange(existingDraft ? [...safeValues, existingDraft, ...lines] : [...safeValues, ...lines]);
    setDraft('');
  };

  const startEdit = (index: number, currentValue: string) => {
    setEditingIndex(index);
    setEditingDraft(currentValue);
  };

  const cancelEdit = () => {
    setEditingIndex(null);
    setEditingDraft('');
  };

  const commitEdit = () => {
    if (editingIndex === null) return;
    const trimmed = editingDraft.trim();
    if (!trimmed) {
      cancelEdit();
      return;
    }
    if (trimmed !== safeValues[editingIndex]) {
      onChange(safeValues.map((item, i) => (i === editingIndex ? trimmed : item)));
    }
    setEditingIndex(null);
    setEditingDraft('');
  };

  const handleRemove = (index: number) => {
    if (editingIndex === index) {
      cancelEdit();
    } else if (editingIndex !== null && index < editingIndex) {
      setEditingIndex(editingIndex - 1);
    }
    onChange(safeValues.filter((_, i) => i !== index));
  };

  return (
    <div className="field">
      <label className="field-label">{label}</label>
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <input
          type="text"
          className="input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={handleAdd}
          onPaste={handlePaste}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder={placeholder}
        />
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          style={{ flexShrink: 0 }}
          onMouseDown={(e) => e.preventDefault()}
          onClick={handleAdd}
        >
          <Plus size={15} />
          Add
        </button>
      </div>

      {safeValues.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginTop: '0.4rem' }}>
          {safeValues.map((item, idx) => (
            <div
              key={`${item}-${idx}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
                padding: '0.45rem 0.7rem',
                background: 'var(--bg-subtle)',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.84rem',
              }}
            >
              {editingIndex === idx ? (
                <>
                  <input
                    type="text"
                    className="input"
                    value={editingDraft}
                    autoFocus
                    onChange={(e) => setEditingDraft(e.target.value)}
                    onBlur={commitEdit}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        commitEdit();
                      } else if (e.key === 'Escape') {
                        e.preventDefault();
                        cancelEdit();
                      }
                    }}
                    style={{ flex: 1, padding: '0.3rem 0.55rem', fontSize: '0.84rem' }}
                  />
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', flexShrink: 0 }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={commitEdit}
                      aria-label="Save item"
                    >
                      <Check size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={cancelEdit}
                      aria-label="Cancel edit"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <span style={{ flex: 1, minWidth: 0 }}>{item}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', flexShrink: 0 }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => startEdit(idx, item)}
                      aria-label="Edit item"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleRemove(idx)}
                      aria-label="Remove item"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}
      {error && <span className="field-error">{error}</span>}
    </div>
  );
};
