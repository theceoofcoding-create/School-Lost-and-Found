import { NextResponse } from 'next/server';
import { getAi } from '@/lib/adapters';
import { requireAdmin } from '@/lib/auth';
import { aiAnalyzeSchema } from '@/lib/validation';

export async function POST(request: Request) {
  const { response } = await requireAdmin(request);
  if (response) return response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = aiAnalyzeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid analysis request.' },
      { status: 400 }
    );
  }

  try {
    const ai = getAi();
    const analysis = await ai.analyzeItemPhoto(parsed.data);
    return NextResponse.json({ analysis });
  } catch (err) {
    console.error('POST /api/ai/analyze error:', err);
    return NextResponse.json(
      { error: 'Unable to analyze photo right now.' },
      { status: 500 }
    );
  }
}
