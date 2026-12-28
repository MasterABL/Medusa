import { useEffect, useState } from 'react';
import { displayRule, parseRule, type Scope, type DisplayRule } from '@/lib/learning/preferences';

const key = 'medusa:hoje:filter';
export function useDisplayRule() {
  const [rule,setRule] = useState<DisplayRule | null>(null);
  const [failed,setFailed] = useState(false);
  useEffect(() => {
    function read() {
      try { setRule(parseRule(localStorage.getItem(key))); }
      catch { setFailed(true); }
    }
    read();
    function sync(event:StorageEvent) { if (!event.key || event.key === key) read(); }
    window.addEventListener('storage',sync);
    return () => window.removeEventListener('storage',sync);
  },[]);
  function choose(value:Scope | null) {
    const next = value ? displayRule(value,rule) : null;
    setRule(next);
    try {
      if (next) localStorage.setItem(key,JSON.stringify(next));
      else localStorage.removeItem(key);
      setFailed(false);
    } catch { setFailed(true); }
  }
  return {rule,choose,failed};
}
