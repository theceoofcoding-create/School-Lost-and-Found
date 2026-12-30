import type { LostItem, PublicLostItem } from '@/types/domain';

export const HIGH_VALUE_PUBLIC_DESCRIPTION =
  'High-value item held securely in the office. Specific details are hidden so only the owner can verify pickup.';

/**
 * Strips sensitive/identifying details from high-value items before returning them
 * to public student-facing endpoints.
 */
export function sanitizeItemForPublic(item: LostItem): PublicLostItem {
  if (item.highValue) {
    return {
      id: item.id,
      schoolId: item.schoolId,
      title: item.title,
      description: HIGH_VALUE_PUBLIC_DESCRIPTION,
      // distinctiveMarks intentionally omitted for high-value verification
      category: item.category,
      tags: item.tags,
      photoUrl: item.photoUrl,
      photoBlurred: true,
      mode: item.mode,
      highValue: true,
      status: item.status,
      foundLocation: item.foundLocation,
      foundDate: item.foundDate,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      expiresAt: item.expiresAt,
      aiGenerated: item.aiGenerated,
    };
  }

  return {
    id: item.id,
    schoolId: item.schoolId,
    title: item.title,
    description: item.description,
    distinctiveMarks: item.distinctiveMarks,
    category: item.category,
    tags: item.tags,
    photoUrl: item.photoUrl,
    photoBlurred: false,
    mode: item.mode,
    highValue: false,
    status: item.status,
    foundLocation: item.foundLocation,
    foundDate: item.foundDate,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    expiresAt: item.expiresAt,
    aiGenerated: item.aiGenerated,
  };
}
