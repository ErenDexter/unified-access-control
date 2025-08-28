import { type NextRequest, NextResponse } from "next/server";
import { getSession, getStoredCredentials } from "@/lib/auth";
import {
  SSOSessionManager,
  extractCSRFToken,
  retryAuthentication,
} from "@/lib/sso-utils";

interface AuthenticationResult {
  success: boolean;
  redirectUrl?: string;
  sessionCookies?: string[];
  error?: string;
}

async function authenticateToCRM(
  email: string,
  password: string
): Promise<AuthenticationResult> {
  return retryAuthentication(async () => {
    const loginPageResponse = await fetch(
      "https://crm.starlabsoftware.com/admin/authentication",
      {
        method: "GET",
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        },
      }
    );

    if (!loginPageResponse.ok) {
      throw new Error("Failed to access CRM login page");
    }

    const loginPageHtml = await loginPageResponse.text();
    const csrfToken = extractCSRFToken(loginPageHtml, "csrf_token_name") || "";
    const setCookieHeaders = loginPageResponse.headers.getSetCookie();
    const cookies = setCookieHeaders
      .map((cookie) => cookie.split(";")[0])
      .join("; ");

    const authResponse = await fetch(
      "https://crm.starlabsoftware.com/admin/authentication",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          Cookie: cookies,
          Referer: "https://crm.starlabsoftware.com/admin/authentication",
        },
        body: new URLSearchParams({
          csrf_token_name: csrfToken,
          email: email,
          password: password,
          remember: "on",
        }),
        redirect: "manual",
      }
    );

    if (
      authResponse.status === 302 ||
      authResponse.status === 200 ||
      authResponse.status === 303
    ) {
      const authCookies = authResponse.headers.getSetCookie();
      return {
        success: true,
        redirectUrl: "https://crm.starlabsoftware.com/admin",
        sessionCookies: authCookies,
      };
    }

    throw new Error("CRM authentication failed");
  });
}

async function authenticateToHRM(
  email: string,
  password: string
): Promise<AuthenticationResult> {
  return retryAuthentication(async () => {
    const loginPageResponse = await fetch(
      "https://hrm.starlabsoftware.com/login",
      {
        method: "GET",
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        },
      }
    );

    if (!loginPageResponse.ok) {
      throw new Error("Failed to access HRM login page");
    }

    const loginPageHtml = await loginPageResponse.text();
    const csrfToken = extractCSRFToken(loginPageHtml, "_token") || "";
    const setCookieHeaders = loginPageResponse.headers.getSetCookie();
    const cookies = setCookieHeaders
      .map((cookie) => cookie.split(";")[0])
      .join("; ");

    const authResponse = await fetch("https://hrm.starlabsoftware.com/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        Cookie: cookies,
        Referer: "https://hrm.starlabsoftware.com/login",
      },
      body: new URLSearchParams({
        _token: csrfToken,
        email: email,
        password: password,
      }),
      redirect: "manual",
    });

    if (
      authResponse.status === 302 ||
      authResponse.status === 303 ||
      authResponse.status === 200
    ) {
      const authCookies = authResponse.headers.getSetCookie();
      const locationHeader = authResponse.headers.get("location");
      const redirectUrl =
        locationHeader || "https://hrm.starlabsoftware.com/dashboard";

      return {
        success: true,
        redirectUrl: redirectUrl,
        sessionCookies: authCookies,
      };
    }

    throw new Error(
      `HRM authentication failed with status: ${authResponse.status}`
    );
  });
}

async function authenticateToAccounting(
  email: string,
  password: string
): Promise<AuthenticationResult> {
  return retryAuthentication(async () => {
    const loginPageResponse = await fetch(
      "https://accounting-inventory.starlabsoftware.com/login",
      {
        method: "GET",
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        },
      }
    );

    if (!loginPageResponse.ok) {
      throw new Error("Failed to access Accounting login page");
    }

    const loginPageHtml = await loginPageResponse.text();
    const csrfToken = extractCSRFToken(loginPageHtml, "_token") || "";
    const setCookieHeaders = loginPageResponse.headers.getSetCookie();
    const cookies = setCookieHeaders
      .map((cookie) => cookie.split(";")[0])
      .join("; ");

    const authResponse = await fetch(
      "https://accounting-inventory.starlabsoftware.com/login",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          Cookie: cookies,
          Referer: "https://accounting-inventory.starlabsoftware.com/login",
        },
        body: new URLSearchParams({
          _token: csrfToken,
          name: email,
          password: password,
        }),
        redirect: "manual",
      }
    );

    if (authResponse.status === 302 || authResponse.status === 200) {
      const authCookies = authResponse.headers.getSetCookie();
      return {
        success: true,
        redirectUrl:
          "https://accounting-inventory.starlabsoftware.com/dashboard",
        sessionCookies: authCookies,
      };
    }

    throw new Error("Accounting authentication failed");
  });
}

