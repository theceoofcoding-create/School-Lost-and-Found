import { NextResponse } from 'next/server';
import { getDb } from '@/lib/adapters';
import { requireAdmin } from '@/lib/auth';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { claimStatusSchema, createClaimSchema } from '@/lib/validation';

export async function GET(request: Request) {
  const { admin, response } = await requireAdmin(request);
  if (response) return response;

  try {
    const url = new URL(request.url);
    const rawStatus = url.searchParams.get('status')?.trim();

    const db = getDb();
    let claims = await db.listClaims(admin.schoolId);

    if (rawStatus && rawStatus !== 'all') {
      const parsedStatus = claimStatusSchema.safeParse(rawStatus);
      if (parsedStatus.success) {
        claims = claims.filter((c) => c.status === parsedStatus.data);
      }
    }

    return NextResponse.json({ claims });
  } catch (err) {
    console.error('GET /api/claims error:', err);
    return NextResponse.json({ error: 'Unable to load claims.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`claim:${ip}`, 12, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many claim submissions. Please wait a minute and try again.' },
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

  const parsed = createClaimSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Please check the claim form fields.' },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const item = await db.getItemById(parsed.data.itemId);
    if (!item) {
      return NextResponse.json({ error: 'Item not found.' }, { status: 404 });
    }
    if (item.status !== 'active') {
      return NextResponse.json(
        { error: 'This item is no longer available to claim.' },
        { status: 400 }
      );
    }
    if (item.mode !== 'claimable') {
      return NextResponse.json(
        { error: 'This item is pickup-only. Please visit the school office directly.' },
        { status: 400 }
      );
    }

    // Validate contact format cleanly for parent_email
    if (parsed.data.contactType === 'parent_email') {
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(parsed.data.contactValue);
      if (!emailOk) {
        return NextResponse.json(
          { error: 'Please enter a valid parent email address.' },
          { status: 400 }
        );
      }
    }

    // High-value ownership proof enforcement
    const proof = parsed.data.proofOfOwnership?.trim() ?? '';
    if (item.highValue && proof.length < 5) {
      return NextResponse.json(
        {
          error:
            'For high-value items, please describe a unique detail or mark to prove ownership (at least 5 characters).',
        },
        { status: 400 }
      );
    }

    const created = await db.createClaim({
      itemId: item.id,
      schoolId: item.schoolId,
      firstName: parsed.data.firstName,
      lastInitial: parsed.data.lastInitial,
      contactType: parsed.data.contactType,
      contactValue: parsed.data.contactValue,
      note: parsed.data.note || undefined,
      proofOfOwnership: proof || undefined,
    });

    return NextResponse.json(
      {
        claim: {
          id: created.id,
          confirmationCode: created.confirmationCode,
          status: created.status,
          createdAt: created.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/claims error:', err);
    return NextResponse.json(
      { error: 'Unable to submit your claim right now.' },
      { status: 500 }
    );
  }
}
