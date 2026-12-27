import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { getDefaultFinanceReferenceMonth, getTodayBrtIso } from '@/lib/dateBrt';
import { classifyGmailPriorityBucket, isSecurityCodeEmail, sanitizeEmailText } from '@/lib/google/googleClient';
import { shieldSensitivePayload } from '@/lib/security/aiPrivacyShield';
import { buildDueRadar } from '@/lib/finance/engine';
import type { FinanceBundle } from '@/lib/finance/types';

describe('Onda 1 — Fonte Única da Verdade, Fuso BRT, Radar Atrasado e Classificador de E-mail', () => {
  it('mantém data de Brasília às 22h30 BRT (não vira para amanhã em UTC)', () => {
    // 2026-12-27T01:30:00Z = 2026-12-26 22:30 BRT
    const lateNightBrt = new Date('2026-12-27T01:30:00.000Z');
    expect(getTodayBrtIso(lateNightBrt)).toBe('2026-12-26');
    expect(getDefaultFinanceReferenceMonth(lateNightBrt)).toBe('2027-01');
  });

  it('nunca classifica Pinterest como Banco Inter e nunca promove [IA-HUB] para Urgente', () => {
    expect(
      classifyGmailPriorityBucket({
        from: 'Pinterest <recommendations@explore.pinterest.com>',
        subject: 'Novas ideias interessantes para você',
        snippet: 'Confira inspirações de design minimalista',
      }),
    ).toBe('excluir');

    expect(
      classifyGmailPriorityBucket({
        from: 'Medusa Bridge <bridge@example.com>',
        subject: '[IA-HUB] [DE: Gemini] Auditoria sobre exame médico e saúde',
        snippet: 'Verifique exame e laudo no módulo Corpo',
      }),
    ).toBe('arquivar');

    expect(
      classifyGmailPriorityBucket({
        from: 'Banco Inter <noreply@bancointer.com.br>',
        subject: 'Sua fatura do cartão Inter fechou',
        snippet: 'Confira o boleto com vencimento dia 12',
      }),
    ).toBe('acao');
  });

  it('mascara códigos de segurança (Vercel/OTP) e tira de Precisa de ação', () => {
    const isSec = isSecurityCodeEmail('Your Vercel security code is 849201', 'Use code 849201 to sign in', 'Vercel');
    expect(isSec).toBe(true);
    expect(sanitizeEmailText('Your Vercel security code is 849201', isSec)).toBe(
      'Your Vercel security code is [código oculto]',
    );
    expect(
      classifyGmailPriorityBucket({
        from: 'Vercel <notifications@vercel.com>',
        subject: 'Your Vercel security code is 849201',
        snippet: 'Enter 849201 to verify',
      }),
    ).toBe('arquivar');
  });

  it('mantém fatura atrasada não paga visível no Radar de vencimentos', () => {
    const bundle: FinanceBundle = {
      settings: {
        owner_key: 'abimael',
        salary_day_15: 648.4,
        salary_day_30: 799.82,
        payday_1: 15,
        payday_2: 30,
        current_balance: 736.6,
        balance_anchor_month: '2027-01',
        monthly_premium_amount: 150,
        va_amount: 230,
        va_pass_through_mother: true,
        plan_2027_monthly_commitment: 450,
        plan_2027_start_month: '2027-01',
        smartfit_status: 'cancelada',
        tim_status: 'avaliar',
        tim_notes: '',
        clt_confirmed: true,
      },
      extraIncomes: [],
      fixedBills: [],
      variableExpenses: [],
      creditCards: [
        {
          id: 'card-picpay',
          owner_key: 'abimael',
          slug: 'picpay',
          name: 'PicPay',
          closing_day: 18,
          due_day: 25,
          planned_pay_day: 30,
          credit_limit: 1000,
          brand_color: '#21C25E',
          is_active: true,
        },
      ],
      invoices: [
        {
          id: 'inv-picpay-dec',
          owner_key: 'abimael',
          card_id: 'card-picpay',
          reference_month: '2026-12',
          amount: 309,
          closing_date: '2026-12-18',
          due_date: '2026-12-25',
          status: 'fechada',
          notes: '',
        },
      ],
      debts: [],
      goals: [],
      pluggyConnections: [],
      pluggyAccounts: [],
      pluggyTransactions: [],
    };

    const radar = buildDueRadar(bundle, '2026-12-26', 15);
    expect(radar.length).toBe(1);
    expect(radar[0].title).toContain('PicPay');
    expect(radar[0].daysUntilDue).toBe(-1);
    expect(radar[0].subtitle).toContain('Atrasada há 1 dia');
  });

  it('mascara CPF em texto extraído de fatura/laudo mantendo valores em R$ intactos', () => {
    const raw = 'Paciente CPF 123.456.789-00 · Total da fatura R$ 810,10 vencimento 18/01/2027';
    const shielded = shieldSensitivePayload(raw);
    expect(shielded.shieldedText).not.toContain('123.456.789-00');
    expect(shielded.shieldedText).toContain('R$ 810,10');
    expect(shielded.redactedCount).toBeGreaterThan(0);
  });

  it('nunca embute nomes de exames pessoais no código público do cliente', () => {
    const profileSrc = fs.readFileSync(
      path.join(process.cwd(), 'src/context/MedusaLiveProfileContext.tsx'),
      'utf-8',
    );
    const bodyPanelSrc = fs.readFileSync(
      path.join(process.cwd(), 'src/components/corpo/BodyContextPanel.tsx'),
      'utf-8',
    );
    expect(profileSrc).not.toMatch(/Espirometria|Seios da Face|Exame de Tórax/i);
    expect(bodyPanelSrc).not.toMatch(/Espirometria|Seios da Face/i);
  });

  it('mantém APK Android 100% livre de BIND_ACCESSIBILITY_SERVICE (seguro pro Nubank) e versão alinhada com a API', () => {
    const manifestSrc = fs.readFileSync(
      path.join(process.cwd(), 'android-medusa/app/src/main/AndroidManifest.xml'),
      'utf-8',
    );
    const gradleSrc = fs.readFileSync(
      path.join(process.cwd(), 'android-medusa/app/build.gradle.kts'),
      'utf-8',
    );
    const versionApiSrc = fs.readFileSync(
      path.join(process.cwd(), 'src/app/api/android/version/route.ts'),
      'utf-8',
    );
    expect(manifestSrc).not.toContain('BIND_ACCESSIBILITY_SERVICE');
    expect(manifestSrc).toContain('android.permission.health.READ_HEALTH_DATA_IN_BACKGROUND');
    const gradleCode = gradleSrc.match(/versionCode\s*=\s*(\d+)/)?.[1];
    const gradleName = gradleSrc.match(/versionName\s*=\s*"([^"]+)"/)?.[1];
    expect(Number(gradleCode)).toBeGreaterThanOrEqual(11);
    expect(gradleName).toBeTruthy();
    expect(versionApiSrc).toContain(`versionCode: ${gradleCode}`);
    expect(versionApiSrc).toContain(`versionName: '${gradleName}'`);
  });
});
