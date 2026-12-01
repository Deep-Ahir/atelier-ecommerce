import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const AdminRoute = ({ children }) => {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-[#FAF9F6]">
        <span className="font-label-sm uppercase tracking-[0.2em] text-[#666666]">
          Verifying Atelier Credentials...
        </span>
      </div>
    );
  }

  let hasToken = false;
  try {
    hasToken = Boolean(localStorage.getItem('atelier_token'));
  } catch {
    hasToken = false;
  }

  const isAuthorizedAdmin = Boolean(
    hasToken &&
      isAuthenticated &&
      user &&
      (user.role === 'admin' || user.isAdmin === true)
  );

  if (!isAuthorizedAdmin) {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default AdminRoute;
