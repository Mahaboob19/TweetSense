
import FormInput from '../../../components/common/FormInput';
import PasswordInput from '../../../components/common/PasswordInput';

import { useState } from 'react';
import toast from 'react-hot-toast';
import { registerUser } from '../services/authService';


function PersonalRegisterForm({ formData, onChange, onSubmit, loading }) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
  event.preventDefault();

  if (isSubmitting) return;

  setIsSubmitting(true);

  try {
    const payload = {
      account_type: 'personal',
      full_name: formData.fullName,
      username: formData.username,
      email: formData.email,
      password: formData.password,
      confirm_password: formData.confirmPassword,
    };

    const result = await registerUser(payload);

    toast.success(result.message || 'Registration successful!');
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
        label="Full Name"
        name="fullName"
        value={formData.fullName}
        onChange={onChange}
        placeholder="John Doe"
        autoComplete="name"
      />

      <FormInput
        label="Username"
        name="username"
        value={formData.username}
        onChange={onChange}
        placeholder="Choose a username"
        autoComplete="username"
      />

      <FormInput
        label="Email Address"
        name="email"
        type="email"
        value={formData.email}
        onChange={onChange}
        placeholder="name@example.com"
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

export default PersonalRegisterForm;
