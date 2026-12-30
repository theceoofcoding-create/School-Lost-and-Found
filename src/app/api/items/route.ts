import { NextResponse } from 'next/server';
import { getAi, getDb } from '@/lib/adapters';
import { getCurrentAdmin, requireAdmin } from '@/lib/auth';
import { sanitizeItemForPublic } from '@/lib/sanitize';
import {
  createItemSchema,
  itemCategorySchema,
  itemModeSchema,
  itemStatusSchema,
  resolvePhotoUrl,
  saveUploadedFile,
} from '@/lib/validation';
import type { ItemCategory, ItemMode, ItemStatus } from '@/types/domain';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const schoolId = url.searchParams.get('schoolId')?.trim() || undefined;
    const rawCategory = url.searchParams.get('category')?.trim() || undefined;
    const rawStatus = url.searchParams.get('status')?.trim() || 'active';
    const rawMode = url.searchParams.get('mode')?.trim() || undefined;
    const query = url.searchParams.get('query')?.trim() || undefined;

    let category: ItemCategory | undefined;
    if (rawCategory && rawCategory !== 'all') {
      const parsedCat = itemCategorySchema.safeParse(rawCategory);
      if (parsedCat.success) {
        category = parsedCat.data;
      }
    }

    let mode: ItemMode | undefined;
    if (rawMode && rawMode !== 'all') {
      const parsedMode = itemModeSchema.safeParse(rawMode);
      if (parsedMode.success) {
        mode = parsedMode.data;
      }
    }

    const admin = await getCurrentAdmin(request);
    const isAdminForScope = Boolean(admin && (!schoolId || admin.schoolId === schoolId));

    let statusFilter: ItemStatus | undefined;
    if (rawStatus === 'all') {
      statusFilter = isAdminForScope ? undefined : 'active';
    } else {
      const parsedStatus = itemStatusSchema.safeParse(rawStatus);
      if (parsedStatus.success) {
        if (parsedStatus.data !== 'active' && !isAdminForScope) {
          return NextResponse.json(
            { error: 'Staff sign-in required to view returned or archived items.' },
            { status: 403 }
          );
        }
        statusFilter = parsedStatus.data;
      } else {
        statusFilter = 'active';
      }
    }

    const db = getDb();
    let items = await db.listItems({
      schoolId: isAdminForScope && !schoolId ? admin?.schoolId : schoolId,
      category,
      status: statusFilter,
      mode,
    });

    if (query) {
      const ai = getAi();
      items = ai.smartSearch(items, query, {
        includePrivateFields: isAdminForScope,
      });
    }

    if (isAdminForScope) {
      return NextResponse.json({
        items,
        total: items.length,
      });
    }

    const publicItems = items.map(sanitizeItemForPublic);
    return NextResponse.json({
      items: publicItems,
      total: publicItems.length,
    });
  } catch (err) {
    console.error('GET /api/items error:', err);
    return NextResponse.json({ error: 'Unable to load lost items.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const { admin, response } = await requireAdmin(request);
  if (response) return response;

  try {
    const contentType = request.headers.get('content-type') || '';
    let payload: Record<string, unknown>;

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const fileEntry = formData.get('photo') ?? formData.get('file');
      let photoUrl = String(formData.get('photoUrl') ?? '').trim();

      if (fileEntry instanceof File && fileEntry.size > 0) {
        photoUrl = await saveUploadedFile(fileEntry);
      } else if (photoUrl) {
        photoUrl = await resolvePhotoUrl(photoUrl);
      }

      const rawTags = String(formData.get('tags') ?? '');
      let tags: string[] = [];
      if (rawTags.trim().startsWith('[')) {
        try {
          const parsedTags = JSON.parse(rawTags);
          if (Array.isArray(parsedTags)) {
            tags = parsedTags.map((t) => String(t).trim()).filter(Boolean);
          }
        } catch {
          tags = [];
        }
      } else if (rawTags.trim()) {
        tags = rawTags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);
      }

      payload = {
        title: String(formData.get('title') ?? ''),
        description: String(formData.get('description') ?? ''),
        distinctiveMarks: String(formData.get('distinctiveMarks') ?? ''),
        category: String(formData.get('category') ?? 'other'),
        tags,
        photoUrl,
        mode: String(formData.get('mode') ?? 'info_only'),
        highValue: String(formData.get('highValue') ?? 'false') === 'true',
        foundLocation: String(formData.get('foundLocation') ?? 'Main Office'),
        foundDate: String(formData.get('foundDate') ?? new Date().toISOString()),
        aiGenerated: String(formData.get('aiGenerated') ?? 'false') === 'true',
      };
    } else {
      const body = (await request.json()) as Record<string, unknown>;
      let photoUrl = typeof body.photoUrl === 'string' ? body.photoUrl : '';
      if (photoUrl) {
        photoUrl = await resolvePhotoUrl(photoUrl);
      }
      payload = {
        ...body,
        photoUrl,
      };
    }

    const parsed = createItemSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid item data.' },
        { status: 400 }
      );
    }

    const foundDateIso = Number.isNaN(new Date(parsed.data.foundDate).getTime())
      ? new Date().toISOString()
      : new Date(parsed.data.foundDate).toISOString();

    const db = getDb();
    const item = await db.createItem({
      schoolId: admin.schoolId,
      title: parsed.data.title,
      description: parsed.data.description,
      distinctiveMarks: parsed.data.distinctiveMarks,
      category: parsed.data.category,
      tags: parsed.data.tags,
      photoUrl: parsed.data.photoUrl,
      mode: parsed.data.mode,
      highValue: parsed.data.highValue,
      status: 'active',
      foundLocation: parsed.data.foundLocation,
      foundDate: foundDateIso,
      aiGenerated: parsed.data.aiGenerated,
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to create item.';
    console.error('POST /api/items error:', err);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
