import React, { useState } from 'react';
import { toast } from 'sonner';
import { AlertTriangle, CornerDownRight, Download, FileText, Loader2, MessagesSquare, Paperclip } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { leaService } from '@/services/lea.service';
import type { LeaMail, LeaMailFile, LeaReply, LeaReplyReadiness } from '@/types/lea';
import { LeaReplyBadge } from './LeaReplyBadge';
import { LeaReplyPanel } from './LeaReplyPanel';
import { LeaThreadMailCard } from './LeaThreadMailCard';

const istStamp = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const fileSize = (bytes: number) =>
  bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

/** Why a file cannot be downloaded */
const NOT_STORED: Record<Exclude<LeaMailFile['status'], 'SAVED'>, string> = {
  SKIPPED: 'Not stored: no reply needed',
  FAILED: 'Not stored yet',
};

interface Props {
  mail: LeaMail;
  /** Whether "Prepare reply" can work (from /status) */
  replyReadiness?: LeaReplyReadiness;
  onReply: (reply: LeaReply) => void;
  /** Makes another mail (of the thread) the open mail */
  onSelectMail: (id: string) => void;
}

export const LEAMailDetail: React.FC<Props> = ({ mail, replyReadiness, onReply, onSelectMail }) => {
  const [downloading, setDownloading] = useState<string | null>(null);
  const opened = new Date(mail.receivedAt).getTime();
  const earlier = mail.thread.filter((t) => new Date(t.receivedAt).getTime() <= opened);
  const later = mail.thread.filter((t) => new Date(t.receivedAt).getTime() > opened);

  const download = async (file: LeaMailFile) => {
    setDownloading(file.id);
    try {
      await leaService.downloadFile(mail.id, file);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'The file could not be downloaded');
    } finally {
      setDownloading(null);
    }
  };

  const fileAction = (file: LeaMailFile, label: string) =>
    file.status === 'SAVED' ? (
      <Button variant="outline" size="sm" className="h-7 px-2 text-xs shrink-0" onClick={() => download(file)} disabled={downloading !== null} aria-label={`Download ${file.name}`}>
        {downloading === file.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
        <span className="ml-1">{label}</span>
      </Button>
    ) : (
      <span className={file.status === 'FAILED' ? 'text-xs text-warning shrink-0' : 'text-xs text-muted-foreground shrink-0'}>{NOT_STORED[file.status]}</span>
    );

  return (
    <div className="space-y-4 fade-in">
      {mail.replyNeeded === null && (
        <div className="flex items-start gap-2 rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-sm">
          <AlertTriangle className="w-4 h-4 text-warning mt-0.5 shrink-0" />
          <span>Not checked: the screen could not tell yet whether this mail needs a reply. It is checked again automatically.</span>
        </div>
      )}

      {earlier.length > 0 && (
        <section className="space-y-2" aria-label="Earlier in this thread">
          <p className="micro-label inline-flex items-center gap-1.5">
            <MessagesSquare className="w-3 h-3" />
            {earlier.length === 1 ? 'Earlier in this thread' : `Earlier in this thread (${earlier.length})`}
          </p>
          {earlier.map((t) => <LeaThreadMailCard key={t.id} item={t} onOpen={onSelectMail} />)}
          <p className="text-[11px] text-muted-foreground inline-flex items-center gap-1"><CornerDownRight className="w-3 h-3" />This mail follows up the {earlier.length === 1 ? 'mail' : 'mails'} above</p>
        </section>
      )}

      <section className="border border-border rounded-lg overflow-hidden">
        <div className="p-4 border-b border-border/60 bg-muted/20">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-base font-bold text-foreground leading-snug break-words min-w-0">{mail.subject}</h3>
            <LeaReplyBadge mail={mail} />
          </div>
          <p className="text-xs text-muted-foreground mt-1 break-words">
            <span className="font-semibold text-foreground">{mail.fromName}</span>
            {mail.fromEmail && <> &lt;{mail.fromEmail}&gt;</>} · {istStamp(mail.receivedAt)}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5 break-words">To: {mail.to}</p>
          {mail.cc && <p className="text-xs text-muted-foreground mt-0.5 break-words">Cc: {mail.cc}</p>}
        </div>
        <pre className="p-4 text-sm whitespace-pre-wrap break-words font-sans text-foreground/90 max-h-[60vh] overflow-auto">{mail.body || '(no text)'}</pre>

        {mail.attachments.length > 0 && (
          <div className="px-4 py-3 border-t border-border/60 space-y-2">
            <p className="micro-label">{mail.attachments.length === 1 ? '1 attachment' : `${mail.attachments.length} attachments`}</p>
            <ul className="space-y-1.5">
              {mail.attachments.map((a) => (
                <li key={a.id} className="flex items-center gap-2 text-sm min-w-0">
                  <Paperclip className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  <span className="truncate min-w-0" title={a.name}>{a.name}</span>
                  <span className="text-xs text-muted-foreground shrink-0">{fileSize(a.size)}</span>
                  <span className="flex-1" />
                  {fileAction(a, 'Download')}
                </li>
              ))}
            </ul>
          </div>
        )}

        {mail.original && (
          <div className="px-4 py-2.5 border-t border-border/60 flex items-center gap-2 text-sm min-w-0">
            <FileText className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <span className="text-muted-foreground truncate min-w-0">Original mail, exactly as received (.eml)</span>
            <span className="flex-1" />
            {fileAction(mail.original, 'Download')}
          </div>
        )}
      </section>

      {later.length > 0 && (
        <section className="space-y-2" aria-label="Later in this thread">
          <p className="micro-label inline-flex items-center gap-1.5">
            <MessagesSquare className="w-3 h-3" />
            {later.length === 1 ? 'Later in this thread' : `Later in this thread (${later.length})`}
          </p>
          {later.map((t) => <LeaThreadMailCard key={t.id} item={t} onOpen={onSelectMail} />)}
        </section>
      )}

      {mail.replyNeeded !== false && <LeaReplyPanel mail={mail} readiness={replyReadiness} onReply={onReply} />}
    </div>
  );
};
