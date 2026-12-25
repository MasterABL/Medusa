'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useFinance } from '@/context/FinanceContext';
import { playFeedback } from '@/lib/audioFeedback';
import { formatBrl } from './AnimatedMoney';
import type { FinanceBundle, UploadDiffPreview } from '@/lib/finance/types';

type UploadMachineState = 'dropzone' | 'enviando' | 'analisando' | 'previa' | 'confirmado' | 'erro';

export function FinanceUploadPanel() {
  const { bundle, applyBundle } = useFinance();
  const reduced = useReducedMotion();

  const [machine, setMachine] = useState<UploadMachineState>('dropzone');
  const [dragging, setDragging] = useState(false);
  const [fileName, setFileName] = useState('');
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);
  const [uploadId, setUploadId] = useState<string | null>(null);
  const [preview, setPreview] = useState<UploadDiffPreview | null>(null);
  const [isScannedPdf, setIsScannedPdf] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Editable review fields before human confirmation
  const [editOp, setEditOp] = useState<UploadDiffPreview['operation']>('create_variable');
  const [editCardId, setEditCardId] = useState<string>('');
  const [editTitle, setEditTitle] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editDueDate, setEditDueDate] = useState('');
  const [editRefMonth, setEditRefMonth] = useState('');
  const [confirming, setConfirming] = useState(false);

  const resetMachine = () => {
    if (thumbUrl) URL.revokeObjectURL(thumbUrl);
    setThumbUrl(null);
    setMachine('dropzone');
    setFileName('');
    setUploadId(null);
    setPreview(null);
    setErrorMsg(null);
    setIsScannedPdf(false);
  };

  const processFile = async (file: File) => {
    setErrorMsg(null);
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
      setErrorMsg('Planilhas Excel (.xlsx/.xls) ainda não são suportadas diretamente — converta/salve para CSV e envie aqui.');
      setMachine('erro');
      playFeedback('error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Arquivo maior que 5 MB. Envie um CSV, PDF ou imagem menor.');
      setMachine('erro');
      playFeedback('error');
      return;
    }

    setFileName(file.name);
    if (file.type.startsWith('image/')) {
      setThumbUrl(URL.createObjectURL(file));
    } else {
      setThumbUrl(null);
    }

    playFeedback('upload_drop');
    setMachine('enviando');

    try {
      const form = new FormData();
      form.append('file', file);

      // Move smoothly to scanning choreography right after multipart starts streaming
      const scanTimer = setTimeout(() => {
        setMachine((curr) => (curr === 'enviando' ? 'analisando' : curr));
      }, 350);

      const res = await fetch('/api/financas/upload', {
        method: 'POST',
        body: form,
      });
      clearTimeout(scanTimer);

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        uploadId?: string;
        preview?: UploadDiffPreview;
        isScannedPdf?: boolean;
      };

      if (!res.ok || !data.ok || !data.preview) {
        setErrorMsg(data.error || 'Não foi possível analisar este documento.');
        setMachine('erro');
        playFeedback('error');
        return;
      }

      setUploadId(data.uploadId || null);
      setPreview(data.preview);
      setIsScannedPdf(Boolean(data.isScannedPdf));
      setEditOp(data.preview.operation);
      setEditCardId(data.preview.cardId || bundle?.creditCards[0]?.id || '');
      setEditTitle(data.preview.issuerName || file.name.replace(/\.[^.]+$/, ''));
      setEditAmount(data.preview.nextAmount !== null ? String(data.preview.nextAmount).replace('.', ',') : '');
      setEditDueDate(data.preview.dueDate || new Date().toISOString().slice(0, 10));
      setEditRefMonth(data.preview.referenceMonth || new Date().toISOString().slice(0, 7));

      setMachine('previa');
      playFeedback('upload_ready');
    } catch {
      setErrorMsg('Falha de rede durante o envio/análise do arquivo.');
      setMachine('erro');
      playFeedback('error');
    }
  };

  const handleConfirm = async () => {
    setConfirming(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/financas/upload/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uploadId,
          action: 'confirm',
          operation: editOp,
          targetId: preview?.targetId || null,
          cardId: editOp === 'create_invoice' || editOp === 'update_invoice' ? editCardId : null,
          referenceMonth: editRefMonth,
          dueDate: editDueDate,
          title: editTitle,
          amount: editAmount,
          invoiceStatus: 'fechada',
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; bundle?: FinanceBundle };
      if (!res.ok || !data.ok || !data.bundle) {
        setErrorMsg(data.error || 'Falha ao gravar lançamento confirmado.');
        playFeedback('error');
        return;
      }

      applyBundle(data.bundle);
      setMachine('confirmado');
      playFeedback('finance_confirm');
    } catch {
      setErrorMsg('Erro de rede ao confirmar gravação.');
      playFeedback('error');
    } finally {
      setConfirming(false);
    }
  };

  const handleDiscard = async () => {
    if (uploadId) {
      void fetch('/api/financas/upload/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uploadId, action: 'discard' }),
      });
    }
    resetMachine();
  };

  const isUpdateOp = editOp === 'update_invoice' || editOp === 'update_fixed';
  const transition = reduced ? { duration: 0.01 } : { duration: 0.24, ease: [0.16, 1, 0.3, 1] as const };

  return (
    <section
      id="financas-upload-ia"
      aria-label="Upload inteligente de faturas e comprovantes"
      className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm space-y-4"
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h2 className="text-[15px] font-semibold text-text-primary flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-medusa-primary">document_scanner</span>
            Upload Inteligente · Fatura ou Comprovante
          </h2>
          <p className="text-[12px] text-text-muted mt-0.5">
            Storage privado → leitura automática (CSV de banco, PDF nativo/escaneado ou foto) → prévia com diff → sua confirmação obrigatória.
          </p>
        </div>

        {/* Stepper da máquina de estados */}
        <div className="flex items-center gap-1 text-[10.5px] font-mono">
          {(['dropzone', 'enviando', 'analisando', 'previa', 'confirmado'] as const).map((step, i) => {
            const order = ['dropzone', 'enviando', 'analisando', 'previa', 'confirmado'];
            const currentIdx = order.indexOf(machine === 'erro' ? 'dropzone' : machine);
            const active = i === currentIdx;
            const done = i < currentIdx;
            return (
              <span
                key={step}
                className={`px-2 py-0.5 rounded-full border ${
                  active
                    ? 'bg-medusa-primary/20 border-medusa-primary/60 text-text-primary font-semibold'
                    : done
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-300'
                      : 'border-border/50 text-text-muted'
                }`}
              >
                {i + 1}
              </span>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {machine === 'dropzone' && (
          <motion.label
            key="dropzone"
            initial={{ opacity: 0, y: reduced ? 0 : 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduced ? 0 : -6 }}
            transition={transition}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const f = e.dataTransfer.files?.[0];
              if (f) void processFile(f);
            }}
            className={`flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-6 cursor-pointer transition-colors ${
              dragging
                ? 'border-medusa-primary bg-medusa-primary/10'
                : 'border-border/70 bg-surface-secondary/35 hover:border-medusa-primary/60'
            }`}
          >
            <span className="material-symbols-outlined text-[28px] text-medusa-primary">cloud_upload</span>
            <span className="text-[13px] font-semibold text-text-primary text-center">
              Arraste uma fatura, boleto ou comprovante aqui — ou clique para escolher
            </span>
            <span className="text-[11.5px] text-text-muted">
              CSV (Nubank, Inter, PicPay), PDF (nativo ou escaneado), JPG, PNG ou WEBP · até 5 MB · nunca grava sem você revisar
            </span>
            <input
              type="file"
              accept=".csv,text/csv,application/vnd.ms-excel,application/pdf,image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void processFile(f);
                e.target.value = '';
              }}
              className="hidden"
            />
          </motion.label>
        )}

        {(machine === 'enviando' || machine === 'analisando') && (
          <motion.div
            key="scanning"
            initial={{ opacity: 0, scale: reduced ? 1 : 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={transition}
            className="rounded-2xl border border-medusa-primary/40 bg-surface-secondary/50 p-5 flex flex-col sm:flex-row items-center gap-5"
          >
            {/* Miniatura com feixe de scan */}
            <div className="relative w-24 h-32 rounded-xl border border-border/70 bg-surface overflow-hidden flex items-center justify-center shrink-0">
              {thumbUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={thumbUrl} alt={fileName} className="w-full h-full object-cover opacity-80" />
              ) : (
                <span className="material-symbols-outlined text-[36px] text-text-muted">picture_as_pdf</span>
              )}
              <div className="finance-scan-beam absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-[#71DBD2] to-transparent shadow-[0_0_12px_#71DBD2]" />
            </div>

            <div className="flex-1 space-y-2.5 w-full">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-medusa-primary living-pulse" />
                <span className="text-[13px] font-semibold text-text-primary">
                  {machine === 'enviando' ? 'Enviando para o cofre privado (Storage)...' : 'Analisando documento e montando diff...'}
                </span>
              </div>
              <p className="text-[11.5px] font-mono text-text-muted truncate">{fileName}</p>
              <div className="grid grid-cols-3 gap-2 pt-1">
                {['Emissor / Banco', 'Total da fatura', 'Vencimento'].map((lbl, idx) => (
                  <div
                    key={lbl}
                    className="rounded-xl bg-surface border border-border/60 px-2.5 py-2 space-y-1"
                  >
                    <span className="text-[10px] text-text-muted block">{lbl}</span>
                    <div
                      className="h-2.5 rounded bg-medusa-primary/25 animate-pulse"
                      style={{ animationDelay: `${idx * 150}ms` }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {machine === 'previa' && preview && (
          <motion.div
            key="previa"
            initial={{ opacity: 0, y: reduced ? 0 : 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={transition}
            className="rounded-2xl border border-border/70 bg-surface-secondary/45 p-4 sm:p-5 space-y-4"
          >
            {/* Cabeçalho do Diff (verde criação vs âmbar atualização) */}
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                      isUpdateOp
                        ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300'
                        : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {isUpdateOp ? 'ATUALIZAÇÃO (DIFF)' : 'NOVO LANÇAMENTO'}
                  </span>
                  <span className="text-[11px] font-mono text-text-muted">
                    Confiança IA: {Math.round(preview.confidence * 100)}%
                  </span>
                  {isScannedPdf && (
                    <span className="px-2 py-0.5 rounded-full text-[10.5px] bg-surface border border-border/70 text-text-secondary">
                      PDF escaneado (OCR visual)
                    </span>
                  )}
                  {preview.needsReview && (
                    <span className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-rose-500/15 border border-rose-500/40 text-rose-600 dark:text-rose-300">
                      Revisar campos marcados
                    </span>
                  )}
                </div>
                <p className="text-[12.5px] text-text-secondary">{preview.summary}</p>
              </div>
            </div>

            {/* Bloco visual de Diff (Antes -> Depois) */}
            <div
              className={`rounded-xl p-3.5 border flex items-center justify-between gap-3 flex-wrap ${
                isUpdateOp
                  ? 'bg-amber-500/10 border-amber-500/35'
                  : 'bg-emerald-500/10 border-emerald-500/35'
              }`}
            >
              <div className="text-[12.5px] font-semibold text-text-primary">{preview.targetLabel}</div>
              <div className="flex items-center gap-2 font-mono text-[13px]">
                {preview.previousAmount !== null && (
                  <>
                    <span className="line-through text-text-muted">{formatBrl(preview.previousAmount)}</span>
                    <span className="text-text-muted">→</span>
                  </>
                )}
                <span className="font-bold text-text-primary">
                  {editAmount ? `R$ ${editAmount}` : 'Revisar valor'}
                </span>
              </div>
            </div>

            {/* Campos revisáveis pelo humano antes de gravar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="flex flex-col gap-1 text-[11px] text-text-muted">
                <span>Ação no banco</span>
                <select
                  value={editOp}
                  onChange={(e) => setEditOp(e.target.value as UploadDiffPreview['operation'])}
                  className="px-2.5 py-2 rounded-xl bg-surface border border-border/70 text-[12px] text-text-primary"
                >
                  <option value="create_variable">Criar gasto variável</option>
                  <option value="update_invoice">Atualizar/Criar fatura de cartão</option>
                  {preview.targetId && preview.operation === 'update_fixed' && (
                    <option value="update_fixed">Atualizar conta fixa</option>
                  )}
                </select>
              </label>

              {(editOp === 'update_invoice' || editOp === 'create_invoice') ? (
                <label className="flex flex-col gap-1 text-[11px] text-text-muted">
                  <span>Cartão</span>
                  <select
                    value={editCardId}
                    onChange={(e) => setEditCardId(e.target.value)}
                    className="px-2.5 py-2 rounded-xl bg-surface border border-border/70 text-[12px] text-text-primary"
                  >
                    {(bundle?.creditCards || []).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <label className="flex flex-col gap-1 text-[11px] text-text-muted">
                  <span>Descrição</span>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="px-2.5 py-2 rounded-xl bg-surface border border-border/70 text-[12px] text-text-primary"
                  />
                </label>
              )}

              <label className="flex flex-col gap-1 text-[11px] text-text-muted">
                <span className="flex items-center gap-1">
                  Valor (R$)
                  {preview.needsReviewFields.includes('amount') && (
                    <span className="text-rose-500 font-semibold">· revisar</span>
                  )}
                </span>
                <input
                  type="text"
                  value={editAmount}
                  onChange={(e) => setEditAmount(e.target.value)}
                  placeholder="Ex: 547,86"
                  className={`px-2.5 py-2 rounded-xl bg-surface border text-[12px] font-mono text-text-primary ${
                    preview.needsReviewFields.includes('amount')
                      ? 'border-rose-500/60'
                      : 'border-border/70'
                  }`}
                />
              </label>

              <label className="flex flex-col gap-1 text-[11px] text-text-muted">
                <span className="flex items-center gap-1">
                  {editOp === 'create_variable' ? 'Dia comprometido' : 'Vencimento'}
                  {preview.needsReviewFields.includes('dueDate') && (
                    <span className="text-rose-500 font-semibold">· revisar</span>
                  )}
                </span>
                <input
                  type="date"
                  value={editDueDate}
                  onChange={(e) => {
                    setEditDueDate(e.target.value);
                    if (e.target.value.length >= 7) setEditRefMonth(e.target.value.slice(0, 7));
                  }}
                  className="px-2.5 py-2 rounded-xl bg-surface border border-border/70 text-[12px] font-mono text-text-primary"
                />
              </label>
            </div>

            {preview.lineItems.length > 0 && (
              <div className="space-y-1">
                <span className="text-[11px] font-semibold text-text-muted">Itens detectados no documento</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-28 overflow-y-auto">
                  {preview.lineItems.map((it, idx) => (
                    <div
                      key={`${it.description}-${idx}`}
                      className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg bg-surface border border-border/50 text-[11.5px]"
                    >
                      <span className="truncate text-text-secondary">{it.description}</span>
                      <span className="font-mono font-semibold text-text-primary shrink-0">{formatBrl(it.amount)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-600 dark:text-rose-300">
                {errorMsg}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={handleDiscard}
                disabled={confirming}
                className="px-3.5 py-2 rounded-xl bg-surface border border-border/70 text-[12px] text-text-secondary hover:text-text-primary"
              >
                Descartar
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={confirming}
                className="px-4 py-2 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold disabled:opacity-60 flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[16px]">check_circle</span>
                {confirming ? 'Gravando no Supabase...' : 'Confirmar e gravar'}
              </button>
            </div>
          </motion.div>
        )}

        {machine === 'confirmado' && (
          <motion.div
            key="confirmado"
            initial={{ opacity: 0, scale: reduced ? 1 : 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={transition}
            className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 flex items-center justify-between gap-3 flex-wrap"
          >
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-[22px] text-emerald-500">task_alt</span>
              <div>
                <p className="text-[13px] font-semibold text-text-primary">Documento gravado no Supabase ✓</p>
                <p className="text-[11.5px] text-text-secondary">
                  A equação do topo e o radar de vencimentos já foram recalculados.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={resetMachine}
              className="px-3.5 py-1.5 rounded-xl bg-surface border border-border/70 text-[12px] font-semibold text-text-primary"
            >
              Enviar outro documento
            </button>
          </motion.div>
        )}

        {machine === 'erro' && (
          <motion.div
            key="erro"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={transition}
            className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 flex items-center justify-between gap-3 flex-wrap"
          >
            <div className="text-[12.5px] text-rose-700 dark:text-rose-200">{errorMsg || 'Erro ao processar arquivo.'}</div>
            <button
              type="button"
              onClick={resetMachine}
              className="px-3 py-1.5 rounded-xl bg-surface border border-border/70 text-[12px] font-semibold text-text-primary"
            >
              Tentar novamente
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
