import React, { useState } from 'react';
import { toast } from 'sonner';
import { AlertTriangle, Download, FileSpreadsheet, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { leaService } from '@/services/lea.service';
import type { LeaMail, LeaMailFile, LeaReply, LeaReplyReadiness } from '@/types/lea';

const istStamp = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const fileSize = (bytes: number) =>
  bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

interface Props {
  mail: LeaMail;
  readiness?: LeaReplyReadiness;
  onReply: (reply: LeaReply) => void;
}

/** The draft reply to a mail: prepare it, read the letter, download the Excel files, see the queries behind them */
export const LeaReplyPanel: React.FC<Props> = ({ mail, readiness, onReply }) => {
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);
  const reply = mail.reply;
  const notReady = readiness && !readiness.ready ? readiness.problem : null;

  const prepare = async () => {
    if (reply && !window.confirm('Prepare the reply again? The current draft and its files are replaced. The old draft stays in the audit trail.')) return;
    setPreparing(true);
    setError(null);
    try {
      const fresh = await leaService.prepareReply(mail.id);
      onReply(fresh);
      toast.success(fresh.files.length === 1 ? 'Draft reply ready with 1 file' : `Draft reply ready with ${fresh.files.length} files`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The reply could not be prepared');
    } finally {
      setPreparing(false);
    }
  };

  const download = async (file: LeaMailFile) => {
    setDownloading(file.id);
    try {
      await leaService.downloadReplyFile(mail.id, file);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'The file could not be downloaded');
    } finally {
      setDownloading(null);
    }
  };

  return (
    <section className="border border-border rounded-lg overflow-hidden" aria-label="Reply">
      <div className="px-4 py-3 border-b border-border/60 bg-muted/20 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h4 className="text-sm font-bold text-foreground">Reply</h4>
          {reply && <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-primary/10 text-primary">{reply.status === 'DRAFT' ? 'Draft' : reply.status}</span>}
        </div>
        {reply?.status === 'DRAFT' && (
          <Button variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={prepare} disabled={preparing || Boolean(notReady)}>
            {preparing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            <span className="ml-1">Prepare again</span>
          </Button>
        )}
      </div>

      {preparing && (
        <div className="px-4 py-6 flex items-start gap-3 text-sm">
          <Loader2 className="w-4 h-4 mt-0.5 animate-spin text-primary shrink-0" />
          <div>
            <p className="font-semibold text-foreground">Preparing the reply...</p>
            <p className="text-xs text-muted-foreground mt-0.5">The agent is reading the notice and its attachments and checking a query for each item asked for. This usually takes under a minute.</p>
          </div>
        </div>
      )}

      {error && !preparing && (
        <div className="mx-4 mt-3 flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm">
          <AlertTriangle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
          <span className="break-words min-w-0">{error}</span>
        </div>
      )}

      {!reply && !preparing && (
        <div className="px-4 py-4 space-y-3">
          <p className="text-sm text-muted-foreground">
            The agent reads this mail and its attachments, writes a query for each item asked for, and puts the results in Excel files, one per item, with a covering letter. It never sees the data itself. Nothing is sent.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm" onClick={prepare} disabled={Boolean(notReady)}>
              <Sparkles className="w-4 h-4 mr-1.5" />Prepare reply
            </Button>
            {notReady && <span className="text-xs text-warning">Not available: {notReady}</span>}
          </div>
        </div>
      )}

      {reply && !preparing && (
        <div className="divide-y divide-border/60">
          <div className="px-4 py-3 text-xs text-muted-foreground space-y-0.5">
            {reply.preparedAt && <p>Prepared by <span className="font-semibold text-foreground">{reply.preparedBy}</span> · {istStamp(reply.preparedAt)}{reply.model ? ` · ${reply.model}` : ''}</p>}
            {reply.earlierMails.length > 0 && (
              <p className="break-words">
                Read with the earlier {reply.earlierMails.length === 1 ? 'mail' : 'mails'} of this thread:{' '}
                {reply.earlierMails.map((e) => `${e.subject} (${istStamp(e.receivedAt)})`).join('; ')}
              </p>
            )}
            <p className="break-words">To: {reply.to}</p>
            <p className="break-words">Subject: <span className="text-foreground">{reply.subject}</span></p>
          </div>

          <pre className="px-4 py-3 text-sm whitespace-pre-wrap break-words font-sans text-foreground/90 max-h-[50vh] overflow-auto">{reply.body}</pre>

          <div className="px-4 py-3 space-y-2">
            <p className="micro-label">{reply.files.length === 1 ? '1 Excel file' : `${reply.files.length} Excel files`}</p>
            {reply.files.length === 0 && <p className="text-xs text-muted-foreground">No files: nothing asked for was found in the bank's data (see the letter).</p>}
            <ul className="space-y-1.5">
              {reply.files.map((f) => (
                <li key={f.id} className="flex items-center gap-2 text-sm min-w-0">
                  <FileSpreadsheet className="w-3.5 h-3.5 text-success shrink-0" />
                  <span className="truncate min-w-0" title={f.name}>{f.name}</span>
                  <span className="text-xs text-muted-foreground shrink-0">{fileSize(f.size)}</span>
                  <span className="flex-1" />
                  {f.status === 'SAVED' ? (
                    <Button variant="outline" size="sm" className="h-7 px-2 text-xs shrink-0" onClick={() => download(f)} disabled={downloading !== null} aria-label={`Download ${f.name}`}>
                      {downloading === f.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                      <span className="ml-1">Download</span>
                    </Button>
                  ) : (
                    <span className="text-xs text-warning shrink-0">Not stored: prepare again</span>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {reply.queries.length > 0 && (
            <details className="px-4 py-3 group">
              <summary className="text-xs font-semibold text-foreground cursor-pointer select-none">
                Queries the agent ran ({reply.queries.length}) <span className="font-normal text-muted-foreground">· it saw row counts only, never the data</span>
              </summary>
              <ol className="mt-2 space-y-2">
                {reply.queries.map((q) => (
                  <li key={q.id} className="text-xs rounded-md border border-border/60 p-2 min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="font-semibold text-foreground">{q.id}</span>
                      <span className="text-foreground/90 break-words min-w-0">{q.purpose}</span>
                      <span className={q.error ? 'text-destructive' : 'text-muted-foreground'}>
                        {q.error ? 'failed' : `${q.rowCount} ${q.rowCount === 1 ? 'row' : 'rows'}`}
                      </span>
                      {q.fileName && <span className="text-success break-words">→ {q.fileName}</span>}
                    </div>
                    {q.error && <p className="mt-1 text-destructive break-words">{q.error}</p>}
                    <pre className="mt-1.5 p-2 rounded bg-muted/40 text-[11px] leading-snug whitespace-pre-wrap break-words font-mono text-foreground/80">{q.sql}</pre>
                  </li>
                ))}
              </ol>
            </details>
          )}

          <p className="px-4 py-2.5 text-[11px] text-muted-foreground">Draft only: review the letter and the files. Sending from the desk is not built yet.</p>
        </div>
      )}
    </section>
  );
};
