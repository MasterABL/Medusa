import { describe, expect, it } from 'vitest';
import {
  classifyAndroidNotificationCategory,
  generateAndroidDeviceToken,
  hashAndroidDeviceToken,
  isOtpOrSecurityCode,
  sanitizeCapturedAndroidNotification,
} from '../androidBridge';

describe('Fase 5B — Android Native Bridge Security & Privacy', () => {
  it('gera token revogável com hash SHA-256 determinístico e prefixo seguro', () => {
    const { plaintext, hash } = generateAndroidDeviceToken();
    expect(plaintext.startsWith('medusa_and_')).toBe(true);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hashAndroidDeviceToken(plaintext)).toBe(hash);
    expect(hash).not.toContain(plaintext);
  });

  it('bloqueia automaticamente códigos OTP e 2FA de bancos e mensageiros', () => {
    expect(isOtpOrSecurityCode('Nubank', 'Seu código de verificação é 482910. Não compartilhe.')).toBe(true);
    expect(isOtpOrSecurityCode('WhatsApp', 'Your verification code: 912-345')).toBe(true);
    expect(isOtpOrSecurityCode('Banco Inter', 'Token de acesso: 654321')).toBe(true);
    expect(isOtpOrSecurityCode('Banco Inter', 'Sua fatura de janeiro fechou.')).toBe(false);
  });

  it('mascara PII em notificações capturadas e classifica domínios corretamente', () => {
    const safe = sanitizeCapturedAndroidNotification(
      'Fatura Inter CPF 123.456.789-00',
      'Contato cliente@banco.com · Fatura pronta para pagamento',
    );
    expect(safe.title).not.toContain('123.456.789-00');
    expect(safe.body).not.toContain('cliente@banco.com');

    expect(classifyAndroidNotificationCategory('br.com.intermedium', 'Fatura fechou', 'Pague até dia 10')).toBe('finance');
    expect(classifyAndroidNotificationCategory('com.whatsapp', 'RH TOPPAN', 'Holerite disponível')).toBe('work');
    expect(classifyAndroidNotificationCategory('com.xiaomi.wearable', 'Sono', '7h20 dormidas')).toBe('health');
  });
});
