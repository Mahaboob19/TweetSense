
import { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  Building2,
  UserRound,
} from 'lucide-react';
import toast from 'react-hot-toast';

import PersonalLoginForm from '../components/PersonalLoginForm';
import BusinessLoginForm from '../components/BusinessLoginForm';
import { loginUser } from '../services/authService';

function LoginPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [isSubmitting, setIsSubmitting] = useState(false);

  const accountType =
    searchParams.get('type') === 'business' ? 'business' : 'personal';

  const handleAccountChange = (type) => {
    setSearchParams({ type });
  };

  const handleLogin = async (formData) => {
    // Business login is not available yet.
    // Never send a business login request to the backend.
    if (accountType === 'business') {
      toast.info('Business Account is Coming Soon!');
      return;
    }

    if (isSubmitting) return;

    setIsSubmitting(true);

    try {
      const payload = {
        account_type: 'personal',
        identifier: formData.identifier.trim(),
        password: formData.password,
      };

      const result = await loginUser(payload);

      toast.success(result.message || 'Login successful!');

      // Redirect after successful personal authentication.
      navigate('/dashboard', { replace: true });

    } catch (error) {
      const detail = error.response?.data?.detail;

      toast.error(
        typeof detail === 'string'
          ? detail
          : 'Unable to log in. Please check your credentials.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-50 px-4 py-10">
      {/* Background decoration */}
      <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-blue-100/70 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-teal-100/60 blur-3xl" />

      <div className="relative z-10 w-full max-w-xl">

        {/* Header */}
        <div className="mb-8 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-blue-700"
          >
            <ArrowLeft size={18} />
            Back to account selection
          </Link>

          <Link to="/" className="flex shrink-0 items-center gap-2">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-700 to-teal-500 text-white shadow-lg shadow-blue-900/15">
              <Activity size={24} />
            </span>

            <span className="text-xl font-bold tracking-tight text-slate-900">
              Tweet<span className="text-blue-700">Sense</span>
            </span>
          </Link>
        </div>

        {/* Account type selector */}
        <div className="mb-6 grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-sm">

          <button
            type="button"
            onClick={() => handleAccountChange('business')}
            aria-pressed={accountType === 'business'}
            className={`flex items-center justify-center gap-2 rounded-lg px-3 py-3 text-sm font-semibold transition ${
              accountType === 'business'
                ? 'bg-blue-700 text-white shadow-md shadow-blue-900/15'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Building2 size={18} />
            Business User
          </button>

          <button
            type="button"
            onClick={() => handleAccountChange('personal')}
            aria-pressed={accountType === 'personal'}
            className={`flex items-center justify-center gap-2 rounded-lg px-3 py-3 text-sm font-semibold transition ${
              accountType === 'personal'
                ? 'bg-teal-600 text-white shadow-md shadow-teal-900/15'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <UserRound size={18} />
            Normal User
          </button>

        </div>

        {/* Login card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-9">

          {accountType === 'business' ? (
            <BusinessLoginForm
              onSubmit={handleLogin}
              isSubmitting={isSubmitting}
            />
          ) : (
            <PersonalLoginForm
              onSubmit={handleLogin}
              isSubmitting={isSubmitting}
            />
          )}

        </section>

        <p className="mt-6 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} TweetSense. All rights reserved.
        </p>

      </div>
    </main>
  );
}

export default LoginPage;
