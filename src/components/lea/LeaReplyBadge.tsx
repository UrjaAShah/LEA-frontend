import React from 'react';
import type { LeaMailSummary, LeaNoReplyReason } from '@/types/lea';
import { cn } from '@/lib/utils';

const NO_REPLY_LABEL: Record<LeaNoReplyReason, string> = {
  SPAM: 'Spam',
  SUSPECTED_FAKE: 'Suspected fake',
  NOT_FROM_AUTHORITY: 'Not from an authority',
  NO_ACTION_NEEDED: 'No action needed',
  OTHER: 'Other',
};

const BASE = 'px-1.5 py-0.5 rounded text-[10px] font-semibold border whitespace-nowrap';

/** The screen's answer for a mail: Reply needed, No reply (with why), or Not checked yet */
export const LeaReplyBadge: React.FC<{ mail: Pick<LeaMailSummary, 'replyNeeded' | 'noReplyReason'> }> = ({ mail }) => {
  if (mail.replyNeeded === null) {
    return <span className={cn(BASE, 'bg-warning/10 text-warning border-warning/30')}>Not checked</span>;
  }
  if (mail.replyNeeded) {
    return <span className={cn(BASE, 'bg-primary/10 text-primary border-primary/30')}>Reply needed</span>;
  }
  const reason = mail.noReplyReason ?? 'OTHER';
  return (
    <span
      className={cn(
        BASE,
        reason === 'SUSPECTED_FAKE' ? 'bg-destructive/10 text-destructive border-destructive/30' : 'bg-muted text-muted-foreground border-border',
      )}
    >
      No reply · {NO_REPLY_LABEL[reason]}
    </span>
  );
};
