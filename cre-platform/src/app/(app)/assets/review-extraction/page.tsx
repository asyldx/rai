"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import * as z from "zod"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Sparkles, CheckCircle2, AlertCircle, Eye, FileText, Search } from "lucide-react"
import { Textarea } from "@/components/ui/textarea"

const assetSchema = z.object({
  internal_name: z.string().min(2, "Property name is required"),
  asset_class: z.enum(["office", "retail", "residential", "industrial", "hotel", "mixed_use", "land", "other"]),
  city: z.string().min(1, "City is required"),
  country: z.string().min(1, "Country is required"),
  address: z.string().optional(),
  postal_code: z.string().optional(),
  asking_price: z.string().min(1, "Asking price is required"),
  net_yield: z.string().optional(),
  gross_yield: z.string().optional(),
  target_irr: z.string().optional(),
  noi: z.string().optional(),
  gross_area_sqm: z.string().optional(),
  net_lettable_area_sqm: z.string().optional(),
  year_built: z.string().optional(),
  year_renovated: z.string().optional(),
  occupancy_rate: z.string().optional(),
  wault_years: z.string().optional(),
  number_of_units: z.string().optional(),
  capex_requirements: z.string().optional(),
  bid_deadline: z.string().optional(),
  target_closing_date: z.string().optional(),
})

type AssetFormValues = z.infer<typeof assetSchema>

interface FieldConfidence {
  [key: string]: number
}

interface FieldSnippets {
  [key: string]: string
}

