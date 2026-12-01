import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ADMIN_PATH } from '../utils/adminPath';

const AdminLogin = ({ accessDenied = false }) => {
  const { user, login, logout } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const displayedError =
    error ||
    (accessDenied ? 'Access Denied: Admin privileges required' : '');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const loggedInUser = await login(email.trim(), password);
      const isAuthorizedAdmin = Boolean(
        loggedInUser &&
          (loggedInUser.role === 'admin' || loggedInUser.isAdmin === true)
      );

      if (!isAuthorizedAdmin) {
        await logout();
        setError('Access Denied: Admin privileges required');
        return;
      }

      navigate(ADMIN_PATH, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message || 'Authentication could not be completed.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] px-5 lg:px-12 py-16 flex flex-col items-center justify-center">
      <div className="w-full max-w-md bg-[#FFFFFF] border border-[#E5E0D8] p-8 sm:p-10">
        <div className="mb-8 border-b border-[#E5E0D8] pb-6">
          <div className="flex items-center gap-2 text-[#666666] mb-2">
            <Shield className="w-3.5 h-3.5" strokeWidth={1.35} />
            <span className="font-caption uppercase tracking-[0.2em]">
              Atelier Management Access
            </span>
          </div>
          <h1 className="font-headline-lg text-[#1A1A1A]">
            Studio Console Sign In
          </h1>
          <p className="font-body-md text-[#666666] mt-2">
            Restricted administrative portal. Enter authorized studio
            credentials to continue.
          </p>
        </div>

        {displayedError && (
          <div className="mb-6 border border-[#BA1A1A] bg-[#FFDAD6]/40 px-4 py-3 font-body-md text-[#93000A]">
            {displayedError}
            {accessDenied && !error && user?.email && (
              <span className="block font-caption uppercase tracking-[0.12em] text-[#93000A] mt-1">
                Signed in as {user.email} (customer role)
              </span>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="font-caption uppercase tracking-[0.16em] text-[#666666] block mb-1.5">
              Studio Email
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ADMIN@ATELIER.IN"
              className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md text-[#1A1A1A] focus:outline-none"
            />
          </div>

          <div>
            <label className="font-caption uppercase tracking-[0.16em] text-[#666666] block mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md text-[#1A1A1A] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-[#1A1A1A] text-white font-label-lg uppercase tracking-[0.16em] py-4 hover:bg-[#333333] transition-colors disabled:bg-[#747878]"
          >
            {submitting ? 'Verifying Credentials...' : 'Enter Studio Console'}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-[#E5E0D8] flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 font-caption uppercase tracking-[0.16em] text-[#666666] hover:text-[#1A1A1A] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.35} />
            <span>Return to Storefront</span>
          </Link>
          <span className="font-caption uppercase tracking-[0.16em] text-[#8A857C]">
            Atelier Archive
          </span>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
