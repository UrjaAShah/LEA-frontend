import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';
import eyorisLogo from '@/assets/eyoris-logo.png';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await login(email, password);
      if (!result.success) setError(result.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 border-solid rounded-sm shadow-none">
      <div className="w-full max-w-md space-y-6">
        <div className="premium-card">
          <div className="p-8 space-y-6">
            {/* Logo & Title */}
            <div className="text-center space-y-4">
              <div className="flex justify-center">
                <div className="w-20 h-20 rounded-2xl flex items-center justify-center shadow-card overflow-hidden">
                  <img src={eyorisLogo} alt="Eyoris Logo" className="w-full h-full object-contain" />
                </div>
              </div>
              <div className="space-y-1">
                <h1 className="text-2xl font-bold text-foreground tracking-tight">LEA Desk</h1>
                <p className="micro-label">Law Enforcement Authority requests</p>
              </div>
            </div>

            <div className="border-t border-border/50 pt-6 space-y-1">
              <h2 className="text-xl font-bold text-foreground">Sign In</h2>
              <p className="text-sm text-muted-foreground">Enter your credentials to open the LEA desk</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error &&
              <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              }
              
              <div className="space-y-2">
                <Label htmlFor="email" className="text-xs font-semibold text-foreground">Email</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter email" required className="rounded-lg" autoComplete="email" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-xs font-semibold text-foreground">Password</Label>
                <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter password" required className="rounded-lg" autoComplete="current-password" />
              </div>

              <Button type="submit" className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-semibold shadow-sm" disabled={loading}>
                {loading ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>
          </div>
        </div>

        <p className="text-center micro-label">
          RBI Compliant • Audit Trail Enabled • Secure Access
        </p>
      </div>
    </div>
  );
};