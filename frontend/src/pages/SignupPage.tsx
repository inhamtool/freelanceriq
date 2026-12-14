import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { AuthShowcase } from '../components/auth/AuthShowcase';
import {
  Lock,
  Mail,
  User as UserIcon,
  AlertCircle,
  Loader2,
  UserPlus,
  Check,
  X,
  Eye,
  EyeOff,
} from 'lucide-react';

export const SignupPage: React.FC = () => {
  usePageMeta('Create Account — FreelancerIQ', 'Create your FreelancerIQ account.');

  const { signup } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/';

  const isMinLength = password.length >= 8;
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const passwordsMatch = password.length > 0 && password === confirmPassword;
  const isFullNameValid = fullName.trim().length >= 2 && fullName.trim().length <= 100;
  const isEmailValid = /^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/.test(email.trim());

  const isFormValid =
    isFullNameValid &&
    isEmailValid &&
    isMinLength &&
    hasLetter &&
    hasNumber &&
    passwordsMatch;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid) return;

    setError(null);
    setSubmitting(true);

    try {
      await signup({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
      });
      navigate(from, { replace: true });
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Signup failed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12 bg-app-bg">
      <div className="w-full max-w-[980px] rounded-2xl bg-surface-1 border border-app-border shadow-[0_20px_50px_-16px_rgba(15,23,42,0.12)] dark:shadow-[0_24px_60px_-16px_rgba(0,0,0,0.55)] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5 flex">
          <AuthShowcase mode="signup" />
        </div>

        <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-center bg-surface-1">
          <div className="max-w-md w-full mx-auto space-y-5">
            <div className="space-y-1.5">
              <h1 className="text-2xl sm:text-[28px] font-bold text-txt-primary tracking-tight">
                Create Account
              </h1>
              <p className="text-sm text-txt-secondary">
                Join FreelancerIQ to unlock profile and gig analysis.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-danger-soft border border-danger-border flex items-start gap-3 text-danger text-sm"
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Registration Failed</p>
                  <p className="mt-0.5 text-txt-primary">{error}</p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="signup-name"
                  className="block text-xs font-semibold uppercase tracking-wider text-txt-secondary"
                >
                  Full Name
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-txt-tertiary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="signup-name"
                    type="text"
                    required
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full min-h-[44px] pl-10 pr-4 py-2.5 bg-surface-1 border border-control-border rounded-xl text-sm text-txt-primary placeholder:text-txt-tertiary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/25 transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="signup-email"
                  className="block text-xs font-semibold uppercase tracking-wider text-txt-secondary"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-txt-tertiary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="signup-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full min-h-[44px] pl-10 pr-4 py-2.5 bg-surface-1 border border-control-border rounded-xl text-sm text-txt-primary placeholder:text-txt-tertiary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/25 transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label
                    htmlFor="signup-password"
                    className="block text-xs font-semibold uppercase tracking-wider text-txt-secondary"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-txt-tertiary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="signup-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full min-h-[44px] pl-10 pr-10 py-2.5 bg-surface-1 border border-control-border rounded-xl text-sm text-txt-primary placeholder:text-txt-tertiary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/25 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg inline-flex items-center justify-center text-txt-tertiary hover:text-txt-primary hover:bg-surface-2 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="signup-confirm"
                    className="block text-xs font-semibold uppercase tracking-wider text-txt-secondary"
                  >
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-txt-tertiary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="signup-confirm"
                      type={showConfirm ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full min-h-[44px] pl-10 pr-10 py-2.5 bg-surface-1 border border-control-border rounded-xl text-sm text-txt-primary placeholder:text-txt-tertiary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/25 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((prev) => !prev)}
                      aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg inline-flex items-center justify-center text-txt-tertiary hover:text-txt-primary hover:bg-surface-2 cursor-pointer"
                    >
                      {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Password Requirements */}
              <div className="p-3.5 bg-surface-2 border border-subtle-border rounded-xl text-xs space-y-2">
                <p className="font-semibold text-txt-secondary">Password Requirements</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  <div className={`flex items-center gap-1.5 ${isMinLength ? 'text-success font-medium' : 'text-txt-tertiary'}`}>
                    {isMinLength ? <Check className="w-3.5 h-3.5 shrink-0" /> : <X className="w-3.5 h-3.5 shrink-0" />}
                    <span>At least 8 characters</span>
                  </div>
                  <div className={`flex items-center gap-1.5 ${hasLetter ? 'text-success font-medium' : 'text-txt-tertiary'}`}>
                    {hasLetter ? <Check className="w-3.5 h-3.5 shrink-0" /> : <X className="w-3.5 h-3.5 shrink-0" />}
                    <span>At least 1 letter</span>
                  </div>
                  <div className={`flex items-center gap-1.5 ${hasNumber ? 'text-success font-medium' : 'text-txt-tertiary'}`}>
                    {hasNumber ? <Check className="w-3.5 h-3.5 shrink-0" /> : <X className="w-3.5 h-3.5 shrink-0" />}
                    <span>At least 1 number</span>
                  </div>
                  <div className={`flex items-center gap-1.5 ${passwordsMatch ? 'text-success font-medium' : 'text-txt-tertiary'}`}>
                    {passwordsMatch ? <Check className="w-3.5 h-3.5 shrink-0" /> : <X className="w-3.5 h-3.5 shrink-0" />}
                    <span>Passwords match</span>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={!isFormValid || submitting}
                className="iq-btn w-full min-h-[46px] py-2.5 px-4 rounded-xl bg-primary hover:bg-primary-dark text-white font-semibold text-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed mt-1"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Creating Account...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>Create Account</span>
                  </>
                )}
              </button>
            </form>

            <p className="text-center text-sm text-txt-secondary pt-1">
              Already have an account?{' '}
              <Link to="/login" className="text-primary-text font-semibold hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
