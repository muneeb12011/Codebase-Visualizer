const API_URL = import.meta.env.VITE_API_URL;

// ========================
// TOKEN STORAGE
// ========================
export function saveToken(token: string) {
  localStorage.setItem("auth_token", token);
}

export function getToken(): string | null {
  return localStorage.getItem("auth_token");
}

export function clearToken() {
  localStorage.removeItem("auth_token");
}

export function consumeTokenFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const token = params.get("token");
  if (token) {
    saveToken(token);
    params.delete("token");
    const newUrl =
      window.location.pathname +
      (params.toString() ? `?${params.toString()}` : "") +
      window.location.hash;
    window.history.replaceState({}, "", newUrl);
  }
}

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

// ========================
// FETCH HELPER
// ========================
function authHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const token = getToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}

// ========================
// GET CURRENT USER
// ========================
export async function getCurrentUser(): Promise<User | null> {
  const token = getToken();
  if (!token) return null;

  try {
    const res = await fetch(`${API_URL}/api/auth/me`, {
      method: "GET",
      headers: authHeaders(),
    });

    // FIX 1: clear bad token so user isn't stuck in auth loop
    if (!res.ok) {
      clearToken();
      return null;
    }

    return await res.json() as User;
  } catch {
    return null;
  }
}

// ========================
// EMAIL / PASSWORD
// ========================
export async function login(
  email: string,
  password: string,
  remember: boolean = false
): Promise<User> {
  const res = await fetch(`${API_URL}/api/auth/login`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ email, password, remember }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Login failed");

  if (data.token) saveToken(data.token);
  return (data.user ?? data) as User;
}

export async function signup(
  name: string,
  email: string,
  password: string
): Promise<{ user: User; requiresVerification: boolean }> {
  const res = await fetch(`${API_URL}/api/auth/signup`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ name, email, password }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Signup failed");

  if (data.token) saveToken(data.token);

  // FIX 2: always return full expected shape
  return {
    user: data.user ?? data,
    requiresVerification: data.requiresVerification ?? false,
  };
}

// ========================
// EMAIL VERIFICATION
// ========================
export async function verifyEmail(token: string): Promise<void> {
  const res = await fetch(
    `${API_URL}/api/auth/verify-email?token=${encodeURIComponent(token)}`,
    { headers: authHeaders() }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Verification failed");
}

export async function resendVerification(email: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/auth/resend-verification`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ email }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Could not resend");
}

// ========================
// PASSWORD RESET
// ========================
export async function forgotPassword(email: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/auth/forgot-password`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ email }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
}

export async function resetPassword(token: string, password: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/auth/reset-password`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ token, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Reset failed");
}

// ========================
// OAUTH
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
      headers: authHeaders(),
    });
  } catch {
    // ignore
  }
  clearToken();
  // FIX 3: go to /login not / to avoid redirect loop on protected routes
  window.location.href = "/login";
}