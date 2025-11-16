// Shared types for THI Platform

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
  PENDING = 'Pending',
  ACTIVE = 'Active'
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

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface SpecialistProfile {
  full_name: string;
  current_thi_score: number;
  current_grade: Grade;
  is_exemplary_status: boolean;
  is_blocked_from_new_students: boolean;
  active_cases: CaseItem[];
  thi_details: {
    total_penalty: number;
    total_buffs: number;
    active_cases_count: number;
    active_buffs_count: number;
  };
}

export interface CaseItem {
  case_id: number;
  specialist_name?: string;
  violation_code: string;
  violation_name?: string;
  violation_pillar?: Pillar;
  severity: Severity;
  status: CaseStatus;
  penalty?: number;
  created_at: string;
  deadline?: string;
  evidence?: any;
}

export interface ViolationMatrixItem {
  violation_id: number;
  violation_code: string;
  pillar: Pillar;
  default_severity: Severity;
  default_penalty_score: number;
  escalation_rule_type: 'Count' | 'None';
  escalation_count?: number;
  escalation_target_severity?: Severity;
  responsible_verifier_role: UserRole;
}

export interface ArtifactDefinitionItem {
  artifact_id: number;
  type: ArtifactType;
  artifact_code: string;
  default_rarity: Rarity;
}

export interface LootBoxDefinitionItem {
  lootbox_id: number;
  trigger_event: string;
  name: string;
  contents?: LootBoxContentItem[];
}

export interface LootBoxContentItem {
  lootbox_content_id: number;
  artifact_id: number;
  rarity_weight: number;
  artifact?: ArtifactDefinitionItem;
}

