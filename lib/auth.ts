import { cookies } from "next/headers";

export interface UserCredentials {
  email: string;
  password: string;
}

export interface AuthSession {
  email: string;
  isAuthenticated: boolean;
  loginTime: number;
}

const ENCRYPTION_KEY = "sso-portal-key-2024";

function simpleEncrypt(text: string): string {
  return Buffer.from(text).toString("base64");
}

function simpleDecrypt(encrypted: string): string {
  return Buffer.from(encrypted, "base64").toString();
}

export async function storeCredentials(credentials: UserCredentials) {
  const cookieStore = await cookies();
  const encrypted = simpleEncrypt(JSON.stringify(credentials));

  cookieStore.set("sso-credentials", encrypted, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function getStoredCredentials(): Promise<UserCredentials | null> {
  try {
    const cookieStore = await cookies();
    const encrypted = cookieStore.get("sso-credentials")?.value;

    if (!encrypted) return null;

    const decrypted = simpleDecrypt(encrypted);
    return JSON.parse(decrypted);
  } catch {
    return null;
  }
}

export async function createSession(email: string) {
  const cookieStore = await cookies();
  const session: AuthSession = {
    email,
    isAuthenticated: true,
    loginTime: Date.now(),
  };

  cookieStore.set("sso-session", JSON.stringify(session), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 60 * 60 * 24,
  });
}

export async function getSession(): Promise<AuthSession | null> {
  try {
    const cookieStore = await cookies();
    const sessionData = cookieStore.get("sso-session")?.value;

    if (!sessionData) return null;

    const session: AuthSession = JSON.parse(sessionData);

    if (Date.now() - session.loginTime > 24 * 60 * 60 * 1000) {
      return null;
    }

    return session;
  } catch {
    return null;
  }
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete("sso-session");
  cookieStore.delete("sso-credentials");
}

export async function validateCredentials(
  email: string,
  password: string
): Promise<boolean> {
  return email === "sakibmojammalhoque@gmail.com" && password === "hoqu1234@";
}
