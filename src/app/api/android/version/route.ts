import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const ANDROID_LATEST_RELEASE = {
  versionCode: 11,
  versionName: '1.7.0',
  downloadUrl: 'https://github.com/MasterABL/Medusa/releases/download/android-latest/medusa-android.apk',
  notes:
    'Versão 1.7.0 (100% compatível com Nubank): relógio Xiaomi sincronizando em segundo plano com batimento em repouso e proteção contra sono zerado, freio inteligente de bateria no HyperOS (usa Wi-Fi antes do GPS) e privacidade blindada nas notificações.',
};

export async function GET() {
  return NextResponse.json(
    { ok: true, ...ANDROID_LATEST_RELEASE },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
