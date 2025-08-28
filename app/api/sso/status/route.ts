import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { SSOSessionManager } from "@/lib/sso-utils"

export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session?.isAuthenticated) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const appName = searchParams.get("app")

    if (!appName) {
      // Return status for all apps
      const apps = ["CRM", "HRM", "Accounting"]
      const statuses = apps.map((app) => ({
        app,
        authenticated: !!SSOSessionManager.getSession(session.email, app),
        lastAccess: SSOSessionManager.getSession(session.email, app)?.authenticatedAt || null,
      }))

      return NextResponse.json({ statuses })
    }

    // Return status for specific app
    const ssoSession = SSOSessionManager.getSession(session.email, appName)
    return NextResponse.json({
      app: appName,
      authenticated: !!ssoSession,
      lastAccess: ssoSession?.authenticatedAt || null,
      expiresAt: ssoSession?.expiresAt || null,
    })
  } catch (error) {
    console.error("Status check error:", error)
    return NextResponse.json({ error: "Status check failed" }, { status: 500 })
  }
}
