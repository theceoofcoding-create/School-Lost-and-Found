import { NextResponse } from 'next/server';
import { getDb } from '@/lib/adapters';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { schoolRequestSchema } from '@/lib/validation';

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`school-request:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a minute and try again.' },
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

  const parsed = schoolRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Please fill out all fields.' },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const accessRequest = await db.createSchoolAccessRequest(parsed.data);
    return NextResponse.json(
      {
        accessRequest,
        message: 'Thanks! Your school request has been recorded for our demo team.',
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/schools/request error:', err);
    return NextResponse.json(
      { error: 'Unable to submit school request.' },
      { status: 500 }
    );
  }
}
