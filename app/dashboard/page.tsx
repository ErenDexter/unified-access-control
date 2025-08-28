import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { DashboardHeader } from "@/components/dashboard-header";
import { AppGrid } from "@/components/app-grid";
import { QuickStats } from "@/components/quick-stats";
import { SessionStatus } from "@/components/session-status";

export default async function DashboardPage() {
  const session = await getSession();

  if (!session?.isAuthenticated) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen">
      <DashboardHeader userEmail={session.email} />

      <main className="container mx-auto px-4 py-8 space-y-8">
        <div className="space-y-4 animate-slide-up">
          <h1 className="text-4xl font-bold text-balance">
            Welcome back to your command center
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl">
            Access all your business applications from one secure, modern portal
            designed for efficiency
          </p>
        </div>

        <div className="animate-float">
          <QuickStats />
        </div>

        {/* Application Grid */}
        <div className="space-y-6 animate-slide-up">
          <h2 className="text-2xl font-semibold">Your Applications</h2>
          <AppGrid />
        </div>

        {/* Session Status */}
        <div className="space-y-6 animate-slide-up">
          <h2 className="text-2xl font-semibold">Session Management</h2>
          <SessionStatus />
        </div>
      </main>
    </div>
  );
}
