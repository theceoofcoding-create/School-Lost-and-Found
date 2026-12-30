import type { AIServiceAdapter, DatabaseAdapter } from '@/lib/adapters/interfaces';
import { LocalJsonDatabaseAdapter } from '@/lib/adapters/local-db';
import { MockAIServiceAdapter } from '@/lib/adapters/mock-ai';

let cachedDb: LocalJsonDatabaseAdapter | null = null;
let cachedAi: AIServiceAdapter | null = null;

export function getProviderInfo(): { database: string; ai: string } {
  return {
    database: (process.env.DATABASE_PROVIDER || 'local').toLowerCase(),
    ai: (process.env.AI_PROVIDER || 'mock').toLowerCase(),
  };
}

export function getDb(): LocalJsonDatabaseAdapter {
  const provider = (process.env.DATABASE_PROVIDER || 'local').toLowerCase();
  if (provider === 'local') {
    if (!cachedDb) {
      cachedDb = new LocalJsonDatabaseAdapter();
    }
    return cachedDb;
  }
  if (provider === 'supabase') {
    throw new Error(
      'Supabase database adapter is not yet configured. Set DATABASE_PROVIDER=local for the demo, or implement src/lib/adapters/supabase-db.ts with SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.'
    );
  }
  throw new Error(`Unsupported DATABASE_PROVIDER: "${provider}".`);
}

export function getDbAdapter(): DatabaseAdapter {
  return getDb();
}

export function getAi(): AIServiceAdapter {
  const provider = (process.env.AI_PROVIDER || 'mock').toLowerCase();
  if (provider === 'mock') {
    if (!cachedAi) {
      cachedAi = new MockAIServiceAdapter();
    }
    return cachedAi;
  }
  if (provider === 'gemini') {
    throw new Error(
      'Gemini AI adapter requires GEMINI_API_KEY and implementation in src/lib/adapters/gemini-ai.ts. Set AI_PROVIDER=mock for offline demo mode.'
    );
  }
  if (provider === 'openai') {
    throw new Error(
      'OpenAI AI adapter requires OPENAI_API_KEY and implementation in src/lib/adapters/openai-ai.ts. Set AI_PROVIDER=mock for offline demo mode.'
    );
  }
  throw new Error(`Unsupported AI_PROVIDER: "${provider}".`);
}
