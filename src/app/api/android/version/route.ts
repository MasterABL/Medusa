import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const ANDROID_LATEST_RELEASE = {
  versionCode: 2,
  versionName: '1.1.0',
  downloadUrl: 'https://github.com/MasterABL/Medusa/releases/download/android-latest/medusa-android.apk',
  notes: 'Ícone oficial do Medusa, status ao vivo das permissões, confirmação real de conexão e atualização automática por dentro do app.',
};

export async function GET() {
  return NextResponse.json(
    { ok: true, ...ANDROID_LATEST_RELEASE },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
