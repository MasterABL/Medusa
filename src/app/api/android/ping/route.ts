import { NextRequest, NextResponse } from 'next/server';
import { authenticateAndroidDevice } from '@/lib/android/androidBridge';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const device = await authenticateAndroidDevice(req);
  if (!device) {
    return NextResponse.json(
      { ok: false, error: 'Chave inválida ou revogada. Gere uma nova chave nas Configurações do Medusa.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  return NextResponse.json(
    {
      ok: true,
      deviceId: device.id,
      deviceName: device.device_name,
      lastSeenAt: new Date().toISOString(),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