async function performAuthentication(
  targetUrl: string,
  appName: string,
  userEmail: string
): Promise<AuthenticationResult> {
  const credentials = await getStoredCredentials();
  if (!credentials) {
    throw new Error("No stored credentials found");
  }

  let authResult: AuthenticationResult;

  if (targetUrl.includes("crm.starlabsoftware.com")) {
    authResult = await authenticateToCRM(
      credentials.email,
      credentials.password
    );
  } else if (targetUrl.includes("hrm.starlabsoftware.com")) {
    authResult = await authenticateToHRM(
      credentials.email,
      credentials.password
    );
  } else if (targetUrl.includes("accounting-inventory.starlabsoftware.com")) {
    authResult = await authenticateToAccounting(
      credentials.email,
      credentials.password
    );
  } else {
    throw new Error("Unsupported application");
  }

  if (
    authResult.success &&
    authResult.sessionCookies &&
    authResult.redirectUrl
  ) {
    SSOSessionManager.storeSession(
      userEmail,
      appName,
      authResult.sessionCookies,
      authResult.redirectUrl
    );
  }

  return authResult;
}

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.isAuthenticated) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const targetUrl = searchParams.get("url");
    const appName = searchParams.get("app");

    if (!targetUrl || !appName) {
      return NextResponse.json(
        { error: "Missing required parameters" },
        { status: 400 }
      );
    }

    console.log(`Proxying request to: ${targetUrl} for app: ${appName}`);

    let ssoSession = SSOSessionManager.getSession(session.email, appName);

    if (!ssoSession) {
      console.log(`No SSO session found for ${appName}, authenticating...`);
      try {
        const authResult = await performAuthentication(
          targetUrl,
          appName,
          session.email
        );
        if (authResult.success) {
          ssoSession = SSOSessionManager.getSession(session.email, appName);
          console.log(`Authentication successful for ${appName}`);
        } else {
          return NextResponse.json(
            { error: authResult.error || "Authentication failed" },
            { status: 401 }
          );
        }
      } catch (error) {
        console.error(`Authentication failed for ${appName}:`, error);
        return NextResponse.json(
          {
            error:
              error instanceof Error ? error.message : "Authentication failed",
          },
          { status: 401 }
        );
      }
    }

    if (ssoSession) {
      console.log(`Using SSO session for ${appName}`);

      const cookieHeader = Array.isArray(ssoSession.sessionCookies)
        ? ssoSession.sessionCookies
            .map((cookie) => cookie.split(";")[0])
            .join("; ")
        : ssoSession.sessionCookies;

      const response = await fetch(targetUrl, {
        method: "GET",
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          Accept:
            "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.5",
          "Accept-Encoding": "gzip, deflate, br",
          Referer: targetUrl,
          Cookie: cookieHeader,
        },
        redirect: "manual",
      });

      console.log(`Response status: ${response.status}`);

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        if (location) {
          console.log(`Redirect to: ${location}`);
          const redirectUrl = location.startsWith("http")
            ? location
            : new URL(location, targetUrl).toString();
          return NextResponse.redirect(redirectUrl);
        }
      }

      if (response.ok) {
        const content = await response.text();
        const responseHeaders = new Headers();

        const headersToProxy = ["content-type", "cache-control", "expires"];
        headersToProxy.forEach((header) => {
          const value = response.headers.get(header);
          if (value) {
            responseHeaders.set(header, value);
          }
        });

        return new NextResponse(content, {
          status: response.status,
          headers: responseHeaders,
        });
      } else {
        console.log(
          `Request failed with status: ${response.status}, re-authenticating...`
        );
        SSOSessionManager.clearUserSessions(session.email);

        try {
          const authResult = await performAuthentication(
            targetUrl,
            appName,
            session.email
          );
          if (authResult.success && authResult.redirectUrl) {
            return NextResponse.redirect(authResult.redirectUrl);
          } else {
            return NextResponse.json(
              { error: authResult.error || "Re-authentication failed" },
              { status: 401 }
            );
          }
        } catch (error) {
          console.error(`Re-authentication failed for ${appName}:`, error);
          return NextResponse.json(
            {
              error:
                error instanceof Error
                  ? error.message
                  : "Re-authentication failed",
            },
            { status: 401 }
          );
        }
      }
    }

    return NextResponse.json(
      { error: "Unable to establish session" },
      { status: 500 }
    );
  } catch (error) {
    console.error("Proxy error:", error);
    return NextResponse.json({ error: "Proxy error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.isAuthenticated) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { targetUrl, appName } = await request.json();

    if (!targetUrl || !appName) {
      return NextResponse.json(
        { error: "Missing required parameters" },
        { status: 400 }
      );
    }

    console.log(`POST authentication request for: ${targetUrl} (${appName})`);

    const existingSession = SSOSessionManager.getSession(
      session.email,
      appName
    );
    if (existingSession) {
      SSOSessionManager.refreshSession(session.email, appName);
      return NextResponse.json({
        success: true,
        redirectUrl: existingSession.redirectUrl,
        message: `Using existing session for ${appName}`,
        cached: true,
      });
    }

    try {
      const authResult = await performAuthentication(
        targetUrl,
        appName,
        session.email
      );
      if (authResult.success && authResult.redirectUrl) {
        return NextResponse.json({
          success: true,
          redirectUrl: authResult.redirectUrl,
          message: `Successfully authenticated to ${appName}`,
          cached: false,
        });
      } else {
        return NextResponse.json(
          {
            error: authResult.error || "Authentication failed",
          },
          { status: 401 }
        );
      }
    } catch (error) {
      console.error(`Authentication error for ${appName}:`, error);
      return NextResponse.json(
        {
          error:
            error instanceof Error ? error.message : "Authentication failed",
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Proxy POST error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
