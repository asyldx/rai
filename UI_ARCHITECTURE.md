# CRE Platform - UI Architecture & Design Guide

## Table of Contents
1. [Overview](#overview)
2. [Design System](#design-system)
3. [Component Library (shadcn/ui)](#component-library-shadcnui)
4. [Page Layout Patterns](#page-layout-patterns)
5. [Form Patterns](#form-patterns)
6. [Navigation Patterns](#navigation-patterns)
7. [Data Display Patterns](#data-display-patterns)
8. [Interactive Patterns](#interactive-patterns)
9. [State Management in UI](#state-management-in-ui)
10. [Loading & Error States](#loading--error-states)
11. [Responsive Design](#responsive-design)
12. [Accessibility Guidelines](#accessibility-guidelines)
13. [Styling Conventions](#styling-conventions)
14. [Creating New UI Modules - Step by Step](#creating-new-ui-modules---step-by-step)
15. [UI Component Examples](#ui-component-examples)
16. [Common Patterns & Best Practices](#common-patterns--best-practices)

---

## Overview

The CRE Platform uses a modern, component-based UI architecture built on:

- **Next.js 14.2.35** - React framework with App Router
- **React 18.3** - Component library with hooks
- **TypeScript 5.3** - Type safety throughout UI
- **Tailwind CSS 3.4** - Utility-first CSS framework
- **shadcn/ui** - Built on Radix UI primitives
- **Lucide React** - Icon library
- **React Hook Form** - Form state management
- **Zod** - Schema validation

### Design Philosophy

1. **Consistency** - Reuse patterns across all modules
2. **Accessibility** - WCAG 2.1 AA compliance
3. **Responsiveness** - Mobile-first approach
4. **Performance** - Server components by default, client components when needed
5. **Composability** - Small, reusable components
6. **Type Safety** - Full TypeScript coverage

---

## Design System

### Color Palette

The platform uses a semantic color system defined in `tailwind.config.ts`:

```typescript
// Primary Colors (Brand)
primary: "hsl(222.2 47.4% 11.2%)"        // Dark blue-gray
primary-foreground: "hsl(210 40% 98%)"  // Light text on primary

// UI Colors
background: "hsl(0 0% 100%)"            // White
foreground: "hsl(222.2 84% 4.9%)"       // Near black text

// Component Colors
card: "hsl(0 0% 100%)"                  // White cards
card-foreground: "hsl(222.2 84% 4.9%)"  // Card text

// Borders & Inputs
border: "hsl(214.3 31.8% 91.4%)"        // Light gray
input: "hsl(214.3 31.8% 91.4%)"         // Input borders

// Accent Colors
destructive: "hsl(0 84.2% 60.2%)"       // Red (errors, delete)
muted: "hsl(210 40% 96.1%)"             // Light gray backgrounds
accent: "hsl(210 40% 96.1%)"            // Subtle highlights
```

### Semantic Color Usage

```tsx
// Success states
className="bg-green-100 text-green-700"
className="bg-green-50 text-green-800"

// Warning states
className="bg-yellow-100 text-yellow-700"
className="bg-yellow-200 text-yellow-800"

// Error states
className="bg-red-100 text-red-700"
className="bg-destructive/15 text-destructive"

// Info states
className="bg-blue-100 text-blue-700"
className="bg-blue-50 text-blue-800"

// Neutral states
className="bg-gray-100 text-gray-700"
className="bg-muted text-muted-foreground"
```

### Typography Scale

```tsx
// Page Titles
<h1 className="text-3xl font-bold">Page Title</h1>

// Section Headings
<h2 className="text-2xl font-semibold">Section Heading</h2>

// Subsection Headings
<h3 className="text-xl font-medium">Subsection</h3>

// Card Titles
<h4 className="text-lg font-semibold">Card Title</h4>

// Body Text
<p className="text-base">Regular body text</p>

// Small Text
<p className="text-sm text-muted-foreground">Helper text</p>

// Extra Small Text
<p className="text-xs text-gray-500">Metadata</p>
```

### Spacing Scale

Tailwind's default spacing scale (4px base unit):

```tsx
// Common spacing patterns
gap-2    // 8px - Tight spacing (buttons, form fields)
gap-4    // 16px - Standard spacing (cards, sections)
gap-6    // 24px - Loose spacing (major sections)
gap-8    // 32px - Section separation

p-4      // 16px - Standard padding
p-6      // 24px - Card padding
p-8      // 32px - Page padding

mb-2     // 8px - Tight vertical spacing
mb-4     // 16px - Standard vertical spacing
mb-6     // 24px - Section spacing
mb-8     // 32px - Major section spacing
```

### Shadows & Elevation

```tsx
// Cards
className="shadow-sm"           // Subtle card shadow
className="hover:shadow-md"     // Hover effect
className="shadow-lg"           // Prominent cards

// Modals & Dropdowns
className="shadow-xl"           // Overlays
```

### Border Radius

```tsx
className="rounded"         // 4px - Default
className="rounded-md"      // 6px - Cards
className="rounded-lg"      // 8px - Larger cards
className="rounded-full"    // Pills, avatars
```

---

## Component Library (shadcn/ui)

### Available Components

Located in `src/components/ui/`:

1. **button.tsx** - Primary action component
2. **card.tsx** - Container component
3. **input.tsx** - Text input fields
4. **label.tsx** - Form labels
5. **select.tsx** - Dropdown selects
6. **textarea.tsx** - Multi-line text input
7. **dropdown-menu.tsx** - Context menus
8. **dialog.tsx** - Modal dialogs
9. **tabs.tsx** - Tab navigation
10. **table.tsx** - Data tables
11. **badge.tsx** - Status indicators
12. **separator.tsx** - Divider lines
13. **toast.tsx** - Notifications

### Button Component

```tsx
import { Button } from "@/components/ui/button"

// Variants
<Button>Default</Button>
<Button variant="destructive">Delete</Button>
<Button variant="outline">Secondary</Button>
<Button variant="ghost">Tertiary</Button>
<Button variant="link">Link Style</Button>

// Sizes
<Button size="sm">Small</Button>
<Button size="default">Default</Button>
<Button size="lg">Large</Button>
<Button size="icon">Icon Only</Button>

// States
<Button disabled>Disabled</Button>
<Button className="w-full">Full Width</Button>

// With Icons
import { Plus, Trash2, Edit } from "lucide-react"
<Button><Plus className="mr-2 h-4 w-4" />Create</Button>
<Button variant="destructive"><Trash2 className="mr-2 h-4 w-4" />Delete</Button>
```

### Card Component

```tsx
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card"

<Card>
  <CardHeader>
    <CardTitle>Asset Details</CardTitle>
    <CardDescription>Review property information</CardDescription>
  </CardHeader>
  <CardContent>
    {/* Main content */}
    <div className="space-y-4">
      {/* Content goes here */}
    </div>
  </CardContent>
  <CardFooter>
    <Button className="w-full">Save Changes</Button>
  </CardFooter>
</Card>

// Clickable Cards
<Card className="hover:shadow-lg transition-shadow cursor-pointer">
  {/* Wrap in Link for navigation */}
</Card>
```

### Input Component

```tsx
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

<div className="space-y-2">
  <Label htmlFor="property-name">Property Name</Label>
  <Input
    id="property-name"
    type="text"
    placeholder="Enter property name"
    value={value}
    onChange={(e) => setValue(e.target.value)}
  />
</div>

// Number Input
<Input type="number" step="0.01" min="0" placeholder="0.00" />

// Date Input
<Input type="date" />

// With Error State
<Input className="border-destructive" />
<p className="text-sm text-destructive">Error message</p>
```

### Select Component

```tsx
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

<Select value={assetClass} onValueChange={setAssetClass}>
  <SelectTrigger>
    <SelectValue placeholder="Select asset class" />
  </SelectTrigger>
  <SelectContent>
    <SelectItem value="office">Office</SelectItem>
    <SelectItem value="retail">Retail</SelectItem>
    <SelectItem value="industrial">Industrial</SelectItem>
    <SelectItem value="multifamily">Multifamily</SelectItem>
  </SelectContent>
</Select>
```

### Dropdown Menu Component

```tsx
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { MoreVertical } from "lucide-react"

<DropdownMenu>
  <DropdownMenuTrigger asChild>
    <Button variant="ghost" size="icon">
      <MoreVertical className="h-4 w-4" />
    </Button>
  </DropdownMenuTrigger>
  <DropdownMenuContent align="end">
    <DropdownMenuItem onClick={handleEdit}>
      <Edit className="mr-2 h-4 w-4" />Edit
    </DropdownMenuItem>
    <DropdownMenuItem onClick={handleDelete} className="text-destructive">
      <Trash2 className="mr-2 h-4 w-4" />Delete
    </DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>
```

### Dialog Component

```tsx
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

<Dialog open={open} onOpenChange={setOpen}>
  <DialogTrigger asChild>
    <Button>Create Asset</Button>
  </DialogTrigger>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Create New Asset</DialogTitle>
      <DialogDescription>
        Enter the details for the new commercial property
      </DialogDescription>
    </DialogHeader>
    <div className="space-y-4">
      {/* Form fields */}
    </div>
    <div className="flex gap-4">
      <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
      <Button onClick={handleSubmit}>Create</Button>
    </div>
  </DialogContent>
</Dialog>
```

### Badge Component

```tsx
import { Badge } from "@/components/ui/badge"

// Status badges with semantic colors
<Badge className="bg-green-100 text-green-700">Active</Badge>
<Badge className="bg-yellow-100 text-yellow-700">Under Offer</Badge>
<Badge className="bg-gray-100 text-gray-700">Draft</Badge>
<Badge className="bg-red-100 text-red-700">Withdrawn</Badge>
```

---

## Page Layout Patterns

### Standard Page Layout

```tsx
// src/app/(app)/[module]/page.tsx
export default function ModulePage() {
  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Page Title</h1>
            <p className="mt-2 text-gray-600">Page description</p>
          </div>
          <div className="flex gap-4">
            <Link href="/dashboard">
              <Button variant="outline">← Back to Dashboard</Button>
            </Link>
            <Button>Primary Action</Button>
          </div>
        </div>

        {/* Stats Cards (Optional) */}
        <div className="grid gap-4 md:grid-cols-3 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Metric 1</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">123</div>
            </CardContent>
          </Card>
          {/* More stat cards */}
        </div>

        {/* Main Content */}
        <div className="space-y-6">
          {/* Content goes here */}
        </div>
      </div>
    </div>
  )
}
```

### Detail Page Layout

```tsx
// src/app/(app)/[module]/[id]/page.tsx
export default function DetailPage({ params }: { params: { id: string } }) {
  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-5xl">
        {/* Navigation */}
        <div className="mb-6 flex gap-4">
          <Link href="/dashboard">
            <Button variant="outline">← Dashboard</Button>
          </Link>
          <Link href="/module">
            <Button variant="outline">← Back to List</Button>
          </Link>
        </div>

        {/* Header with Actions */}
        <div className="mb-6 flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold">Item Name</h1>
            <p className="mt-2 text-gray-600">Metadata</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline">Edit</Button>
            <Button variant="destructive">Delete</Button>
          </div>
        </div>

        {/* Detail Cards */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Section Title</CardTitle>
            </CardHeader>
            <CardContent>
              {/* Section content */}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
```

### Form Page Layout

```tsx
// src/app/(app)/[module]/new/page.tsx
export default function NewItemPage() {
  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-3xl">
        {/* Navigation */}
        <div className="mb-6 flex gap-4">
          <Link href="/module">
            <Button variant="outline">← Cancel</Button>
          </Link>
        </div>

        {/* Form Card */}
        <Card>
          <CardHeader>
            <CardTitle>Create New Item</CardTitle>
            <CardDescription>
              Fill in the details below
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-6">
              {/* Form sections */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Basic Information</h3>
                {/* Form fields */}
              </div>

              <Separator />

              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Additional Details</h3>
                {/* More form fields */}
              </div>
            </form>
          </CardContent>
          <CardFooter className="flex gap-4">
            <Button variant="outline" className="flex-1">
              Save as Draft
            </Button>
            <Button className="flex-1">
              Create Item
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  )
}
```

### Grid Layout Pattern

```tsx
// For cards grid (assets, deals, etc.)
<div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
  {items.map((item) => (
    <Card key={item.id} className="hover:shadow-lg transition-shadow">
      {/* Card content */}
    </Card>
  ))}
</div>

// For stats row
<div className="grid gap-4 md:grid-cols-4 mb-8">
  {stats.map((stat) => (
    <Card key={stat.label}>
      {/* Stat content */}
    </Card>
  ))}
</div>
```

### Kanban Board Layout

```tsx
// Example from deals page
<div className="overflow-x-auto pb-4">
  <div className="flex gap-4" style={{ minWidth: "max-content" }}>
    {stages.map((stage) => (
      <div key={stage.id} className="flex-shrink-0" style={{ width: "320px" }}>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">{stage.label}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {getItemsByStage(stage.id).map((item) => (
                <Card key={item.id} className="hover:shadow-md transition-shadow">
                  {/* Item card */}
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    ))}
  </div>
</div>
```

---

## Form Patterns

### Form Structure with React Hook Form

```tsx
"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"

// Define schema
const formSchema = z.object({
  internal_name: z.string().min(1, "Property name is required"),
  asset_class: z.enum(["office", "retail", "industrial", "multifamily"]),
  asking_price: z.number().min(0, "Price must be positive"),
  city: z.string().min(1, "City is required"),
  country: z.string().min(1, "Country is required"),
})

type FormData = z.infer<typeof formSchema>

export default function AssetForm() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch,
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      asset_class: "office",
    },
  })

  const onSubmit = async (data: FormData) => {
    try {
      const response = await fetch('/api/assets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      if (!response.ok) throw new Error('Failed to create asset')

      const result = await response.json()
      router.push(`/assets/${result.id}`)
    } catch (error) {
      console.error(error)
      setError('Failed to create asset')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Form fields */}
    </form>
  )
}
```

### Form Field Pattern

```tsx
// Text Input Field
<div className="space-y-2">
  <Label htmlFor="internal_name">
    Property Name <span className="text-destructive">*</span>
  </Label>
  <Input
    id="internal_name"
    {...register("internal_name")}
    placeholder="Enter property name"
  />
  {errors.internal_name && (
    <p className="text-sm text-destructive">{errors.internal_name.message}</p>
  )}
</div>

// Number Input Field
<div className="space-y-2">
  <Label htmlFor="asking_price">Asking Price (EUR)</Label>
  <Input
    id="asking_price"
    type="number"
    step="0.01"
    {...register("asking_price", { valueAsNumber: true })}
    placeholder="0.00"
  />
  {errors.asking_price && (
    <p className="text-sm text-destructive">{errors.asking_price.message}</p>
  )}
</div>

// Select Field
<div className="space-y-2">
  <Label htmlFor="asset_class">Asset Class</Label>
  <Select
    value={watch("asset_class")}
    onValueChange={(value) => setValue("asset_class", value as any)}
  >
    <SelectTrigger>
      <SelectValue placeholder="Select asset class" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="office">Office</SelectItem>
      <SelectItem value="retail">Retail</SelectItem>
      <SelectItem value="industrial">Industrial</SelectItem>
      <SelectItem value="multifamily">Multifamily</SelectItem>
    </SelectContent>
  </Select>
  {errors.asset_class && (
    <p className="text-sm text-destructive">{errors.asset_class.message}</p>
  )}
</div>

// Textarea Field
<div className="space-y-2">
  <Label htmlFor="description">Description</Label>
  <Textarea
    id="description"
    {...register("description")}
    placeholder="Enter property description"
    rows={4}
  />
</div>
```

### Multi-Section Form

```tsx
<form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
  {/* Section 1: Basic Information */}
  <div className="space-y-4">
    <h3 className="text-lg font-semibold">Basic Information</h3>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Fields */}
    </div>
  </div>

  <Separator />

  {/* Section 2: Location */}
  <div className="space-y-4">
    <h3 className="text-lg font-semibold">Location</h3>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Fields */}
    </div>
  </div>

  <Separator />

  {/* Section 3: Financial Details */}
  <div className="space-y-4">
    <h3 className="text-lg font-semibold">Financial Details</h3>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {/* Fields */}
    </div>
  </div>

  {/* Form Actions */}
  <div className="flex gap-4">
    <Button type="button" variant="outline" onClick={() => router.back()}>
      Cancel
    </Button>
    <Button type="submit" disabled={isSubmitting}>
      {isSubmitting ? "Creating..." : "Create Asset"}
    </Button>
  </div>
</form>
```

### File Upload Pattern

```tsx
const [file, setFile] = useState<File | null>(null)
const [dragActive, setDragActive] = useState(false)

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
    setFile(e.dataTransfer.files[0])
  }
}

const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  if (e.target.files && e.target.files[0]) {
    setFile(e.target.files[0])
  }
}

return (
  <div
    onDragEnter={handleDrag}
    onDragLeave={handleDrag}
    onDragOver={handleDrag}
    onDrop={handleDrop}
    className={`
      relative border-2 border-dashed rounded-lg p-12 text-center
      ${dragActive ? 'border-blue-600 bg-blue-50' : 'border-gray-300'}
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
          <p className="text-lg font-medium">Drop your file here</p>
          <p className="text-sm text-gray-500">or click to browse</p>
        </div>
      </div>
    ) : (
      <div className="space-y-4">
        <CheckCircle className="mx-auto h-12 w-12 text-green-600" />
        <p className="text-lg font-medium text-green-700">{file.name}</p>
      </div>
    )}
  </div>
)
```

---

## Navigation Patterns

### Primary Navigation (Back to Dashboard)

```tsx
// Standard pattern used across all pages
<div className="mb-6 flex gap-4">
  <Link href="/dashboard">
    <Button variant="outline">← Back to Dashboard</Button>
  </Link>
</div>
```

### Breadcrumb Navigation

```tsx
// For nested pages
<div className="mb-6 flex gap-4">
  <Link href="/dashboard">
    <Button variant="outline">← Dashboard</Button>
  </Link>
  <Link href="/assets">
    <Button variant="outline">← Back to Assets</Button>
  </Link>
</div>
```

### Tab Navigation

```tsx
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

<Tabs defaultValue="details" className="space-y-6">
  <TabsList>
    <TabsTrigger value="details">Details</TabsTrigger>
    <TabsTrigger value="financials">Financials</TabsTrigger>
    <TabsTrigger value="documents">Documents</TabsTrigger>
  </TabsList>

  <TabsContent value="details">
    <Card>
      {/* Details content */}
    </Card>
  </TabsContent>

  <TabsContent value="financials">
    <Card>
      {/* Financials content */}
    </Card>
  </TabsContent>

  <TabsContent value="documents">
    <Card>
      {/* Documents content */}
    </Card>
  </TabsContent>
</Tabs>
```

### View Mode Toggle

```tsx
const [viewMode, setViewMode] = useState<"list" | "grid">("grid")

<div className="flex gap-2">
  <Button
    variant={viewMode === "grid" ? "default" : "outline"}
    onClick={() => setViewMode("grid")}
  >
    Grid
  </Button>
  <Button
    variant={viewMode === "list" ? "default" : "outline"}
    onClick={() => setViewMode("list")}
  >
    List
  </Button>
</div>

{viewMode === "grid" ? (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
    {/* Grid items */}
  </div>
) : (
  <div className="space-y-4">
    {/* List items */}
  </div>
)}
```

---

## Data Display Patterns

### Data Table Pattern

```tsx
<Card>
  <CardContent className="p-0">
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="bg-gray-50 border-b">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
              Column 1
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
              Column 2
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {items.map((item) => (
            <tr key={item.id} className="hover:bg-gray-50">
              <td className="px-6 py-4">
                <div className="font-medium">{item.name}</div>
                <div className="text-sm text-gray-500">{item.subtitle}</div>
              </td>
              <td className="px-6 py-4">{item.value}</td>
              <td className="px-6 py-4">
                <Button size="sm" variant="outline">View</Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </CardContent>
</Card>
```

### Key-Value Display

```tsx
// Used for displaying asset details, deal information, etc.
<div className="space-y-3">
  <div className="flex justify-between text-sm">
    <span className="text-gray-600">Label:</span>
    <span className="font-medium">Value</span>
  </div>
  <div className="flex justify-between text-sm">
    <span className="text-gray-600">Price:</span>
    <span className="font-semibold">{formatCurrency(price)}</span>
  </div>
</div>

// Alternative: Grid layout
<div className="grid grid-cols-2 gap-4">
  <div>
    <p className="text-sm text-gray-500">Label</p>
    <p className="font-medium">Value</p>
  </div>
  <div>
    <p className="text-sm text-gray-500">Another Label</p>
    <p className="font-medium">Another Value</p>
  </div>
</div>
```

### Statistics Cards

```tsx
<div className="grid gap-4 md:grid-cols-4 mb-8">
  <Card>
    <CardHeader className="pb-3">
      <CardTitle className="text-sm font-medium">Total Assets</CardTitle>
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-bold">123</div>
      <p className="text-xs text-muted-foreground">+12% from last month</p>
    </CardContent>
  </Card>

  <Card>
    <CardHeader className="pb-3">
      <CardTitle className="text-sm font-medium">Active Deals</CardTitle>
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-bold">45</div>
      <p className="text-xs text-muted-foreground">8 closing this month</p>
    </CardContent>
  </Card>
</div>
```

### Empty State

```tsx
<Card>
  <CardContent className="py-12 text-center">
    <p className="text-gray-600 mb-4">No items found</p>
    <Link href="/module/new">
      <Button>Create Your First Item</Button>
    </Link>
  </CardContent>
</Card>

// With icon
<Card>
  <CardContent className="flex flex-col items-center justify-center py-12">
    <FileText className="h-12 w-12 text-gray-400 mb-4" />
    <p className="text-gray-600 mb-4">No documents uploaded yet</p>
    <Button>Upload Document</Button>
  </CardContent>
</Card>
```

### List with Actions

```tsx
<div className="space-y-4">
  {items.map((item) => (
    <Card key={item.id} className="hover:shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <h3 className="font-semibold">{item.name}</h3>
            <p className="text-sm text-gray-600">{item.description}</p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline">Edit</Button>
            <Button size="sm" variant="destructive">Delete</Button>
          </div>
        </div>
      </CardContent>
    </Card>
  ))}
</div>
```

---

## Interactive Patterns

### Confirmation Dialog

```tsx
const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
const [itemToDelete, setItemToDelete] = useState<string | null>(null)

const handleDeleteClick = (id: string) => {
  setItemToDelete(id)
  setDeleteDialogOpen(true)
}

const handleDeleteConfirm = async () => {
  if (!itemToDelete) return

  try {
    await fetch(`/api/items/${itemToDelete}`, { method: 'DELETE' })
    // Refresh data
    setDeleteDialogOpen(false)
    setItemToDelete(null)
  } catch (error) {
    console.error('Delete failed:', error)
  }
}

return (
  <>
    <Button variant="destructive" onClick={() => handleDeleteClick(item.id)}>
      Delete
    </Button>

    <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Confirm Deletion</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete this item? This action cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <div className="flex gap-4 mt-4">
          <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={handleDeleteConfirm}>
            Delete
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  </>
)
```

### Action Menu (Dropdown)

```tsx
import { MoreVertical, Edit, Trash2, Download } from "lucide-react"

<DropdownMenu>
  <DropdownMenuTrigger asChild>
    <Button variant="ghost" size="icon">
      <MoreVertical className="h-4 w-4" />
    </Button>
  </DropdownMenuTrigger>
  <DropdownMenuContent align="end">
    <DropdownMenuItem onClick={handleEdit}>
      <Edit className="mr-2 h-4 w-4" />Edit
    </DropdownMenuItem>
    <DropdownMenuItem onClick={handleDownload}>
      <Download className="mr-2 h-4 w-4" />Download
    </DropdownMenuItem>
    <DropdownMenuItem onClick={handleDelete} className="text-destructive">
      <Trash2 className="mr-2 h-4 w-4" />Delete
    </DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>
```

### Expandable Section

```tsx
const [expanded, setExpanded] = useState(false)

<Card>
  <CardHeader className="cursor-pointer" onClick={() => setExpanded(!expanded)}>
    <div className="flex items-center justify-between">
      <CardTitle>Advanced Options</CardTitle>
      <ChevronDown className={`h-5 w-5 transition-transform ${expanded ? 'rotate-180' : ''}`} />
    </div>
  </CardHeader>
  {expanded && (
    <CardContent>
      {/* Expanded content */}
    </CardContent>
  )}
</Card>
```

### Filter Panel

```tsx
const [filters, setFilters] = useState({
  status: 'all',
  assetClass: 'all',
  priceRange: 'all',
})

<Card className="mb-6">
  <CardHeader>
    <CardTitle className="text-lg">Filters</CardTitle>
  </CardHeader>
  <CardContent>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="space-y-2">
        <Label>Status</Label>
        <Select value={filters.status} onValueChange={(v) => setFilters({...filters, status: v})}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {/* More filters */}
    </div>
  </CardContent>
</Card>
```

---

## State Management in UI

### Client Component State

```tsx
"use client"

import { useState, useEffect } from "react"

export default function ClientPage() {
  // Loading state
  const [loading, setLoading] = useState(true)

  // Data state
  const [items, setItems] = useState<Item[]>([])

  // Error state
  const [error, setError] = useState<string | null>(null)

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    value: 0,
  })

  // UI state
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  // Fetch data on mount
  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch('/api/items')
      if (!response.ok) throw new Error('Failed to load')

      const data = await response.json()
      setItems(data)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    // Component JSX
  )
}
```

### Form State with useForm

```tsx
const { register, handleSubmit, formState: { errors, isSubmitting }, setValue, watch } = useForm<FormData>({
  resolver: zodResolver(formSchema),
  defaultValues: {
    status: 'draft',
  },
})

// Watch field value
const assetClass = watch('asset_class')

// Set field value programmatically
useEffect(() => {
  if (extractedData) {
    setValue('internal_name', extractedData.internal_name)
    setValue('city', extractedData.city)
  }
}, [extractedData, setValue])
```

### Optimistic Updates

```tsx
async function updateStatus(id: string, newStatus: string) {
  // Save current state for rollback
  const previousItems = [...items]

  // Update UI immediately
  setItems(items.map(item =>
    item.id === id ? { ...item, status: newStatus } : item
  ))

  try {
    // Make API call
    const response = await fetch(`/api/items/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    })

    if (!response.ok) throw new Error('Update failed')
  } catch (error) {
    // Rollback on error
    setItems(previousItems)
    alert('Failed to update status')
  }
}
```

---

## Loading & Error States

### Loading State

```tsx
// Full page loading
if (loading) {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
    </div>
  )
}

// Inline loading
{loading ? (
  <div className="py-12 text-center">
    <Loader2 className="h-8 w-8 animate-spin text-gray-400 mx-auto" />
    <p className="mt-4 text-gray-600">Loading...</p>
  </div>
) : (
  // Content
)}

// Button loading state
<Button disabled={isSubmitting}>
  {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
  {isSubmitting ? 'Saving...' : 'Save'}
</Button>
```

### Error State

```tsx
// Error banner
{error && (
  <div className="mb-6 rounded-md bg-destructive/15 p-4 text-sm text-destructive flex items-center gap-2">
    <AlertCircle className="h-4 w-4" />
    {error}
  </div>
)}

// Error card
<Card className="border-destructive">
  <CardContent className="py-12 text-center">
    <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
    <p className="text-destructive mb-4">{error}</p>
    <Button onClick={retry}>Try Again</Button>
  </CardContent>
</Card>

// Field-level error
{errors.fieldName && (
  <p className="text-sm text-destructive flex items-center gap-1">
    <AlertCircle className="h-3 w-3" />
    {errors.fieldName.message}
  </p>
)}
```

### Success State

```tsx
// Success banner
{success && (
  <div className="mb-6 rounded-md bg-green-50 p-4 text-sm text-green-800 flex items-center gap-2">
    <CheckCircle className="h-4 w-4" />
    {success}
  </div>
)}

// Success card
<Card className="border-green-600 bg-green-50">
  <CardContent className="py-8">
    <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-4" />
    <p className="text-center text-green-800 font-medium">
      Operation completed successfully!
    </p>
  </CardContent>
</Card>
```

### Skeleton Loading

```tsx
// Card skeleton
<Card>
  <CardHeader>
    <div className="h-6 w-48 bg-gray-200 rounded animate-pulse" />
  </CardHeader>
  <CardContent>
    <div className="space-y-3">
      <div className="h-4 bg-gray-200 rounded animate-pulse" />
      <div className="h-4 w-3/4 bg-gray-200 rounded animate-pulse" />
    </div>
  </CardContent>
</Card>
```

---

## Responsive Design

### Breakpoint System

Tailwind CSS default breakpoints:
- `sm:` - 640px and up (tablet portrait)
- `md:` - 768px and up (tablet landscape)
- `lg:` - 1024px and up (laptop)
- `xl:` - 1280px and up (desktop)
- `2xl:` - 1536px and up (large desktop)

### Responsive Grid

```tsx
// Mobile: 1 column, Tablet: 2 columns, Desktop: 3 columns
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
  {items.map((item) => (
    <Card key={item.id}>{/* ... */}</Card>
  ))}
</div>

// Stats row: Mobile: 2 columns, Desktop: 4 columns
<div className="grid grid-cols-2 md:grid-cols-4 gap-4">
  {stats.map((stat) => (
    <Card key={stat.label}>{/* ... */}</Card>
  ))}
</div>
```

### Responsive Typography

```tsx
// Page title: Smaller on mobile
<h1 className="text-2xl md:text-3xl lg:text-4xl font-bold">
  Page Title
</h1>

// Responsive text size
<p className="text-sm md:text-base lg:text-lg">
  Description text
</p>
```

### Responsive Spacing

```tsx
// Page padding: Less on mobile
<div className="min-h-screen bg-gray-50 p-4 md:p-8">
  {/* Content */}
</div>

// Container max width
<div className="mx-auto max-w-7xl px-4 md:px-8">
  {/* Content */}
</div>
```

### Responsive Flexbox

```tsx
// Stack on mobile, row on desktop
<div className="flex flex-col md:flex-row gap-4">
  <div className="flex-1">{/* Left content */}</div>
  <div className="flex-1">{/* Right content */}</div>
</div>

// Header: Stack buttons on mobile
<div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
  <div>
    <h1 className="text-3xl font-bold">Title</h1>
  </div>
  <div className="flex gap-2 w-full md:w-auto">
    <Button className="flex-1 md:flex-none">Action 1</Button>
    <Button className="flex-1 md:flex-none">Action 2</Button>
  </div>
</div>
```

### Hide/Show Elements

```tsx
// Hide on mobile, show on desktop
<div className="hidden md:block">
  Desktop-only content
</div>

// Show on mobile, hide on desktop
<div className="block md:hidden">
  Mobile-only content
</div>
```

---

## Accessibility Guidelines

### Keyboard Navigation

```tsx
// Ensure all interactive elements are keyboard accessible
<Button onClick={handleClick}>
  Accessible Button
</Button>

// Custom interactive elements need tabIndex
<div
  tabIndex={0}
  role="button"
  onClick={handleClick}
  onKeyDown={(e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      handleClick()
    }
  }}
>
  Custom Button
</div>
```

### ARIA Labels

```tsx
// Button with icon only
<Button size="icon" aria-label="Delete asset">
  <Trash2 className="h-4 w-4" />
</Button>

// Form inputs (Label provides htmlFor association)
<Label htmlFor="property-name">Property Name</Label>
<Input id="property-name" name="property-name" />

// Dialog
<Dialog>
  <DialogContent aria-labelledby="dialog-title" aria-describedby="dialog-description">
    <DialogTitle id="dialog-title">Confirm Action</DialogTitle>
    <DialogDescription id="dialog-description">
      Are you sure?
    </DialogDescription>
  </DialogContent>
</Dialog>
```

### Focus States

```tsx
// Visible focus indicators (Tailwind provides defaults)
<Button className="focus:ring-2 focus:ring-offset-2 focus:ring-blue-500">
  Focused Button
</Button>

// Custom focus styles
<div className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
  Custom Element
</div>
```

### Color Contrast

```tsx
// Ensure minimum 4.5:1 contrast ratio for text
// Good: Dark text on light background
<div className="bg-white text-gray-900">High contrast text</div>

// Good: Light text on dark background
<div className="bg-gray-900 text-white">High contrast text</div>

// Avoid: Low contrast combinations
// Bad: <div className="bg-gray-200 text-gray-400">Low contrast</div>
```

### Alt Text for Images

```tsx
// Decorative images
<img src="/decoration.png" alt="" />

// Informative images
<img src="/property.jpg" alt="Modern office building in downtown Manhattan" />
```

### Form Validation

```tsx
// Associate errors with fields
<div>
  <Label htmlFor="email">Email</Label>
  <Input
    id="email"
    type="email"
    aria-invalid={!!errors.email}
    aria-describedby={errors.email ? "email-error" : undefined}
  />
  {errors.email && (
    <p id="email-error" className="text-sm text-destructive">
      {errors.email.message}
    </p>
  )}
</div>

// Required fields
<Label htmlFor="name">
  Name <span className="text-destructive" aria-label="required">*</span>
</Label>
```

---

## Styling Conventions

### Naming Conventions

```tsx
// Component files: PascalCase
// AssetCard.tsx, DealPipeline.tsx

// Utility files: camelCase
// formatCurrency.ts, validateEmail.ts

// CSS classes: Use Tailwind utilities (avoid custom classes)
```

### Class Organization

```tsx
// Order: Layout → Spacing → Typography → Colors → Effects
<div className="
  flex items-center justify-between  // Layout
  gap-4 p-6                          // Spacing
  text-lg font-semibold              // Typography
  bg-white text-gray-900             // Colors
  rounded-lg shadow-md               // Effects
  hover:shadow-lg transition-shadow  // Interactive states
">
  Content
</div>
```

### Conditional Classes

```tsx
// Use template literals for dynamic classes
<div className={`
  px-4 py-2 rounded
  ${variant === 'success' ? 'bg-green-100 text-green-700' : ''}
  ${variant === 'error' ? 'bg-red-100 text-red-700' : ''}
  ${isActive ? 'ring-2 ring-blue-500' : ''}
`}>
  Content
</div>

// Or use clsx/cn utility
import { cn } from "@/lib/utils"

<div className={cn(
  "px-4 py-2 rounded",
  variant === 'success' && "bg-green-100 text-green-700",
  variant === 'error' && "bg-red-100 text-red-700",
  isActive && "ring-2 ring-blue-500"
)}>
  Content
</div>
```

### Reusable Patterns

```tsx
// Extract repeated class combinations
const cardHoverClasses = "hover:shadow-lg transition-shadow cursor-pointer"
const inputErrorClasses = "border-destructive focus:ring-destructive"

<Card className={cardHoverClasses}>
  {/* ... */}
</Card>
```

---

## Creating New UI Modules - Step by Step

### Step 1: Plan Your Module UI

**Questions to Answer:**
1. What data will be displayed?
2. What actions can users perform?
3. What are the different views needed (list, detail, create, edit)?
4. What filters/sorting options are needed?
5. What are the key metrics to display?

**Example: Investors Module**
- List view: Grid of investor profiles
- Detail view: Investor details + matched assets
- Create view: Form to create investor profile
- Filters: By country, asset class, ticket size
- Metrics: Total investors, average ticket size, match rate

### Step 2: Create List Page (Grid View)

```tsx
// src/app/(app)/investors/page.tsx
import { createClient } from "@/lib/supabase/server"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default async function InvestorsPage() {
  const supabase = await createClient()

  // Fetch data
  const { data: investors } = await supabase
    .from("investor_profiles")
    .select(`
      *,
      client:clients(name, contact_email)
    `)
    .order("created_at", { ascending: false })

  // Calculate stats
  const { count: totalInvestors } = await supabase
    .from("investor_profiles")
    .select("*", { count: "exact", head: true })

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Investors</h1>
            <p className="mt-2 text-gray-600">
              Manage investor profiles and preferences
            </p>
          </div>
          <div className="flex gap-4">
            <Link href="/dashboard">
              <Button variant="outline">← Back to Dashboard</Button>
            </Link>
            <Link href="/investors/new">
              <Button>Create Investor Profile</Button>
            </Link>
          </div>
        </div>

        {/* Stats */}
        <div className="grid gap-4 md:grid-cols-3 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Total Investors</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalInvestors || 0}</div>
            </CardContent>
          </Card>
          {/* More stats */}
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {investors?.map((investor) => (
            <Link key={investor.id} href={`/investors/${investor.id}`}>
              <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
                <CardHeader>
                  <CardTitle className="line-clamp-1">
                    {investor.client.name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Ticket Size:</span>
                      <span className="font-medium">
                        €{investor.min_ticket_eur?.toLocaleString()} - €{investor.max_ticket_eur?.toLocaleString()}
                      </span>
                    </div>
                    {/* More details */}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        {/* Empty State */}
        {!investors || investors.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-gray-600 mb-4">No investors found</p>
              <Link href="/investors/new">
                <Button>Create Your First Investor Profile</Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
```

### Step 3: Create Detail Page

```tsx
// src/app/(app)/investors/[id]/page.tsx
import { createClient } from "@/lib/supabase/server"
import { notFound } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default async function InvestorDetailPage({
  params,
}: {
  params: { id: string }
}) {
  const supabase = await createClient()

  // Fetch investor
  const { data: investor } = await supabase
    .from("investor_profiles")
    .select(`
      *,
      client:clients(name, contact_email, phone)
    `)
    .eq("id", params.id)
    .single()

  if (!investor) {
    notFound()
  }

  // Fetch matched assets
  const { data: matches } = await supabase
    .from("asset_investor_matches")
    .select(`
      *,
      asset:assets(internal_name, city, country, asking_price)
    `)
    .eq("investor_client_id", investor.client_id)
    .order("match_score", { ascending: false })
    .limit(10)

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-5xl">
        {/* Navigation */}
        <div className="mb-6 flex gap-4">
          <Link href="/dashboard">
            <Button variant="outline">← Dashboard</Button>
          </Link>
          <Link href="/investors">
            <Button variant="outline">← Back to Investors</Button>
          </Link>
        </div>

        {/* Header */}
        <div className="mb-6 flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold">{investor.client.name}</h1>
            <p className="mt-2 text-gray-600">{investor.client.contact_email}</p>
          </div>
          <div className="flex gap-2">
            <Link href={`/investors/${investor.id}/edit`}>
              <Button variant="outline">Edit Profile</Button>
            </Link>
            <Button variant="destructive">Delete</Button>
          </div>
        </div>

        {/* Details */}
        <div className="space-y-6">
          {/* Investment Criteria */}
          <Card>
            <CardHeader>
              <CardTitle>Investment Criteria</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">Ticket Size</p>
                  <p className="font-medium">
                    €{investor.min_ticket_eur?.toLocaleString()} - €{investor.max_ticket_eur?.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Target Yield</p>
                  <p className="font-medium">
                    {investor.min_yield}% - {investor.max_yield}%
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Asset Classes</p>
                  <p className="font-medium">
                    {investor.target_asset_classes?.join(", ")}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Target Countries</p>
                  <p className="font-medium">
                    {investor.target_countries?.join(", ")}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Matched Assets */}
          <Card>
            <CardHeader>
              <CardTitle>Matched Assets ({matches?.length || 0})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {matches?.map((match) => (
                  <Link key={match.id} href={`/assets/${match.asset.id}`}>
                    <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                      <div>
                        <p className="font-medium">{match.asset.internal_name}</p>
                        <p className="text-sm text-gray-600">
                          {match.asset.city}, {match.asset.country}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-green-600">
                          {match.match_score}
                        </div>
                        <div className="text-xs text-gray-500">Match Score</div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
```

### Step 4: Create Form Page (Client Component)

```tsx
// src/app/(app)/investors/new/page.tsx
"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"

const formSchema = z.object({
  client_id: z.string().min(1, "Client is required"),
  min_ticket_eur: z.number().min(0),
  max_ticket_eur: z.number().min(0),
  target_asset_classes: z.array(z.string()).min(1, "Select at least one asset class"),
  target_countries: z.array(z.string()).min(1, "Select at least one country"),
  min_yield: z.number().min(0).max(100),
  max_yield: z.number().min(0).max(100),
})

type FormData = z.infer<typeof formSchema>

export default function NewInvestorPage() {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch,
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
  })

  const onSubmit = async (data: FormData) => {
    try {
      setError(null)

      const response = await fetch('/api/investors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to create investor profile')
      }

      const result = await response.json()
      router.push(`/investors/${result.id}`)
    } catch (err: any) {
      setError(err.message)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-3xl">
        {/* Navigation */}
        <div className="mb-6 flex gap-4">
          <Link href="/investors">
            <Button variant="outline">← Cancel</Button>
          </Link>
        </div>

        {/* Form */}
        <Card>
          <CardHeader>
            <CardTitle>Create Investor Profile</CardTitle>
          </CardHeader>
          <CardContent>
            {error && (
              <div className="mb-6 rounded-md bg-destructive/15 p-4 text-sm text-destructive">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
              {/* Basic Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Basic Information</h3>

                <div className="space-y-2">
                  <Label htmlFor="client_id">
                    Client <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={watch("client_id")}
                    onValueChange={(value) => setValue("client_id", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select client" />
                    </SelectTrigger>
                    <SelectContent>
                      {/* Populate from API */}
                      <SelectItem value="client-1">Client 1</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.client_id && (
                    <p className="text-sm text-destructive">{errors.client_id.message}</p>
                  )}
                </div>
              </div>

              <Separator />

              {/* Investment Criteria */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Investment Criteria</h3>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="min_ticket_eur">Min Ticket (EUR)</Label>
                    <Input
                      id="min_ticket_eur"
                      type="number"
                      step="1000"
                      {...register("min_ticket_eur", { valueAsNumber: true })}
                      placeholder="1000000"
                    />
                    {errors.min_ticket_eur && (
                      <p className="text-sm text-destructive">{errors.min_ticket_eur.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="max_ticket_eur">Max Ticket (EUR)</Label>
                    <Input
                      id="max_ticket_eur"
                      type="number"
                      step="1000"
                      {...register("max_ticket_eur", { valueAsNumber: true })}
                      placeholder="10000000"
                    />
                    {errors.max_ticket_eur && (
                      <p className="text-sm text-destructive">{errors.max_ticket_eur.message}</p>
                    )}
                  </div>
                </div>

                {/* More fields */}
              </div>

              {/* Actions */}
              <div className="flex gap-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.back()}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting} className="flex-1">
                  {isSubmitting ? "Creating..." : "Create Profile"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
```

### Step 5: Add Interactive Features

```tsx
// Filter functionality
const [filters, setFilters] = useState({
  assetClass: 'all',
  country: 'all',
})

const filteredInvestors = investors?.filter(inv => {
  if (filters.assetClass !== 'all' && !inv.target_asset_classes.includes(filters.assetClass)) {
    return false
  }
  if (filters.country !== 'all' && !inv.target_countries.includes(filters.country)) {
    return false
  }
  return true
})

// Search functionality
const [searchQuery, setSearchQuery] = useState('')

const searchedInvestors = filteredInvestors?.filter(inv =>
  inv.client.name.toLowerCase().includes(searchQuery.toLowerCase())
)

// Sort functionality
const [sortBy, setSortBy] = useState<'name' | 'ticket_size'>('name')

const sortedInvestors = [...(searchedInvestors || [])].sort((a, b) => {
  if (sortBy === 'name') {
    return a.client.name.localeCompare(b.client.name)
  } else {
    return (a.max_ticket_eur || 0) - (b.max_ticket_eur || 0)
  }
})
```

### Step 6: Module Checklist

- [ ] List page with grid/table view
- [ ] Detail page with all information
- [ ] Create form with validation
- [ ] Edit form (similar to create)
- [ ] Delete functionality with confirmation
- [ ] Stats/metrics cards
- [ ] Filters and search
- [ ] Sorting options
- [ ] Loading states
- [ ] Error states
- [ ] Empty states
- [ ] Navigation (back buttons)
- [ ] Responsive design
- [ ] Accessibility (labels, ARIA)
- [ ] API routes (GET, POST, PUT, DELETE)
- [ ] Database queries optimized
- [ ] Type safety throughout

---

## UI Component Examples

### Example 1: Status Badge Component

```tsx
// src/components/StatusBadge.tsx
interface StatusBadgeProps {
  status: string
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const colors = {
    active: "bg-green-100 text-green-700",
    draft: "bg-gray-100 text-gray-700",
    under_offer: "bg-yellow-100 text-yellow-700",
    sold: "bg-blue-100 text-blue-700",
    withdrawn: "bg-red-100 text-red-700",
  }

  return (
    <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${colors[status as keyof typeof colors] || colors.draft}`}>
      {status.replace('_', ' ')}
    </span>
  )
}

// Usage
<StatusBadge status={asset.status} />
```

### Example 2: Currency Display Component

```tsx
// src/components/CurrencyDisplay.tsx
import { formatCurrency } from "@/lib/utils"

interface CurrencyDisplayProps {
  amount: number
  currency?: string
  size?: 'sm' | 'md' | 'lg'
}

export function CurrencyDisplay({ amount, currency = 'EUR', size = 'md' }: CurrencyDisplayProps) {
  const sizeClasses = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg',
  }

  return (
    <span className={`font-semibold ${sizeClasses[size]}`}>
      {formatCurrency(amount, currency)}
    </span>
  )
}

// Usage
<CurrencyDisplay amount={asset.asking_price} currency="EUR" size="lg" />
```

### Example 3: Metric Card Component

```tsx
// src/components/MetricCard.tsx
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { LucideIcon } from "lucide-react"

interface MetricCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon?: LucideIcon
  trend?: {
    value: number
    isPositive: boolean
  }
}

export function MetricCard({ title, value, subtitle, icon: Icon, trend }: MetricCardProps) {
  return (
    <Card>
      <CardHeader className="pb-3 flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {Icon && <Icon className="h-4 w-4 text-gray-500" />}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {subtitle && (
          <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
        )}
        {trend && (
          <p className={`text-xs mt-1 ${trend.isPositive ? 'text-green-600' : 'text-red-600'}`}>
            {trend.isPositive ? '↑' : '↓'} {Math.abs(trend.value)}%
          </p>
        )}
      </CardContent>
    </Card>
  )
}

// Usage
<MetricCard
  title="Total Assets"
  value={123}
  subtitle="+12 from last month"
  icon={Building}
  trend={{ value: 12, isPositive: true }}
/>
```

### Example 4: Data Table with Actions

```tsx
// src/components/DataTable.tsx
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { MoreVertical, Edit, Trash2 } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface Column<T> {
  header: string
  accessor: keyof T | ((row: T) => React.ReactNode)
  className?: string
}

interface DataTableProps<T> {
  data: T[]
  columns: Column<T>[]
  onEdit?: (row: T) => void
  onDelete?: (row: T) => void
}

export function DataTable<T extends { id: string }>({
  data,
  columns,
  onEdit,
  onDelete,
}: DataTableProps<T>) {
  return (
    <Card>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                {columns.map((col, idx) => (
                  <th
                    key={idx}
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase"
                  >
                    {col.header}
                  </th>
                ))}
                {(onEdit || onDelete) && (
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Actions
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.map((row) => (
                <tr key={row.id} className="hover:bg-gray-50">
                  {columns.map((col, idx) => (
                    <td key={idx} className={`px-6 py-4 ${col.className || ''}`}>
                      {typeof col.accessor === 'function'
                        ? col.accessor(row)
                        : String(row[col.accessor])}
                    </td>
                  ))}
                  {(onEdit || onDelete) && (
                    <td className="px-6 py-4">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {onEdit && (
                            <DropdownMenuItem onClick={() => onEdit(row)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                          )}
                          {onDelete && (
                            <DropdownMenuItem
                              onClick={() => onDelete(row)}
                              className="text-destructive"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}

// Usage
<DataTable
  data={assets}
  columns={[
    { header: 'Name', accessor: 'internal_name' },
    { header: 'Location', accessor: (row) => `${row.city}, ${row.country}` },
    { header: 'Price', accessor: (row) => formatCurrency(row.asking_price) },
  ]}
  onEdit={handleEdit}
  onDelete={handleDelete}
/>
```

---

## Common Patterns & Best Practices

### 1. Use Server Components by Default

```tsx
// ✅ Good: Server component (default)
export default async function Page() {
  const data = await fetchData()
  return <div>{data.title}</div>
}

// Only use "use client" when needed:
// - User interactions (onClick, onChange)
// - Browser APIs (localStorage, window)
// - React hooks (useState, useEffect)
// - Third-party libraries that use browser APIs
```

### 2. Colocate Related Code

```tsx
// ✅ Good: Keep related components together
src/app/(app)/assets/
  ├── page.tsx                    // List page
  ├── [id]/
  │   └── page.tsx                // Detail page
  ├── new/
  │   └── page.tsx                // Create page
  └── components/
      ├── AssetCard.tsx           // Asset-specific component
      └── AssetFilters.tsx        // Asset-specific component

// ❌ Bad: Scattered components
src/components/AssetCard.tsx
src/app/(app)/assets/page.tsx
```

### 3. Extract Reusable Utilities

```tsx
// src/lib/utils.ts
export function formatCurrency(amount: number, currency = 'EUR') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount)
}

export function formatDate(date: string) {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export function formatPercentage(value: number) {
  return `${value.toFixed(2)}%`
}
```

### 4. Use TypeScript Interfaces

```tsx
// Define clear interfaces for data structures
interface Asset {
  id: string
  internal_name: string
  city: string
  country: string
  asking_price: number
  asset_class: 'office' | 'retail' | 'industrial' | 'multifamily'
  status: 'active' | 'draft' | 'under_offer' | 'sold' | 'withdrawn'
}

// Use in components
interface AssetCardProps {
  asset: Asset
  onClick?: () => void
}

export function AssetCard({ asset, onClick }: AssetCardProps) {
  // Component implementation
}
```

### 5. Handle Loading States Gracefully

```tsx
// ✅ Good: Skeleton loading
if (loading) {
  return (
    <div className="grid grid-cols-3 gap-6">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <Card key={i}>
          <CardHeader>
            <div className="h-6 w-48 bg-gray-200 rounded animate-pulse" />
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="h-4 bg-gray-200 rounded animate-pulse" />
              <div className="h-4 w-3/4 bg-gray-200 rounded animate-pulse" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

// ❌ Bad: Generic loading message
if (loading) return <p>Loading...</p>
```

### 6. Validate Forms with Zod

```tsx
// Define schema once, use for validation and type inference
const assetSchema = z.object({
  internal_name: z.string().min(1, "Name is required"),
  asking_price: z.number().min(0, "Price must be positive"),
  city: z.string().min(1, "City is required"),
})

type AssetFormData = z.infer<typeof assetSchema>

// Use in form
const { register, handleSubmit, formState: { errors } } = useForm<AssetFormData>({
  resolver: zodResolver(assetSchema),
})
```

### 7. Keep Components Small and Focused

```tsx
// ✅ Good: Small, focused components
function AssetCard({ asset }: { asset: Asset }) {
  return (
    <Card>
      <AssetCardHeader asset={asset} />
      <AssetCardContent asset={asset} />
      <AssetCardFooter asset={asset} />
    </Card>
  )
}

// ❌ Bad: Monolithic component
function AssetCard({ asset }: { asset: Asset }) {
  return (
    <Card>
      {/* 200 lines of JSX */}
    </Card>
  )
}
```

### 8. Use Consistent Spacing

```tsx
// ✅ Good: Consistent spacing scale
<div className="space-y-6">           // Section spacing
  <div className="space-y-4">         // Subsection spacing
    <div className="space-y-2">       // Field spacing
      <Label>Name</Label>
      <Input />
    </div>
  </div>
</div>

// Use gap for flex/grid
<div className="flex gap-4">          // Horizontal gap
<div className="grid grid-cols-3 gap-6">  // Grid gap
```

### 9. Implement Proper Error Boundaries

```tsx
// src/app/error.tsx (Error boundary for app)
'use client'

export default function Error({
  error,
  reset,
}: {
  error: Error
  reset: () => void
}) {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <Card className="max-w-md">
        <CardHeader>
          <CardTitle>Something went wrong</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-600 mb-4">{error.message}</p>
          <Button onClick={reset}>Try again</Button>
        </CardContent>
      </Card>
    </div>
  )
}
```

### 10. Use Optimistic UI Updates

```tsx
async function updateStatus(id: string, newStatus: string) {
  // Save current state
  const previousItems = [...items]

  // Update UI immediately
  setItems(items.map(item =>
    item.id === id ? { ...item, status: newStatus } : item
  ))

  try {
    // Make API call
    await fetch(`/api/items/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: newStatus }),
    })
  } catch (error) {
    // Rollback on error
    setItems(previousItems)
    toast.error('Failed to update status')
  }
}
```

---

## Summary

This UI Architecture guide provides:

1. **Design System** - Colors, typography, spacing
2. **Component Library** - shadcn/ui usage patterns
3. **Page Layouts** - List, detail, form patterns
4. **Form Handling** - React Hook Form + Zod validation
5. **Navigation** - Breadcrumbs, tabs, view toggles
6. **Data Display** - Tables, cards, stats, empty states
7. **Interactive Patterns** - Dialogs, dropdowns, filters
8. **State Management** - Client state, form state, optimistic updates
9. **Loading/Error States** - Skeletons, error boundaries
10. **Responsive Design** - Breakpoints, mobile-first approach
11. **Accessibility** - ARIA labels, keyboard navigation
12. **Step-by-Step Guide** - Building new UI modules
13. **Reusable Components** - Practical examples
14. **Best Practices** - Common patterns and anti-patterns

Use this guide alongside `PLATFORM_ARCHITECTURE.md` to build consistent, accessible, and maintainable UI modules for the CRE Platform.

---

**Questions? Refer to:**
- shadcn/ui documentation: https://ui.shadcn.com
- Tailwind CSS docs: https://tailwindcss.com/docs
- Next.js App Router docs: https://nextjs.org/docs
- React Hook Form: https://react-hook-form.com
- Zod validation: https://zod.dev
