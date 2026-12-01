import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ADMIN_PATH } from '../utils/adminPath';

const Auth = () => {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/profile';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      let user;
      if (mode === 'login') {
        user = await login(email, password);
      } else {
        user = await register(name, email, password);
      }
      if ((user?.role === 'admin' || user?.isAdmin === true) && redirectTo === '/profile') {
        navigate(ADMIN_PATH, { replace: true });
      } else {
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 'Authentication could not be completed.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[80vh] bg-[#FAF9F6] px-5 lg:px-12 py-16 flex items-center justify-center">
      <div className="w-full max-w-md bg-[#FFFFFF] border border-[#E5E0D8] p-8 sm:p-10">
        <div className="mb-8 border-b border-[#E5E0D8] pb-6">
          <span className="font-caption uppercase tracking-[0.2em] text-[#666666] block mb-2">
            Atelier Private Client Access
          </span>
          <h1 className="font-headline-lg text-[#1A1A1A]">
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </h1>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 border border-[#E5E0D8] mb-8">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`py-2.5 font-label-sm uppercase tracking-[0.16em] transition-colors ${
              mode === 'login'
                ? 'bg-[#1A1A1A] text-white'
                : 'bg-[#FAF9F6] text-[#666666] hover:text-[#1A1A1A]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`py-2.5 font-label-sm uppercase tracking-[0.16em] transition-colors ${
              mode === 'register'
                ? 'bg-[#1A1A1A] text-white'
                : 'bg-[#FAF9F6] text-[#666666] hover:text-[#1A1A1A]'
            }`}
          >
            Register
          </button>
        </div>

        {error && (
          <div className="mb-6 border border-[#BA1A1A] bg-[#FFDAD6]/40 px-4 py-3 font-body-md text-[#93000A]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {mode === 'register' && (
            <div>
              <label className="font-caption uppercase tracking-[0.16em] text-[#666666] block mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ARIA MONTGOMERY"
                className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md text-[#1A1A1A] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="font-caption uppercase tracking-[0.16em] text-[#666666] block mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="CLIENT@ATELIER.IN"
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
            {submitting
              ? 'Authenticating...'
              : mode === 'login'
              ? 'Enter Atelier'
              : 'Register Client Profile'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Auth;
