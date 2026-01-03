"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { formatCurrency, formatDate } from "@/lib/utils"

interface Deal {
  id: string
  asset_id: string
  buyer_client_id: string
  seller_client_id: string
  deal_stage: string
  offer_amount: number
  loi_signed_at: string | null
  due_diligence_deadline: string | null
  closing_date: string | null
  created_at: string
  asset: {
    internal_name: string
    city: string
    country: string
    asset_class: string
  }
  buyer: {
    name: string
  }
  seller: {
    name: string
  }
}

const dealStages = [
  { id: "initial_interest", label: "Initial Interest", color: "bg-gray-200 text-gray-700" },
  { id: "nda_signed", label: "NDA Signed", color: "bg-blue-200 text-blue-700" },
  { id: "offer_submitted", label: "Offer Submitted", color: "bg-purple-200 text-purple-700" },
  { id: "loi_signed", label: "LOI Signed", color: "bg-indigo-200 text-indigo-700" },
  { id: "due_diligence", label: "Due Diligence", color: "bg-yellow-200 text-yellow-700" },
  { id: "purchase_agreement", label: "Purchase Agreement", color: "bg-orange-200 text-orange-700" },
  { id: "closing", label: "Closing", color: "bg-green-200 text-green-700" },
  { id: "closed", label: "Closed", color: "bg-green-600 text-white" },
  { id: "withdrawn", label: "Withdrawn", color: "bg-red-200 text-red-700" },
]

