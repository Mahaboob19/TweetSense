import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

import FormInput from '../../../components/common/FormInput';
import PasswordInput from '../../../components/common/PasswordInput';
import { registerUser } from '../services/authService';

const industries = [
  'Technology & SaaS',
  'E-commerce & Retail',
  'Healthcare',
  'Education',
  'Finance & Banking',
  'Media & Entertainment',
  'Food & Hospitality',
  'Manufacturing',
  'Other',
];

function BusinessRegisterForm({ formData, onChange }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isSubmitting) return;

    if (formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }

    if (formData.password.length < 8) {
      toast.error('Password must contain at least 8 characters.');
      return;
    }

    if (
      formData.contactNumber &&
      !/^\+?[0-9\s-]{7,15}$/.test(formData.contactNumber)
    ) {
      toast.error('Please enter a valid contact number.');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        account_type: 'business',
        company_name: formData.companyName.trim(),
        industry: formData.industry,
        contact_number: formData.contactNumber?.trim() || null,
        full_name: formData.fullName.trim(),
        email: formData.email.trim(),
        password: formData.password,
        confirm_password: formData.confirmPassword,
      };

      const result = await registerUser(payload);

      toast.success(result.message || 'Registration successful! Please log in.');
      navigate('/login?type=business', { replace: true });
    } catch (error) {
      const message = error.response?.data?.detail;

      toast.error(
        typeof message === 'string'
          ? message
          : 'Please check your registration details.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <FormInput
        label="Business / Company Name"
        name="companyName"
        value={formData.companyName}
        onChange={onChange}
        placeholder="Acme Corporation"
        autoComplete="organization"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="industry"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Industry / Business Category
          </label>

          <select
            id="industry"
            name="industry"
            value={formData.industry}
            onChange={onChange}
            required
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
          >
            <option value="">Select industry</option>
            {industries.map((industry) => (
              <option key={industry} value={industry}>
                {industry}
              </option>
            ))}
          </select>
        </div>

        <FormInput
          label="Contact Number"
          name="contactNumber"
          type="tel"
          value={formData.contactNumber}
          onChange={onChange}
          placeholder="+91 9876543210"
          required={false}
          autoComplete="tel"
        />
      </div>

      <FormInput
        label="Full Name"
        name="fullName"
        value={formData.fullName}
        onChange={onChange}
        placeholder="John Doe"
        autoComplete="name"
      />

      <FormInput
        label="Business Email"
        name="email"
        type="email"
        value={formData.email}
        onChange={onChange}
        placeholder="name@company.com"
        autoComplete="email"
      />

      <PasswordInput
        label="Password"
        name="password"
        value={formData.password}
        onChange={onChange}
        autoComplete="new-password"
      />

      <PasswordInput
        label="Confirm Password"
        name="confirmPassword"
        value={formData.confirmPassword}
        onChange={onChange}
        placeholder="Confirm your password"
        autoComplete="new-password"
      />

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full rounded-xl bg-blue-700 px-5 py-3.5 font-semibold text-white shadow-lg shadow-blue-100 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? 'Creating Account...' : 'Create Account'}
      </button>
    </form>
  );
}

export default BusinessRegisterForm;
