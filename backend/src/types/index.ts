// Enums
export enum UserRole {
  SPECIALIST = 'Specialist',
  CURATOR = 'Curator',
  MENTOR = 'Mentor',
  ADMIN = 'Admin'
}

export enum Grade {
  A = 'A',
  B = 'B',
  C = 'C',
  D = 'D'
}

export enum Pillar {
  CLINICAL = 'Clinical',
  COMMUNICATION = 'Communication',
  ADMIN = 'Admin'
}

export enum Severity {
  LOW = 'Low',
  MEDIUM = 'Medium',
  HIGH = 'High',
  CRITICAL = 'Critical'
}

export enum CaseStatus {
  PENDING = 'Pending',  // Yellow - awaiting verification
  ACTIVE = 'Active'      // Red - verified, active debuff
}

export enum CaseAction {
  CREATED_PENDING = 'Created_Pending',
  VERIFIED_ACTIVE = 'Verified_Active',
  RESOLVED_GREEN = 'Resolved_Green',
  REJECTED_BLUE = 'Rejected_Blue'
}

export enum EscalationRuleType {
  COUNT = 'Count',
  NONE = 'None'
}

export enum ArtifactType {
  BADGE = 'Badge',
  DIPLOMA = 'Diploma'
}

export enum Rarity {
  COMMON = 'Common',
  UNCOMMON = 'Uncommon',
  RARE = 'Rare',
  LEGENDARY = 'Legendary'
}

export enum MasteryLevel {
  NONE = 'None',
  SPECIALIST = 'Specialist',
  MASTER = 'Master',
  ETALON = 'Etalon'
}

export enum BuffType {
  HEALTH_BOOST = 'HealthBoost'
}

// JWT Payload
export interface JWTPayload {
  userId: string;
  projectId: number;
  membershipId: number;
  role: UserRole;
  email: string;
}

// API Request/Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// Event types for webhooks
export interface WebhookEvent {
  event_type: string;
  timestamp: string;
  external_specialist_id: string;
  project_external_id: string;
  payload: any;
}

export interface ViolationDetectedPayload {
  lesson_id: string;
  violation_code: string;
  evidence_timestamp: string;
  evidence_text: string;
}

export interface ClientChurnedPayload {
  client_id: string;
  reason: string;
}

// THI Calculation Result
export interface THICalculation {
  totalPenalty: number;
  totalBuffs: number;
  thiScore: number;
  activeCases: number;
  activeBuffs: number;
}

// Loot Box Opening Result
export interface LootBoxResult {
  inventoryId: number;
  artifactId: number;
  artifactName: string;
  artifactType: ArtifactType;
  generatedRarity: Rarity;
  generatedMastery: MasteryLevel;
  credentialUuid: string;
}

// Translation Fallback
export interface TranslationQuery {
  entityType: string;
  entityId: number;
  languageCode: string;
  defaultLanguageCode: string;
}

