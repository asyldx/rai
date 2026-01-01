import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export default async function DashboardPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  // Get user profile
  const { data: profile } = await supabase
    .from("user_profiles")
    .select("*")
    .eq("id", user.id)
    .single()

  // Get user's client memberships
  const { data: memberships } = await supabase
    .from("client_members")
    .select(`
      *,
      client:clients(*)
    `)
    .eq("user_id", user.id)

  // Get recent assets
  const { data: recentAssets } = await supabase
    .from("assets")
    .select("*")
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(5)

  // Get user's recent activity from audit log
  const { data: recentActivity } = await supabase
    .from("audit_log")
    .select("*")
    .eq("user_id", user.id)
    .order("timestamp", { ascending: false })
    .limit(10)

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-7xl space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Welcome back, {profile?.full_name || user.email}</h1>
          <p className="text-muted-foreground">Here's what's happening with your account</p>
        </div>

        {/* Quick Stats */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Active Assets</CardTitle>
              <CardDescription>Properties currently listed</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{recentAssets?.length || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Organizations</CardTitle>
              <CardDescription>Your client entities</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{memberships?.length || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Last 30 days</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{recentActivity?.length || 0}</div>
            </CardContent>
          </Card>
        </div>

        {/* Client Memberships */}
        {memberships && memberships.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Your Organizations</CardTitle>
              <CardDescription>Entities you're associated with</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {memberships.map((membership: any) => (
                  <div key={membership.id} className="flex items-center justify-between border-b pb-4 last:border-0">
                    <div>
                      <h3 className="font-semibold">{membership.client.legal_name}</h3>
                      <p className="text-sm text-muted-foreground">
                        Role: {membership.role} • KYC: {membership.client.kyc_status}
                      </p>
                    </div>
                    <Link href={`/clients/${membership.client.id}`}>
                      <Button variant="outline" size="sm">View</Button>
                    </Link>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Recent Assets */}
        {recentAssets && recentAssets.length > 0 && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Recent Assets</CardTitle>
                  <CardDescription>Latest properties on the platform</CardDescription>
                </div>
                <Link href="/assets">
                  <Button>View All</Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentAssets.map((asset: any) => (
                  <div key={asset.id} className="flex items-center justify-between border-b pb-4 last:border-0">
                    <div>
                      <h3 className="font-semibold">{asset.internal_name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {asset.city}, {asset.country} • {asset.asset_class}
                      </p>
                      {asset.asking_price && (
                        <p className="text-sm font-medium">
                          €{asset.asking_price.toLocaleString()}
                        </p>
                      )}
                    </div>
                    <Link href={`/assets/${asset.id}`}>
                      <Button variant="outline" size="sm">View Details</Button>
                    </Link>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4">
              <Link href="/assets/new">
                <Button>Create Asset</Button>
              </Link>
              <Link href="/investors/profile">
                <Button variant="outline">Update Investment Criteria</Button>
              </Link>
              <Link href="/compliance/kyc">
                <Button variant="outline">View KYC Status</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
