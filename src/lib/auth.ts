const API_URL = import.meta.env.VITE_API_URL;

// ========================
// TYPES
// ========================
export interface User {
  id?: string;
  email: string;
  name: string;
  picture?: string;
  provider: "google" | "github" | "email";
  emailVerified?: boolean;
  createdAt?: string;
}

export interface AuthResponse {
  user: User;
  token?: string;
}

// ========================
// GET CURRENT USER
// ========================
export async function getCurrentUser(): Promise<User | null> {
  try {
    const res = await fetch(`${API_URL}/api/auth/me`, {
      method: "GET",
      credentials: "include",
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

// ========================
// EMAIL / PASSWORD AUTH
// ========================
export async function login(
  email: string,
  password: string,
  remember = false
): Promise<User> {
  const res = await fetch(`${API_URL}/api/auth/login`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, remember }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? "Login failed");
  return data.user ?? data;
}

export async function signup(
  name: string,
  email: string,
  password: string
): Promise<{ user: User; requiresVerification: boolean }> {
  const res = await fetch(`${API_URL}/api/auth/signup`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? "Signup failed");

  return {
    user: data.user ?? data,
    requiresVerification: data.requiresVerification ?? true,
  };
}

// ========================
// EMAIL VERIFICATION
// ========================
export async function verifyEmail(token: string): Promise<User> {
  const res = await fetch(`${API_URL}/api/auth/verify-email?token=${token}`, {
    method: "GET",
    credentials: "include",
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? "Verification failed");
  return data.user ?? data;
}

export async function resendVerification(email: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/auth/resend-verification`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? "Failed to resend verification email");
}

// ========================
// PASSWORD RESET
// ========================
export async function forgotPassword(email: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/auth/forgot-password`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? "Failed to send reset email");
}

export async function resetPassword(token: string, password: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/auth/reset-password`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, password }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? "Failed to reset password");
}

// ========================
// OAUTH LOGIN
// ========================
export function loginWithGoogle() {
  window.location.href = `${API_URL}/api/auth/google`;
}

export function loginWithGitHub() {
  window.location.href = `${API_URL}/api/auth/github`;
}

// ========================
// LOGOUT
// ========================
export async function logout() {
  try {
    await fetch(`${API_URL}/api/auth/logout`, {
      method: "GET",
      credentials: "include",
    });
  } catch {
    // ignore
  }
  window.location.href = "/";
}