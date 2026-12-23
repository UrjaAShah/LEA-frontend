/**
 * LEA desk service — mail from law enforcement authorities.
 *
 * The backend reads the LEA mailbox about once a minute, screens each mail (reply needed or not)
 * and stores its files. The list carries no mail bodies: opening a mail fetches it, and the
 * backend records who opened it, as it does for each file downloaded.
 */

import API_BASE_URL from '@/lib/config';
import { ApiError, apiFetch, getAccessToken } from './api';
import type { LeaDeskStatus, LeaInboxStatus, LeaMail, LeaMailFile, LeaMailSummary, LeaReply } from '@/types/lea';

/** Downloads a file to the user's computer with the login token (the backend records the download) */
async function downloadWithToken(url: string, name: string): Promise<void> {
  const get = () => {
    const token = getAccessToken();
    return fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  };
  let res = await get();
  if (res.status === 401) {
    // An expired login: any apiFetch call renews it, then try once more
    await leaService.status();
    res = await get();
  }
  if (!res.ok) {
    let code = 'DOWNLOAD_FAILED';
    let message = `The file could not be downloaded (HTTP ${res.status})`;
    try {
      const body = await res.json();
      code = body?.error?.code ?? code;
      message = body?.error?.message ?? message;
    } catch { /* not JSON */ }
    throw new ApiError(res.status, code, message);
  }
  const href = URL.createObjectURL(await res.blob());
  const link = document.createElement('a');
  link.href = href;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(href), 60_000);
}

export interface LeaInboxCheck {
  /** Mails taken from the mailbox by this check */
  taken: number;
  inbox: LeaInboxStatus;
  mails: LeaMailSummary[];
}

export const leaService = {
  /** Whether this user's role may use the LEA desk, plus mailbox and storage state for those who may */
  async status(): Promise<LeaDeskStatus> {
    const res = await apiFetch<{ success: boolean; data: LeaDeskStatus }>('/api/lea/status');
    return res.data;
  },

  /** Every mail, newest first, without bodies */
  async listMails(): Promise<LeaMailSummary[]> {
    const res = await apiFetch<{ success: boolean; data: LeaMailSummary[] }>('/api/lea/mails');
    return res.data;
  },

  /** One mail with its body and files (recorded as opened by this user) */
  async openMail(id: string): Promise<LeaMail> {
    const res = await apiFetch<{ success: boolean; data: LeaMail }>(`/api/lea/mails/${encodeURIComponent(id)}`);
    return res.data;
  },

  /** Read the mailbox now instead of waiting for the next scheduled read */
  async checkInbox(): Promise<LeaInboxCheck> {
    const res = await apiFetch<{ success: boolean; data: LeaInboxCheck }>('/api/lea/inbox/check', { method: 'POST' });
    return res.data;
  },

  /** Downloads a stored file of a mail to the user's computer (recorded as opened by this user) */
  async downloadFile(mailId: string, file: Pick<LeaMailFile, 'id' | 'name'>): Promise<void> {
    await downloadWithToken(`${API_BASE_URL}/api/lea/mails/${encodeURIComponent(mailId)}/files/${encodeURIComponent(file.id)}`, file.name);
  },

  /**
   * Prepares the draft reply (or prepares it again): the agent writes a query per item asked for,
   * and the results go into Excel files. Can take a minute or two.
   */
  async prepareReply(mailId: string): Promise<LeaReply> {
    const res = await apiFetch<{ success: boolean; data: LeaReply }>(`/api/lea/mails/${encodeURIComponent(mailId)}/reply`, { method: 'POST' });
    return res.data;
  },

  /** Downloads one Excel file of a reply (recorded as opened by this user) */
  async downloadReplyFile(mailId: string, file: Pick<LeaMailFile, 'id' | 'name'>): Promise<void> {
    await downloadWithToken(`${API_BASE_URL}/api/lea/mails/${encodeURIComponent(mailId)}/reply/files/${encodeURIComponent(file.id)}`, file.name);
  },
};
