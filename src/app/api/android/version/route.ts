import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const ANDROID_LATEST_RELEASE = {
  versionCode: 3,
  versionName: '1.2.0',
  downloadUrl: 'https://github.com/MasterABL/Medusa/releases/download/android-latest/medusa-android.apk',
  notes: 'Botão de Foco na cortina do celular, Widget na tela inicial, Compartilhar faturas/Pix direto pro Medusa, Captura por voz em 3s, Lugares (Casa/TOPPAN/Faculdade) e Bloqueador de distrações.',
};

export async function GET() {
  return NextResponse.json(
    { ok: true, ...ANDROID_LATEST_RELEASE },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
