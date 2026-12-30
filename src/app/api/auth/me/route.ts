import { NextResponse } from 'next/server';
import { getProviderInfo } from '@/lib/adapters';
import { getCurrentAdmin } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    const admin = await getCurrentAdmin(request);
    const providers = getProviderInfo();
    return NextResponse.json({
      admin,
      providers,
    });
  } catch (err) {
    console.error('GET /api/auth/me error:', err);
    return NextResponse.json({
      admin: null,
      providers: getProviderInfo(),
    });
  }
}
