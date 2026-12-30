import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import type {
  AdminUser,
  ClaimRequest,
  ClaimStatus,
  LostItem,
  School,
  SchoolAccessRequest,
} from '@/types/domain';
import type {
  CreateAccessRequestInput,
  CreateClaimInput,
  CreateItemInput,
  DatabaseAdapter,
  ItemFilterOptions,
  SchoolExportBundle,
  UpdateItemInput,
  UpdateSchoolInput,
} from '@/lib/adapters/interfaces';
import { createSeedData, type StoreSchema } from '../../../data/seed';
import { MockAIServiceAdapter } from '@/lib/adapters/mock-ai';

function getStorePath(): string {
  if (process.env.DATA_STORE_PATH && process.env.DATA_STORE_PATH.trim().length > 0) {
    return path.resolve(process.env.DATA_STORE_PATH);
  }
  return path.join(process.cwd(), 'data', 'store.json');
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${randomBytes(3).toString('hex')}`;
}

function generateConfirmationCode(schoolId: string): string {
  const letters = schoolId
    .split('-')
    .map((part) => part[0]?.toUpperCase() ?? 'S')
    .join('')
    .slice(0, 3)
    .padEnd(2, 'L');
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${letters}-${num}`;
}

const searchHelper = new MockAIServiceAdapter();

export class LocalJsonDatabaseAdapter implements DatabaseAdapter {
  private writeQueue: Promise<unknown> = Promise.resolve();

  private async ensureStore(): Promise<StoreSchema> {
    const storePath = getStorePath();
    if (!existsSync(storePath)) {
      const seed = createSeedData();
      await this.atomicWrite(storePath, seed);
      return seed;
    }
    try {
      const raw = await readFile(storePath, 'utf8');
      const parsed = JSON.parse(raw) as StoreSchema;
      if (!parsed.schools || !parsed.items || !parsed.claims || !parsed.admins) {
        const seed = createSeedData();
        await this.atomicWrite(storePath, seed);
        return seed;
      }
      if (!parsed.accessRequests) {
        parsed.accessRequests = [];
      }
      return parsed;
    } catch {
      const seed = createSeedData();
      await this.atomicWrite(storePath, seed);
      return seed;
    }
  }

  private async atomicWrite(storePath: string, data: StoreSchema): Promise<void> {
    const dir = path.dirname(storePath);
    await mkdir(dir, { recursive: true });
    const tmpPath = `${storePath}.${process.pid}.${randomBytes(4).toString('hex')}.tmp`;
    await writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    await rename(tmpPath, storePath);
  }

  private async mutate<T>(fn: (store: StoreSchema) => T | Promise<T>): Promise<T> {
    const run = async (): Promise<T> => {
      const store = await this.ensureStore();
      const result = await fn(store);
      await this.atomicWrite(getStorePath(), store);
      return result;
    };
    const next = this.writeQueue.then(run, run);
    this.writeQueue = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  }

  private enrichClaim(claim: ClaimRequest, store: StoreSchema): ClaimRequest {
    const item = store.items.find((i) => i.id === claim.itemId);
    return {
      ...claim,
      itemTitle: item?.title,
      itemPhotoUrl: item?.photoUrl,
      itemHighValue: item?.highValue,
    };
  }

  // Schools
  async listSchools(): Promise<School[]> {
    const store = await this.ensureStore();
    return [...store.schools];
  }

  async getSchoolById(schoolId: string): Promise<School | null> {
    const store = await this.ensureStore();
    return store.schools.find((s) => s.id === schoolId) ?? null;
  }

  async updateSchool(schoolId: string, input: UpdateSchoolInput): Promise<School | null> {
    return this.mutate((store) => {
      const idx = store.schools.findIndex((s) => s.id === schoolId);
      if (idx === -1) return null;
      const updated: School = {
        ...store.schools[idx],
        ...input,
        id: store.schools[idx].id,
      };
      store.schools[idx] = updated;
      return updated;
    });
  }

  async createSchoolAccessRequest(
    input: CreateAccessRequestInput
  ): Promise<SchoolAccessRequest> {
    return this.mutate((store) => {
      const record: SchoolAccessRequest = {
        id: generateId('req'),
        schoolName: input.schoolName,
        district: input.district,
        contactName: input.contactName,
        email: input.email.toLowerCase(),
        createdAt: new Date().toISOString(),
      };
      store.accessRequests.unshift(record);
      return record;
    });
  }

