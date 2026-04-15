export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

interface StoredUser extends User {
  passwordHash: string;
}

const USERS_KEY = "cv_users";
const SESSION_KEY = "cv_session";

async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function getStoredUsers(): StoredUser[] {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) ?? "[]");
  } catch {
    return [];
  }
}

function saveUsers(users: StoredUser[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function getCurrentUser(): User | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY) ?? localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveSession(user: User, remember = false) {
  const data = JSON.stringify(user);
  if (remember) {
    localStorage.setItem(SESSION_KEY, data);
  } else {
    sessionStorage.setItem(SESSION_KEY, data);
  }
}

export function logout() {
  sessionStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(SESSION_KEY);
}

export async function signup(
  email: string,
  password: string,
  name: string
): Promise<User> {
  const users = getStoredUsers();
  if (users.find((u) => u.email.toLowerCase() === email.toLowerCase())) {
    throw new Error("An account with this email already exists.");
  }
  const passwordHash = await hashPassword(password);
  const user: StoredUser = {
    id: crypto.randomUUID(),
    email: email.toLowerCase(),
    name,
    passwordHash,
    createdAt: new Date().toISOString(),
  };
  saveUsers([...users, user]);
  const session: User = { id: user.id, email: user.email, name: user.name, createdAt: user.createdAt };
  saveSession(session, true);
  return session;
}

export async function login(
  email: string,
  password: string,
  remember = false
): Promise<User> {
  const users = getStoredUsers();
  const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (!user) {
    throw new Error("No account found with this email.");
  }
  const hash = await hashPassword(password);
  if (hash !== user.passwordHash) {
    throw new Error("Incorrect password. Please try again.");
  }
  const session: User = { id: user.id, email: user.email, name: user.name, createdAt: user.createdAt };
  saveSession(session, remember);
  return session;
}
