import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const tempDir = mkdtempSync(path.join(tmpdir(), 'school-lf-test-'));
process.env.DATA_STORE_PATH = path.join(tempDir, 'store.json');
process.env.SKIP_AI_DELAY = '1';
process.env.SESSION_SECRET = 'test-session-secret-only';

import { LocalJsonDatabaseAdapter } from '@/lib/adapters/local-db';
import { MockAIServiceAdapter } from '@/lib/adapters/mock-ai';
import { sanitizeItemForPublic } from '@/lib/sanitize';
import {
  createSessionToken,
  hashPassword,
  verifyPassword,
  verifySessionToken,
} from '@/lib/auth';
import { POST as postClaim } from '@/app/api/claims/route';
import { GET as getItems } from '@/app/api/items/route';

describe('School Lost and Found backend', () => {
  const db = new LocalJsonDatabaseAdapter();
  const ai = new MockAIServiceAdapter();

  before(async () => {
    // Trigger initial seed
    await db.listSchools();
  });

  after(() => {
    rmSync(tempDir, { recursive: true, force: true });
  });

  it('seeds 5 Dublin schools, realistic items, 5 admins, and 2 Fallon claims', async () => {
    const schools = await db.listSchools();
    assert.equal(schools.length, 5);
    const fallon = schools.find((s) => s.id === 'fallon-middle');
    assert.ok(fallon);
    assert.equal(fallon.isPilot, true);
    assert.equal(fallon.autoArchiveDays, 30);

    const allItems = await db.listItems();
    assert.ok(allItems.length >= 18);

    const fallonItems = await db.listItems({ schoolId: 'fallon-middle' });
    assert.equal(fallonItems.length, 8);

    const fallonAdmin = await db.findAdminByEmail('office@fallon.dublinusd.demo');
    assert.ok(fallonAdmin);
    assert.equal(verifyPassword('fallon2026', fallonAdmin.passwordHash), true);
    assert.equal(verifyPassword('wrong-password', fallonAdmin.passwordHash), false);

    const fallonClaims = await db.listClaims('fallon-middle');
    assert.equal(fallonClaims.length, 2);
    assert.ok(fallonClaims.every((c) => c.status === 'pending'));
  });

  it('smartSearch ranks Joe blue Hydro Flask first for natural-language query', async () => {
    const fallonItems = await db.listItems({ schoolId: 'fallon-middle', status: 'active' });
    const results = ai.smartSearch(fallonItems, 'water bottle with the name Joe', {
      includePrivateFields: false,
    });
    assert.ok(results.length >= 1);
    assert.equal(results[0].id, 'item-fallon-hydroflask');
  });

  it('smartSearch supports fuzzy & prefix matching ("hydrflask Jo")', async () => {
    const fallonItems = await db.listItems({ schoolId: 'fallon-middle', status: 'active' });
    const results = ai.smartSearch(fallonItems, 'hydrflask Jo', {
      includePrivateFields: false,
    });
    assert.ok(results.length >= 1);
    assert.equal(results[0].id, 'item-fallon-hydroflask');
  });

  it('enforces high-value privacy in sanitizer and smartSearch', async () => {
    const calculator = await db.getItemById('item-fallon-calculator');
    assert.ok(calculator);
    assert.equal(calculator.highValue, true);

    const sanitized = sanitizeItemForPublic(calculator);
    assert.equal(sanitized.photoBlurred, true);
    assert.equal(sanitized.distinctiveMarks, undefined);
    assert.ok(!sanitized.description.toLowerCase().includes('smiley'));
    assert.ok(!sanitized.description.toLowerCase().includes('m.k.'));

    const allFallon = await db.listItems({ schoolId: 'fallon-middle' });

    // Public search must NOT surface the TI-84 calculator by hidden distinctive marks
    const smileyPublic = ai.smartSearch(allFallon, 'smiley', {
      includePrivateFields: false,
    });
    assert.ok(!smileyPublic.some((item) => item.id === 'item-fallon-calculator'));

    const initialsPublic = ai.smartSearch(allFallon, 'M.K.', {
      includePrivateFields: false,
    });
    assert.ok(!initialsPublic.some((item) => item.id === 'item-fallon-calculator'));

    // Staff search WITH private fields DOES find it
    const smileyAdmin = ai.smartSearch(allFallon, 'smiley', {
      includePrivateFields: true,
    });
    assert.ok(smileyAdmin.some((item) => item.id === 'item-fallon-calculator'));

    // Verify GET /api/items strips distinctiveMarks for unauthenticated callers
    const req = new Request('http://localhost:3000/api/items?schoolId=fallon-middle&query=smiley');
    const res = await getItems(req);
    assert.equal(res.status, 200);
    const data = (await res.json()) as { items: Array<{ id: string }> };
    assert.ok(!data.items.some((item) => item.id === 'item-fallon-calculator'));
  });

  it('analyzes presets and flags privacy warnings for ID cards', async () => {
    const bottle = await ai.analyzeItemPhoto({ presetKey: 'hydroflask-joe' });
    assert.equal(bottle.category, 'water_bottles');
    assert.equal(bottle.provider, 'mock');
    assert.equal(bottle.privacyWarning, undefined);

    const idCard = await ai.analyzeItemPhoto({ presetKey: 'id-card-warning' });
    assert.ok(idCard.privacyWarning && idCard.privacyWarning.length > 10);

    const uploadedId = await ai.analyzeItemPhoto({ filename: 'student_id_card_front.jpg' });
    assert.ok(uploadedId.privacyWarning && uploadedId.privacyWarning.length > 10);
  });

  it('validates high-value proofOfOwnership and pickup-only claims via API route', async () => {
    // High-value item without proof -> 400
    const badReq = new Request('http://localhost:3000/api/claims', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itemId: 'item-fallon-calculator',
        firstName: 'Alex',
        lastInitial: 'K',
        contactType: 'student_id',
        contactValue: '209911',
      }),
    });
    const badRes = await postClaim(badReq);
    assert.equal(badRes.status, 400);

    // Pickup-only item -> 400
    const infoOnlyReq = new Request('http://localhost:3000/api/claims', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itemId: 'item-fallon-hoodie',
        firstName: 'Sam',
        lastInitial: 'L',
        contactType: 'parent_email',
        contactValue: 'parent@example.com',
      }),
    });
    const infoOnlyRes = await postClaim(infoOnlyReq);
    assert.equal(infoOnlyRes.status, 400);

    // High-value item WITH valid proof -> 201 + confirmation code
    const goodReq = new Request('http://localhost:3000/api/claims', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itemId: 'item-fallon-calculator',
        firstName: 'Maya',
        lastInitial: 'K',
        contactType: 'parent_email',
        contactValue: 'parent.k@example.com',
        proofOfOwnership: 'Yellow smiley sticker on the back and initials M.K. inside the lid',
      }),
    });
    const goodRes = await postClaim(goodReq);
    assert.equal(goodRes.status, 201);
    const body = (await goodRes.json()) as {
      claim: { id: string; confirmationCode: string; status: string };
    };
    assert.ok(body.claim.confirmationCode.length >= 6);
    assert.equal(body.claim.status, 'pending');
  });

  it('redacts claim PII and marks item returned when claim is completed', async () => {
    const created = await db.createClaim({
      itemId: 'item-fallon-keys',
      schoolId: 'fallon-middle',
      firstName: 'Taylor',
      lastInitial: 'B',
      contactType: 'parent_email',
      contactValue: 'taylor.parent@example.com',
      note: 'Calling after lunch',
      proofOfOwnership: 'Red bike tag #42 and 2 brass keys',
    });

    const completed = await db.updateClaimStatus(created.id, 'completed');
    assert.ok(completed);
    assert.equal(completed.status, 'completed');
    assert.equal(completed.piiRedacted, true);
    assert.equal(completed.firstName, '[Removed]');
    assert.equal(completed.lastInitial, '');
    assert.equal(completed.contactValue, '[Removed after pickup]');
    assert.equal(completed.note, undefined);
    assert.equal(completed.proofOfOwnership, undefined);

    const linkedItem = await db.getItemById('item-fallon-keys');
    assert.ok(linkedItem);
    assert.equal(linkedItem.status, 'returned');
  });

  it('bulk-archives Fallon 34-day-old lunchbox without touching newer active items', async () => {
    const result = await db.bulkArchiveExpiredWithIds('fallon-middle');
    assert.equal(result.archivedCount, 1);
    assert.deepEqual(result.archivedIds, ['item-fallon-lunchbox']);

    const lunchbox = await db.getItemById('item-fallon-lunchbox');
    assert.equal(lunchbox?.status, 'archived');

    const bottle = await db.getItemById('item-fallon-hydroflask');
    assert.equal(bottle?.status, 'active');
  });

  it('hashes passwords securely and signs/verifies session tokens', () => {
    const hash = hashPassword('StrongPass!23');
    assert.equal(verifyPassword('StrongPass!23', hash), true);
    assert.equal(verifyPassword('wrong', hash), false);

    const { token } = createSessionToken({
      id: 'admin-fallon',
      schoolId: 'fallon-middle',
      email: 'office@fallon.dublinusd.demo',
    });
    const verified = verifySessionToken(token);
    assert.ok(verified);
    assert.equal(verified.sub, 'admin-fallon');
    assert.equal(verified.schoolId, 'fallon-middle');

    // Tampered token must fail verification
    const tampered = `${token.slice(0, -1)}${token.endsWith('a') ? 'b' : 'a'}`;
    assert.equal(verifySessionToken(tampered), null);
  });
});
