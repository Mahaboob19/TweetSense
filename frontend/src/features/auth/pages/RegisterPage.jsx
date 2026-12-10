
import { useState } from 'react';
import {
  ArrowLeft,
  Activity,
  Sparkles,
} from 'lucide-react';

import {
  Link,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';

import toast from 'react-hot-toast';

import AccountTypeSelector from '../../../components/common/AccountTypeSelector';
import PersonalRegisterForm from '../components/PersonalRegisterForm';
import BusinessRegisterForm from '../components/BusinessRegisterForm';

// Initial form data
const initialPersonalData = {
  fullName: '',
  username: '',
  email: '',
  password: '',
  confirmPassword: '',
};

const initialBusinessData = {
  companyName: '',
  industry: '',
  contactNumber: '',
  fullName: '',
  email: '',
  password: '',
  confirmPassword: '',
};

function RegisterPage() {
  const navigate = useNavigate();

  const [searchParams, setSearchParams] = useSearchParams();

  const accountType =
    searchParams.get('type') === 'business'
      ? 'business'
      : 'personal';

  const [personalData, setPersonalData] = useState(initialPersonalData);
  const [businessData, setBusinessData] = useState(initialBusinessData);

  const loading = false;

  // Switch registration type and update URL
  const handleAccountChange = (type) => {
    setSearchParams({ type });
  };

  // Handle input changes
  const handleChange = (event) => {
    const { name, value } = event.target;

    const updateData =
      accountType === 'personal'
        ? setPersonalData
        : setBusinessData;

    updateData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Handle registration submission
  const handleSubmit = (event) => {
    event.preventDefault();

    const formData =
      accountType === 'personal'
        ? personalData
        : businessData;

    if (formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }

    if (formData.password.length < 8) {
      toast.error('Password must contain at least 8 characters.');
      return;
    }

    if (
      accountType === 'personal' &&
      !/^[a-zA-Z0-9_]{3,30}$/.test(formData.username)
    ) {
      toast.error(
        'Username must be 3–30 characters and contain only letters, numbers or underscores.'
      );
      return;
    }

    if (
      accountType === 'business' &&
      formData.contactNumber &&
      !/^\+?[0-9\s-]{7,15}$/.test(formData.contactNumber)
    ) {
      toast.error('Please enter a valid contact number.');
      return;
    }

    toast.success(
      'Form validation successful. Backend integration is pending.'
    );
  };

  // Navigate to the matching Login form
  const handleLogin = () => {
    navigate(`/login?type=${accountType}`);
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:py-12">

      <div className="mx-auto max-w-lg">

        {/* Top Navigation */}
        <div className="mb-7 flex items-center justify-between gap-4">

          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-blue-700"
          >
            <ArrowLeft size={17} />
            <span>Back to account selection</span>
          </button>

          <Link to="/" className="flex shrink-0 items-center gap-2">

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-700 text-white shadow-md">
              <Activity size={22} />
            </div>

            <span className="text-lg font-extrabold text-slate-900">
              Tweet<span className="text-blue-700">Sense</span>
            </span>

          </Link>

        </div>

        {/* Account Type Selector */}
        <AccountTypeSelector
          accountType={accountType}
          onChange={handleAccountChange}
        />

        {/* Registration Card */}
        <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-200/50 sm:p-7">

          <div className="mb-7">

            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {accountType === 'personal'
                ? 'Create Personal Account'
                : 'Create Business Account'}
            </h1>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              {accountType === 'personal'
                ? 'For individuals who want to analyze tweets, comments, and public opinions.'
                : 'For companies, brands, business owners, and marketing teams.'}
            </p>

          </div>

          {/* Conditional Registration Forms */}
          {accountType === 'personal' ? (
            <PersonalRegisterForm
              formData={personalData}
              onChange={handleChange}
              onSubmit={handleSubmit}
              loading={loading}
            />
          ) : (
            <BusinessRegisterForm
              formData={businessData}
              onChange={handleChange}
              onSubmit={handleSubmit}
              loading={loading}
            />
          )}

          <div className="my-5 border-t border-slate-200" />

          {/* Login Navigation */}
          <p className="text-center text-sm text-slate-600">
            Already have an account?{' '}

            <button
              type="button"
              onClick={handleLogin}
              className="font-semibold text-blue-700 hover:text-blue-900"
            >
              Login
            </button>
          </p>

        </div>

        {/* Footer */}
        <p className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-400">
          <Sparkles size={14} />
          TweetSense – Social Media Sentiment Intelligence
        </p>

      </div>

    </div>
  );
}

export default RegisterPage;
