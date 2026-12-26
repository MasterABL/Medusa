import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const ANDROID_LATEST_RELEASE = {
  versionCode: 10,
  versionName: '1.6.2',
  downloadUrl: 'https://github.com/MasterABL/Medusa/releases/download/android-latest/medusa-android.apk',
  notes: 'Edição 100% compatível com Nubank e bancos: removido o Serviço de Acessibilidade que acionava bloqueio bancário, mantendo Tempo de Tela, alertas gentis, Relógio, Foco TOPPAN, Modo Ônibus e leitor de compras blindado.',
};

export async function GET() {
  return NextResponse.json(
    { ok: true, ...ANDROID_LATEST_RELEASE },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