  // Items
  async listItems(filters?: ItemFilterOptions): Promise<LostItem[]> {
    const store = await this.ensureStore();
    let results = [...store.items];

    if (filters?.schoolId) {
      results = results.filter((item) => item.schoolId === filters.schoolId);
    }
    if (filters?.status) {
      results = results.filter((item) => item.status === filters.status);
    }
    if (filters?.category) {
      results = results.filter((item) => item.category === filters.category);
    }
    if (filters?.mode) {
      results = results.filter((item) => item.mode === filters.mode);
    }

    // Attach claim counts for admin dashboards
    const claimCounts = new Map<string, number>();
    for (const c of store.claims) {
      claimCounts.set(c.itemId, (claimCounts.get(c.itemId) ?? 0) + 1);
    }
    results = results.map((item) => ({
      ...item,
      claimCount: claimCounts.get(item.id) ?? 0,
    }));

    if (filters?.query && filters.query.trim().length > 0) {
      results = searchHelper.smartSearch(results, filters.query, {
        includePrivateFields: false,
      });
    } else {
      results.sort(
        (a, b) => new Date(b.foundDate).getTime() - new Date(a.foundDate).getTime()
      );
    }

    return results;
  }

  async getItemById(itemId: string): Promise<LostItem | null> {
    const store = await this.ensureStore();
    const item = store.items.find((i) => i.id === itemId);
    if (!item) return null;
    const claimCount = store.claims.filter((c) => c.itemId === item.id).length;
    return { ...item, claimCount };
  }

  async createItem(input: CreateItemInput): Promise<LostItem> {
    return this.mutate((store) => {
      const school = store.schools.find((s) => s.id === input.schoolId);
      const archiveDays = school?.autoArchiveDays ?? 30;
      const now = new Date().toISOString();
      const foundDate = input.foundDate || now;
      const expiresDate = new Date(foundDate);
      expiresDate.setDate(expiresDate.getDate() + archiveDays);

      const newItem: LostItem = {
        id: generateId('item'),
        schoolId: input.schoolId,
        title: input.title,
        description: input.description,
        distinctiveMarks: input.distinctiveMarks,
        category: input.category,
        tags: input.tags,
        photoUrl: input.photoUrl,
        mode: input.mode,
        highValue: input.highValue,
        status: input.status ?? 'active',
        foundLocation: input.foundLocation,
        foundDate,
        createdAt: now,
        updatedAt: now,
        expiresAt: input.expiresAt ?? expiresDate.toISOString(),
        aiGenerated: Boolean(input.aiGenerated),
        claimCount: 0,
      };
      store.items.unshift(newItem);
      return newItem;
    });
  }

  async updateItem(itemId: string, input: UpdateItemInput): Promise<LostItem | null> {
    return this.mutate((store) => {
      const idx = store.items.findIndex((i) => i.id === itemId);
      if (idx === -1) return null;
      const updated: LostItem = {
        ...store.items[idx],
        ...input,
        id: store.items[idx].id,
        schoolId: store.items[idx].schoolId,
        updatedAt: new Date().toISOString(),
      };
      store.items[idx] = updated;
      return updated;
    });
  }

  async deleteItem(itemId: string): Promise<boolean> {
    return this.mutate((store) => {
      const initialLen = store.items.length;
      store.items = store.items.filter((i) => i.id !== itemId);
      if (store.items.length === initialLen) {
        return false;
      }
      store.claims = store.claims.filter((c) => c.itemId !== itemId);
      return true;
    });
  }

  async bulkArchiveExpiredWithIds(
    schoolId: string
  ): Promise<{ archivedCount: number; archivedIds: string[] }> {
    return this.mutate((store) => {
      const school = store.schools.find((s) => s.id === schoolId);
      const maxAgeDays = school?.autoArchiveDays ?? 30;
      const cutoffMs = Date.now() - maxAgeDays * 24 * 60 * 60 * 1000;
      const archivedIds: string[] = [];
      const now = new Date().toISOString();

      for (const item of store.items) {
        if (item.schoolId !== schoolId || item.status !== 'active') continue;
        const foundMs = new Date(item.foundDate).getTime();
        if (Number.isFinite(foundMs) && foundMs <= cutoffMs) {
          item.status = 'archived';
          item.updatedAt = now;
          archivedIds.push(item.id);
        }
      }

      return { archivedCount: archivedIds.length, archivedIds };
    });
  }

