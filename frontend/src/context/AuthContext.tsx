"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  apiFetch,
  clearStoredAuth,
  getStoredToken,
  setStoredAuth,
} from "@/lib/api";
import type { TokenResponse, UserPublic } from "@/lib/types";

interface AuthContextValue {
  user: UserPublic | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserPublic>;
  register: (payload: {
    full_name: string;
    email: string;
    password: string;
    location: string;
    farm_name?: string;
  }) => Promise<UserPublic>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserPublic | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshUser = async () => {
    const token = getStoredToken();
    if (!token) {
      clearStoredAuth();
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await apiFetch<UserPublic>("/api/auth/me");
      setUser(me);
      setStoredAuth(token, me);
    } catch {
      clearStoredAuth();
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refreshUser();
  }, []);

  const login = async (email: string, password: string): Promise<UserPublic> => {
    const body = new URLSearchParams();
    body.set("username", email);
    body.set("password", password);
    const res = await apiFetch<TokenResponse>(
      "/token",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
      },
      false
    );
    setStoredAuth(res.access_token, res.user);
    setUser(res.user);
    return res.user;
  };

  const register = async (payload: {
    full_name: string;
    email: string;
    password: string;
    location: string;
    farm_name?: string;
  }): Promise<UserPublic> => {
    const res = await apiFetch<TokenResponse>(
      "/api/auth/register",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      false
    );
    setStoredAuth(res.access_token, res.user);
    setUser(res.user);
    return res.user;
  };

  const logout = () => {
    const token = getStoredToken();
    if (token) {
      void apiFetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    }
    clearStoredAuth();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
