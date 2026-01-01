"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Upload, FileText, Loader2, CheckCircle, AlertCircle, Sparkles } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface ExtractionResult {
  success: boolean
  data?: {
    internal_name: string
    asset_class: string
    city: string
    country: string
    address: string
    postal_code: string
    asking_price: number
    net_yield: number
    gross_yield: number
    target_irr: number
    noi: number
    gross_area_sqm: number
    net_lettable_area_sqm: number
    year_built: number
    year_renovated: number
    occupancy_rate: number
    wault_years: number
    number_of_units: number
    major_tenants: string[]
    property_highlights: string[]
    location_highlights: string[]
    capex_requirements: number
    bid_deadline: string
    target_closing_date: string
    extractedText?: string
    confidence?: Record<string, number>
  }
  error?: string
  documentUrl?: string
}

interface Playbook {
  key: string
  name: string
  description: string
}

export default function ExtractAssetPage() {
  const router = useRouter()
  const [uploading, setUploading] = useState(false)
  const [extracting, setExtracting] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [dragActive, setDragActive] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [extractionResult, setExtractionResult] = useState<ExtractionResult | null>(null)
  const [playbooks, setPlaybooks] = useState<Playbook[]>([])
  const [selectedPlaybook, setSelectedPlaybook] = useState<string>('office')

  useEffect(() => {
    // Fetch available playbooks
    fetchPlaybooks()
  }, [])

  async function fetchPlaybooks() {
    try {
      const response = await fetch('/api/assets/playbooks')
      if (response.ok) {
        const data = await response.json()
        setPlaybooks(data.playbooks || [])
      }
    } catch (error) {
      console.error('Error fetching playbooks:', error)
    }
  }

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0])
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault()
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0])
    }
  }

  const handleFile = (selectedFile: File) => {
    const validTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']

    if (!validTypes.includes(selectedFile.type)) {
      setError('Please upload a PDF or Word document')
      return
    }

    if (selectedFile.size > 50 * 1024 * 1024) { // 50MB
      setError('File size must be less than 50MB')
      return
    }

    setFile(selectedFile)
    setError(null)
  }

  const handleExtract = async () => {
    if (!file) return

    try {
      setUploading(true)
      setError(null)

      // Upload file
      const formData = new FormData()
      formData.append('file', file)

      const uploadResponse = await fetch('/api/assets/upload-document', {
        method: 'POST',
        body: formData,
      })

      if (!uploadResponse.ok) {
        const uploadError = await uploadResponse.json()
        throw new Error(uploadError.error || 'Failed to upload document')
      }

      const { documentUrl, text } = await uploadResponse.json()

      setUploading(false)
      setExtracting(true)

      // Extract data
      const extractResponse = await fetch('/api/assets/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentUrl,
          text,
          filename: file.name,
          playbookKey: selectedPlaybook
        }),
      })

      if (!extractResponse.ok) {
        const extractError = await extractResponse.json()
        throw new Error(extractError.error || 'Failed to extract data')
      }

      const result = await extractResponse.json()
      setExtractionResult({ ...result, documentUrl })

    } catch (err: any) {
      setError(err.message || 'An error occurred')
    } finally {
      setUploading(false)
      setExtracting(false)
    }
  }

  const handleReviewAndEdit = () => {
    if (!extractionResult?.data) return

    // Store extracted data in sessionStorage for the review page
    sessionStorage.setItem('extractedAssetData', JSON.stringify({
      ...extractionResult.data,
      documentUrl: extractionResult.documentUrl,
    }))

    router.push('/assets/review-extraction')
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6">
          <div className="flex items-center gap-4 mb-4">
            <Button variant="outline" onClick={() => router.push('/dashboard')}>
              ← Back to Dashboard
            </Button>
            <Button variant="outline" onClick={() => router.push('/assets')}>
              ← Back to Assets
            </Button>
          </div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Sparkles className="h-8 w-8 text-blue-600" />
            AI Asset Extractor
          </h1>
          <p className="mt-2 text-gray-600">
            Upload an Offering Memorandum, teaser, or property document to automatically extract asset information
          </p>
        </div>

        {!extractionResult ? (
          <Card>
            <CardHeader>
              <CardTitle>Upload Document</CardTitle>
              <CardDescription>
                Supported formats: PDF, Word Document (max 50MB)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {error && (
                <div className="rounded-md bg-destructive/15 p-4 text-sm text-destructive flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" />
                  {error}
                </div>
              )}

              {/* Playbook Selector */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium">Asset Type / Playbook</label>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => router.push('/assets/playbooks')}
                    className="text-xs h-7"
                  >
                    Edit Playbooks →
                  </Button>
                </div>
                <Select value={selectedPlaybook} onValueChange={setSelectedPlaybook}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select asset type" />
                  </SelectTrigger>
                  <SelectContent>
                    {playbooks.length > 0 ? (
                      playbooks.map((playbook) => (
                        <SelectItem key={playbook.key} value={playbook.key}>
                          <div className="flex flex-col">
                            <span className="font-medium">{playbook.name}</span>
                            <span className="text-xs text-gray-500">{playbook.description}</span>
                          </div>
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="office">Office (Default)</SelectItem>
                    )}
                  </SelectContent>
                </Select>
                <p className="text-xs text-gray-500">
                  Select the type of asset you're extracting. The AI will use the appropriate extraction template.
                </p>
              </div>

              {/* Drag and Drop Area */}
              <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                className={`
                  relative border-2 border-dashed rounded-lg p-12 text-center
                  ${dragActive ? 'border-blue-600 bg-blue-50' : 'border-gray-300 hover:border-gray-400'}
                  ${file ? 'bg-green-50 border-green-600' : ''}
                  transition-colors cursor-pointer
                `}
              >
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={handleChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />

                {!file ? (
                  <div className="space-y-4">
                    <Upload className="mx-auto h-12 w-12 text-gray-400" />
                    <div>
                      <p className="text-lg font-medium">Drop your document here</p>
                      <p className="text-sm text-gray-500">or click to browse</p>
                    </div>
                    <p className="text-xs text-gray-400">
                      PDF or Word document up to 50MB
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <CheckCircle className="mx-auto h-12 w-12 text-green-600" />
                    <div>
                      <p className="text-lg font-medium text-green-700">{file.name}</p>
                      <p className="text-sm text-gray-500">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation()
                        setFile(null)
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4">
                <Button
                  onClick={handleExtract}
                  disabled={!file || uploading || extracting}
                  className="flex-1"
                >
                  {uploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {extracting && <Sparkles className="mr-2 h-4 w-4 animate-pulse" />}
                  {uploading ? 'Uploading...' : extracting ? 'Extracting Data...' : 'Extract Asset Information'}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => router.push('/assets/new')}
                >
                  Manual Entry
                </Button>
              </div>

              {/* Info Section */}
              <div className="rounded-lg bg-blue-50 p-4 text-sm">
                <p className="font-medium text-blue-900 mb-2">What we extract:</p>
                <ul className="text-blue-700 space-y-1 list-disc list-inside">
                  <li>Property name, location, and address</li>
                  <li>Financial metrics (price, yield, IRR, NOI)</li>
                  <li>Property details (area, year built, occupancy)</li>
                  <li>Tenant information and WAULT</li>
                  <li>Key highlights and deadlines</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-6 w-6 text-green-600" />
                Extraction Complete
              </CardTitle>
              <CardDescription>
                AI has extracted the following information from your document
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {extractionResult.success ? (
                <>
                  <div className="rounded-lg bg-green-50 p-4">
                    <p className="text-sm text-green-800">
                      ✓ Successfully extracted asset information from <strong>{file?.name}</strong>
                    </p>
                  </div>

                  {/* Quick Preview */}
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-500">Property Name</p>
                      <p className="font-medium">{extractionResult.data?.internal_name || 'Not extracted'}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Location</p>
                      <p className="font-medium">
                        {extractionResult.data?.city}, {extractionResult.data?.country}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-500">Asset Class</p>
                      <p className="font-medium capitalize">{extractionResult.data?.asset_class}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Asking Price</p>
                      <p className="font-medium">
                        €{extractionResult.data?.asking_price?.toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <Button onClick={handleReviewAndEdit} className="flex-1">
                      Review & Edit Extracted Data
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setFile(null)
                        setExtractionResult(null)
                      }}
                    >
                      Upload Another Document
                    </Button>
                  </div>
                </>
              ) : (
                <div className="rounded-lg bg-red-50 p-4">
                  <p className="text-sm text-red-800">
                    {extractionResult.error || 'Failed to extract data'}
                  </p>
                  <Button
                    className="mt-4"
                    onClick={() => setExtractionResult(null)}
                  >
                    Try Again
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
