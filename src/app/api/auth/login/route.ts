import { NextResponse } from 'next/server';
import { getDb } from '@/lib/adapters';
import { setSessionCookie, toPublicAdmin, verifyPassword } from '@/lib/auth';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { loginSchema } from '@/lib/validation';

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`login:${ip}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many sign-in attempts. Please wait a minute and try again.' },
      {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Please enter your email and password.' },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const admin = await db.findAdminByEmail(parsed.data.email);
    if (!admin || !verifyPassword(parsed.data.password, admin.passwordHash)) {
      return NextResponse.json(
        { error: 'Incorrect email or password. Try the demo login below to explore.' },
        { status: 401 }
      );
    }

    const school = await db.getSchoolById(admin.schoolId);
    const res = NextResponse.json({
      admin: toPublicAdmin(admin, school?.name),
    });
    setSessionCookie(res, admin, request, parsed.data.rememberMe);
    return res;
  } catch (err) {
    console.error('POST /api/auth/login error:', err);
    return NextResponse.json({ error: 'Unable to sign in right now.' }, { status: 500 });
  }
}