export default function DealsPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deals, setDeals] = useState<Deal[]>([])
  const [clientId, setClientId] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<"list" | "kanban">("kanban")
  const [filterStage, setFilterStage] = useState<string>("all")

  useEffect(() => {
    loadDeals()
  }, [])

  async function loadDeals() {
    try {
      setLoading(true)
      const supabase = createClient()

      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        setError("Not authenticated")
        return
      }

      // Get user's client ID
      const { data: membership } = await supabase
        .from("client_members")
        .select("client_id")
        .eq("user_id", user.id)
        .single()

      if (!membership) {
        setError("No client association found")
        return
      }

      setClientId(membership.client_id)

      // Get deals where user's client is buyer or seller
      const { data: dealsData, error: dealsError } = await supabase
        .from("deals")
        .select(`
          id,
          asset_id,
          buyer_client_id,
          seller_client_id,
          deal_stage,
          offer_amount,
          loi_signed_at,
          due_diligence_deadline,
          closing_date,
          created_at,
          asset:assets (
            internal_name,
            city,
            country,
            asset_class
          ),
          buyer:clients!deals_buyer_client_id_fkey (
            name
          ),
          seller:clients!deals_seller_client_id_fkey (
            name
          )
        `)
        .or(`buyer_client_id.eq.${membership.client_id},seller_client_id.eq.${membership.client_id}`)
        .order("created_at", { ascending: false })

      if (dealsError) throw dealsError

      setDeals(dealsData || [])
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function getDealsByStage(stage: string) {
    return deals.filter((deal) => deal.deal_stage === stage)
  }

  function getStageColor(stage: string) {
    const stageInfo = dealStages.find((s) => s.id === stage)
    return stageInfo?.color || "bg-gray-200 text-gray-700"
  }

  function getStageLabel(stage: string) {
    const stageInfo = dealStages.find((s) => s.id === stage)
    return stageInfo?.label || stage
  }

  const filteredDeals = filterStage === "all" ? deals : deals.filter((d) => d.deal_stage === filterStage)

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Loading deals...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Deal Pipeline</h1>
            <p className="mt-2 text-gray-600">Track and manage your active deals</p>
          </div>
          <div className="flex gap-4">
            <Link href="/dashboard">
              <Button variant="outline">← Back to Dashboard</Button>
            </Link>
            <div className="flex gap-2">
              <Button
                variant={viewMode === "kanban" ? "default" : "outline"}
                onClick={() => setViewMode("kanban")}
              >
                Kanban
              </Button>
              <Button
                variant={viewMode === "list" ? "default" : "outline"}
                onClick={() => setViewMode("list")}
              >
                List
              </Button>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-md bg-destructive/15 p-4 text-sm text-destructive">
            {error}
          </div>
        )}

        {/* Stats */}
        <div className="grid gap-4 md:grid-cols-4 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Total Deals</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{deals.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Active</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {deals.filter((d) => !["closed", "withdrawn"].includes(d.deal_stage)).length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">In Due Diligence</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {deals.filter((d) => d.deal_stage === "due_diligence").length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Closed</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {deals.filter((d) => d.deal_stage === "closed").length}
              </div>
            </CardContent>
          </Card>
        </div>

        {deals.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-gray-600 mb-4">No deals yet</p>
              <Link href="/assets">
                <Button>Browse Assets</Button>
              </Link>
            </CardContent>
          </Card>
        ) : viewMode === "kanban" ? (
          /* Kanban View */
          <div className="overflow-x-auto pb-4">
            <div className="flex gap-4" style={{ minWidth: "max-content" }}>
              {dealStages.map((stage) => {
                const stageDeals = getDealsByStage(stage.id)
                return (
                  <div key={stage.id} className="flex-shrink-0" style={{ width: "320px" }}>
                    <Card>
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-sm font-medium">{stage.label}</CardTitle>
                          <span className="text-sm font-semibold text-gray-500">
                            {stageDeals.length}
                          </span>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          {stageDeals.length === 0 ? (
                            <div className="text-center py-8 text-sm text-gray-400">
                              No deals
                            </div>
                          ) : (
                            stageDeals.map((deal) => (
                              <Card key={deal.id} className="hover:shadow-md transition-shadow">
                                <CardContent className="p-4 space-y-2">
                                  <div className="font-semibold text-sm">
                                    {deal.asset.internal_name}
                                  </div>
                                  <div className="text-xs text-gray-600">
                                    {deal.asset.city}, {deal.asset.country}
                                  </div>
                                  <div className="text-sm font-medium">
                                    {formatCurrency(deal.offer_amount)}
                                  </div>
                                  <div className="flex items-center justify-between text-xs">
                                    <span className="text-gray-600">
                                      {clientId === deal.buyer_client_id ? "Buying from" : "Selling to"}:
                                    </span>
                                    <span className="font-medium">
                                      {clientId === deal.buyer_client_id
                                        ? deal.seller.name
                                        : deal.buyer.name}
                                    </span>
                                  </div>
                                  {deal.closing_date && (
                                    <div className="text-xs text-gray-600">
                                      Closing: {formatDate(deal.closing_date)}
                                    </div>
                                  )}
                                  <Link href={`/deals/${deal.id}`}>
                                    <Button size="sm" variant="outline" className="w-full mt-2">
                                      View Details
                                    </Button>
                                  </Link>
                                </CardContent>
                              </Card>
                            ))
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )
              })}
            </div>
          </div>
        ) : (
          /* List View */
          <div className="space-y-4">
            <div className="flex gap-2 mb-4">
              <Button
                variant={filterStage === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => setFilterStage("all")}
              >
                All
              </Button>
              {dealStages.map((stage) => (
                <Button
                  key={stage.id}
                  variant={filterStage === stage.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFilterStage(stage.id)}
                >
                  {stage.label}
                </Button>
              ))}
            </div>

            <Card>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Asset
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Counterparty
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Offer Amount
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Stage
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Created
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {filteredDeals.map((deal) => (
                        <tr key={deal.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4">
                            <div className="font-medium">{deal.asset.internal_name}</div>
                            <div className="text-sm text-gray-500">
                              {deal.asset.city}, {deal.asset.country}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="text-sm">
                              {clientId === deal.buyer_client_id
                                ? deal.seller.name
                                : deal.buyer.name}
                            </div>
                            <div className="text-xs text-gray-500">
                              {clientId === deal.buyer_client_id ? "Seller" : "Buyer"}
                            </div>
                          </td>
                          <td className="px-6 py-4 font-medium">
                            {formatCurrency(deal.offer_amount)}
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${getStageColor(
                                deal.deal_stage
                              )}`}
                            >
                              {getStageLabel(deal.deal_stage)}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-500">
                            {formatDate(deal.created_at)}
                          </td>
                          <td className="px-6 py-4">
                            <Link href={`/deals/${deal.id}`}>
                              <Button size="sm" variant="outline">
                                View
                              </Button>
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
