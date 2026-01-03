"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import * as z from "zod"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

const investorProfileSchema = z.object({
  min_ticket_eur: z.string(),
  max_ticket_eur: z.string(),
  target_countries: z.string(),
  target_cities: z.string(),
  target_asset_classes: z.string(),
  min_yield: z.string().optional(),
  max_yield: z.string().optional(),
  target_irr_min: z.string().optional(),
  risk_band: z.enum(["core", "core_plus", "value_add", "opportunistic"]),
  hold_period_years: z.string().optional(),
})

type InvestorProfileFormValues = z.infer<typeof investorProfileSchema>

export default function InvestorProfilePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [profile, setProfile] = useState<any>(null)
  const [clientId, setClientId] = useState<string | null>(null)

  const form = useForm<InvestorProfileFormValues>({
    resolver: zodResolver(investorProfileSchema),
    defaultValues: {
      min_ticket_eur: "",
      max_ticket_eur: "",
      target_countries: "",
      target_cities: "",
      target_asset_classes: "",
      min_yield: "",
      max_yield: "",
      target_irr_min: "",
      risk_band: "core",
      hold_period_years: "",
    },
  })

  useEffect(() => {
    loadProfile()
  }, [])

  async function loadProfile() {
    try {
      setLoading(true)
      const supabase = createClient()

      // Get user's client ID
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) return

      const { data: membership } = await supabase
        .from("client_members")
        .select("client_id")
        .eq("user_id", user.id)
        .single()

      if (!membership) return

      setClientId(membership.client_id)

      // Get existing profile
      const { data: existingProfile } = await supabase
        .from("investor_profiles")
        .select("*")
        .eq("client_id", membership.client_id)
        .single()

      if (existingProfile) {
        setProfile(existingProfile)
        form.reset({
          min_ticket_eur: existingProfile.min_ticket_eur?.toString() || "",
          max_ticket_eur: existingProfile.max_ticket_eur?.toString() || "",
          target_countries: existingProfile.target_countries?.join(", ") || "",
          target_cities: existingProfile.target_cities?.join(", ") || "",
          target_asset_classes: existingProfile.target_asset_classes?.join(", ") || "",
          min_yield: existingProfile.min_yield?.toString() || "",
          max_yield: existingProfile.max_yield?.toString() || "",
          target_irr_min: existingProfile.target_irr_min?.toString() || "",
          risk_band: existingProfile.risk_band || "core",
          hold_period_years: existingProfile.hold_period_years?.toString() || "",
        })
      }
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function onSubmit(values: InvestorProfileFormValues) {
    try {
      setSaving(true)
      setError(null)

      if (!clientId) {
        throw new Error("No client association found")
      }

      const supabase = createClient()

      const payload = {
        client_id: clientId,
        min_ticket_eur: parseFloat(values.min_ticket_eur),
        max_ticket_eur: parseFloat(values.max_ticket_eur),
        target_countries: values.target_countries
          .split(",")
          .map((c) => c.trim())
          .filter((c) => c),
        target_cities: values.target_cities
          .split(",")
          .map((c) => c.trim())
          .filter((c) => c),
        target_asset_classes: values.target_asset_classes
          .split(",")
          .map((c) => c.trim())
          .filter((c) => c),
        min_yield: values.min_yield ? parseFloat(values.min_yield) : null,
        max_yield: values.max_yield ? parseFloat(values.max_yield) : null,
        target_irr_min: values.target_irr_min ? parseFloat(values.target_irr_min) : null,
        risk_band: values.risk_band,
        hold_period_years: values.hold_period_years ? parseInt(values.hold_period_years) : null,
      }

      const { error: upsertError } = await supabase
        .from("investor_profiles")
        .upsert(payload, { onConflict: "client_id" })

      if (upsertError) throw upsertError

      router.push("/investors/matches")
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Loading profile...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-4xl">
        <Card>
          <CardHeader>
            <CardTitle>Investor Profile</CardTitle>
            <CardDescription>
              Define your investment criteria to receive personalized deal recommendations
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                {error && (
                  <div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive">
                    {error}
                  </div>
                )}

                {/* Ticket Size */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Ticket Size</h3>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="min_ticket_eur"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Minimum (EUR) *</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="1000000" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="max_ticket_eur"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Maximum (EUR) *</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="10000000" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Geography */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Geographic Preferences</h3>
                  <div className="grid grid-cols-1 gap-4">
                    <FormField
                      control={form.control}
                      name="target_countries"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Target Countries *</FormLabel>
                          <FormControl>
                            <Input placeholder="Austria, Germany, Switzerland" {...field} />
                          </FormControl>
                          <FormDescription>Comma-separated list</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="target_cities"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Target Cities</FormLabel>
                          <FormControl>
                            <Input placeholder="Vienna, Munich, Zurich" {...field} />
                          </FormControl>
                          <FormDescription>Comma-separated list (optional)</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Asset Classes */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Asset Classes</h3>
                  <FormField
                    control={form.control}
                    name="target_asset_classes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Target Asset Classes *</FormLabel>
                        <FormControl>
                          <Input placeholder="office, retail, residential" {...field} />
                        </FormControl>
                        <FormDescription>
                          Comma-separated list (office, retail, residential, industrial, etc.)
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Returns */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Return Expectations</h3>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <FormField
                      control={form.control}
                      name="min_yield"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Min Yield (%)</FormLabel>
                          <FormControl>
                            <Input type="number" step="0.1" placeholder="4.0" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="max_yield"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Max Yield (%)</FormLabel>
                          <FormControl>
                            <Input type="number" step="0.1" placeholder="8.0" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="target_irr_min"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Target IRR (%)</FormLabel>
                          <FormControl>
                            <Input type="number" step="0.1" placeholder="7.5" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Risk & Strategy */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Risk & Strategy</h3>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="risk_band"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Risk Profile *</FormLabel>
                          <FormControl>
                            <select
                              {...field}
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2"
                            >
                              <option value="core">Core</option>
                              <option value="core_plus">Core Plus</option>
                              <option value="value_add">Value Add</option>
                              <option value="opportunistic">Opportunistic</option>
                            </select>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="hold_period_years"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Hold Period (Years)</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="5" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => router.push("/investors/matches")}
                    disabled={saving}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={saving}>
                    {saving ? "Saving..." : profile ? "Update Profile" : "Create Profile"}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
