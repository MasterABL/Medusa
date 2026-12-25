'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';

function LoginInner() {
  const searchParams = useSearchParams();
  const rawNext = searchParams.get('next') || '/';

  const [loadingStatus, setLoadingStatus] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [setupToken, setSetupToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/status', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d: { ok?: boolean; configured?: boolean; authenticated?: boolean }) => {
        if (!active) return;
        if (d.authenticated) {
          window.location.replace('/');
          return;
        }
        setConfigured(Boolean(d.configured));
      })
      .catch(() => {
        if (active) setError('Não foi possível verificar o status do acesso agora.');
      })
      .finally(() => {
        if (active) setLoadingStatus(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!password) {
      setError('Digite sua senha pessoal.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, next: rawNext }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; redirectTo?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || 'Não foi possível entrar.');
        setSubmitting(false);
        return;
      }
      window.location.replace(data.redirectTo || '/');
    } catch {
      setError('Falha de rede ao tentar desbloquear.');
      setSubmitting(false);
    }
  }

  async function handleSetup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!setupToken.trim()) {
      setError('Informe o código de ativação de uso único.');
      return;
    }
    if (password.length < 10) {
      setError('Crie uma senha forte com pelo menos 10 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setError('As senhas digitadas não coincidem.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ setupToken: setupToken.trim(), password, next: rawNext }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; redirectTo?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || 'Falha na ativação.');
        setSubmitting(false);
        return;
      }
      window.location.replace(data.redirectTo || '/');
    } catch {
      setError('Falha de rede durante a ativação.');
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen w-full bg-[#0D1311] text-[#E6EFEA] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl border border-[#23332D] bg-[#131C19]/95 p-7 sm:p-8 shadow-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-2xl bg-[#71DBD2]/15 border border-[#71DBD2]/30 flex items-center justify-center">
            <span className="material-symbols-outlined text-[22px] text-[#71DBD2]">shield_lock</span>
          </div>
          <div>
            <h1 className="text-[18px] font-semibold tracking-tight text-[#EEF5F1]">Medusa · Acesso Privado</h1>
            <p className="text-[12px] text-[#8DA59B]">
              {loadingStatus
                ? 'Verificando estado do cofre...'
                : configured
                  ? 'Sessão protegida · válida por 30 dias neste dispositivo'
                  : 'Primeiro acesso · defina sua senha pessoal forte'}
            </p>
          </div>
        </div>

        {loadingStatus ? (
          <div className="py-10 flex items-center justify-center">
            <div className="w-6 h-6 rounded-full border-2 border-[#71DBD2]/30 border-t-[#71DBD2] animate-spin" />
          </div>
        ) : configured ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="medusa-password" className="block text-[12px] font-medium text-[#A9BFB5] mb-1.5">
                Senha pessoal
              </label>
              <div className="relative">
                <input
                  id="medusa-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Digite sua senha mestra"
                  className="w-full rounded-xl bg-[#0D1311] border border-[#273832] focus:border-[#71DBD2] focus:outline-none px-3.5 py-2.5 pr-10 text-[14px] text-[#EEF5F1] placeholder:text-[#5B7068]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label="Mostrar ou ocultar senha"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7D958B] hover:text-[#CFE0D8]"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-[12px] text-rose-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#71DBD2] hover:bg-[#5ecbc1] disabled:opacity-60 text-[#0E1916] font-semibold text-[14px] py-2.5 transition-colors flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">lock_open</span>
              {submitting ? 'Verificando...' : 'Desbloquear Medusa'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSetup} className="space-y-4">
            <div className="rounded-xl border border-[#71DBD2]/25 bg-[#71DBD2]/5 px-3.5 py-2.5 text-[12px] text-[#B8D4CA]">
              Use o código de ativação único fornecido na configuração para criar sua senha pessoal. Ela é salva apenas como hash <code>scrypt</code>.
            </div>

            <div>
              <label htmlFor="medusa-setup-token" className="block text-[12px] font-medium text-[#A9BFB5] mb-1.5">
                Código de ativação único
              </label>
              <input
                id="medusa-setup-token"
                type="text"
                autoComplete="off"
                autoFocus
                value={setupToken}
                onChange={(e) => setSetupToken(e.target.value)}
                placeholder="MEDUSA-XXXX-XXXX-XXXX"
                className="w-full rounded-xl bg-[#0D1311] border border-[#273832] focus:border-[#71DBD2] focus:outline-none px-3.5 py-2.5 text-[13px] font-mono text-[#EEF5F1] placeholder:text-[#5B7068]"
              />
            </div>

            <div>
              <label htmlFor="medusa-new-password" className="block text-[12px] font-medium text-[#A9BFB5] mb-1.5">
                Nova senha pessoal (mín. 10 caracteres)
              </label>
              <input
                id="medusa-new-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Crie uma senha forte"
                className="w-full rounded-xl bg-[#0D1311] border border-[#273832] focus:border-[#71DBD2] focus:outline-none px-3.5 py-2.5 text-[14px] text-[#EEF5F1] placeholder:text-[#5B7068]"
              />
            </div>

            <div>
              <label htmlFor="medusa-confirm-password" className="block text-[12px] font-medium text-[#A9BFB5] mb-1.5">
                Confirmar senha
              </label>
              <input
                id="medusa-confirm-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repita sua senha"
                className="w-full rounded-xl bg-[#0D1311] border border-[#273832] focus:border-[#71DBD2] focus:outline-none px-3.5 py-2.5 text-[14px] text-[#EEF5F1] placeholder:text-[#5B7068]"
              />
            </div>

            <label className="flex items-center gap-2 text-[12px] text-[#8DA59B] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showPassword}
                onChange={(e) => setShowPassword(e.target.checked)}
                className="rounded border-[#273832]"
              />
              Mostrar senha enquanto digito
            </label>

            {error && (
              <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-[12px] text-rose-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#71DBD2] hover:bg-[#5ecbc1] disabled:opacity-60 text-[#0E1916] font-semibold text-[14px] py-2.5 transition-colors flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">verified_user</span>
              {submitting ? 'Ativando cofre...' : 'Ativar senha e entrar'}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen w-full bg-[#0D1311] flex items-center justify-center">
          <div className="w-6 h-6 rounded-full border-2 border-[#71DBD2]/30 border-t-[#71DBD2] animate-spin" />
        </main>
      }
    >
      <LoginInner />
    </Suspense>
  );
}
