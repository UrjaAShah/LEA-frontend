import React, { useState } from 'react';
import { toast } from 'sonner';
import { ChevronDown, ChevronUp, Download, ExternalLink, FileSpreadsheet, Loader2, Paperclip } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { leaService } from '@/services/lea.service';
import type { LeaMail, LeaMailFile, LeaThreadMail } from '@/types/lea';
import { LeaReplyBadge } from './LeaReplyBadge';

const istStamp = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const fileSize = (bytes: number) =>
  bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

interface Props {
  item: LeaThreadMail;
  /** Shows this mail as the open mail of the desk */
  onOpen: (id: string) => void;
}

/**
 * Another mail of the thread, shown in place: collapsed to who, when and what; "Show mail" opens it
 * here (recorded in the audit trail like any opening) with its text and attachments.
 */
export const LeaThreadMailCard: React.FC<Props> = ({ item, onOpen }) => {
  const [expanded, setExpanded] = useState(false);
  const [mail, setMail] = useState<LeaMail | null>(null);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);

  const toggle = async () => {
    if (expanded) { setExpanded(false); return; }
    if (!mail) {
      setLoading(true);
      try {
        setMail(await leaService.openMail(item.id));
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'The mail could not be opened');
        setLoading(false);
        return;
      }
      setLoading(false);
    }
    setExpanded(true);
  };

  const download = async (file: LeaMailFile) => {
    setDownloading(file.id);
    try {
      await leaService.downloadFile(item.id, file);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'The file could not be downloaded');
    } finally {
      setDownloading(null);
    }
  };

  return (
    <article className="border border-border/70 rounded-lg bg-muted/10 overflow-hidden" aria-label={`Thread mail: ${item.subject}`}>
      <div className="px-3 py-2.5 flex flex-wrap items-start gap-x-3 gap-y-1.5">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground break-words">
            <span className="font-semibold text-foreground">{item.fromName}</span> · {istStamp(item.receivedAt)}
          </p>
          <p className="text-sm text-foreground/90 break-words">{item.subject}</p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <LeaReplyBadge mail={item} />
            {item.replyStatus === 'DRAFT' && (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-success/10 text-success inline-flex items-center gap-1">
                <FileSpreadsheet className="w-2.5 h-2.5" />Draft ready
              </span>
            )}
            {item.attachmentCount > 0 && (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold border border-border text-muted-foreground inline-flex items-center gap-1">
                <Paperclip className="w-2.5 h-2.5" />{item.attachmentCount}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <Button variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={toggle} disabled={loading} title="Opening a mail is recorded in the audit trail">
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span className="ml-1">{expanded ? 'Hide' : 'Show mail'}</span>
          </Button>
          <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => onOpen(item.id)} aria-label={`Open ${item.subject}`}>
            <ExternalLink className="w-3.5 h-3.5" /><span className="ml-1">Open</span>
          </Button>
        </div>
      </div>

      {expanded && mail && (
        <div className="border-t border-border/60">
          <p className="px-3 pt-2 text-xs text-muted-foreground break-words">To: {mail.to}{mail.cc ? ` · Cc: ${mail.cc}` : ''}</p>
          <pre className="px-3 py-2 text-sm whitespace-pre-wrap break-words font-sans text-foreground/90 max-h-[40vh] overflow-auto">{mail.body || '(no text)'}</pre>
          {mail.attachments.length > 0 && (
            <ul className="px-3 pb-2.5 space-y-1.5">
              {mail.attachments.map((a) => (
                <li key={a.id} className="flex items-center gap-2 text-sm min-w-0">
                  <Paperclip className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  <span className="truncate min-w-0" title={a.name}>{a.name}</span>
                  <span className="text-xs text-muted-foreground shrink-0">{fileSize(a.size)}</span>
                  <span className="flex-1" />
                  {a.status === 'SAVED' ? (
                    <Button variant="outline" size="sm" className="h-7 px-2 text-xs shrink-0" onClick={() => download(a)} disabled={downloading !== null} aria-label={`Download ${a.name}`}>
                      {downloading === a.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                      <span className="ml-1">Download</span>
                    </Button>
                  ) : (
                    <span className="text-xs text-muted-foreground shrink-0">Not stored</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </article>
  );
};
