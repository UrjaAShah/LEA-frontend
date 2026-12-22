import React, { useEffect, useState } from 'react';
import { Loader2, LogOut, ShieldOff, WifiOff } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { LEADesk } from '@/components/lea/LEADesk';
import { leaService } from '@/services/lea.service';
import { ROLE_LABELS } from '@/types/lea';
import eyorisLogo from '@/assets/eyoris-logo.png';

type Access = 'checking' | 'allowed' | 'denied' | 'error';

export const LeaLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const [access, setAccess] = useState<Access>('checking');
  const [attempt, setAttempt] = useState(0);

  // Which roles may open the desk is set in the backend's bank.config.json
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    setAccess('checking');
    leaService
      .status()
      .then((s) => { if (!cancelled) setAccess(s.canView ? 'allowed' : 'denied'); })
      .catch(() => { if (!cancelled) setAccess('error'); });
    return () => { cancelled = true; };
  }, [userId, attempt]);

  if (!user) return null;
  const roleLabel = ROLE_LABELS[user.role] ?? user.role;

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 h-14 border-b border-border bg-card px-4 md:px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center overflow-hidden">
            <img src={eyorisLogo} alt="Eyoris Logo" className="w-full h-full object-contain" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-foreground tracking-tight">LEA Desk</h1>
            <p className="hidden sm:block text-[10px] text-muted-foreground uppercase tracking-widest font-bold">Law Enforcement Authority</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-semibold text-foreground">{user.name}</p>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">{roleLabel}</p>
          </div>
          <Button variant="ghost" size="sm" onClick={logout} className="hover:bg-muted" aria-label="Sign out" title="Sign out">
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </header>

      <main className="min-w-0 p-4 md:p-6">
        {access === 'allowed' && (
          <div className="premium-card">
            <div className="p-4 md:p-5 border-b border-border/50">
              <h2 className="text-base md:text-lg font-bold text-foreground tracking-tight">Law Enforcement Authority</h2>
              <p className="text-xs text-muted-foreground hidden sm:block">Requests and directions received from law enforcement authorities</p>
            </div>
            <LEADesk />
          </div>
        )}

        {access === 'checking' && (
          <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin" />
            Opening the LEA desk...
          </div>
        )}

        {access === 'denied' && (
          <div className="premium-card max-w-lg mx-auto mt-12 p-6 text-center space-y-2">
            <ShieldOff className="w-6 h-6 mx-auto text-muted-foreground" />
            <h2 className="text-base font-bold text-foreground">No access to the LEA desk</h2>
            <p className="text-sm text-muted-foreground">Your role ({roleLabel}) is not allowed to open the LEA desk. Ask your administrator if you need access.</p>
          </div>
        )}

        {access === 'error' && (
          <div className="premium-card max-w-lg mx-auto mt-12 p-6 text-center space-y-3">
            <WifiOff className="w-6 h-6 mx-auto text-muted-foreground" />
            <h2 className="text-base font-bold text-foreground">Could not reach the LEA desk</h2>
            <p className="text-sm text-muted-foreground">The server did not answer. Check that LEA-backend is running, then try again.</p>
            <Button variant="outline" size="sm" onClick={() => setAttempt((n) => n + 1)}>Try again</Button>
          </div>
        )}
      </main>
    </div>
  );
};
