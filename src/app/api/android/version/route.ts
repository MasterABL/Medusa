import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const ANDROID_LATEST_RELEASE = {
  versionCode: 7,
  versionName: '1.5.0',
  downloadUrl: 'https://github.com/MasterABL/Medusa/releases/download/android-latest/medusa-android.apk',
  notes: 'Voz masculina brasileira ultra-natural (Gemini TTS), TOPPAN sem Não Perturbe, notificação Quanto Me Sobra redesenhada com ícone oficial e NOVO Guardião de Tempo de Tela (TikTok, Instagram e YouTube).',
};

export async function GET() {
  return NextResponse.json(
    { ok: true, ...ANDROID_LATEST_RELEASE },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
