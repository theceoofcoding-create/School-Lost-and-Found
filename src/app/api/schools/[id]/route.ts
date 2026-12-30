import { NextResponse } from 'next/server';
import { getDb } from '@/lib/adapters';
import { requireAdmin } from '@/lib/auth';
import { updateSchoolSchema } from '@/lib/validation';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { admin, response } = await requireAdmin(request);
  if (response) return response;

  const { id } = await context.params;
  if (admin.schoolId !== id) {
    return NextResponse.json(
      { error: 'You can only update settings for your own school.' },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = updateSchoolSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid school settings.' },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const school = await db.updateSchool(id, parsed.data);
    if (!school) {
      return NextResponse.json({ error: 'School not found.' }, { status: 404 });
    }
    return NextResponse.json({ school });
  } catch (err) {
    console.error('PATCH /api/schools/[id] error:', err);
    return NextResponse.json({ error: 'Unable to save school settings.' }, { status: 500 });
  }
}
