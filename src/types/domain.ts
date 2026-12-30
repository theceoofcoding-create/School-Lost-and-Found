export type ItemCategory =
  | 'water_bottles'
  | 'clothing'
  | 'electronics'
  | 'keys_id'
  | 'bags_lunch'
  | 'accessories'
  | 'other';

export const ITEM_CATEGORY_LABELS: Record<ItemCategory, string> = {
  water_bottles: 'Water Bottles',
  clothing: 'Clothing',
  electronics: 'Electronics',
  keys_id: 'Keys & ID',
  bags_lunch: 'Bags & Lunch',
  accessories: 'Accessories',
  other: 'Other',
};

export type ItemMode = 'info_only' | 'claimable';

export type ItemStatus = 'active' | 'returned' | 'archived';

export type ClaimStatus = 'pending' | 'approved' | 'completed' | 'declined';

export type ClaimContactType = 'student_id' | 'parent_email';

export interface School {
  id: string;
  name: string;
  district: string;
  city: string;
  officeLocation: string;
  officeHours: string;
  autoArchiveDays: number;
  defaultPickupMode?: ItemMode;
  contactEmail: string;
  isPilot?: boolean;
  createdAt: string;
}

export interface LostItem {
  id: string;
  schoolId: string;
  title: string;
  description: string;
  distinctiveMarks: string;
  category: ItemCategory;
  tags: string[];
  photoUrl: string;
  mode: ItemMode;
  highValue: boolean;
  status: ItemStatus;
  foundLocation: string;
  foundDate: string;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  aiGenerated: boolean;
  claimCount?: number;
}

export interface PublicLostItem {
  id: string;
  schoolId: string;
  title: string;
  description: string;
  distinctiveMarks?: string;
  category: ItemCategory;
  tags: string[];
  photoUrl: string;
  photoBlurred: boolean;
  mode: ItemMode;
  highValue: boolean;
  status: ItemStatus;
  foundLocation: string;
  foundDate: string;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  aiGenerated: boolean;
}

export interface ClaimRequest {
  id: string;
  itemId: string;
  schoolId: string;
  firstName: string;
  lastInitial: string;
  contactType: ClaimContactType;
  contactValue: string;
  note?: string;
  proofOfOwnership?: string;
  status: ClaimStatus;
  piiRedacted: boolean;
  confirmationCode: string;
  createdAt: string;
  updatedAt: string;
  itemTitle?: string;
  itemPhotoUrl?: string;
  itemHighValue?: boolean;
}

export interface AdminUser {
  id: string;
  schoolId: string;
  email: string;
  name: string;
  role: 'office_admin';
  passwordHash: string;
}

export type PublicAdminUser = Omit<AdminUser, 'passwordHash'> & {
  schoolName?: string;
};

export interface AIAnalysisResult {
  title: string;
  description: string;
  distinctiveMarks: string;
  category: ItemCategory;
  tags: string[];
  suggestedHighValue: boolean;
  privacyWarning?: string;
  provider: 'mock' | 'gemini' | 'openai';
}

export interface SchoolAccessRequest {
  id: string;
  schoolName: string;
  district: string;
  contactName: string;
  email: string;
  createdAt: string;
}
