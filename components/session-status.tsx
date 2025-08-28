"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { RefreshCw, Clock, CheckCircle, XCircle } from "lucide-react"

interface SessionStatus {
  app: string
  authenticated: boolean
  lastAccess: number | null
  expiresAt?: number | null
}

export function SessionStatus() {
  const [sessions, setSessions] = useState<SessionStatus[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const fetchSessionStatus = async () => {
    try {
      const response = await fetch("/api/sso/status")
      if (response.ok) {
        const data = await response.json()
        setSessions(data.statuses || [])
      }
    } catch (error) {
      console.error("Failed to fetch session status:", error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchSessionStatus()
    // Refresh every 30 seconds
    const interval = setInterval(fetchSessionStatus, 30000)
    return () => clearInterval(interval)
  }, [])

  const formatLastAccess = (timestamp: number | null) => {
    if (!timestamp) return "Never"
    const now = Date.now()
    const diff = now - timestamp
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(minutes / 60)

    if (hours > 0) return `${hours}h ago`
    if (minutes > 0) return `${minutes}m ago`
    return "Just now"
  }

  const getTimeUntilExpiry = (expiresAt: number | null) => {
    if (!expiresAt) return null
    const now = Date.now()
    const diff = expiresAt - now
    if (diff <= 0) return "Expired"

    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(minutes / 60)

    if (hours > 0) return `${hours}h ${minutes % 60}m`
    return `${minutes}m`
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <RefreshCw className="h-4 w-4 animate-spin" />
            <span>Loading Session Status...</span>
          </CardTitle>
        </CardHeader>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center space-x-2">
            <Clock className="h-4 w-4" />
            <span>Active Sessions</span>
          </CardTitle>
          <Button variant="outline" size="sm" onClick={fetchSessionStatus}>
            <RefreshCw className="h-3 w-3 mr-1" />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {sessions.map((session) => (
            <div key={session.app} className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center space-x-3">
                {session.authenticated ? (
                  <CheckCircle className="h-4 w-4 text-green-500" />
                ) : (
                  <XCircle className="h-4 w-4 text-gray-400" />
                )}
                <div>
                  <p className="font-medium">{session.app}</p>
                  <p className="text-sm text-muted-foreground">Last access: {formatLastAccess(session.lastAccess)}</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                {session.authenticated && session.expiresAt && (
                  <span className="text-xs text-muted-foreground">
                    Expires in {getTimeUntilExpiry(session.expiresAt)}
                  </span>
                )}
                <Badge variant={session.authenticated ? "default" : "secondary"}>
                  {session.authenticated ? "Active" : "Inactive"}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
