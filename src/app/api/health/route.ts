import { NextResponse } from 'next/server';
import { getProviderInfo } from '@/lib/adapters';

export async function GET() {
  const providers = getProviderInfo();
  return NextResponse.json({
    ok: true,
    database: providers.database,
    ai: providers.ai,
    timestamp: new Date().toISOString(),
  });
}
