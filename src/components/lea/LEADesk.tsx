import React, { useCallback, useEffect, useRef, useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';
import { CornerDownRight, FileSpreadsheet, Gavel, Inbox, Loader2, MailOpen, MessagesSquare, Paperclip, RefreshCw, Sparkles, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/services/api';
import { leaService } from '@/services/lea.service';
import type { LeaDeskStatus, LeaInboxStatus, LeaMail, LeaMailSummary, LeaReply, LeaStorageStatus } from '@/types/lea';
import { cn } from '@/lib/utils';
import { LEAMailDetail } from './LEAMailDetail';
import { LeaReplyBadge } from './LeaReplyBadge';

/** The backend reads the mailbox about once a minute; the open desk asks it for new mail this often */
const REFRESH_MS = 30_000;

const ago = (iso: string) => formatDistanceToNow(new Date(iso), { addSuffix: true });

const WARNING_BADGE = 'bg-warning/10 text-warning border border-warning/30';

/** Which mailbox is read and when it was last read, or why it is not being read */
const MailboxState: React.FC<{ inbox: LeaInboxStatus }> = ({ inbox }) => {
  if (!inbox.enabled || !inbox.configured) {
    return <span className={cn('px-2 py-0.5 text-[10px] font-bold rounded uppercase tracking-wider', WARNING_BADGE)}>Mailbox reader off</span>;
  }
  if (!inbox.connected) {
    return (
      <span className="text-xs text-destructive max-w-xs truncate" title={inbox.problem ?? undefined}>
        Not connected to {inbox.address}{inbox.problem ? `: ${inbox.problem}` : ''}
      </span>
    );
  }
  return (
    <span className="text-xs text-muted-foreground inline-flex items-center gap-1.5">
      <span className="w-1.5 h-1.5 rounded-full bg-success shrink-0" />
      {inbox.address}
      {inbox.lastCheckedAt && ` · read ${ago(inbox.lastCheckedAt)}`}
    </span>
  );
};

/** Where files go, or why they cannot be stored (mails then wait in the mailbox) */
const StorageState: React.FC<{ storage: LeaStorageStatus }> = ({ storage }) =>
  storage.ready ? (
    <span className="text-xs text-muted-foreground">Files: {storage.provider === 'GDRIVE' ? 'Google Drive' : 'folder'}</span>
  ) : (
    <span className={cn('px-2 py-0.5 text-[10px] font-bold rounded max-w-xs truncate', WARNING_BADGE)} title={storage.problem ?? undefined}>
      Files not stored: {storage.problem}
    </span>
  );

interface OpenMail {
  id: string;
  mail: LeaMail | null;
  error: string | null;
}

export const LEADesk: React.FC = () => {
  const [mails, setMails] = useState<LeaMailSummary[]>([]);
  const [status, setStatus] = useState<LeaDeskStatus | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [open, setOpen] = useState<OpenMail | null>(null);
  const [reloadOpen, setReloadOpen] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  // Ids already on the desk, to tell which mails are new; null until the first load
  const known = useRef<Set<string> | null>(null);
  // One request per opening, even when React runs the effect twice (each opening is recorded)
  const opening = useRef<{ id: string; key: number; promise: Promise<LeaMail> } | null>(null);

  /** Puts a fresh list on screen and announces mails that were not on the desk before */
  const showMails = useCallback((list: LeaMailSummary[]) => {
    const seen = known.current;
    if (seen) {
      const fresh = list.filter((m) => !seen.has(m.id));
      if (fresh.length === 1) toast.info(`New LEA mail from ${fresh[0].fromName}`);
      else if (fresh.length > 1) toast.info(`${fresh.length} new LEA mails`);
    }
    known.current = new Set(list.map((m) => m.id));
    setMails(list);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [deskStatus, list] = await Promise.all([leaService.status(), leaService.listMails()]);
      setStatus(deskStatus);
      showMails(list);
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 403
          ? 'Your role cannot use the LEA desk.'
          : 'The LEA desk could not be loaded. Check that the backend is running, then retry.',
      );
    } finally {
      setLoading(false);
    }
  }, [showMails]);

  useEffect(() => {
    load();
  }, [load]);

  // New mail reaches the desk without a reload; skipped while the browser tab is in the background
  useEffect(() => {
    if (error) return;
    const timer = setInterval(() => {
      if (document.hidden) return;
      Promise.all([leaService.status(), leaService.listMails()])
        .then(([deskStatus, list]) => {
          setStatus(deskStatus);
          showMails(list);
        })
        .catch(() => undefined);
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [error, showMails]);

  // Opening a mail fetches its body and files; the backend records who opened it, so a mail is
  // only opened when someone picks it, never automatically
  useEffect(() => {
    if (!selectedId) {
      setOpen(null);
      return;
    }
    let cancelled = false;
    let entry = opening.current;
    if (!entry || entry.id !== selectedId || entry.key !== reloadOpen) {
      const promise = leaService.openMail(selectedId);
      entry = { id: selectedId, key: reloadOpen, promise };
      opening.current = entry;
      promise.finally(() => {
        if (opening.current?.promise === promise) opening.current = null;
      }).catch(() => undefined);
    }
    setOpen({ id: selectedId, mail: null, error: null });
    entry.promise
      .then((mail) => { if (!cancelled) setOpen({ id: selectedId, mail, error: null }); })
      .catch((err) => {
        if (!cancelled) setOpen({ id: selectedId, mail: null, error: err instanceof Error ? err.message : 'The mail could not be opened' });
      });
    return () => { cancelled = true; };
  }, [selectedId, reloadOpen]);

  /** A reply was prepared: show it in the open mail and mark the mail in the list */
  const replyPrepared = useCallback((mailId: string, reply: LeaReply) => {
    setOpen((o) => (o?.mail && o.id === mailId ? { ...o, mail: { ...o.mail, reply, replyStatus: reply.status } } : o));
    setMails((list) => list.map((m) => (m.id === mailId ? { ...m, replyStatus: reply.status } : m)));
  }, []);

  const checkNow = async () => {
    const before = new Set(known.current ?? []);
    setChecking(true);
    try {
      const result = await leaService.checkInbox();
      setStatus((s) => (s ? { ...s, inbox: result.inbox } : s));
      showMails(result.mails);
      if (!result.mails.some((m) => !before.has(m.id))) toast.info('No new LEA mail');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not read the mailbox');
    } finally {
      setChecking(false);
    }
  };

  const inbox = status?.inbox;
  const canCheck = Boolean(inbox?.enabled && inbox.configured && inbox.connected);
  const needReply = mails.filter((m) => m.replyNeeded === true).length;
  // The list is refreshed every 30 s: its answer (e.g. Not checked -> Reply needed) is the latest
  const summary = mails.find((m) => m.id === selectedId);
  const openMail = open?.mail && summary ? { ...open.mail, replyNeeded: summary.replyNeeded, noReplyReason: summary.noReplyReason } : open?.mail ?? null;

  if (loading && !mails.length) {
    return <div className="p-10 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>;
  }
  if (error) {
    return (
      <div className="p-10 flex flex-col items-center gap-3 text-center">
        <WifiOff className="w-8 h-8 text-muted-foreground" />
        <p className="text-sm text-muted-foreground max-w-md">{error}</p>
        <Button variant="outline" size="sm" onClick={load}>Retry</Button>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-5 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {status?.classifier && status.classifier !== 'none' && (
            <span className="tonal-badge inline-flex items-center gap-1" title="Each mail is screened as it arrives: does it need a reply, and if not, why">
              <Sparkles className="w-3 h-3" />Eyoris Agent
            </span>
          )}
          {status?.classifier === 'none' && (
            <span className={cn('px-2 py-0.5 text-[10px] font-bold rounded uppercase tracking-wider', WARNING_BADGE)}>Screening off · every mail marked Reply needed</span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {inbox && <MailboxState inbox={inbox} />}
          {status?.storage && <StorageState storage={status.storage} />}
          <Button size="sm" onClick={checkNow} disabled={checking || !canCheck}>
            {checking ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-1.5" />}
            Check inbox
          </Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-[340px_minmax(0,1fr)] gap-4 items-start">
        <aside className="border border-border rounded-lg overflow-hidden lg:sticky lg:top-16">
          <div className="px-3 py-2 border-b border-border bg-muted/30 flex items-center gap-2">
            <Inbox className="w-4 h-4 text-muted-foreground" />
            <span className="micro-label">LEA inbox</span>
            {mails.length > 0 && (
              <span className="ml-auto text-[11px] text-muted-foreground">{needReply === 1 ? '1 needs a reply' : `${needReply} need a reply`}</span>
            )}
          </div>
          <div className="max-h-[40vh] lg:max-h-[calc(100vh-16rem)] overflow-auto">
            {mails.length === 0 && <p className="p-6 text-sm text-center text-muted-foreground">No mails here.</p>}
            {mails.map((m) => {
              const active = m.id === selectedId;
              return (
                <button
                  key={m.id}
                  onClick={() => setSelectedId(m.id)}
                  className={cn(
                    'w-full text-left px-3 py-3 border-b border-border/60 transition-colors border-l-2',
                    active ? 'bg-primary/5 border-l-primary' : 'border-l-transparent hover:bg-muted/40',
                    m.replyNeeded === false && !active && 'opacity-70',
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground truncate">{m.fromName}</span>
                    <span className="text-[10px] text-muted-foreground whitespace-nowrap">{ago(m.receivedAt)}</span>
                  </div>
                  <p className="text-sm mt-0.5 line-clamp-2 text-foreground/90">{m.subject}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <LeaReplyBadge mail={m} />
                    {m.followUp && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-primary/10 text-primary inline-flex items-center gap-1" title="Follows up an earlier mail on the desk (a reminder or reply)">
                        <CornerDownRight className="w-2.5 h-2.5" />Follow-up
                      </span>
                    )}
                    {m.threadSize > 1 && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold border border-border text-muted-foreground inline-flex items-center gap-1" title={`${m.threadSize} mails in this thread`}>
                        <MessagesSquare className="w-2.5 h-2.5" />{m.threadSize}
                      </span>
                    )}
                    {m.replyStatus === 'DRAFT' && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-success/10 text-success inline-flex items-center gap-1">
                        <FileSpreadsheet className="w-2.5 h-2.5" />Draft ready
                      </span>
                    )}
                    {m.attachmentCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold border border-border text-muted-foreground inline-flex items-center gap-1">
                        <Paperclip className="w-2.5 h-2.5" />
                        {m.attachmentCount}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        <div className="min-w-0">
          {!selectedId ? (
            <div className="border border-dashed border-border rounded-lg p-10 flex flex-col items-center gap-3 text-center">
              <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-primary/10 text-primary">
                {mails.length ? <MailOpen className="w-6 h-6" /> : <Gavel className="w-6 h-6" />}
              </div>
              {mails.length ? (
                <>
                  <p className="text-sm font-semibold text-foreground">Select a mail to read it</p>
                  <p className="text-xs text-muted-foreground">Opening a mail is recorded in the audit trail.</p>
                </>
              ) : (
                <>
                  <p className="text-sm font-semibold text-foreground">No LEA mail yet</p>
                  {inbox?.address && <p className="text-xs text-muted-foreground">Mail to {inbox.address} appears here within about a minute.</p>}
                </>
              )}
            </div>
          ) : open?.error ? (
            <div className="border border-border rounded-lg p-10 flex flex-col items-center gap-3 text-center">
              <WifiOff className="w-8 h-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground max-w-md">{open.error}</p>
              <Button variant="outline" size="sm" onClick={() => setReloadOpen((n) => n + 1)}>Try again</Button>
            </div>
          ) : openMail ? (
            <LEAMailDetail key={openMail.id} mail={openMail} replyReadiness={status?.reply} onReply={(reply) => replyPrepared(openMail.id, reply)} onSelectMail={setSelectedId} />
          ) : (
            <div className="p-10 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
          )}
        </div>
      </div>
    </div>
  );
};
