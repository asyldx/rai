"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { formatCurrency, formatPercentage } from "@/lib/utils"

interface AssetMatch {
  id: string
  match_score: number
  asset: {
    id: string
    internal_name: string
    asset_class: string
    city: string
    country: string
    asking_price: number
    net_yield: number | null
    gross_area_sqm: number | null
    status: string
  }
}

export default function InvestorMatchesPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [matches, setMatches] = useState<AssetMatch[]>([])
  const [hasProfile, setHasProfile] = useState(false)
  const [clientId, setClientId] = useState<string | null>(null)

  useEffect(() => {
    loadMatches()
  }, [])

  async function loadMatches() {
    try {
      setLoading(true)
      const supabase = createClient()

      // Get user's client ID
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        setError("Not authenticated")
        return
      }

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

      // Check if investor profile exists
      const { data: profile } = await supabase
        .from("investor_profiles")
        .select("id")
        .eq("client_id", membership.client_id)
        .single()

      if (!profile) {
        setHasProfile(false)
        return
      }

      setHasProfile(true)

      // Get matches
      const { data: matchData, error: matchError } = await supabase
        .from("asset_investor_matches")
        .select(`
          id,
          match_score,
          asset:assets (
            id,
            internal_name,
            asset_class,
            city,
            country,
            asking_price,
            net_yield,
            gross_area_sqm,
            status
          )
        `)
        .eq("investor_client_id", membership.client_id)
        .gte("match_score", 50)
        .order("match_score", { ascending: false })
        .limit(20)

      if (matchError) throw matchError

      setMatches(matchData || [])
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function recalculateMatches() {
    if (!clientId) return

    try {
      setLoading(true)
      const supabase = createClient()

      // Get all active assets
      const { data: assets } = await supabase
        .from("assets")
        .select("id")
        .eq("status", "active")

      if (!assets) return

      // Calculate match score for each asset
      const { data: profile } = await supabase
        .from("investor_profiles")
        .select("*")
        .eq("client_id", clientId)
        .single()

      if (!profile) return

      // Use the matching algorithm (simplified version here)
      for (const asset of assets) {
        const { data: assetDetail } = await supabase
          .from("assets")
          .select("*")
          .eq("id", asset.id)
          .single()

        if (!assetDetail) continue

        let score = 0

        // Ticket size match (25 points)
        if (
          assetDetail.asking_price >= profile.min_ticket_eur &&
          assetDetail.asking_price <= profile.max_ticket_eur
        ) {
          score += 25
        }

        // Geography match (25 points)
        if (profile.target_countries?.includes(assetDetail.country)) {
          score += 15
        }
        if (profile.target_cities?.includes(assetDetail.city)) {
          score += 10
        }

        // Asset class match (25 points)
        if (profile.target_asset_classes?.includes(assetDetail.asset_class)) {
          score += 25
        }

        // Yield match (25 points)
        if (assetDetail.net_yield && profile.min_yield && profile.max_yield) {
          if (
            assetDetail.net_yield >= profile.min_yield &&
            assetDetail.net_yield <= profile.max_yield
          ) {
            score += 25
          }
        }

        // Upsert match
        if (score >= 50) {
          await supabase.from("asset_investor_matches").upsert(
            {
              asset_id: asset.id,
              investor_client_id: clientId,
              match_score: score,
            },
            { onConflict: "asset_id,investor_client_id" }
          )
        }
      }

      // Reload matches
      await loadMatches()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function getMatchScoreColor(score: number) {
    if (score >= 80) return "text-green-600"
    if (score >= 60) return "text-blue-600"
    return "text-yellow-600"
  }

  function getMatchScoreLabel(score: number) {
    if (score >= 80) return "Excellent Match"
    if (score >= 60) return "Good Match"
    return "Moderate Match"
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Loading matches...</p>
      </div>
    )
  }

  if (!hasProfile) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="mx-auto max-w-4xl">
          <Card>
            <CardHeader>
              <CardTitle>Create Your Investor Profile</CardTitle>
              <CardDescription>
                To see personalized asset recommendations, you need to set up your investment criteria first.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/investors/profile">
                <Button>Create Investment Profile</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Asset Recommendations</h1>
            <p className="mt-2 text-gray-600">
              Assets matched to your investment criteria
            </p>
          </div>
          <div className="flex gap-4">
            <Link href="/dashboard">
              <Button variant="outline">← Back to Dashboard</Button>
            </Link>
            <Link href="/investors/profile">
              <Button variant="outline">Edit Profile</Button>
            </Link>
            <Button onClick={recalculateMatches} disabled={loading}>
              {loading ? "Calculating..." : "Refresh Matches"}
            </Button>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-md bg-destructive/15 p-4 text-sm text-destructive">
            {error}
          </div>
        )}

        {matches.length === 0 && !loading && (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-gray-600">
                No matches found. Try adjusting your investment criteria or click "Refresh Matches" to recalculate.
              </p>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {matches.map((match) => (
            <Card key={match.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <CardTitle className="text-xl">{match.asset.internal_name}</CardTitle>
                  <div className="text-right">
                    <div className={`text-2xl font-bold ${getMatchScoreColor(match.match_score)}`}>
                      {match.match_score}
                    </div>
                    <div className="text-xs text-gray-500">{getMatchScoreLabel(match.match_score)}</div>
                  </div>
                </div>
                <CardDescription>
                  {match.asset.city}, {match.asset.country}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Asset Class:</span>
                    <span className="font-medium capitalize">{match.asset.asset_class}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Asking Price:</span>
                    <span className="font-medium">{formatCurrency(match.asset.asking_price)}</span>
                  </div>
                  {match.asset.net_yield && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Net Yield:</span>
                      <span className="font-medium">{formatPercentage(match.asset.net_yield)}</span>
                    </div>
                  )}
                  {match.asset.gross_area_sqm && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Area:</span>
                      <span className="font-medium">{match.asset.gross_area_sqm.toLocaleString()} sqm</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Status:</span>
                    <span className="font-medium capitalize">{match.asset.status}</span>
                  </div>
                </div>
                <div className="mt-6">
                  <Link href={`/assets/${match.asset.id}`}>
                    <Button className="w-full">View Details</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
