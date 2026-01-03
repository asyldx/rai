"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Settings, Save, RotateCcw, FileText } from "lucide-react"

interface Playbook {
  key: string
  name: string
  description: string
  prompt?: string
  fields?: Record<string, any>
}

export default function PlaybooksManagementPage() {
  const router = useRouter()
  const [playbooks, setPlaybooks] = useState<Playbook[]>([])
  const [selectedPlaybook, setSelectedPlaybook] = useState<string>('')
  const [currentPlaybook, setCurrentPlaybook] = useState<Playbook | null>(null)
  const [promptText, setPromptText] = useState<string>('')
  const [fieldsText, setFieldsText] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

  useEffect(() => {
    fetchPlaybooks()
  }, [])

  useEffect(() => {
    if (selectedPlaybook && playbooks.length > 0) {
      fetchPlaybookDetails(selectedPlaybook)
    }
  }, [selectedPlaybook])

  async function fetchPlaybooks() {
    try {
      setLoading(true)
      const response = await fetch('/api/assets/playbooks')
      if (response.ok) {
        const data = await response.json()
        setPlaybooks(data.playbooks || [])
        if (data.playbooks && data.playbooks.length > 0) {
          setSelectedPlaybook(data.playbooks[0].key)
        }
      }
    } catch (error) {
      console.error('Error fetching playbooks:', error)
      setMessage({ type: 'error', text: 'Failed to load playbooks' })
    } finally {
      setLoading(false)
    }
  }

  async function fetchPlaybookDetails(playbookKey: string) {
    try {
      const response = await fetch(`/api/assets/playbooks/${playbookKey}`)
      if (response.ok) {
        const data = await response.json()
        setCurrentPlaybook(data.playbook)
        setPromptText(data.playbook.prompt || '')
        setFieldsText(JSON.stringify(data.playbook.fields || {}, null, 2))
      }
    } catch (error) {
      console.error('Error fetching playbook details:', error)
      setMessage({ type: 'error', text: 'Failed to load playbook details' })
    }
  }

  async function handleSave() {
    if (!currentPlaybook) return

    try {
      setSaving(true)
      setMessage(null)

      // Parse fields JSON
      let parsedFields
      try {
        parsedFields = JSON.parse(fieldsText)
      } catch (e) {
        setMessage({ type: 'error', text: 'Invalid JSON in fields configuration' })
        return
      }

      const response = await fetch(`/api/assets/playbooks/${selectedPlaybook}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: promptText,
          fields: parsedFields,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to save playbook')
      }

      setMessage({ type: 'success', text: 'Playbook saved successfully!' })

      // Refresh playbook data
      await fetchPlaybookDetails(selectedPlaybook)
    } catch (error) {
      console.error('Error saving playbook:', error)
      setMessage({ type: 'error', text: 'Failed to save playbook' })
    } finally {
      setSaving(false)
    }
  }

  function handleReset() {
    if (currentPlaybook) {
      setPromptText(currentPlaybook.prompt || '')
      setFieldsText(JSON.stringify(currentPlaybook.fields || {}, null, 2))
      setMessage(null)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Loading playbooks...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <div className="flex items-center gap-4 mb-4">
            <Button variant="outline" onClick={() => router.push('/assets/extract')}>
              ← Back to Extraction
            </Button>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold flex items-center gap-2">
                <Settings className="h-8 w-8 text-blue-600" />
                Extraction Playbooks
              </h1>
              <p className="mt-2 text-gray-600">
                Configure AI extraction templates for different asset types
              </p>
            </div>
          </div>
        </div>

        {message && (
          <div className={`rounded-md p-4 text-sm ${
            message.type === 'success'
              ? 'bg-green-50 text-green-800 border border-green-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}>
            {message.text}
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Select Playbook</CardTitle>
            <CardDescription>
              Choose which asset type playbook to edit
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Select value={selectedPlaybook} onValueChange={setSelectedPlaybook}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select playbook" />
              </SelectTrigger>
              <SelectContent>
                {playbooks.map((playbook) => (
                  <SelectItem key={playbook.key} value={playbook.key}>
                    <div className="flex flex-col">
                      <span className="font-medium">{playbook.name}</span>
                      <span className="text-xs text-gray-500">{playbook.description}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {currentPlaybook && (
          <>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Extraction Prompt
                </CardTitle>
                <CardDescription>
                  The AI prompt that guides extraction for this asset type. Describe what to look for and how to interpret the data.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Textarea
                  value={promptText}
                  onChange={(e) => setPromptText(e.target.value)}
                  className="min-h-[200px] font-mono text-sm"
                  placeholder="Enter the extraction prompt instructions..."
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Field Configuration</CardTitle>
                <CardDescription>
                  JSON schema defining which fields to extract (type, required, description)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Textarea
                  value={fieldsText}
                  onChange={(e) => setFieldsText(e.target.value)}
                  className="min-h-[400px] font-mono text-sm"
                  placeholder='{\n  "field_name": {\n    "type": "string",\n    "required": true,\n    "description": "Description"\n  }\n}'
                />
                <p className="text-xs text-gray-500 mt-2">
                  Must be valid JSON. Field types: string, number, boolean, array, object
                </p>
              </CardContent>
            </Card>

            <div className="flex gap-4">
              <Button onClick={handleSave} disabled={saving} className="flex items-center gap-2">
                <Save className="h-4 w-4" />
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
              <Button onClick={handleReset} variant="outline" className="flex items-center gap-2">
                <RotateCcw className="h-4 w-4" />
                Reset to Original
              </Button>
            </div>

            <Card className="bg-blue-50 border-blue-200">
              <CardHeader>
                <CardTitle className="text-sm">Tips for Editing Playbooks</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-blue-900 space-y-2">
                <p><strong>Prompt:</strong> Be specific about what to extract and how to interpret ambiguous data</p>
                <p><strong>Fields:</strong> Add fields that are specific to this asset type (e.g., "number_of_beds" for hotels)</p>
                <p><strong>Required:</strong> Mark fields as required:true only if they're essential for this asset type</p>
                <p><strong>Descriptions:</strong> Add clear descriptions to help the AI understand what you're looking for</p>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  )
}
