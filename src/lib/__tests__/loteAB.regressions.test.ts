import { describe, expect, it, vi } from 'vitest';
import {
  GEMINI_FAST_MODELS,
  GEMINI_VISION_MODELS,
  GROQ_DEFAULT_MODELS,
  OPENROUTER_FREE_MODELS,
} from '@/lib/ai/modelRegistry';
import {
  classifyEmailTriage,
  maskSecurityCodeText,
} from '@/lib/email/triageRules';
import {
  claimMedusaVoiceChannel,
  isMedusaVoiceChannelActive,
  stopAllMedusaVoices,
} from '@/lib/voice/globalAudioCoordinator';

describe('Lote A — Catálogo de modelos de IA (anti-HTTP 404)', () => {
  it('não mantém modelos descontinuados (gemini-2.5-flash, llama-3.1-8b-instant)', () => {
    expect(GEMINI_FAST_MODELS).not.toContain('gemini-2.5-flash');
    expect(GEMINI_FAST_MODELS).not.toContain('gemini-2.5-flash-lite');
    expect(GEMINI_VISION_MODELS).not.toContain('gemini-2.5-flash');
    expect(GROQ_DEFAULT_MODELS).not.toContain('llama-3.1-8b-instant');
    expect(OPENROUTER_FREE_MODELS[0]).toBe('openrouter/free');
  });
});

describe('Lote A — Coordenador de canal único de voz (anti-sobreposição)', () => {
  it('interrompe automaticamente a voz anterior quando uma nova começa', () => {
    const stopA = vi.fn();
    const stopB = vi.fn();

    const tokenA = claimMedusaVoiceChannel(stopA);
    expect(isMedusaVoiceChannelActive(tokenA)).toBe(true);

    const tokenB = claimMedusaVoiceChannel(stopB);
    expect(stopA).toHaveBeenCalledTimes(1);
    expect(isMedusaVoiceChannelActive(tokenA)).toBe(false);
    expect(isMedusaVoiceChannelActive(tokenB)).toBe(true);

    stopAllMedusaVoices();
    expect(stopB).toHaveBeenCalledTimes(1);
    expect(isMedusaVoiceChannelActive(tokenB)).toBe(false);
  });
});

describe('Lote B — Triagem de E-mail (Notas Fiscais, Spam/Vagas e Natal)', () => {
  it('direciona Nota Fiscal para Financeiro/Notas Fiscais em vez de arquivar', () => {
    const res = classifyEmailTriage({
      from: 'nfe@lojaexemplo.com.br',
      subject: 'Sua Nota Fiscal Eletrônica (NF-e 44512) está disponível',
      snippet: 'Segue em anexo o DANFE e o XML da nota fiscal.',
    });
    expect(res.bucket).toBe('notas_fiscais');
    expect(res.targetFolder).toBe('Financeiro/Notas Fiscais');
  });

  it('nunca classifica spam de vaga de emprego como Urgente', () => {
    const res = classifyEmailTriage({
      from: 'alertas@linkedin.com',
      subject: 'Novas vagas recomendadas: Processo seletivo aberto para Auxiliar',
      snippet: 'Inscreva-se agora nesta oportunidade de emprego via Gupy.',
    });
    expect(res.bucket).toBe('excluir');
    expect(res.bucket).not.toBe('urgente');
  });

  it('nunca classifica mensagem de Feliz Natal (mesmo de banco) como Precisa de ação', () => {
    const res = classifyEmailTriage({
      from: 'relacionamento@nubank.com.br',
      subject: 'Feliz Natal e Boas Festas do Nubank!',
      snippet: 'Desejamos a você um excelente fim de ano cheio de paz.',
    });
    expect(res.bucket).toBe('arquivar');
    expect(res.archiveFolder).toBe('Felicitações & Avisos');
    expect(res.bucket).not.toBe('acao');
  });

  it('mantém urgência real para saúde/TOPPAN e ação real para fatura bancária', () => {
    const med = classifyEmailTriage({
      from: 'agendamento@sobam.com.br',
      subject: 'Confirmação da sua consulta médica',
      snippet: 'Lembrete de exame e consulta na clínica SOBAM.',
    });
    expect(med.bucket).toBe('urgente');

    const bill = classifyEmailTriage({
      from: 'fatura@inter.co',
      subject: 'Sua fatura do Banco Inter fechou',
      snippet: 'Confira o boleto e a data de vencimento deste mês.',
    });
    expect(bill.bucket).toBe('acao');
  });

  it('mascara códigos de segurança e separa em pasta própria', () => {
    const sec = classifyEmailTriage({
      from: 'system@vercel.com',
      subject: 'Your Vercel security code: 371220',
      snippet: 'Use verification code 371220 to sign in.',
    });
    expect(sec.isSecurityCode).toBe(true);
    expect(sec.archiveFolder).toBe('Códigos de Segurança');
    expect(maskSecurityCodeText('Your Vercel security code: 371220', sec.isSecurityCode)).toBe(
      'Your Vercel security code: [código oculto]',
    );
  });
});
