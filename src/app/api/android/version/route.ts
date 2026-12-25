import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const ANDROID_LATEST_RELEASE = {
  versionCode: 5,
  versionName: '1.3.1',
  downloadUrl: 'https://github.com/MasterABL/Medusa/releases/download/android-latest/medusa-android.apk',
  notes: 'Assinatura permanente (nunca mais dá conflito de pacote!) + Guardião Quanto Me Sobra, Modo Ônibus no Fone Bluetooth, GPS pro Maps, Digital e Ritual da Tomada/Wi-Fi.',
};

export async function GET() {
  return NextResponse.json(
    { ok: true, ...ANDROID_LATEST_RELEASE },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
