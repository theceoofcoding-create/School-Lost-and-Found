import type {
  AIAnalysisResult,
  AdminUser,
  ClaimContactType,
  ClaimRequest,
  ClaimStatus,
  ItemCategory,
  ItemMode,
  ItemStatus,
  LostItem,
  School,
  SchoolAccessRequest,
} from '@/types/domain';

/**
 * Adapter Selection Guide
 * -----------------------
 * Runtime implementations are selected via environment variables in `src/lib/adapters/index.ts`
 * (kept separate from this interfaces module so types can be imported cleanly anywhere):
 *
 * - `DATABASE_PROVIDER`:
 *     - `"local"` (default): JSON file store backed by `data/store.json` (`local-db.ts`).
 *     - `"supabase"`: Supabase Postgres + Storage adapter (future production implementation).
 *
 * - `AI_PROVIDER`:
 *     - `"mock"` (default): Deterministic offline vision/search analyzer (`mock-ai.ts`).
 *     - `"gemini"`: Google Gemini vision analysis (requires `GEMINI_API_KEY`).
 *     - `"openai"`: OpenAI vision analysis (requires `OPENAI_API_KEY`).
 */

export interface ItemFilterOptions {
  schoolId?: string;
  status?: ItemStatus;
  category?: ItemCategory;
  query?: string;
  mode?: ItemMode;
}

export interface CreateItemInput {
  schoolId: string;
  title: string;
  description: string;
  distinctiveMarks: string;
  category: ItemCategory;
  tags: string[];
  photoUrl: string;
  mode: ItemMode;
  highValue: boolean;
  status?: ItemStatus;
  foundLocation: string;
  foundDate: string;
  expiresAt?: string;
  aiGenerated?: boolean;
}

export type UpdateItemInput = Partial<
  Pick<
    LostItem,
    | 'title'
    | 'description'
    | 'distinctiveMarks'
    | 'category'
    | 'tags'
    | 'photoUrl'
    | 'mode'
    | 'highValue'
    | 'status'
    | 'foundLocation'
    | 'foundDate'
    | 'expiresAt'
    | 'aiGenerated'
  >
>;

export interface CreateClaimInput {
  itemId: string;
  schoolId: string;
  firstName: string;
  lastInitial: string;
  contactType: ClaimContactType;
  contactValue: string;
  note?: string;
  proofOfOwnership?: string;
}

export type UpdateSchoolInput = Partial<
  Pick<
    School,
    | 'name'
    | 'district'
    | 'city'
    | 'officeLocation'
    | 'officeHours'
    | 'autoArchiveDays'
    | 'defaultPickupMode'
    | 'contactEmail'
  >
>;

export interface CreateAccessRequestInput {
  schoolName: string;
  district: string;
  contactName: string;
  email: string;
}

export interface SchoolExportBundle {
  exportedAt: string;
  school: School;
  items: LostItem[];
  claims: ClaimRequest[];
}

export interface DatabaseAdapter {
  // Schools
  listSchools(): Promise<School[]>;
  getSchoolById(schoolId: string): Promise<School | null>;
  updateSchool(schoolId: string, input: UpdateSchoolInput): Promise<School | null>;
  createSchoolAccessRequest(input: CreateAccessRequestInput): Promise<SchoolAccessRequest>;

  // Items
  listItems(filters?: ItemFilterOptions): Promise<LostItem[]>;
  getItemById(itemId: string): Promise<LostItem | null>;
  createItem(input: CreateItemInput): Promise<LostItem>;
  updateItem(itemId: string, input: UpdateItemInput): Promise<LostItem | null>;
  deleteItem(itemId: string): Promise<boolean>;
  bulkArchiveExpired(schoolId: string): Promise<number>;

  // Claims
  listClaims(schoolId?: string, itemId?: string): Promise<ClaimRequest[]>;
  getClaimById(claimId: string): Promise<ClaimRequest | null>;
  createClaim(input: CreateClaimInput): Promise<ClaimRequest>;
  updateClaimStatus(claimId: string, status: ClaimStatus): Promise<ClaimRequest | null>;

  // Admin accounts
  findAdminByEmail(email: string): Promise<AdminUser | null>;
  findAdminById(adminId: string): Promise<AdminUser | null>;
  createAdmin(admin: Omit<AdminUser, 'id'> & { id?: string }): Promise<AdminUser>;
  listAdminsBySchool(schoolId: string): Promise<AdminUser[]>;

  // Export
  exportSchoolData(schoolId: string): Promise<SchoolExportBundle | null>;
}

export interface AnalyzePhotoInput {
  filename?: string;
  mimeType?: string;
  hintText?: string;
  presetKey?: string;
  imageDataUrl?: string;
}

export interface SmartSearchOptions {
  includePrivateFields?: boolean;
}

export interface AIServiceAdapter {
  analyzeItemPhoto(input: AnalyzePhotoInput): Promise<AIAnalysisResult>;
  smartSearch(items: LostItem[], query: string, options?: SmartSearchOptions): LostItem[];
}
