import { NextResponse } from 'next/server';
import { getDb } from '@/lib/adapters';
import { requireAdmin } from '@/lib/auth';
import { updateClaimStatusSchema } from '@/lib/validation';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { admin, response } = await requireAdmin(request);
  if (response) return response;

  const { id } = await context.params;
  const db = getDb();
  const existing = await db.getClaimById(id);
  if (!existing) {
    return NextResponse.json({ error: 'Claim not found.' }, { status: 404 });
  }
  if (existing.schoolId !== admin.schoolId) {
    return NextResponse.json(
      { error: 'You can only manage claims for your own school.' },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = updateClaimStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid claim status.' },
      { status: 400 }
    );
  }

  try {
    const claim = await db.updateClaimStatus(id, parsed.data.status);
    return NextResponse.json({ claim });
  } catch (err) {
    console.error('PATCH /api/claims/[id] error:', err);
    return NextResponse.json({ error: 'Unable to update claim status.' }, { status: 500 });
  }
}