export default function ReviewExtractionPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [extractedData, setExtractedData] = useState<any>(null)
  const [confidence, setConfidence] = useState<FieldConfidence>({})
  const [snippets, setSnippets] = useState<FieldSnippets>({})
  const [documentUrl, setDocumentUrl] = useState<string | null>(null)
  const [fullText, setFullText] = useState<string>("")
  const [activeField, setActiveField] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState<string>("")
  const documentViewerRef = useRef<HTMLDivElement>(null)
  const highlightRef = useRef<HTMLElement>(null)

  const form = useForm<AssetFormValues>({
    resolver: zodResolver(assetSchema),
    defaultValues: {
      internal_name: "",
      asset_class: "office",
      city: "",
      country: "",
      address: "",
      postal_code: "",
      asking_price: "",
      net_yield: "",
      gross_yield: "",
      target_irr: "",
      noi: "",
      gross_area_sqm: "",
      net_lettable_area_sqm: "",
      year_built: "",
      year_renovated: "",
      occupancy_rate: "",
      wault_years: "",
      number_of_units: "",
      capex_requirements: "",
      bid_deadline: "",
      target_closing_date: "",
    },
  })

  useEffect(() => {
    const storedData = sessionStorage.getItem('extractedAssetData')
    if (!storedData) {
      router.push('/assets/extract')
      return
    }

    const data = JSON.parse(storedData)
    setExtractedData(data)
    setConfidence(data.confidence || {})
    setSnippets(data.snippets || {})
    setDocumentUrl(data.source_document_url)
    setFullText(data.extractedText || "")

    form.reset({
      internal_name: data.internal_name || "",
      asset_class: data.asset_class || "office",
      city: data.city || "",
      country: data.country || "",
      address: data.address || "",
      postal_code: data.postal_code || "",
      asking_price: data.asking_price?.toString() || "",
      net_yield: data.net_yield?.toString() || "",
      gross_yield: data.gross_yield?.toString() || "",
      target_irr: data.target_irr?.toString() || "",
      noi: data.noi?.toString() || "",
      gross_area_sqm: data.gross_area_sqm?.toString() || "",
      net_lettable_area_sqm: data.net_lettable_area_sqm?.toString() || "",
      year_built: data.year_built?.toString() || "",
      year_renovated: data.year_renovated?.toString() || "",
      occupancy_rate: data.occupancy_rate?.toString() || "",
      wault_years: data.wault_years?.toString() || "",
      number_of_units: data.number_of_units?.toString() || "",
      capex_requirements: data.capex_requirements?.toString() || "",
      bid_deadline: data.bid_deadline || "",
      target_closing_date: data.target_closing_date || "",
    })
  }, [])

  async function onSubmit(values: AssetFormValues) {
    try {
      setLoading(true)
      setError(null)

      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        setError("Not authenticated")
        return
      }

      const { data: membership, error: membershipError } = await supabase
        .from("client_members")
        .select("client_id, role")
        .eq("user_id", user.id)
        .single()

      if (membershipError) {
        console.error("Membership query error:", membershipError)
        setError(`Database error: ${membershipError.message}`)
        return
      }

      if (!membership) {
        setError("No client association found. Please contact administrator.")
        return
      }

      const payload = {
        internal_name: values.internal_name,
        asset_class: values.asset_class,
        city: values.city,
        country: values.country,
        address: values.address || null,
        postal_code: values.postal_code || null,
        asking_price: parseFloat(values.asking_price),
        net_yield: values.net_yield ? parseFloat(values.net_yield) : null,
        gross_yield: values.gross_yield ? parseFloat(values.gross_yield) : null,
        target_irr: values.target_irr ? parseFloat(values.target_irr) : null,
        noi: values.noi ? parseFloat(values.noi) : null,
        gross_area_sqm: values.gross_area_sqm ? parseFloat(values.gross_area_sqm) : null,
        net_lettable_area_sqm: values.net_lettable_area_sqm ? parseFloat(values.net_lettable_area_sqm) : null,
        year_built: values.year_built ? parseInt(values.year_built) : null,
        year_renovated: values.year_renovated ? parseInt(values.year_renovated) : null,
        occupancy_rate: values.occupancy_rate ? parseFloat(values.occupancy_rate) : null,
        wault_years: values.wault_years ? parseFloat(values.wault_years) : null,
        number_of_units: values.number_of_units ? parseInt(values.number_of_units) : null,
        capex_requirements: values.capex_requirements ? parseFloat(values.capex_requirements) : null,
        bid_deadline: values.bid_deadline || null,
        target_closing_date: values.target_closing_date || null,
        seller_client_id: membership.client_id,
        created_by: user.id,
        status: "draft",
      }

      const response = await fetch('/api/assets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to create asset')
      }

      sessionStorage.removeItem('extractedAssetData')
      router.push('/assets')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const getConfidenceColor = (field: string) => {
    const conf = confidence[field] || 0
    if (conf >= 0.8) return "bg-green-50 border-l-4 border-green-500"
    if (conf >= 0.5) return "bg-yellow-50 border-l-4 border-yellow-500"
    return "bg-red-50 border-l-4 border-red-500"
  }

  const getConfidenceIcon = (field: string) => {
    const conf = confidence[field] || 0
    if (conf >= 0.8) return <CheckCircle2 className="h-4 w-4 text-green-600" />
    if (conf >= 0.5) return <AlertCircle className="h-4 w-4 text-yellow-600" />
    return <AlertCircle className="h-4 w-4 text-red-600" />
  }

  const getConfidenceLabel = (field: string) => {
    const conf = confidence[field] || 0
    if (conf >= 0.8) return "High confidence"
    if (conf >= 0.5) return "Medium confidence"
    return "Low confidence - Please verify"
  }

  const handleFieldClick = (field: string) => {
    setActiveField(field)
    const snippet = snippets[field]
    if (snippet) {
      setSearchTerm(snippet.substring(0, 50))

      // Scroll to highlighted text after a short delay to allow rendering
      setTimeout(() => {
        if (documentViewerRef.current) {
          const firstMark = documentViewerRef.current.querySelector('mark')
          if (firstMark) {
            firstMark.scrollIntoView({
              behavior: 'smooth',
              block: 'center'
            })
          }
        }
      }, 100)
    }
  }

  const highlightText = (text: string) => {
    if (!searchTerm) return text

    const parts = text.split(new RegExp(`(${searchTerm})`, 'gi'))
    return parts.map((part, index) =>
      part.toLowerCase() === searchTerm.toLowerCase() ? (
        <mark
          key={index}
          className="bg-yellow-300 font-bold px-1 rounded"
          id={index === 0 ? 'first-highlight' : undefined}
        >
          {part}
        </mark>
      ) : (
        part
      )
    )
  }

  if (!extractedData) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Loading...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6">
          <div className="flex items-center gap-4 mb-4">
            <Button variant="outline" onClick={() => router.push('/assets/extract')}>
              ← Back to Extraction
            </Button>
          </div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Sparkles className="h-8 w-8 text-blue-600" />
            Review Extracted Data
          </h1>
          <p className="mt-2 text-gray-600">
            Click on any field to see where the information was found in the document
          </p>
        </div>

        <div className="grid grid-cols-3 gap-6">
          {/* Main Form - 2/3 width */}
          <div className="col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Asset Information</CardTitle>
                <CardDescription>
                  Green = High confidence • Yellow = Medium confidence • Red = Please verify
                </CardDescription>
              </CardHeader>
              <CardContent>
                {error && (
                  <div className="mb-4 rounded-md bg-red-50 p-4 text-sm text-red-800">
                    {error}
                  </div>
                )}

                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    {/* Property Name */}
                    <div className={`p-4 rounded-lg ${getConfidenceColor('internal_name')}`}>
                      <FormField
                        control={form.control}
                        name="internal_name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center gap-2">
                              Property Name
                              {getConfidenceIcon('internal_name')}
                              <span className="text-xs text-gray-500">{getConfidenceLabel('internal_name')}</span>
                              <Eye
                                className="h-4 w-4 cursor-pointer text-blue-600 ml-auto"
                                onClick={() => handleFieldClick('internal_name')}
                              />
                            </FormLabel>
                            <FormControl>
                              <Input {...field} onClick={() => handleFieldClick('internal_name')} />
                            </FormControl>
                            <FormMessage />
                            {snippets.internal_name && (
                              <p className="text-xs text-gray-600 mt-1">Source: "{snippets.internal_name}"</p>
                            )}
                          </FormItem>
                        )}
                      />
                    </div>

                    {/* Asset Class */}
                    <div className={`p-4 rounded-lg ${getConfidenceColor('asset_class')}`}>
                      <FormField
                        control={form.control}
                        name="asset_class"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center gap-2">
                              Asset Class
                              {getConfidenceIcon('asset_class')}
                              <span className="text-xs text-gray-500">{getConfidenceLabel('asset_class')}</span>
                              <Eye
                                className="h-4 w-4 cursor-pointer text-blue-600 ml-auto"
                                onClick={() => handleFieldClick('asset_class')}
                              />
                            </FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="office">Office</SelectItem>
                                <SelectItem value="retail">Retail</SelectItem>
                                <SelectItem value="residential">Residential</SelectItem>
                                <SelectItem value="industrial">Industrial</SelectItem>
                                <SelectItem value="hotel">Hotel</SelectItem>
                                <SelectItem value="mixed_use">Mixed Use</SelectItem>
                                <SelectItem value="land">Land</SelectItem>
                                <SelectItem value="other">Other</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                            {snippets.asset_class && (
                              <p className="text-xs text-gray-600 mt-1">Source: "{snippets.asset_class}"</p>
                            )}
                          </FormItem>
                        )}
                      />
                    </div>

                    {/* Location Fields */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className={`p-4 rounded-lg ${getConfidenceColor('city')}`}>
                        <FormField
                          control={form.control}
                          name="city"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="flex items-center gap-2">
                                City
                                {getConfidenceIcon('city')}
                                <Eye
                                  className="h-4 w-4 cursor-pointer text-blue-600 ml-auto"
                                  onClick={() => handleFieldClick('city')}
                                />
                              </FormLabel>
                              <FormControl>
                                <Input {...field} onClick={() => handleFieldClick('city')} />
                              </FormControl>
                              <FormMessage />
                              {snippets.city && (
                                <p className="text-xs text-gray-600 mt-1">"{snippets.city}"</p>
                              )}
                            </FormItem>
                          )}
                        />
                      </div>

                      <div className={`p-4 rounded-lg ${getConfidenceColor('country')}`}>
                        <FormField
                          control={form.control}
                          name="country"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="flex items-center gap-2">
                                Country
                                {getConfidenceIcon('country')}
                                <Eye
                                  className="h-4 w-4 cursor-pointer text-blue-600 ml-auto"
                                  onClick={() => handleFieldClick('country')}
                                />
                              </FormLabel>
                              <FormControl>
                                <Input {...field} onClick={() => handleFieldClick('country')} />
                              </FormControl>
                              <FormMessage />
                              {snippets.country && (
                                <p className="text-xs text-gray-600 mt-1">"{snippets.country}"</p>
                              )}
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>

                    {/* Financial Fields */}
                    <div className={`p-4 rounded-lg ${getConfidenceColor('asking_price')}`}>
                      <FormField
                        control={form.control}
                        name="asking_price"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center gap-2">
                              Asking Price (EUR)
                              {getConfidenceIcon('asking_price')}
                              <span className="text-xs text-gray-500">{getConfidenceLabel('asking_price')}</span>
                              <Eye
                                className="h-4 w-4 cursor-pointer text-blue-600 ml-auto"
                                onClick={() => handleFieldClick('asking_price')}
                              />
                            </FormLabel>
                            <FormControl>
                              <Input {...field} type="number" onClick={() => handleFieldClick('asking_price')} />
                            </FormControl>
                            <FormMessage />
                            {snippets.asking_price && (
                              <p className="text-xs text-gray-600 mt-1">Source: "{snippets.asking_price}"</p>
                            )}
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <div className={`p-4 rounded-lg ${getConfidenceColor('net_yield')}`}>
                        <FormField
                          control={form.control}
                          name="net_yield"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="flex items-center gap-2">
                                Net Yield (%)
                                {getConfidenceIcon('net_yield')}
                              </FormLabel>
                              <FormControl>
                                <Input {...field} type="number" step="0.01" onClick={() => handleFieldClick('net_yield')} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <div className={`p-4 rounded-lg ${getConfidenceColor('gross_yield')}`}>
                        <FormField
                          control={form.control}
                          name="gross_yield"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="flex items-center gap-2">
                                Gross Yield (%)
                                {getConfidenceIcon('gross_yield')}
                              </FormLabel>
                              <FormControl>
                                <Input {...field} type="number" step="0.01" onClick={() => handleFieldClick('gross_yield')} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <div className={`p-4 rounded-lg ${getConfidenceColor('target_irr')}`}>
                        <FormField
                          control={form.control}
                          name="target_irr"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="flex items-center gap-2">
                                Target IRR (%)
                                {getConfidenceIcon('target_irr')}
                              </FormLabel>
                              <FormControl>
                                <Input {...field} type="number" step="0.01" onClick={() => handleFieldClick('target_irr')} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>

                    {/* Property Details */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className={`p-4 rounded-lg ${getConfidenceColor('gross_area_sqm')}`}>
                        <FormField
                          control={form.control}
                          name="gross_area_sqm"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="flex items-center gap-2">
                                Gross Area (sqm)
                                {getConfidenceIcon('gross_area_sqm')}
                              </FormLabel>
                              <FormControl>
                                <Input {...field} type="number" onClick={() => handleFieldClick('gross_area_sqm')} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <div className={`p-4 rounded-lg ${getConfidenceColor('year_built')}`}>
                        <FormField
                          control={form.control}
                          name="year_built"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="flex items-center gap-2">
                                Year Built
                                {getConfidenceIcon('year_built')}
                              </FormLabel>
                              <FormControl>
                                <Input {...field} type="number" onClick={() => handleFieldClick('year_built')} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>

                    <div className="flex gap-4 pt-4">
                      <Button type="submit" disabled={loading} className="flex-1">
                        {loading ? "Creating..." : "Create Asset"}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => router.push('/assets/extract')}
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </div>

          {/* Document Viewer - 1/3 width */}
          <div className="col-span-1">
            <Card className="sticky top-8">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Source Document
                </CardTitle>
                <CardDescription>
                  {activeField ? `Showing source for: ${activeField}` : 'Click on a field to see its source'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {/* Search Box */}
                <div className="mb-4">
                  <div className="relative">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-500" />
                    <Input
                      placeholder="Search in document..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-8"
                    />
                  </div>
                </div>

                {/* Document Text Display */}
                <div
                  ref={documentViewerRef}
                  className="h-[600px] overflow-y-auto border rounded-lg p-4 bg-white text-sm scroll-smooth"
                >
                  {fullText ? (
                    <div className="whitespace-pre-wrap font-mono text-xs leading-relaxed">
                      {highlightText(fullText)}
                    </div>
                  ) : (
                    <div className="flex items-center justify-center h-full text-gray-400">
                      <div className="text-center">
                        <FileText className="h-12 w-12 mx-auto mb-2" />
                        <p>No document text available</p>
                      </div>
                    </div>
                  )}
                </div>

                {activeField && snippets[activeField] && (
                  <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <p className="text-xs font-semibold text-blue-900 mb-1">
                      Source for {activeField}:
                    </p>
                    <p className="text-sm text-blue-800">
                      "{snippets[activeField]}"
                    </p>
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
