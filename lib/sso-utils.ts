export interface SSOSession {
  appName: string;
  sessionCookies: string[];
  authenticatedAt: number;
  expiresAt: number;
  redirectUrl: string;
}

export class SSOSessionManager {
  private static sessions = new Map<string, SSOSession>();

  static storeSession(
    userEmail: string,
    appName: string,
    sessionCookies: string[],
    redirectUrl: string
  ) {
    const sessionKey = `${userEmail}-${appName}`;
    const session: SSOSession = {
      appName,
      sessionCookies,
      redirectUrl,
      authenticatedAt: Date.now(),
      expiresAt: Date.now() + 60 * 60 * 1000,
    };
    this.sessions.set(sessionKey, session);
  }

  static getSession(userEmail: string, appName: string): SSOSession | null {
    const sessionKey = `${userEmail}-${appName}`;
    const session = this.sessions.get(sessionKey);

    if (!session) return null;

    if (Date.now() > session.expiresAt) {
      this.sessions.delete(sessionKey);
      return null;
    }

    return session;
  }

  static refreshSession(userEmail: string, appName: string) {
    const sessionKey = `${userEmail}-${appName}`;
    const session = this.sessions.get(sessionKey);

    if (session) {
      session.expiresAt = Date.now() + 60 * 60 * 1000;
      this.sessions.set(sessionKey, session);
    }
  }

  static clearUserSessions(userEmail: string) {
    const keysToDelete = Array.from(this.sessions.keys()).filter((key) =>
      key.startsWith(userEmail)
    );
    keysToDelete.forEach((key) => this.sessions.delete(key));
  }

  static clearAllSessions() {
    this.sessions.clear();
  }

  static getAllUserSessions(userEmail: string): SSOSession[] {
    return Array.from(this.sessions.entries())
      .filter(([key]) => key.startsWith(userEmail))
      .map(([, session]) => session);
  }
}

export function generateAuthenticatedUrl(
  baseUrl: string,
  sessionCookies: string[]
): string {
  return baseUrl;
}

export function extractCSRFToken(
  html: string,
  tokenName = "_token"
): string | null {
  const patterns = [
    new RegExp(`name="${tokenName}"\\s+value="([^"]+)"`),
    new RegExp(`name='${tokenName}'\\s+value='([^']+)'`),
    /<meta name="csrf-token" content="([^"]+)"/,
    /csrf_token_name.*?value="([^"]+)"/,
  ];

  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match) return match[1];
  }

  return null;
}

export function parseCookies(
  setCookieHeaders: string[]
): Record<string, string> {
  const cookies: Record<string, string> = {};

  setCookieHeaders.forEach((header) => {
    const [cookiePart] = header.split(";");
    const [name, value] = cookiePart.split("=");
    if (name && value) {
      cookies[name.trim()] = value.trim();
    }
  });

  return cookies;
}

export function formatCookiesForRequest(
  cookies: Record<string, string>
): string {
  return Object.entries(cookies)
    .map(([name, value]) => `${name}=${value}`)
    .join("; ");
}

export async function retryAuthentication<T>(
  operation: () => Promise<T>,
  maxRetries = 3,
  delay = 1000
): Promise<T> {
  let lastError: Error;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error as Error;
      console.warn(`Authentication attempt ${attempt} failed:`, error);

      if (attempt < maxRetries) {
        await new Promise((resolve) => setTimeout(resolve, delay * attempt));
      }
    }
  }

  throw lastError!;
}
