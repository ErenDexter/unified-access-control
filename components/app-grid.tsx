"use client";

import type React from "react";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Users,
  DollarSign,
  Calculator,
  ExternalLink,
  Loader2,
  CheckCircle,
  AlertCircle,
  Zap,
} from "lucide-react";

interface AppCardProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  status: "connected" | "pending";
  url: string;
  onAccess: (url: string, title: string) => void;
  isLoading?: boolean;
  gradient: string;
}

function AppCard({
  title,
  description,
  icon,
  status,
  url,
  onAccess,
  isLoading,
  gradient,
}: AppCardProps) {
  return (
    <Card
      className={`glass card-hover group relative overflow-hidden ${gradient}`}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

      <CardHeader className="pb-4 relative z-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-gradient-to-br from-primary/20 to-accent/20 rounded-xl group-hover:scale-110 transition-transform duration-300">
              {icon}
            </div>
            <div>
              <CardTitle className="text-xl font-bold gradient-text">
                {title}
              </CardTitle>
              <CardDescription className="text-sm text-muted-foreground">
                {description}
              </CardDescription>
            </div>
          </div>
          <Badge
            variant={status === "connected" ? "default" : "secondary"}
            className={
              status === "connected"
                ? "bg-gradient-to-r from-primary to-accent text-white"
                : ""
            }
          >
            {status === "connected" ? (
              <>
                <Zap className="mr-1 h-3 w-3" />
                Connected
              </>
            ) : (
              "Pending"
            )}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="relative z-10">
        <Button
          onClick={() => onAccess(url, title)}
          className="w-full bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-white font-semibold py-3 rounded-xl transition-all duration-300 hover:shadow-lg hover:shadow-primary/30"
          disabled={status !== "connected" || isLoading}
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Connecting...
            </>
          ) : (
            <>
              <ExternalLink className="mr-2 h-5 w-5" />
              Launch {title}
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}

export function AppGrid() {
  const [loadingApp, setLoadingApp] = useState<string | null>(null);
  const [notification, setNotification] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const handleAppAccess = async (url: string, title: string) => {
    setLoadingApp(title);
    setNotification(null);

    try {
      const proxyUrl = `/api/sso/proxy?url=${encodeURIComponent(
        url
      )}&app=${encodeURIComponent(title)}`;

      setNotification({
        type: "success",
        message: `Authenticating and opening ${title}...`,
      });

      setTimeout(() => {
        window.open(proxyUrl, "_blank");

        setNotification({
          type: "success",
          message: `Successfully opened ${title} in new tab`,
        });
      }, 1000);
    } catch (error) {
      console.error("Error accessing app:", error);
      setNotification({
        type: "error",
        message: `Network error while accessing ${title}`,
      });
    } finally {
      setLoadingApp(null);
      setTimeout(() => setNotification(null), 5000);
    }
  };

  const applications = [
    {
      title: "CRM",
      description: "Customer Relationship Management",
      icon: <Users className="h-6 w-6 text-primary" />,
      status: "connected" as const,
      url: "https://crm.starlabsoftware.com/admin",
      gradient: "hover:shadow-blue-500/20",
    },
    {
      title: "HRM",
      description: "Human Resource Management",
      icon: <DollarSign className="h-6 w-6 text-primary" />,
      status: "connected" as const,
      url: "https://hrm.starlabsoftware.com/dashboard",
      gradient: "hover:shadow-green-500/20",
    },
    {
      title: "Accounting",
      description: "Accounting and Inventory Management",
      icon: <Calculator className="h-6 w-6 text-primary" />,
      status: "connected" as const,
      url: "https://accounting-inventory.starlabsoftware.com/dashboard",
      gradient: "hover:shadow-purple-500/20",
    },
  ];

  return (
    <div className="space-y-8">
      {notification && (
        <Alert
          variant={notification.type === "error" ? "destructive" : "default"}
          className="glass animate-slide-up"
        >
          {notification.type === "success" ? (
            <CheckCircle className="h-5 w-5" />
          ) : (
            <AlertCircle className="h-5 w-5" />
          )}
          <AlertDescription className="font-medium">
            {notification.message}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {applications.map((app, index) => (
          <div
            key={app.title}
            className="animate-slide-up"
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            <AppCard
              title={app.title}
              description={app.description}
              icon={app.icon}
              status={app.status}
              url={app.url}
              onAccess={handleAppAccess}
              isLoading={loadingApp === app.title}
              gradient={app.gradient}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
