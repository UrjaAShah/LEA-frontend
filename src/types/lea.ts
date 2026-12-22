// LEA desk types: the same shapes as LEA-backend's src/types/lea.ts

export type UserRole = 'branch_staff' | 'branch_manager' | 'circle_office' | 'aml_central' | 'analyst' | 'investigator';

export interface User {
  id: string;
  username: string;
  name: string;
  role: UserRole;
  branchCode: string;
  branchName: string;
  circleCode?: string;
  email: string;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  branch_staff: 'Branch Staff',
  branch_manager: 'Branch Manager',
  circle_office: 'Circle Office Reviewer',
  aml_central: 'AML Central Team',
  analyst: 'Analyst',
  investigator: 'Head Office Investigations',
};

/** Why the screen decided a mail needs no reply */
export type LeaNoReplyReason = 'SPAM' | 'SUSPECTED_FAKE' | 'NOT_FROM_AUTHORITY' | 'NO_ACTION_NEEDED' | 'OTHER';

/** SAVED: stored (a folder or Google Drive). SKIPPED: not stored, the mail needs no reply. FAILED: storing keeps failing. */
export type LeaFileStatus = 'SAVED' | 'SKIPPED' | 'FAILED';

export interface LeaMailFile {
  id: string;
  name: string;
  contentType: string;
  size: number;
  status: LeaFileStatus;
}

/** A mail in the LEA inbox list (every mail, spam included) */
export interface LeaMailSummary {
  id: string;
  fromName: string;
  fromEmail: string;
  subject: string;
  receivedAt: string;
  /** true: needs a reply. false: no reply needed (see noReplyReason). null: not checked yet. */
  replyNeeded: boolean | null;
  noReplyReason: LeaNoReplyReason | null;
  attachmentCount: number;
}

/** One mail opened on the desk. Opening it is recorded in the audit trail. */
export interface LeaMail extends LeaMailSummary {
  to: string;
  cc: string | null;
  body: string;
  classifierReason: string | null;
  /** The whole mail as received (original.eml) */
  original: LeaMailFile | null;
  attachments: LeaMailFile[];
}

export interface LeaStorageStatus {
  provider: 'FOLDER' | 'GDRIVE';
  ready: boolean;
  problem: string | null;
}

export interface LeaInboxStatus {
  enabled: boolean;
  configured: boolean;
  connected: boolean;
  address: string | null;
  folder: string;
  processedLabel: string;
  lastCheckedAt: string | null;
  problem: string | null;
}

/** canView: whether this user may open the desk (bank.config.json on the backend) */
export interface LeaDeskStatus {
  canView: boolean;
  inbox?: LeaInboxStatus;
  storage?: LeaStorageStatus;
  classifier?: string;
}