  async bulkArchiveExpired(schoolId: string): Promise<number> {
    const result = await this.bulkArchiveExpiredWithIds(schoolId);
    return result.archivedCount;
  }

  // Claims
  async listClaims(schoolId?: string, itemId?: string): Promise<ClaimRequest[]> {
    const store = await this.ensureStore();
    let claims = [...store.claims];
    if (schoolId) {
      claims = claims.filter((c) => c.schoolId === schoolId);
    }
    if (itemId) {
      claims = claims.filter((c) => c.itemId === itemId);
    }
    claims.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return claims.map((c) => this.enrichClaim(c, store));
  }

  async getClaimById(claimId: string): Promise<ClaimRequest | null> {
    const store = await this.ensureStore();
    const claim = store.claims.find((c) => c.id === claimId);
    if (!claim) return null;
    return this.enrichClaim(claim, store);
  }

  async createClaim(input: CreateClaimInput): Promise<ClaimRequest> {
    return this.mutate((store) => {
      const now = new Date().toISOString();
      const claim: ClaimRequest = {
        id: generateId('claim'),
        itemId: input.itemId,
        schoolId: input.schoolId,
        firstName: input.firstName,
        lastInitial: input.lastInitial,
        contactType: input.contactType,
        contactValue: input.contactValue,
        ...(input.note ? { note: input.note } : {}),
        ...(input.proofOfOwnership ? { proofOfOwnership: input.proofOfOwnership } : {}),
        status: 'pending',
        piiRedacted: false,
        confirmationCode: generateConfirmationCode(input.schoolId),
        createdAt: now,
        updatedAt: now,
      };
      store.claims.unshift(claim);
      return this.enrichClaim(claim, store);
    });
  }

  async updateClaimStatus(
    claimId: string,
    status: ClaimStatus
  ): Promise<ClaimRequest | null> {
    return this.mutate((store) => {
      const idx = store.claims.findIndex((c) => c.id === claimId);
      if (idx === -1) return null;
      const now = new Date().toISOString();
      const claim = store.claims[idx];
      claim.status = status;
      claim.updatedAt = now;

      // COPPA-aware PII auto-redaction and automatic item return on pickup confirmation
      if (status === 'completed') {
        claim.firstName = '[Removed]';
        claim.lastInitial = '';
        claim.contactValue = '[Removed after pickup]';
        delete claim.note;
        delete claim.proofOfOwnership;
        claim.piiRedacted = true;

        const item = store.items.find((i) => i.id === claim.itemId);
        if (item) {
          item.status = 'returned';
          item.updatedAt = now;
        }
      }

      return this.enrichClaim(claim, store);
    });
  }

  // Admin accounts
  async findAdminByEmail(email: string): Promise<AdminUser | null> {
    const store = await this.ensureStore();
    const target = email.trim().toLowerCase();
    return store.admins.find((a) => a.email.toLowerCase() === target) ?? null;
  }

  async findAdminById(adminId: string): Promise<AdminUser | null> {
    const store = await this.ensureStore();
    return store.admins.find((a) => a.id === adminId) ?? null;
  }

  async createAdmin(admin: Omit<AdminUser, 'id'> & { id?: string }): Promise<AdminUser> {
    return this.mutate((store) => {
      const created: AdminUser = {
        ...admin,
        id: admin.id ?? generateId('admin'),
        email: admin.email.trim().toLowerCase(),
      };
      store.admins.push(created);
      return created;
    });
  }

  async listAdminsBySchool(schoolId: string): Promise<AdminUser[]> {
    const store = await this.ensureStore();
    return store.admins.filter((a) => a.schoolId === schoolId);
  }

  async createSchool(school: School): Promise<School> {
    return this.mutate((store) => {
      store.schools.push(school);
      return school;
    });
  }

  // Export
  async exportSchoolData(schoolId: string): Promise<SchoolExportBundle | null> {
    const store = await this.ensureStore();
    const school = store.schools.find((s) => s.id === schoolId);
    if (!school) return null;
    const items = store.items.filter((i) => i.schoolId === schoolId);
    const claims = store.claims
      .filter((c) => c.schoolId === schoolId)
      .map((c) => this.enrichClaim(c, store));

    return {
      exportedAt: new Date().toISOString(),
      school,
      items,
      claims,
    };
  }
}
