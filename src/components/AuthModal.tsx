// src/components/AuthModal.tsx
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  message?: string;
}

export default function AuthModal({ isOpen, onClose, message }: AuthModalProps) {
  const { signIn, signUp, signInWithGoogle } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      if (isForgotPassword) {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setSuccess('Check your email for the password reset link.');
      } else if (isRegister) {
        await signUp({ email, password, username, full_name: fullName });
        setSuccess('Check your email to confirm your account.');
      } else {
        await signIn(email, password);
        onClose();
      }
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setIsRegister(false);
    setIsForgotPassword(false);
    setError('');
    setSuccess('');
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) { resetForm(); onClose(); } }}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>
            {isForgotPassword ? 'Reset Password' : isRegister ? 'Create Account' : 'Sign In'}
          </DialogTitle>
        </DialogHeader>

        {message && !isForgotPassword && (
          <p className="text-sm text-muted-foreground text-center">{message}</p>
        )}

        {error && <p className="text-sm text-destructive text-center">{error}</p>}
        {success && <p className="text-sm text-emerald-600 text-center">{success}</p>}

        {success ? (
          <Button className="w-full" onClick={() => { resetForm(); onClose(); }}>Close</Button>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input id="name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="username">Username</Label>
                  <Input id="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
                </div>
              </>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            {!isForgotPassword && (
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} required />
              </div>
            )}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Loading...' : isForgotPassword ? 'Send Reset Link' : isRegister ? 'Sign Up' : 'Sign In'}
            </Button>
          </form>
        )}

        {!success && !isForgotPassword && (
          <>
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">or</span>
              </div>
            </div>

            <Button variant="outline" className="w-full" onClick={signInWithGoogle}>
              Continue with Google
            </Button>
          </>
        )}

        {!success && (
          <div className="space-y-2 text-center text-sm text-muted-foreground">
            {!isForgotPassword && (
              <p>
                {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
                <button className="text-primary font-medium hover:underline" onClick={() => { setIsRegister(!isRegister); setError(''); }}>
                  {isRegister ? 'Sign In' : 'Sign Up'}
                </button>
              </p>
            )}
            {!isRegister && (
              <p>
                <button className="text-primary font-medium hover:underline" onClick={() => { setIsForgotPassword(!isForgotPassword); setError(''); }}>
                  {isForgotPassword ? 'Back to Sign In' : 'Forgot password?'}
                </button>
              </p>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}