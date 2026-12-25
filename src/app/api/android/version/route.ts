import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const ANDROID_LATEST_RELEASE = {
  versionCode: 8,
  versionName: '1.6.0',
  downloadUrl: 'https://github.com/MasterABL/Medusa/releases/download/android-latest/medusa-android.apk',
  notes: 'Registro automático de compras bancárias com botão Desfazer, Escudo Pastel de 10s contra TikTok/Insta/YT, sincronização do Tempo de Tela com a nova guia HOJE, gatilho de fone na saída da TOPPAN e atalhos de blindagem HyperOS.',
};

export async function GET() {
  return NextResponse.json(
    { ok: true, ...ANDROID_LATEST_RELEASE },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
