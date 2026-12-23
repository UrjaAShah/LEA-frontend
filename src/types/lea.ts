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
  /** The bank's reply, if one has been prepared */
  replyStatus: LeaReplyStatus | null;
  /** How many mails on the desk belong to this mail's thread (1 = only this one) */
  threadSize: number;
  /** A follow-up (reminder, reply) to an earlier mail on the desk */
  followUp: boolean;
}

/** Another mail of the same thread, listed under an opened mail (no body: opening it is recorded) */
export interface LeaThreadMail {
  id: string;
  fromName: string;
  fromEmail: string;
  subject: string;
  receivedAt: string;
  replyNeeded: boolean | null;
  noReplyReason: LeaNoReplyReason | null;
  attachmentCount: number;
  replyStatus: LeaReplyStatus | null;
}

export type LeaReplyStatus = 'DRAFT' | 'SENT' | 'FAILED';

/** One query the agent ran while preparing a reply: what for, and how many rows came back (it never sees the rows) */
export interface LeaReplyQuery {
  id: string;
  purpose: string;
  sql: string;
  rowCount: number | null;
  error: string | null;
  /** The Excel file this query became, if any */
  fileName: string | null;
}

/** A prepared reply: the letter and one Excel file per item asked for */
export interface LeaReply {
  id: string;
  status: LeaReplyStatus;
  fromEmail: string;
  to: string;
  cc: string | null;
  subject: string;
  body: string;
  theirReference: string | null;
  preparedBy: string | null;
  preparedAt: string | null;
  model: string | null;
  files: LeaMailFile[];
  queries: LeaReplyQuery[];
  /** Earlier mails of the thread the agent read along with this one */
  earlierMails: { id: string; subject: string; receivedAt: string }[];
}

/** Whether "Prepare reply" can work right now, and if not, why */
export interface LeaReplyReadiness {
  ready: boolean;
  problem: string | null;
  model: string;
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
  reply: LeaReply | null;
  /** The other mails of its thread (earlier notice, reminders), oldest first */
  thread: LeaThreadMail[];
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
  reply?: LeaReplyReadiness;
}
