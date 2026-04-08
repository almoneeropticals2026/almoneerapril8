import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { Loader2, Eye, EyeOff, Mail, AlertCircle, CheckCircle2, ShieldCheck, LogOut } from 'lucide-react';
import { DualText } from './DualText';

export default function ShopOwnerAuth() {
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  
  const [session, setSession] = useState<any>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
    setNeedsConfirmation(false);

    try {
      const trimmedEmail = email.trim();
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            emailRedirectTo: window.location.origin,
          },
        });
        if (error) throw error;
        
        setMessage('Success! Check your email for the confirmation link.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (error) throw error;
      }
    } catch (err: any) {
      let errorMessage = err.message || 'An error occurred during authentication.';
      
      if (errorMessage.includes('Invalid login credentials')) {
        errorMessage = 'Invalid email or password. Please check your credentials or sign up for a new account.';
      } else if (errorMessage.toLowerCase().includes('rate limit')) {
        errorMessage = 'Too many requests! Please wait about 60 seconds before trying again.';
      }
      
      setError(errorMessage);
      
      if (err.status === 403 || errorMessage.toLowerCase().includes('email not confirmed')) {
        setNeedsConfirmation(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const resendConfirmation = async () => {
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email,
        options: {
          emailRedirectTo: window.location.origin,
        },
      });
      if (error) throw error;
      setMessage('Confirmation email resent! Please check your inbox.');
      setNeedsConfirmation(false);
    } catch (err: any) {
      setError(err.message || 'Failed to resend confirmation email.');
    } finally {
      setLoading(false);
    }
  };

  if (session) {
    return (
      <div className="min-h-[400px] flex items-center justify-center p-12 bg-brand-card rounded-[2.5rem] shadow-2xl border border-brand-cyan/10">
        <div className="text-center space-y-6">
          <div className="w-20 h-20 bg-brand-cyan/10 text-brand-cyan rounded-3xl flex items-center justify-center mx-auto mb-4 border border-brand-cyan/20 animate-pulse">
            <ShieldCheck className="w-10 h-10" />
          </div>
          <div className="space-y-2">
            <h2 className="text-3xl font-black text-white uppercase tracking-tight">
              Welcome, {session.user.email}!
            </h2>
            <p className="text-white/40 text-lg font-medium">
              Shop Owner Portal Authorized.
            </p>
          </div>
          <button
            onClick={() => supabase.auth.signOut()}
            className="mt-6 px-10 py-4 bg-white/5 hover:bg-white/10 text-white font-black rounded-full transition-all flex items-center gap-3 mx-auto uppercase tracking-widest text-xs border border-white/10"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto bg-brand-card p-10 rounded-[2.5rem] shadow-2xl border border-brand-cyan/10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="text-center mb-10 flex flex-col items-center">
        <div className="w-20 h-20 bg-white/5 rounded-2xl flex items-center justify-center border border-white/10 mb-6 overflow-hidden">
          <img 
            src="https://i.imgur.com/zpJPuWC.png" 
            alt="Al Moneer Opticals" 
            className="w-full h-full object-contain p-1" 
            referrerPolicy="no-referrer" 
          />
        </div>
        <h2 className="text-3xl font-black text-white tracking-tighter uppercase leading-none text-glow-cyan">Al Moneer</h2>
        <span className="text-[10px] font-bold text-brand-cyan uppercase tracking-[0.4em] mt-2">Opticals</span>
        <div className="h-px w-12 bg-brand-cyan/20 my-6" />
        <h2 className="text-xl font-black text-white uppercase tracking-tight">Shop Owner Portal</h2>
        <p className="text-white/40 mt-2 text-sm font-medium">Manage your Al Moneer inventory & customers</p>
      </div>

      <form className="space-y-6" onSubmit={handleAuth}>
        <div>
          <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2 mr-1">Email Address</label>
          <div className="relative">
            <input
              type="email"
              placeholder="owner@almoneer.com"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="appearance-none block w-full pl-12 pr-5 py-4 border border-brand-cyan/10 rounded-2xl shadow-sm placeholder-white/10 focus:outline-none focus:ring-2 focus:ring-brand-cyan focus:border-transparent transition-all bg-brand-dark text-white"
            />
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-brand-cyan opacity-40" />
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2 mr-1">Password</label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="appearance-none block w-full pl-5 pr-12 py-4 border border-brand-cyan/10 rounded-2xl shadow-sm placeholder-white/10 focus:outline-none focus:ring-2 focus:ring-brand-cyan focus:border-transparent transition-all bg-brand-dark text-white"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 pr-4 flex items-center text-white/40 hover:text-brand-cyan transition-colors"
            >
              {showPassword ? (
                <EyeOff className="h-5 w-5" />
              ) : (
                <Eye className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {error && (
          <div className="text-xs text-red-400 bg-red-500/10 p-4 rounded-2xl border border-red-500/20 flex items-start gap-3 font-bold">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p>{error}</p>
              {needsConfirmation && (
                <button
                  type="button"
                  onClick={resendConfirmation}
                  className="mt-2 text-xs font-black text-brand-cyan hover:underline uppercase tracking-widest"
                >
                  Resend Confirmation Email
                </button>
              )}
            </div>
          </div>
        )}
        
        {message && (
          <div className="text-xs text-emerald-400 bg-emerald-500/10 p-4 rounded-2xl border border-emerald-500/20 flex items-center gap-3 font-bold">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
            <p>{message}</p>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full flex justify-center py-5 px-4 rounded-full shadow-2xl text-sm font-black text-brand-dark bg-brand-cyan hover:bg-brand-cyan/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-cyan disabled:opacity-50 transition-all transform hover:-translate-y-1 uppercase tracking-widest glow-cyan"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (isSignUp ? 'Create Account' : 'Sign In')}
        </button>
      </form>

      <div className="mt-8 text-center border-t border-brand-cyan/10 pt-6">
        <button
          type="button"
          onClick={() => {
            setIsSignUp(!isSignUp);
            setError(null);
            setMessage(null);
            setNeedsConfirmation(false);
          }}
          className="text-[10px] font-black text-white/40 hover:text-brand-cyan transition-colors uppercase tracking-widest"
        >
          {isSignUp ? 'Already have an account? Sign in' : "Need an account? Sign up"}
        </button>
      </div>
    </div>
  );
}
