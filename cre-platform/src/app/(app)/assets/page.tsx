import { createClient } from "@/lib/supabase/server"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { formatCurrency } from "@/lib/utils"

export default async function AssetsPage() {
  const supabase = await createClient()

  const { data: assets } = await supabase
    .from("assets")
    .select("*")
    .in("status", ["active", "under_offer", "draft"])
    .order("created_at", { ascending: false })

  // Get stats
  const { count: totalAssets } = await supabase
    .from("assets")
    .select("*", { count: "exact", head: true })
    .eq("status", "active")

  const { count: underOffer } = await supabase
    .from("assets")
    .select("*", { count: "exact", head: true })
    .eq("status", "under_offer")

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Assets</h1>
            <p className="text-muted-foreground">
              Browse available commercial real estate opportunities
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/dashboard">
              <Button variant="outline">← Back to Dashboard</Button>
            </Link>
            <Link href="/assets/extract">
              <Button variant="outline">AI Extract Asset</Button>
            </Link>
            <Link href="/assets/new">
              <Button>Create Asset</Button>
            </Link>
          </div>
        </div>

        {/* Stats */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Total Active</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalAssets || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Under Offer</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{underOffer || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Total Value</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatCurrency(
                  assets?.reduce((sum, a) => sum + (Number(a.asking_price) || 0), 0) || 0,
                  "EUR"
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Assets Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {assets?.map((asset) => (
            <Link key={asset.id} href={`/assets/${asset.id}`}>
              <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="line-clamp-1">{asset.internal_name}</CardTitle>
                      <CardDescription className="mt-1">
                        {asset.city}, {asset.country}
                      </CardDescription>
                    </div>
                    <div className="ml-2">
                      <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${
                        asset.status === "active"
                          ? "bg-green-100 text-green-700"
                          : asset.status === "draft"
                          ? "bg-gray-100 text-gray-700"
                          : "bg-yellow-100 text-yellow-700"
                      }`}>
                        {asset.status}
                      </span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Asset Class</span>
                      <span className="font-medium capitalize">{asset.asset_class}</span>
                    </div>
                    {asset.asking_price && (
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Price</span>
                        <span className="font-semibold">
                          {formatCurrency(Number(asset.asking_price), asset.currency || "EUR")}
                        </span>
                      </div>
                    )}
                    {asset.total_area_sqm && (
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Area</span>
                        <span className="font-medium">
                          {Number(asset.total_area_sqm).toLocaleString()} m²
                        </span>
                      </div>
                    )}
                    {asset.net_yield && (
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Yield</span>
                        <span className="font-medium">{Number(asset.net_yield).toFixed(2)}%</span>
                      </div>
                    )}
                    {asset.occupancy_rate && (
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Occupancy</span>
                        <span className="font-medium">{Number(asset.occupancy_rate).toFixed(0)}%</span>
                      </div>
                    )}
                  </div>
                  <div className="mt-4">
                    <Button variant="outline" size="sm" className="w-full">
                      View Details
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        {!assets || assets.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <p className="text-muted-foreground mb-4">No assets found</p>
              <Link href="/assets/new">
                <Button>Create Your First Asset</Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
