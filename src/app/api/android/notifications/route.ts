import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import {
  authenticateAndroidDevice,
  classifyAndroidNotificationCategory,
  isOtpOrSecurityCode,
  sanitizeCapturedAndroidNotification,
} from '@/lib/android/androidBridge';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

export async function GET(req: NextRequest) {
  const owner = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!owner.ok) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
  }

  const rows = await sbRest<Array<Record<string, unknown>>>(
    `android_captured_notifications?owner_key=eq.${FINANCE_OWNER_KEY}&order=posted_at.desc&limit=30`,
  ).catch(() => []);

  return NextResponse.json({ ok: true, notifications: rows }, { headers: NO_STORE });
}

export async function POST(req: NextRequest) {
  const device = await authenticateAndroidDevice(req);
  if (!device) {
    return NextResponse.json({ ok: false, error: 'Token Android inválido ou revogado.' }, { status: 401, headers: NO_STORE });
  }

  try {
    const body = (await req.json()) as {
      packageName?: string;
      appLabel?: string;
      title?: string;
      text?: string;
      postedAtIso?: string;
    };

    const packageName = String(body.packageName || '').trim();
    const rawTitle = String(body.title || '').trim();
    const rawText = String(body.text || '').trim();

    if (!packageName || !rawTitle) {
      return NextResponse.json({ ok: false, error: 'packageName e title são obrigatórios.' }, { status: 400, headers: NO_STORE });
    }

    // Só aceita apps explicitamente autorizados na allowlist do dispositivo
    if (
      Array.isArray(device.allowed_packages) &&
      device.allowed_packages.length > 0 &&
      !device.allowed_packages.includes(packageName)
    ) {
      return NextResponse.json(
        { ok: true, ignored: true, reason: 'package_not_allowlisted' },
        { headers: NO_STORE },
      );
    }

    // Descarte automático de OTP / códigos 2FA
    if (isOtpOrSecurityCode(rawTitle, rawText)) {
      return NextResponse.json(
        { ok: true, ignored: true, reason: 'otp_filtered_for_privacy' },
        { headers: NO_STORE },
      );
    }

    // Defesa em profundidade v1.7.0: nunca persiste texto bruto de bancos ou conversas privadas (WhatsApp/Telegram)
    const lowerPkg = packageName.toLowerCase();
    const isBankPkg =
      lowerPkg.includes('nu.production') ||
      lowerPkg.includes('intermedium') ||
      lowerPkg.includes('picpay') ||
      lowerPkg.includes('itau') ||
      lowerPkg.includes('bradesco') ||
      lowerPkg.includes('santander') ||
      lowerPkg.includes('c6bank') ||
      lowerPkg.includes('mercadopago') ||
      lowerPkg.includes('mercadolibre') ||
      lowerPkg.includes('walletnfcrel');
    if (isBankPkg) {
      return NextResponse.json(
        { ok: true, ignored: true, reason: 'bank_raw_notification_blocked_for_privacy' },
        { headers: NO_STORE },
      );
    }

    const isPrivateChatPkg =
      lowerPkg.includes('whatsapp') ||
      lowerPkg.includes('telegram') ||
      lowerPkg.includes('instagram') ||
      lowerPkg.includes('messenger');

    const safe = sanitizeCapturedAndroidNotification(
      isPrivateChatPkg ? `Mensagem recebida (${body.appLabel || 'Chat'})` : rawTitle,
      isPrivateChatPkg ? '[conteúdo privado protegido no aparelho]' : rawText,
    );
    const category = classifyAndroidNotificationCategory(packageName, safe.title, safe.body);

    await sbRest('android_captured_notifications', {
      method: 'POST',
      prefer: 'return=minimal',
      body: {
        owner_key: device.owner_key || FINANCE_OWNER_KEY,
        device_id: device.id,
        package_name: packageName,
        app_label: body.appLabel ? String(body.appLabel).slice(0, 60) : null,
        title: safe.title,
        body: safe.body,
        category,
        posted_at:
          body.postedAtIso && !Number.isNaN(Date.parse(body.postedAtIso))
            ? new Date(body.postedAtIso).toISOString()
            : new Date().toISOString(),
      },
    });

    return NextResponse.json({ ok: true, stored: true, category }, { headers: NO_STORE });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao ingerir notificação' },
      { status: 500, headers: NO_STORE },
    );
  }
}
