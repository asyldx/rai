import { createClient } from "@/lib/supabase/server"
import { notFound, redirect } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { formatCurrency, formatDate } from "@/lib/utils"
import Link from "next/link"

export default async function AssetDetailPage({
  params,
}: {
  params: { id: string }
}) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  const { data: asset } = await supabase
    .from("assets")
    .select("*, seller:clients(*)")
    .eq("id", params.id)
    .single()

  if (!asset) {
    notFound()
  }

  // Get asset documents
  const { data: documents } = await supabase
    .from("asset_documents")
    .select("*")
    .eq("asset_id", params.id)
    .order("created_at", { ascending: false })

  // Get current teaser
  const { data: teaser } = await supabase
    .from("asset_teasers")
    .select("*")
    .eq("asset_id", params.id)
    .eq("is_current", true)
    .single()

  // Check if user can view this asset (basic RLS check handled by Supabase)
  // Get disclosure level for this user
  const { data: disclosureAccess } = await supabase
    .from("disclosure_access")
    .select("*")
    .eq("asset_id", params.id)
    .maybeSingle()

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold">{asset.internal_name}</h1>
            <p className="text-muted-foreground">
              {asset.city}, {asset.country}
            </p>
          </div>
          <div className="flex gap-2">
            <Link href={`/assets/${params.id}/edit`}>
              <Button variant="outline">Edit</Button>
            </Link>
            <Link href={`/deals/new?asset=${params.id}`}>
              <Button>Express Interest</Button>
            </Link>
          </div>
        </div>

        {/* Main Details */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left Column - Main Info */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Property Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Asset Class</p>
                    <p className="font-medium capitalize">{asset.asset_class}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Status</p>
                    <p className="font-medium capitalize">{asset.status}</p>
                  </div>
                  {asset.total_area_sqm && (
                    <div>
                      <p className="text-sm text-muted-foreground">Total Area</p>
                      <p className="font-medium">{Number(asset.total_area_sqm).toLocaleString()} m²</p>
                    </div>
                  )}
                  {asset.year_built && (
                    <div>
                      <p className="text-sm text-muted-foreground">Year Built</p>
                      <p className="font-medium">{asset.year_built}</p>
                    </div>
                  )}
                  {asset.occupancy_rate && (
                    <div>
                      <p className="text-sm text-muted-foreground">Occupancy Rate</p>
                      <p className="font-medium">{Number(asset.occupancy_rate).toFixed(1)}%</p>
                    </div>
                  )}
                  {asset.wault_years && (
                    <div>
                      <p className="text-sm text-muted-foreground">WAULT</p>
                      <p className="font-medium">{Number(asset.wault_years).toFixed(1)} years</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Financial Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  {asset.asking_price && (
                    <div>
                      <p className="text-sm text-muted-foreground">Asking Price</p>
                      <p className="text-2xl font-bold">
                        {formatCurrency(Number(asset.asking_price), asset.currency || "EUR")}
                      </p>
                    </div>
                  )}
                  {asset.net_yield && (
                    <div>
                      <p className="text-sm text-muted-foreground">Net Yield</p>
                      <p className="text-2xl font-bold">{Number(asset.net_yield).toFixed(2)}%</p>
                    </div>
                  )}
                  {asset.noi && (
                    <div>
                      <p className="text-sm text-muted-foreground">NOI</p>
                      <p className="font-medium">
                        {formatCurrency(Number(asset.noi), asset.currency || "EUR")}
                      </p>
                    </div>
                  )}
                  {asset.target_irr && (
                    <div>
                      <p className="text-sm text-muted-foreground">Target IRR</p>
                      <p className="font-medium">{Number(asset.target_irr).toFixed(2)}%</p>
                    </div>
                  )}
                  {asset.capex_required && (
                    <div>
                      <p className="text-sm text-muted-foreground">CAPEX Required</p>
                      <p className="font-medium">
                        {formatCurrency(Number(asset.capex_required), asset.currency || "EUR")}
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {teaser && (
              <Card>
                <CardHeader>
                  <CardTitle>Investment Highlights</CardTitle>
                </CardHeader>
                <CardContent>
                  {teaser.summary && (
                    <p className="text-sm mb-4">{teaser.summary}</p>
                  )}
                  {teaser.highlights && Array.isArray(teaser.highlights) && (
                    <ul className="space-y-2">
                      {teaser.highlights.map((highlight: string, idx: number) => (
                        <li key={idx} className="flex items-start">
                          <span className="mr-2">•</span>
                          <span className="text-sm">{highlight}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            )}

            {documents && documents.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Documents</CardTitle>
                  <CardDescription>{documents.length} document(s) available</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {documents.map((doc: any) => (
                      <div
                        key={doc.id}
                        className="flex items-center justify-between border-b pb-2 last:border-0"
                      >
                        <div>
                          <p className="font-medium">{doc.file_name}</p>
                          <p className="text-xs text-muted-foreground capitalize">
                            {doc.category} • {formatDate(doc.created_at)}
                          </p>
                        </div>
                        <Button variant="outline" size="sm">
                          View
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Column - Sidebar */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Seller Information</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div>
                    <p className="text-sm text-muted-foreground">Organization</p>
                    <p className="font-medium">{asset.seller?.legal_name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Entity Type</p>
                    <p className="font-medium capitalize">{asset.seller?.entity_type}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">KYC Status</p>
                    <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${
                      asset.seller?.kyc_status === "approved"
                        ? "bg-green-100 text-green-700"
                        : "bg-yellow-100 text-yellow-700"
                    }`}>
                      {asset.seller?.kyc_status}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Timeline</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {asset.bid_deadline && (
                  <div>
                    <p className="text-sm text-muted-foreground">Bid Deadline</p>
                    <p className="font-medium">{formatDate(asset.bid_deadline)}</p>
                  </div>
                )}
                {asset.target_close_date && (
                  <div>
                    <p className="text-sm text-muted-foreground">Target Close</p>
                    <p className="font-medium">{formatDate(asset.target_close_date)}</p>
                  </div>
                )}
                <div>
                  <p className="text-sm text-muted-foreground">Listed</p>
                  <p className="font-medium">{formatDate(asset.created_at)}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Your Access Level</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-2">Current Level</p>
                <p className="text-lg font-bold">{disclosureAccess?.granted_level || "L0"}</p>
                {!disclosureAccess && (
                  <div className="mt-4">
                    <Button className="w-full" size="sm">
                      Request L1 Access
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
