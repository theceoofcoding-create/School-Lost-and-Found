import { NextResponse } from 'next/server';
import { getDb } from '@/lib/adapters';
import { getCurrentAdmin, requireAdmin } from '@/lib/auth';
import { sanitizeItemForPublic } from '@/lib/sanitize';
import { resolvePhotoUrl, updateItemSchema } from '@/lib/validation';

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  try {
    const db = getDb();
    const item = await db.getItemById(id);
    if (!item) {
      return NextResponse.json({ error: 'Item not found.' }, { status: 404 });
    }

    const admin = await getCurrentAdmin(request);
    if (admin && admin.schoolId === item.schoolId) {
      return NextResponse.json({ item });
    }

    return NextResponse.json({ item: sanitizeItemForPublic(item) });
  } catch (err) {
    console.error('GET /api/items/[id] error:', err);
    return NextResponse.json({ error: 'Unable to load item.' }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { admin, response } = await requireAdmin(request);
  if (response) return response;

  const { id } = await context.params;
  const db = getDb();
  const existing = await db.getItemById(id);
  if (!existing) {
    return NextResponse.json({ error: 'Item not found.' }, { status: 404 });
  }
  if (existing.schoolId !== admin.schoolId) {
    return NextResponse.json(
      { error: 'You can only update items for your own school.' },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = updateItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid update fields.' },
      { status: 400 }
    );
  }

  try {
    const updates = { ...parsed.data };
    if (updates.photoUrl) {
      updates.photoUrl = await resolvePhotoUrl(updates.photoUrl);
    }
    if (updates.foundDate && !Number.isNaN(new Date(updates.foundDate).getTime())) {
      updates.foundDate = new Date(updates.foundDate).toISOString();
    }
    const item = await db.updateItem(id, updates);
    return NextResponse.json({ item });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to update item.';
    console.error('PATCH /api/items/[id] error:', err);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { admin, response } = await requireAdmin(request);
  if (response) return response;

  const { id } = await context.params;
  const db = getDb();
  const existing = await db.getItemById(id);
  if (!existing) {
    return NextResponse.json({ error: 'Item not found.' }, { status: 404 });
  }
  if (existing.schoolId !== admin.schoolId) {
    return NextResponse.json(
      { error: 'You can only delete items for your own school.' },
      { status: 403 }
    );
  }

  try {
    await db.deleteItem(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/items/[id] error:', err);
    return NextResponse.json({ error: 'Unable to delete item.' }, { status: 500 });
  }
}
