import { NextResponse } from 'next/server';
import { getDb } from '@/lib/adapters';
import { requireAdmin } from '@/lib/auth';

function csvCell(value: unknown): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(request: Request) {
  const { admin, response } = await requireAdmin(request);
  if (response) return response;

  try {
    const url = new URL(request.url);
    const format = (url.searchParams.get('format') || 'json').toLowerCase();

    const db = getDb();
    const bundle = await db.exportSchoolData(admin.schoolId);
    if (!bundle) {
      return NextResponse.json({ error: 'School not found.' }, { status: 404 });
    }

    const safeSlug = bundle.school.id.replace(/[^a-z0-9-]/gi, '');
    const dateStamp = new Date().toISOString().slice(0, 10);

    if (format === 'csv') {
      const headers = [
        'id',
        'title',
        'category',
        'status',
        'mode',
        'highValue',
        'foundLocation',
        'foundDate',
        'expiresAt',
        'description',
        'distinctiveMarks',
        'tags',
        'claimCount',
      ];
      const rows = bundle.items.map((item) => {
        const claimCount = bundle.claims.filter((c) => c.itemId === item.id).length;
        return [
          item.id,
          item.title,
          item.category,
          item.status,
          item.mode,
          item.highValue ? 'true' : 'false',
          item.foundLocation,
          item.foundDate,
          item.expiresAt,
          item.description,
          item.distinctiveMarks,
          item.tags.join('; '),
          claimCount,
        ]
          .map(csvCell)
          .join(',');
      });
      const csv = [headers.join(','), ...rows].join('\n');

      return new NextResponse(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${safeSlug}-lost-and-found-${dateStamp}.csv"`,
        },
      });
    }

    return new NextResponse(JSON.stringify(bundle, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="${safeSlug}-lost-and-found-${dateStamp}.json"`,
      },
    });
  } catch (err) {
    console.error('GET /api/admin/export error:', err);
    return NextResponse.json({ error: 'Unable to export school data.' }, { status: 500 });
  }
}
