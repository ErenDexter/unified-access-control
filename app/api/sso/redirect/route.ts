import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { SSOSessionManager } from "@/lib/sso-utils";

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

    console.log(
      `Performing authenticated request to: ${targetUrl} for app: ${appName}`
    );

    // Check if we have an active SSO session for this app
    const ssoSession = SSOSessionManager.getSession(session.email, appName);

    if (ssoSession) {
      console.log(
        `Found SSO session for ${appName}, making authenticated request`
      );

      // Prepare cookies for the request
      const cookieHeader = Array.isArray(ssoSession.sessionCookies)
        ? ssoSession.sessionCookies
            .map((cookie) => cookie.split(";")[0])
            .join("; ")
        : ssoSession.sessionCookies;

      // Make an authenticated request to establish the session on the target site
      const response = await fetch(targetUrl, {
        method: "GET",
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          Accept:
            "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.5",
          "Accept-Encoding": "gzip, deflate",
          Referer: targetUrl,
          Cookie: cookieHeader,
        },
        redirect: "follow", // Follow redirects automatically
      });

      console.log(`Response status: ${response.status} for ${targetUrl}`);

      if (response.ok || response.status === 302 || response.status === 301) {
        // Create an HTML page that will redirect the user to the target URL
        // This creates a clean redirect that establishes a new browsing context
        const htmlContent = `
          <!DOCTYPE html>
          <html>
          <head>
            <title>Redirecting to ${appName}...</title>
            <meta charset="utf-8">
            <style>
              body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                display: flex;
                justify-content: center;
                align-items: center;
                height: 100vh;
                margin: 0;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
              }
              .container {
                text-align: center;
                padding: 2rem;
                background: rgba(255, 255, 255, 0.1);
                border-radius: 10px;
                backdrop-filter: blur(10px);
              }
              .spinner {
                border: 3px solid rgba(255, 255, 255, 0.3);
                border-radius: 50%;
                border-top: 3px solid white;
                width: 40px;
                height: 40px;
                animation: spin 1s linear infinite;
                margin: 0 auto 1rem;
              }
              @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
              }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="spinner"></div>
              <h2>Redirecting to ${appName}...</h2>
              <p>You will be redirected automatically.</p>
              <p><a href="${targetUrl}" style="color: #fff;">Click here if you are not redirected</a></p>
            </div>
            <script>
              // Small delay to show the loading screen, then redirect
              setTimeout(() => {
                window.location.href = '${targetUrl}';
              }, 1500);
            </script>
          </body>
          </html>
        `;

        return new NextResponse(htmlContent, {
          status: 200,
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-cache, no-store, must-revalidate",
            Pragma: "no-cache",
            Expires: "0",
          },
        });
      } else {
        console.log(
          `Authentication may have expired for ${appName}, status: ${response.status}`
        );
        // Session might have expired, redirect back for re-authentication
        return NextResponse.redirect(
          new URL(`/dashboard?auth_expired=${appName}`, request.url)
        );
      }
    }

    console.log(`No SSO session found for ${appName}`);
    // If no valid session, redirect back to dashboard for re-authentication
    return NextResponse.redirect(
      new URL(`/dashboard?auth_required=${appName}`, request.url)
    );
  } catch (error) {
    console.error("Redirect error:", error);
    return NextResponse.json({ error: "Redirect error" }, { status: 500 });
  }
}
