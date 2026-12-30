import { useEffect, useRef, useState, type FormEvent } from 'react';
import { KeyRound } from 'lucide-react';
import { useLicenseStore } from '@/lib/license';
import { Button } from '@/components/ui';

export function LicenseKeyForm({
  idPrefix = 'license',
  autoFocus = false,
  submitLabel = 'Activate license',
}: {
  idPrefix?: string;
  autoFocus?: boolean;
  submitLabel?: string;
}) {
  const activate = useLicenseStore((state) => state.activate);
  const checking = useLicenseStore((state) => state.checking);
  const error = useLicenseStore((state) => state.error);
  const clearError = useLicenseStore((state) => state.clearError);
  const [key, setKey] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (checking || !key.trim()) return;
    const ok = await activate(key);
    if (ok) setKey('');
  };

  const inputId = `${idPrefix}-key`;
  const errorId = `${idPrefix}-error`;

  return (
    <form className="license-form" onSubmit={(event) => void submit(event)} noValidate>
      <div className="license-row">
        <div className="field grow">
          <label className="field-label" htmlFor={inputId}>License key</label>
          <input
            ref={inputRef}
            id={inputId}
            className="input license-input"
            value={key}
            onChange={(event) => {
              setKey(event.target.value);
              clearError();
            }}
            placeholder="Paste the key from your receipt"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
          />
        </div>
        <Button type="submit" disabled={checking || !key.trim()} icon={<KeyRound size={16} aria-hidden />}>
          {checking ? 'Checking…' : submitLabel}
        </Button>
      </div>
      {error ? (
        <div id={errorId} className="note-box error" role="alert">{error}</div>
      ) : null}
    </form>
  );
}
