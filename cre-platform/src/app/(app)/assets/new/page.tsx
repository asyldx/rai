"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import * as z from "zod"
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

const assetSchema = z.object({
  internal_name: z.string().min(2, "Name must be at least 2 characters"),
  asset_class: z.enum(["office", "retail", "residential", "industrial", "hospitality", "infrastructure", "land", "mixed"]),
  city: z.string().min(2, "City is required"),
  country: z.string().min(2, "Country is required"),
  region: z.string().optional(),
  address_line1: z.string().optional(),
  postal_code: z.string().optional(),
  asking_price: z.string().optional(),
  currency: z.string().default("EUR"),
  net_yield: z.string().optional(),
  target_irr: z.string().optional(),
  noi: z.string().optional(),
  total_area_sqm: z.string().optional(),
  year_built: z.string().optional(),
  occupancy_rate: z.string().optional(),
  wault_years: z.string().optional(),
  capex_required: z.string().optional(),
  bid_deadline: z.string().optional(),
  target_close_date: z.string().optional(),
})

type AssetFormValues = z.infer<typeof assetSchema>

export default function NewAssetPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const form = useForm<AssetFormValues>({
    resolver: zodResolver(assetSchema),
    defaultValues: {
      internal_name: "",
      asset_class: "office",
      city: "",
      country: "",
      currency: "EUR",
    },
  })

  async function onSubmit(values: AssetFormValues) {
    try {
      setLoading(true)
      setError(null)

      // Convert string numbers to actual numbers
      const payload = {
        ...values,
        asking_price: values.asking_price ? parseFloat(values.asking_price) : null,
        net_yield: values.net_yield ? parseFloat(values.net_yield) : null,
        target_irr: values.target_irr ? parseFloat(values.target_irr) : null,
        noi: values.noi ? parseFloat(values.noi) : null,
        total_area_sqm: values.total_area_sqm ? parseFloat(values.total_area_sqm) : null,
        year_built: values.year_built ? parseInt(values.year_built) : null,
        occupancy_rate: values.occupancy_rate ? parseFloat(values.occupancy_rate) : null,
        wault_years: values.wault_years ? parseFloat(values.wault_years) : null,
        capex_required: values.capex_required ? parseFloat(values.capex_required) : null,
      }

      const response = await fetch("/api/assets", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || "Failed to create asset")
      }

      const asset = await response.json()
      router.push(`/assets/${asset.id}`)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-4xl">
        <Card>
          <CardHeader>
            <CardTitle>Create New Asset</CardTitle>
            <CardDescription>
              Add a new commercial real estate property to the platform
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

                {/* Basic Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Basic Information</h3>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="internal_name"
                      render={({ field }) => (
                        <FormItem className="md:col-span-2">
                          <FormLabel>Property Name *</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., Prime Office Building Vienna" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="asset_class"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Asset Class *</FormLabel>
                          <FormControl>
                            <select
                              {...field}
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2"
                            >
                              <option value="office">Office</option>
                              <option value="retail">Retail</option>
                              <option value="residential">Residential</option>
                              <option value="industrial">Industrial</option>
                              <option value="hospitality">Hospitality</option>
                              <option value="infrastructure">Infrastructure</option>
                              <option value="land">Land</option>
                              <option value="mixed">Mixed Use</option>
                            </select>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="total_area_sqm"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Total Area (m²)</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="5000" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="year_built"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Year Built</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="2010" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Location */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Location</h3>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="city"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>City *</FormLabel>
                          <FormControl>
                            <Input placeholder="Vienna" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="country"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Country *</FormLabel>
                          <FormControl>
                            <Input placeholder="Austria" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="address_line1"
                      render={({ field }) => (
                        <FormItem className="md:col-span-2">
                          <FormLabel>Address</FormLabel>
                          <FormControl>
                            <Input placeholder="Kärntner Straße 1" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="postal_code"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Postal Code</FormLabel>
                          <FormControl>
                            <Input placeholder="1010" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="region"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Region</FormLabel>
                          <FormControl>
                            <Input placeholder="Vienna" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Financial Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Financial Information</h3>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="asking_price"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Asking Price</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="5000000" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="currency"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Currency</FormLabel>
                          <FormControl>
                            <Input placeholder="EUR" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="net_yield"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Net Yield (%)</FormLabel>
                          <FormControl>
                            <Input type="number" step="0.01" placeholder="5.5" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="target_irr"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Target IRR (%)</FormLabel>
                          <FormControl>
                            <Input type="number" step="0.01" placeholder="7.5" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="noi"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>NOI (Annual)</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="275000" {...field} />
                          </FormControl>
                          <FormDescription>Net Operating Income</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="capex_required"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>CAPEX Required</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="500000" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Property Details */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Property Details</h3>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="occupancy_rate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Occupancy Rate (%)</FormLabel>
                          <FormControl>
                            <Input type="number" step="0.1" placeholder="95" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="wault_years"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>WAULT (Years)</FormLabel>
                          <FormControl>
                            <Input type="number" step="0.1" placeholder="4.5" {...field} />
                          </FormControl>
                          <FormDescription>Weighted Average Unexpired Lease Term</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Timeline */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Timeline</h3>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="bid_deadline"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Bid Deadline</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="target_close_date"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Target Close Date</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => router.push("/assets")}
                    disabled={loading}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={loading}>
                    {loading ? "Creating..." : "Create Asset"}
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
