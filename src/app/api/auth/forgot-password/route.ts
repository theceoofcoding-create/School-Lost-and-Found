import { NextResponse } from 'next/server';
import { forgotPasswordSchema } from '@/lib/validation';

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Please enter a valid email address.' },
      { status: 400 }
    );
  }

  // Simulated reset flow for local demo — avoids leaking whether an account exists
  return NextResponse.json({
    ok: true,
    message:
      'If an office account matches that email, a password reset link would be sent shortly. (Email delivery is simulated in demo mode — use the 1-click Demo Office Login to sign in.)',
  });
}
