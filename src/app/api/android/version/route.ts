import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const ANDROID_LATEST_RELEASE = {
  versionCode: 13,
  versionName: '1.8.0',
  downloadUrl: 'https://github.com/MasterABL/Medusa/releases/download/android-latest/medusa-android.apk',
  notes:
    'Versão 1.8.0 (100% compatível com Nubank): agora o app abre direto no Medusa completo em tela cheia com login persistente, upload de PDF/CSV/OFX, microfone para inglês e botão discreto "Sensores" para acessar relógio Xiaomi, Radar de compras e Modo Foco em 1 toque.',
};

export async function GET() {
  return NextResponse.json(
    { ok: true, ...ANDROID_LATEST_RELEASE },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
