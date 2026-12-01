import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '../utils/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = async () => {
    const token = localStorage.getItem('atelier_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const { data } = await api.get('/auth/profile');
      setUser(data.user);
      return data.user;
    } catch {
      localStorage.removeItem('atelier_token');
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshProfile();
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    if (data.token) {
      localStorage.setItem('atelier_token', data.token);
    }
    setUser(data.user);
    return data.user;
  };

  const register = async (name, email, password) => {
    const { data } = await api.post('/auth/register', { name, email, password });
    if (data.token) {
      localStorage.setItem('atelier_token', data.token);
    }
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network errors on logout cleanup
    } finally {
      localStorage.removeItem('atelier_token');
      setUser(null);
    }
  };

  const addAddress = async (addressPayload) => {
    const { data } = await api.post('/users/addresses', addressPayload);
    setUser((prev) =>
      prev
        ? {
            ...prev,
            savedAddresses: data.savedAddresses,
            addresses: data.savedAddresses,
          }
        : prev
    );
    return data.savedAddresses;
  };

  const deleteAddress = async (addressId) => {
    const { data } = await api.delete(`/users/addresses/${addressId}`);
    setUser((prev) =>
      prev
        ? {
            ...prev,
            savedAddresses: data.savedAddresses,
            addresses: data.savedAddresses,
          }
        : prev
    );
    return data.savedAddresses;
  };

  const setDefaultAddress = async (addressId) => {
    const { data } = await api.put(`/users/addresses/${addressId}/default`);
    setUser((prev) =>
      prev
        ? {
            ...prev,
            savedAddresses: data.savedAddresses,
            addresses: data.savedAddresses,
          }
        : prev
    );
    return data.savedAddresses;
  };

  const toggleWishlist = async (productId) => {
    const { data } = await api.post(`/users/wishlist/${productId}`);
    setUser((prev) => (prev ? { ...prev, wishlist: data.wishlist } : prev));
    return data;
  };

  const fetchWishlist = async () => {
    const { data } = await api.get('/users/wishlist');
    setUser((prev) => (prev ? { ...prev, wishlist: data.wishlist } : prev));
    return data.wishlist;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: Boolean(user && (user.role === 'admin' || user.isAdmin === true)),
        login,
        register,
        logout,
        refreshProfile,
        addAddress,
        deleteAddress,
        setDefaultAddress,
        toggleWishlist,
        fetchWishlist,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
};
