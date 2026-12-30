import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import type { AdminUser, PublicAdminUser } from '@/types/domain';
import { getDb } from '@/lib/adapters';

export const SESSION_COOKIE_NAME = 'lf_session';
const DEFAULT_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days
const REMEMBER_ME_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days
const SCRYPT_KEY_LEN = 64;

interface SessionPayload {
  sub: string;
  schoolId: string;
  email: string;
  exp: number;
}

function getSessionSecret(): string {
  return process.env.SESSION_SECRET || 'dev-local-session-secret-change-in-production';
}

export function hashPasswordWithSalt(password: string, saltHex: string): string {
  const derived = scryptSync(password, saltHex, SCRYPT_KEY_LEN);
  return `scrypt:${saltHex}:${derived.toString('hex')}`;
}

export function hashPassword(password: string): string {
  const saltHex = randomBytes(16).toString('hex');
  return hashPasswordWithSalt(password, saltHex);
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }
  const [, saltHex, hashHex] = parts;
  if (!saltHex || !hashHex) {
    return false;
  }
  try {
    const expected = Buffer.from(hashHex, 'hex');
    const actual = scryptSync(password, saltHex, expected.length);
    if (expected.length !== actual.length) {
      return false;
    }
    return timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

function signPayload(payloadB64: string): string {
  return createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest('base64url');
}

export function createSessionToken(
  admin: Pick<AdminUser, 'id' | 'schoolId' | 'email'>,
  rememberMe = false
): { token: string; maxAge: number } {
  const maxAge = rememberMe ? REMEMBER_ME_MAX_AGE_SECONDS : DEFAULT_MAX_AGE_SECONDS;
  const payload: SessionPayload = {
    sub: admin.id,
    schoolId: admin.schoolId,
    email: admin.email,
    exp: Math.floor(Date.now() / 1000) + maxAge,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = signPayload(payloadB64);
  return { token: `${payloadB64}.${signature}`, maxAge };
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const payloadB64 = token.slice(0, dotIdx);
  const signature = token.slice(dotIdx + 1);
  if (!payloadB64 || !signature) return null;

  const expectedSig = signPayload(payloadB64);
  const sigBuf = Buffer.from(signature, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as SessionPayload;
    if (!payload.sub || !payload.schoolId || !payload.exp) return null;
    if (payload.exp <= Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function toPublicAdmin(admin: AdminUser, schoolName?: string): PublicAdminUser {
  return {
    id: admin.id,
    schoolId: admin.schoolId,
    email: admin.email,
    name: admin.name,
    role: admin.role,
    ...(schoolName ? { schoolName } : {}),
  };
}

function shouldUseSecureCookie(request?: Request): boolean {
  if (process.env.FORCE_SECURE_COOKIE === 'true') {
    return true;
  }
  if (!request) {
    return false;
  }
  const forwardedProto = request.headers.get('x-forwarded-proto');
  if (forwardedProto) {
    return forwardedProto.split(',')[0].trim() === 'https';
  }
  try {
    return new URL(request.url).protocol === 'https:';
  } catch {
    return false;
  }
}

export function setSessionCookie(
  response: NextResponse,
  admin: Pick<AdminUser, 'id' | 'schoolId' | 'email'>,
  request: Request,
  rememberMe = false
): void {
  const { token, maxAge } = createSessionToken(admin, rememberMe);
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge,
    secure: shouldUseSecureCookie(request),
  });
}

export function clearSessionCookie(response: NextResponse, request: Request): void {
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
    secure: shouldUseSecureCookie(request),
  });
}

function extractCookieFromHeader(cookieHeader: string | null, name: string): string | undefined {
  if (!cookieHeader) return undefined;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(eqIdx + 1).trim());
    }
  }
  return undefined;
}

export async function getCurrentAdmin(request?: Request): Promise<PublicAdminUser | null> {
  let token: string | undefined;
  if (request) {
    token = extractCookieFromHeader(request.headers.get('cookie'), SESSION_COOKIE_NAME);
  } else {
    const store = await cookies();
    token = store.get(SESSION_COOKIE_NAME)?.value;
  }

  const payload = verifySessionToken(token);
  if (!payload) return null;

  const db = getDb();
  const admin = await db.findAdminById(payload.sub);
  if (!admin) return null;

  const school = await db.getSchoolById(admin.schoolId);
  return toPublicAdmin(admin, school?.name);
}

export async function requireAdmin(
  request?: Request
): Promise<
  | { admin: PublicAdminUser; response: null }
  | { admin: null; response: NextResponse }
> {
  const admin = await getCurrentAdmin(request);
  if (!admin) {
    return {
      admin: null,
      response: NextResponse.json(
        { error: 'Authentication required. Please sign in as school staff.' },
        { status: 401 }
      ),
    };
  }
  return { admin, response: null };
}
