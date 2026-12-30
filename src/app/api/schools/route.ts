import { NextResponse } from 'next/server';
import { getDb } from '@/lib/adapters';

export async function GET() {
  try {
    const db = getDb();
    const schools = await db.listSchools();
    return NextResponse.json({ schools });
  } catch (err) {
    console.error('GET /api/schools error:', err);
    return NextResponse.json({ error: 'Unable to load schools.' }, { status: 500 });
  }
}
