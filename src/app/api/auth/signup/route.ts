import { NextResponse } from 'next/server';
import { getDb } from '@/lib/adapters';
import { hashPassword, setSessionCookie, toPublicAdmin } from '@/lib/auth';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { signupSchema } from '@/lib/validation';

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`signup:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many signup attempts. Please wait a minute and try again.' },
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

  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Please check all required fields.' },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const existing = await db.findAdminByEmail(parsed.data.email);
    if (existing) {
      return NextResponse.json(
        {
          error:
            'An account with this email already exists. Please sign in or reset your password.',
        },
        { status: 409 }
      );
    }

    await db.createSchoolAccessRequest({
      schoolName: parsed.data.schoolName,
      district: parsed.data.district,
      contactName: parsed.data.contactName,
      email: parsed.data.email,
    });

    const baseSlug = slugify(parsed.data.schoolName) || 'campus';
    const existingSchools = await db.listSchools();
    const matchedSchool = existingSchools.find(
      (s) => s.id === baseSlug || s.name.toLowerCase() === parsed.data.schoolName.toLowerCase()
    );

    let schoolId: string;
    let schoolName: string;
    if (matchedSchool) {
      schoolId = matchedSchool.id;
      schoolName = matchedSchool.name;
    } else {
      schoolId = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
      schoolName = parsed.data.schoolName;
      await db.createSchool({
        id: schoolId,
        name: schoolName,
        district: parsed.data.district,
        city: 'Dublin, CA',
        officeLocation: 'Main Office — Front Desk',
        officeHours: 'Mon–Fri, 8:00 AM – 3:30 PM',
        autoArchiveDays: 30,
        contactEmail: parsed.data.email.toLowerCase(),
        isPilot: false,
        createdAt: new Date().toISOString(),
      });
    }

    const admin = await db.createAdmin({
      schoolId,
      email: parsed.data.email.toLowerCase(),
      name: parsed.data.contactName,
      role: 'office_admin',
      passwordHash: hashPassword(parsed.data.password),
    });

    const res = NextResponse.json(
      {
        admin: toPublicAdmin(admin, schoolName),
        message: 'School demo workspace created. You are now signed in.',
      },
      { status: 201 }
    );
    setSessionCookie(res, admin, request, false);
    return res;
  } catch (err) {
    console.error('POST /api/auth/signup error:', err);
    return NextResponse.json(
      { error: 'Unable to create school account right now.' },
      { status: 500 }
    );
  }
}
