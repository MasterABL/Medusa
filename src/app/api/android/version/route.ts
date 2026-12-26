import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const ANDROID_LATEST_RELEASE = {
  versionCode: 9,
  versionName: '1.6.1',
  downloadUrl: 'https://github.com/MasterABL/Medusa/releases/download/android-latest/medusa-android.apk',
  notes: 'Onda 1 de Confiabilidade: leitor bancário blindado (zero falso gasto em fatura fechada/estorno/recusada), proteção TOPPAN no controlador de Foco, desligamento automático ao expirar/tirar da tomada, Modo Ônibus só em fones Bluetooth e Tempo de Tela que para ao apagar a tela.',
};

export async function GET() {
  return NextResponse.json(
    { ok: true, ...ANDROID_LATEST_RELEASE },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
