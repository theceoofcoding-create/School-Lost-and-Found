import { NextResponse } from 'next/server';
import { getDb } from '@/lib/adapters';
import { setSessionCookie, toPublicAdmin } from '@/lib/auth';
import { demoLoginSchema } from '@/lib/validation';

export async function POST(request: Request) {
  let body: unknown = {};
  try {
    const text = await request.text();
    if (text.trim()) {
      body = JSON.parse(text);
    }
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = demoLoginSchema.safeParse(body);
  const schoolId = parsed.success ? parsed.data.schoolId : 'fallon-middle';

  try {
    const db = getDb();
    const school = await db.getSchoolById(schoolId);
    if (!school) {
      return NextResponse.json({ error: 'Demo school not found.' }, { status: 404 });
    }

    const admins = await db.listAdminsBySchool(schoolId);
    const demoAdmin = admins[0];
    if (!demoAdmin) {
      return NextResponse.json(
        { error: 'No demo staff account is configured for this school.' },
        { status: 404 }
      );
    }

    const res = NextResponse.json({
      admin: toPublicAdmin(demoAdmin, school.name),
    });
    setSessionCookie(res, demoAdmin, request, false);
    return res;
  } catch (err) {
    console.error('POST /api/auth/demo-login error:', err);
    return NextResponse.json({ error: 'Unable to start demo session.' }, { status: 500 });
  }
}
