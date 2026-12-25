import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const ANDROID_LATEST_RELEASE = {
  versionCode: 4,
  versionName: '1.3.0',
  downloadUrl: 'https://github.com/MasterABL/Medusa/releases/download/android-latest/medusa-android.apk',
  notes: 'Guardião "Quanto Me Sobra" em tempo real (com botões no celular e relógio), Modo Ônibus no Fone Bluetooth, Localização exata pro Maps, Cofre com Digital e Ritual da Tomada/Wi-Fi.',
};

export async function GET() {
  return NextResponse.json(
    { ok: true, ...ANDROID_LATEST_RELEASE },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
