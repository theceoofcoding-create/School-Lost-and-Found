import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import type { ItemCategory, ItemMode, ItemStatus, ClaimStatus, ClaimContactType } from '@/types/domain';

export const itemCategorySchema = z.enum([
  'water_bottles',
  'clothing',
  'electronics',
  'keys_id',
  'bags_lunch',
  'accessories',
  'other',
] satisfies readonly ItemCategory[]);

export const itemModeSchema = z.enum(['info_only', 'claimable'] satisfies readonly ItemMode[]);

export const itemStatusSchema = z.enum(['active', 'returned', 'archived'] satisfies readonly ItemStatus[]);

export const claimStatusSchema = z.enum([
  'pending',
  'approved',
  'completed',
  'declined',
] satisfies readonly ClaimStatus[]);

export const claimContactTypeSchema = z.enum([
  'student_id',
  'parent_email',
] satisfies readonly ClaimContactType[]);

export const createItemSchema = z.object({
  title: z.string().trim().min(2, 'Title is required').max(120),
  description: z.string().trim().max(1000).default(''),
  distinctiveMarks: z.string().trim().max(600).default(''),
  category: itemCategorySchema.default('other'),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  photoUrl: z.string().trim().min(1, 'Photo is required'),
  mode: itemModeSchema.default('info_only'),
  highValue: z.boolean().default(false),
  foundLocation: z.string().trim().min(1, 'Found location is required').max(120),
  foundDate: z.string().trim().min(1, 'Found date is required'),
  aiGenerated: z.boolean().optional().default(false),
});

export const updateItemSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(1000).optional(),
  distinctiveMarks: z.string().trim().max(600).optional(),
  category: itemCategorySchema.optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  photoUrl: z.string().trim().min(1).optional(),
  mode: itemModeSchema.optional(),
  highValue: z.boolean().optional(),
  status: itemStatusSchema.optional(),
  foundLocation: z.string().trim().min(1).max(120).optional(),
  foundDate: z.string().trim().min(1).optional(),
  aiGenerated: z.boolean().optional(),
});

export const createClaimSchema = z.object({
  itemId: z.string().trim().min(1, 'Item ID is required'),
  firstName: z.string().trim().min(1, 'First name is required').max(60),
  lastInitial: z
    .string()
    .trim()
    .min(1, 'Last initial is required')
    .max(2)
    .transform((v) => v.charAt(0).toUpperCase()),
  contactType: claimContactTypeSchema,
  contactValue: z.string().trim().min(3, 'Contact info is required').max(120),
  note: z.string().trim().max(500).optional(),
  proofOfOwnership: z.string().trim().max(600).optional(),
});

export const updateClaimStatusSchema = z.object({
  status: z.enum(['approved', 'declined', 'completed']),
});

export const updateSchoolSchema = z.object({
  officeLocation: z.string().trim().min(2).max(160).optional(),
  officeHours: z.string().trim().min(2).max(160).optional(),
  autoArchiveDays: z.number().int().min(7).max(365).optional(),
  defaultPickupMode: itemModeSchema.optional(),
  contactEmail: z.email('Please enter a valid email address').optional(),
});

export const schoolRequestSchema = z.object({
  schoolName: z.string().trim().min(2, 'School name is required').max(120),
  district: z.string().trim().min(2, 'District is required').max(120),
  contactName: z.string().trim().min(2, 'Contact name is required').max(100),
  email: z.email('Please enter a valid email address'),
});

export const loginSchema = z.object({
  email: z.email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional().default(false),
});

export const demoLoginSchema = z.object({
  schoolId: z.string().trim().min(1).optional().default('fallon-middle'),
});

export const signupSchema = z.object({
  schoolName: z.string().trim().min(2, 'School name is required').max(120),
  district: z.string().trim().min(2, 'District is required').max(120),
  contactName: z.string().trim().min(2, 'Your name is required').max(100),
  email: z.email('Please enter a valid school email'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export const forgotPasswordSchema = z.object({
  email: z.email('Please enter a valid email address'),
});

export const aiAnalyzeSchema = z.object({
  filename: z.string().max(260).optional(),
  mimeType: z.string().max(100).optional(),
  hintText: z.string().max(500).optional(),
  presetKey: z.string().max(100).optional(),
  imageDataUrl: z.string().max(8_000_000).optional(),
});

const ALLOWED_IMAGE_MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Validates a safe image photoUrl: either a local path (`/items/...` or `/uploads/...`),
 * an `https://` URL, or a base64 `data:image/...` URL (which is written safely to `public/uploads/`).
 */
export async function resolvePhotoUrl(rawUrl: string): Promise<string> {
  const trimmed = rawUrl.trim();

  if (trimmed.startsWith('/items/') || trimmed.startsWith('/uploads/')) {
    return trimmed;
  }

  if (trimmed.startsWith('data:image/')) {
    const match = /^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/.exec(trimmed);
    if (!match) {
      throw new Error('Invalid image data format.');
    }
    const mimeType = match[1].toLowerCase();
    const ext = ALLOWED_IMAGE_MIME_TO_EXT[mimeType];
    if (!ext) {
      throw new Error('Only JPEG, PNG, WebP, and GIF images are supported.');
    }
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
      throw new Error('Image must be smaller than 5 MB.');
    }
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    await mkdir(uploadsDir, { recursive: true });
    const filename = `item-${Date.now()}-${randomBytes(4).toString('hex')}.${ext}`;
    await writeFile(path.join(uploadsDir, filename), buffer);
    return `/uploads/${filename}`;
  }

  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }

  throw new Error('Unsupported photo URL format.');
}

/**
 * Saves a multipart File upload safely to `public/uploads/`.
 */
export async function saveUploadedFile(file: File): Promise<string> {
  const mimeType = file.type.toLowerCase();
  const ext = ALLOWED_IMAGE_MIME_TO_EXT[mimeType];
  if (!ext) {
    throw new Error('Only JPEG, PNG, WebP, and GIF images are supported.');
  }
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
    throw new Error('Image must be smaller than 5 MB.');
  }
  const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
  await mkdir(uploadsDir, { recursive: true });
  const filename = `item-${Date.now()}-${randomBytes(4).toString('hex')}.${ext}`;
  await writeFile(path.join(uploadsDir, filename), buffer);
  return `/uploads/${filename}`;
}
