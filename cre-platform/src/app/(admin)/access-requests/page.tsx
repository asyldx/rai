"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { formatDate } from "@/lib/utils"

export default function AccessRequestsPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [pendingRequests, setPendingRequests] = useState<any[]>([])
  const [allRequests, setAllRequests] = useState<any[]>([])
  const [error, setError] = useState<string | null>(null)
  const [processingId, setProcessingId] = useState<string | null>(null)
  const [rejectReason, setRejectReason] = useState<Record<string, string>>({})
  const [roleSelection, setRoleSelection] = useState<Record<string, string>>({})

  useEffect(() => {
    checkPermissionAndLoad()
  }, [])

  async function checkPermissionAndLoad() {
    try {
      setLoading(true)
      const supabase = createClient()

      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        router.push("/login")
        return
      }

      // Check if user has admin role
      const { data: membership } = await supabase
        .from("client_members")
        .select("role")
        .eq("user_id", user.id)
        .single()

      if (!membership || membership.role !== "admin") {
        setError("Access denied - Admin role required")
        return
      }

      await loadRequests()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function loadRequests() {
    const supabase = createClient()

    // Get pending access requests
    const { data: pending } = await supabase
      .from("access_requests")
      .select("*")
      .eq("status", "pending")
      .order("created_at", { ascending: false })

    setPendingRequests(pending || [])

    // Get all requests for reference
    const { data: all } = await supabase
      .from("access_requests")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50)

    setAllRequests(all || [])
  }

  async function handleApprove(requestId: string) {
    try {
      setProcessingId(requestId)
      setError(null)

      const role = roleSelection[requestId] || "viewer"

      const response = await fetch(`/api/admin/access-requests/${requestId}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to approve request")
      }

      // Reload requests
      await loadRequests()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setProcessingId(null)
    }
  }

  async function handleReject(requestId: string) {
    try {
      setProcessingId(requestId)
      setError(null)

      const reason = rejectReason[requestId] || "No reason provided"

      const response = await fetch(`/api/admin/access-requests/${requestId}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to reject request")
      }

      // Reload requests
      await loadRequests()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setProcessingId(null)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Loading...</p>
      </div>
    )
  }

  if (error && !pendingRequests.length) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Error</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div>
          <div className="flex items-center gap-4 mb-4">
            <Button variant="outline" onClick={() => router.push('/dashboard')}>
              ← Back to Dashboard
            </Button>
          </div>
          <h1 className="text-3xl font-bold">Access Requests</h1>
          <p className="text-muted-foreground">
            Review and approve user access requests
          </p>
        </div>

        {error && (
          <div className="rounded-md bg-destructive/15 p-4 text-sm text-destructive">
            {error}
          </div>
        )}

        {/* Stats */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Pending</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{pendingRequests?.length || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Total Requests</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{allRequests?.length || 0}</div>
            </CardContent>
          </Card>
        </div>

        {/* Pending Requests */}
        <Card>
          <CardHeader>
            <CardTitle>Pending Requests</CardTitle>
            <CardDescription>
              {pendingRequests?.length || 0} request(s) awaiting review
            </CardDescription>
          </CardHeader>
          <CardContent>
            {pendingRequests && pendingRequests.length > 0 ? (
              <div className="space-y-4">
                {pendingRequests.map((request: any) => (
                  <div
                    key={request.id}
                    className="rounded-lg border p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold text-lg">{request.full_name}</h3>
                        <p className="text-sm text-muted-foreground">{request.email}</p>
                      </div>
                      <span className="inline-flex items-center rounded-full bg-yellow-100 px-2 py-1 text-xs font-medium text-yellow-700">
                        {request.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Company</p>
                        <p className="font-medium">{request.company_name}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Company Type</p>
                        <p className="font-medium capitalize">{request.company_type}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Role Requested</p>
                        <p className="font-medium capitalize">{request.role_requested}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Phone</p>
                        <p className="font-medium">{request.phone || "N/A"}</p>
                      </div>
                      {request.linkedin_url && (
                        <div className="col-span-2">
                          <p className="text-muted-foreground">LinkedIn</p>
                          <a
                            href={request.linkedin_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:underline text-sm"
                          >
                            {request.linkedin_url}
                          </a>
                        </div>
                      )}
                      {request.referral_source && (
                        <div className="col-span-2">
                          <p className="text-muted-foreground">Referral Source</p>
                          <p className="font-medium">{request.referral_source}</p>
                        </div>
                      )}
                      {request.notes && (
                        <div className="col-span-2">
                          <p className="text-muted-foreground">Notes</p>
                          <p className="font-medium">{request.notes}</p>
                        </div>
                      )}
                      <div className="col-span-2">
                        <p className="text-muted-foreground">Submitted</p>
                        <p className="font-medium">{formatDate(request.created_at)}</p>
                      </div>
                    </div>

                    <div className="flex flex-col gap-3 pt-2 border-t">
                      <div className="flex gap-2 items-end">
                        <div className="flex-1">
                          <label className="text-sm font-medium mb-1 block">Assign Role</label>
                          <select
                            value={roleSelection[request.id] || "viewer"}
                            onChange={(e) =>
                              setRoleSelection({ ...roleSelection, [request.id]: e.target.value })
                            }
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                          >
                            <option value="viewer">Viewer</option>
                            <option value="analyst">Analyst</option>
                            <option value="negotiator">Negotiator</option>
                            <option value="decision_maker">Decision Maker</option>
                            <option value="admin">Admin</option>
                          </select>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => handleApprove(request.id)}
                          disabled={processingId === request.id}
                        >
                          {processingId === request.id ? "Processing..." : "Approve"}
                        </Button>
                      </div>

                      <div className="flex gap-2 items-end">
                        <div className="flex-1">
                          <label className="text-sm font-medium mb-1 block">Rejection Reason</label>
                          <Input
                            placeholder="Enter reason for rejection"
                            value={rejectReason[request.id] || ""}
                            onChange={(e) =>
                              setRejectReason({ ...rejectReason, [request.id]: e.target.value })
                            }
                          />
                        </div>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleReject(request.id)}
                          disabled={processingId === request.id}
                        >
                          {processingId === request.id ? "Processing..." : "Reject"}
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No pending requests
              </div>
            )}
          </CardContent>
        </Card>

        {/* All Requests History */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Requests</CardTitle>
            <CardDescription>
              Last 50 access requests
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {allRequests?.map((request: any) => (
                <div
                  key={request.id}
                  className="flex items-center justify-between border-b pb-2 last:border-0"
                >
                  <div>
                    <p className="font-medium">{request.full_name}</p>
                    <p className="text-sm text-muted-foreground">
                      {request.company_name} • {formatDate(request.created_at)}
                    </p>
                  </div>
                  <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${
                    request.status === "approved"
                      ? "bg-green-100 text-green-700"
                      : request.status === "rejected"
                      ? "bg-red-100 text-red-700"
                      : "bg-yellow-100 text-yellow-700"
                  }`}>
                    {request.status}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
