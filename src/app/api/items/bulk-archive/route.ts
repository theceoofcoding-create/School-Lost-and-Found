import { NextResponse } from 'next/server';
import { getDb } from '@/lib/adapters';
import { requireAdmin } from '@/lib/auth';

export async function POST(request: Request) {
  const { admin, response } = await requireAdmin(request);
  if (response) return response;

  try {
    const db = getDb();
    const { archivedCount, archivedIds } = await db.bulkArchiveExpiredWithIds(
      admin.schoolId
    );
    return NextResponse.json({
      archivedCount,
      archivedIds,
    });
  } catch (err) {
    console.error('POST /api/items/bulk-archive error:', err);
    return NextResponse.json(
      { error: 'Unable to archive expired items.' },
      { status: 500 }
    );
  }
}
