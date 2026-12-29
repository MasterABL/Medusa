'use client';

import { liveQuery } from 'dexie';
import { useEffect, useRef, useState } from 'react';
import { getPersonalOsLocalDb } from './localDb';

/** Privado neste navegador. As alterações leem o valor atual na mesma transação da escrita. */
export function useLocalWorkspace<T>(key: string, empty: T) {
  const [value, setValue] = useState<T | null>(null);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);

  useEffect(() => {
    const db = getPersonalOsLocalDb();
    if (!db) {
      setError(true);
      return;
    }
    const subscription = liveQuery(async () => {
      const row = await db.meta.get(key);
      return row ? JSON.parse(row.value) as T : empty;
    }).subscribe({ next: setValue, error: () => setError(true) });
    return () => subscription.unsubscribe();
  }, [empty, key]);

  async function update(change: (current: T) => T): Promise<boolean> {
    const db = getPersonalOsLocalDb();
    if (!db || value === null || pending.current) return false;
    pending.current = true;
    setSaving(true);
    setError(false);
    try {
      await db.transaction('rw', db.meta, async () => {
        const row = await db.meta.get(key);
        const next = change(row ? JSON.parse(row.value) as T : empty);
        await db.meta.put({ key, value: JSON.stringify(next) });
      });
      return true;
    } catch {
      setError(true);
      return false;
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return { value: value ?? empty, ready: value !== null, saving, error, update };
}
