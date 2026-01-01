# CRE Platform - Complete Architecture Documentation

## Table of Contents
1. [Overview](#overview)
2. [Technology Stack](#technology-stack)
3. [Database Architecture](#database-architecture)
4. [Backend Architecture](#backend-architecture)
5. [Frontend Architecture](#frontend-architecture)
6. [Module Architecture](#module-architecture)
7. [Integration Patterns](#integration-patterns)
8. [Security & Compliance](#security--compliance)
9. [Deployment & Infrastructure](#deployment--infrastructure)
10. [Creating New Modules - Guidelines](#creating-new-modules---guidelines)

---

## Overview

The CRE Platform is a comprehensive **Commercial Real Estate Transaction Platform** built using modern web technologies with a focus on security, scalability, and modularity.

### Core Purpose
- **Asset Management**: Create, manage, and track commercial real estate assets
- **Client Onboarding**: KYC/AML compliance with role-based access control
- **Deal Pipeline**: Track transactions from initial interest to closing
- **AI-Powered Tools**: Document extraction, investor matching, outreach automation
- **Multi-Channel Outreach**: LinkedIn, Email, Telegram, WhatsApp integration

### System Characteristics
- **Multi-tenant**: Supports multiple clients (funds, family offices, developers)
- **Role-Based Access**: Granular permissions (Decision Maker, Negotiator, Analyst, etc.)
- **Compliance-First**: Full audit trails, disclosure levels, KYC/AML workflows
- **Real-time**: Live updates via Supabase Realtime
- **AI-Enhanced**: OpenAI integration for document processing and message generation

---

## Technology Stack

### Frontend
```json
{
  "framework": "Next.js 14.2.35",
  "language": "TypeScript 5.3",
  "ui_library": "React 18.3",
  "styling": "Tailwind CSS 3.4",
  "components": "Radix UI (shadcn/ui)",
  "state_management": "React Hooks + Server Components",
  "icons": "Lucide React 0.344"
}
```

### Backend
```json
{
  "runtime": "Next.js App Router (API Routes)",
  "database": "Supabase (PostgreSQL 15+)",
  "auth": "Supabase Auth (JWT)",
  "storage": "Supabase Storage",
  "orm": "Supabase Client SDK"
}
```

### AI & Integrations
```json
{
  "ai_engine": "OpenAI GPT-4 (via OpenAI SDK 4.104)",
  "document_processing": "pdf-parse 1.1.4, mammoth 1.11",
  "outreach_automation": {
    "linkedin": "GetSales API",
    "multi_channel": "Unipile API (Email/Telegram/WhatsApp)"
  },
  "pdf_viewer": "react-pdf 10.2 (pdfjs-dist 5.4.449)"
}
```

### DevOps
```json
{
  "hosting": "Vercel (recommended for Next.js)",
  "database": "Supabase Cloud / Self-hosted",
  "version_control": "Git",
  "migrations": "Supabase CLI (supabase/migrations/*.sql)"
}
```

---

## Database Architecture

### Schema Organization

The database is organized into **logical modules** with clear separation of concerns:

#### 1. **Core Authentication & User Management**
```
auth.users (Supabase managed)
└── user_profiles (custom profile data)
```

#### 2. **Multi-Tenancy & RBAC**
```
clients (legal entities)
├── client_members (user-client relationships with roles)
├── permissions (role-based permission matrix)
├── access_requests (closed onboarding workflow)
├── invite_links (invite code generation)
└── whitelisted_domains (auto-approve domains)
```

**Key Pattern**: All tenant data references `client_id` via Row-Level Security (RLS)

#### 3. **Asset Management Module**
```
assets (core asset table)
├── asset_documents (uploaded files with disclosure levels)
├── asset_teasers (L0/L1/L2 marketing materials)
├── asset_field_requirements (validation by asset class)
├── ai_extraction_jobs (async document processing)
├── teaser_change_log (audit trail)
├── document_access_links (expiring file access tokens)
└── document_views (compliance tracking)
```

**Disclosure Levels**:
- **L0**: Teaser (public to authenticated users)
- **L1**: NDA-level details
- **L2**: Full disclosure / VDR access

#### 4. **Investor Matching Module**
```
investor_profiles (investment criteria)
└── asset_investor_matches (calculated match scores)
```

**Matching Algorithm**:
- Ticket size (25 pts)
- Geography (25 pts)
- Asset class (25 pts)
- Yield target (25 pts)

#### 5. **Deal Pipeline Module**
```
deals (transaction tracking)
├── deal_stages (initial_interest → nda_signed → closing)
├── deal_documents (LOI, contracts, etc.)
└── deal_timeline_events (audit log)
```

#### 6. **Compliance & KYC Module**
```
kyc_documents (identity verification)
├── aml_checks (risk screening)
├── compliance_flags (monitoring)
└── audit_logs (full trail of all actions)
```

#### 7. **ReachOut / Outreach Module** (Module 14)
```
leads (outreach contacts)
├── outreach_messages (LinkedIn/Email/WhatsApp messages)
├── outreach_campaigns (bulk campaigns)
├── campaign_leads (junction table)
├── lead_asset_history (asset rotation tracking)
└── outreach_configs (playbook storage)
```

**Multi-Channel Support**:
- **LinkedIn**: GetSales API integration
- **Email**: Unipile API
- **Telegram**: Unipile API
- **WhatsApp**: Unipile API

**Automation Modes**:
- **Fully Automatic**: AI generates and sends messages automatically
- **Semi-Automatic**: AI generates drafts for human approval

---

### Database Patterns & Conventions

#### Primary Keys
```sql
id UUID PRIMARY KEY DEFAULT gen_random_uuid()
```
All tables use UUIDs for distributed compatibility and security.

#### Timestamps
```sql
created_at TIMESTAMPTZ DEFAULT NOW()
updated_at TIMESTAMPTZ DEFAULT NOW()
```
Standard timestamp fields with automatic update triggers.

#### Foreign Keys
```sql
user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE
client_id UUID REFERENCES clients(id) ON DELETE CASCADE
```
Cascading deletes for dependent data.

#### Audit Trail Pattern
```sql
created_by UUID REFERENCES auth.users(id)
updated_by UUID REFERENCES auth.users(id)
```

#### JSONB for Flexible Data
```sql
investment_criteria JSONB DEFAULT '{}'::jsonb
target_asset_classes TEXT[] DEFAULT '{}'
```
Used for:
- Investor preferences
- Asset highlights
- Custom fields
- Validation flags

#### Indexes
```sql
CREATE INDEX idx_assets_status ON assets(status);
CREATE INDEX idx_assets_seller ON assets(seller_client_id);
CREATE INDEX idx_assets_location ON assets USING GIST(location);
```
Strategic indexes on:
- Foreign keys
- Status/enum fields
- Query predicates
- Geographic data (PostGIS)

#### Row-Level Security (RLS)
```sql
ALTER TABLE assets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see assets based on disclosure level"
  ON assets FOR SELECT
  USING (
    check_permission(auth.uid(), 'assets', 'view_all')
    OR seller_client_id IN (
      SELECT client_id FROM client_members WHERE user_id = auth.uid()
    )
    OR (status = 'active' AND auth.uid() IS NOT NULL)
  );
```

**RLS is enabled on ALL tables** with policies for:
- Own data visibility
- Role-based access
- Admin override

---

## Backend Architecture

### Next.js App Router Structure

```
src/app/
├── (app)/                  # Main authenticated app routes
│   ├── dashboard/
│   ├── assets/
│   ├── deals/
│   ├── investors/
│   └── layout.tsx          # App shell with navigation
├── (admin)/                # Admin-only routes
│   ├── access-requests/
│   ├── outreach/
│   └── layout.tsx
├── api/                    # API Routes (Next.js Route Handlers)
│   ├── assets/
│   │   ├── route.ts        # GET /api/assets, POST /api/assets
│   │   ├── [id]/route.ts   # GET /api/assets/:id
│   │   ├── extract/route.ts
│   │   └── playbooks/route.ts
│   ├── outreach/
│   │   ├── leads/route.ts
│   │   ├── messages/
│   │   │   ├── send/route.ts
│   │   │   ├── generate-reply/route.ts
│   │   │   └── stats/route.ts
│   │   ├── campaigns/route.ts
│   │   ├── sync-all/route.ts
│   │   └── webhooks/getsales/route.ts
│   ├── admin/
│   │   └── access-requests/[id]/approve/route.ts
│   └── auth/
│       └── logout/route.ts
├── (auth)/                 # Unauthenticated routes
│   ├── login/
│   ├── signup/
│   └── layout.tsx
└── layout.tsx              # Root layout
```

### API Route Pattern

#### Standard CRUD Route Handler
```typescript
// src/app/api/assets/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const supabase = await createClient();

  // Check authentication
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Parse query params
  const { searchParams } = new URL(request.url);
  const limit = parseInt(searchParams.get('limit') || '50');

  // Query with RLS enforcement
  const { data, error } = await supabase
    .from('assets')
    .select('*')
    .limit(limit)
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ assets: data });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();

  // Auth check
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Parse body
  const body = await request.json();

  // Insert with RLS enforcement
  const { data, error } = await supabase
    .from('assets')
    .insert({
      ...body,
      created_by: user.id,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ asset: data }, { status: 201 });
}
```

#### Dynamic Route Pattern
```typescript
// src/app/api/assets/[id]/route.ts
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const assetId = params.id;
  // ... fetch single asset
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  // ... update asset
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  // ... delete asset
}
```

### Library Organization

```
src/lib/
├── supabase/
│   ├── server.ts           # Server-side Supabase client
│   ├── client.ts           # Client-side Supabase client
│   ├── middleware.ts       # Auth middleware
│   └── audit.ts            # Audit log utilities
├── integrations/
│   ├── getsales.ts         # GetSales API client
│   ├── unipile.ts          # Unipile API client (Email/Telegram/WhatsApp)
│   └── email.ts            # Email service wrapper
├── ai/
│   └── openai.ts           # OpenAI client wrapper
├── matching/
│   └── algorithm.ts        # Investor-asset matching logic
├── permissions.ts          # RBAC utilities
└── utils.ts                # Shared utilities (formatCurrency, etc.)
```

### Supabase Client Pattern

#### Server Components / API Routes
```typescript
// src/lib/supabase/server.ts
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
      },
    }
  );
}
```

#### Client Components
```typescript
// src/lib/supabase/client.ts
import { createBrowserClient } from '@supabase/ssr';

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
```

### Authentication Flow

1. **Login**: Supabase Auth with email/password or OAuth
2. **Session**: JWT stored in HTTP-only cookies (handled by `@supabase/ssr`)
3. **Middleware**: Auth check on protected routes
4. **RLS**: Database enforces access control automatically

### Error Handling Pattern

```typescript
try {
  const { data, error } = await supabase.from('table').select();

  if (error) {
    console.error('[Context] Error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ data });
} catch (error) {
  console.error('[Context] Unexpected error:', error);
  return NextResponse.json(
    { error: 'Internal server error' },
    { status: 500 }
  );
}
```

---

## Frontend Architecture

### Component Structure

```
src/
├── app/                    # Next.js App Router pages
├── components/
│   ├── ui/                 # shadcn/ui primitives
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── dialog.tsx
│   │   ├── dropdown-menu.tsx
│   │   ├── input.tsx
│   │   ├── select.tsx
│   │   ├── tabs.tsx
│   │   └── toast.tsx
│   ├── assets/
│   │   ├── asset-card.tsx
│   │   └── asset-form.tsx
│   ├── deals/
│   │   └── deal-kanban.tsx
│   └── layout/
│       ├── header.tsx
│       ├── sidebar.tsx
│       └── footer.tsx
└── lib/
    └── utils.ts
```

### Page Architecture Pattern

#### Server Component (Default)
```typescript
// src/app/(app)/assets/page.tsx
import { createClient } from "@/lib/supabase/server"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default async function AssetsPage() {
  const supabase = await createClient()

  // Fetch data server-side with RLS
  const { data: assets } = await supabase
    .from("assets")
    .select("*")
    .eq("status", "active")
    .order("created_at", { ascending: false })

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Assets</h1>
        <Link href="/dashboard">
          <Button variant="outline">← Back to Dashboard</Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {assets?.map((asset) => (
          <AssetCard key={asset.id} asset={asset} />
        ))}
      </div>
    </div>
  )
}
```

#### Client Component (Interactive)
```typescript
// src/app/(app)/deals/page.tsx
"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"

export default function DealsPage() {
  const [deals, setDeals] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadDeals()
  }, [])

  async function loadDeals() {
    const supabase = createClient()
    const { data } = await supabase.from("deals").select("*")
    setDeals(data || [])
    setLoading(false)
  }

  if (loading) return <div>Loading...</div>

  return (
    <div className="container mx-auto p-6">
      {/* Interactive UI */}
    </div>
  )
}
```

### UI Component Patterns (shadcn/ui)

#### Button
```typescript
import { Button } from "@/components/ui/button"

<Button variant="default">Primary</Button>
<Button variant="outline">Secondary</Button>
<Button variant="ghost">Ghost</Button>
<Button variant="destructive">Delete</Button>
```

#### Form with React Hook Form
```typescript
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"

const formSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
})

export function MyForm() {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
  })

  async function onSubmit(values: z.infer<typeof formSchema>) {
    const response = await fetch('/api/endpoint', {
      method: 'POST',
      body: JSON.stringify(values),
    })
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      {/* Form fields */}
    </form>
  )
}
```

#### Card Layout
```typescript
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"

<Card>
  <CardHeader>
    <CardTitle>Title</CardTitle>
    <CardDescription>Description</CardDescription>
  </CardHeader>
  <CardContent>
    {/* Content */}
  </CardContent>
</Card>
```

### Styling System

#### Tailwind CSS Conventions
```typescript
// Layout
className="container mx-auto p-6"
className="grid grid-cols-1 md:grid-cols-3 gap-4"
className="flex justify-between items-center"

// Spacing
className="mb-6"  // margin-bottom: 1.5rem
className="space-y-4"  // vertical spacing between children

// Typography
className="text-3xl font-bold"
className="text-sm text-gray-600"

// Colors
className="bg-blue-50 text-blue-900"
className="border border-gray-200"
```

#### Theme Configuration
```javascript
// tailwind.config.js
module.exports = {
  theme: {
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        // ... more theme colors
      },
    },
  },
}
```

### Navigation Pattern

#### Layout with Sidebar
```typescript
// src/app/(app)/layout.tsx
export default function AppLayout({ children }) {
  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  )
}
```

#### Link Navigation
```typescript
import Link from "next/link"
import { Button } from "@/components/ui/button"

<Link href="/dashboard">
  <Button variant="outline">← Back to Dashboard</Button>
</Link>
```

---

## Module Architecture

### Existing Modules

#### 1. Core Platform
- User authentication
- Multi-tenant client management
- RBAC & permissions
- Access request workflow

#### 2. Asset Management (Modules 4-7)
- Asset CRUD operations
- Document upload & management
- AI-powered document extraction
- Disclosure level controls
- Asset teaser generation (L0/L1/L2)

#### 3. Investor Management (Module 8)
- Investor profile creation
- Investment criteria definition
- Asset matching algorithm
- Recommendation engine

#### 4. Deal Pipeline (Module 9)
- Deal tracking (stages: initial_interest → closing)
- LOI management
- Document exchange
- Timeline tracking

#### 5. Compliance & KYC (Module 10-11)
- KYC document submission
- AML risk screening
- Compliance flags & monitoring
- Audit logging

#### 6. Data Room (Module 12)
- Virtual data room
- Granular document permissions
- Access tracking & analytics
- Expiring document links

#### 7. ReachOut / AI Outreach (Module 14)
- Lead management
- Multi-channel outreach (LinkedIn, Email, Telegram, WhatsApp)
- AI message generation
- Campaign management
- Automation workflows (fully-automatic & semi-automatic modes)
- Integration with GetSales (LinkedIn) and Unipile (Email/Telegram/WhatsApp)

---

## Integration Patterns

### GetSales API (LinkedIn Outreach)

```typescript
// src/lib/integrations/getsales.ts
export class GetSalesClient {
  private apiKey: string;
  private baseUrl: string;
  private leadsBaseUrl: string;
  private flowsBaseUrl: string;

  async sendMessage(payload: {
    sender_profile_uuid: string;
    lead_uuid: string;
    text: string;
  }, automationMode: 'manual' | 'auto' = 'manual') {
    return this.request('POST', `${this.flowsBaseUrl}/linkedin-messages`, {
      ...payload,
      automation: automationMode
    });
  }

  async getLeads(params?: { limit?: number; offset?: number }) {
    const url = `${this.leadsBaseUrl}/leads`;
    return this.request('GET', url);
  }
}
```

### Unipile API (Multi-Channel)

```typescript
// src/lib/integrations/unipile.ts
import { UnipileClient } from 'unipile-node-sdk';

export class UnipileClientWrapper {
  private client: UnipileClient;

  async sendEmail(payload: {
    account_id: string;
    to: string[];
    subject: string;
    body: string;
  }) {
    return this.client.messaging.sendMessage({
      account_id: payload.account_id,
      attendees: payload.to.map(email => ({
        identifier: email,
        type: 'email' as const,
      })),
      text: payload.body,
    });
  }

  async sendTelegramMessage(payload: {
    account_id: string;
    recipient: string;
    text: string;
  }) {
    return this.client.messaging.sendMessage({
      account_id: payload.account_id,
      attendees: [{ identifier: payload.recipient, type: 'username' }],
      text: payload.text,
    });
  }

  async sendWhatsAppMessage(payload: {
    account_id: string;
    recipient: string;  // International phone format
    text: string;
  }) {
    return this.client.messaging.sendMessage({
      account_id: payload.account_id,
      attendees: [{ identifier: payload.recipient, type: 'phone' }],
      text: payload.text,
    });
  }
}
```

### OpenAI Integration (AI Features)

```typescript
// src/lib/ai/openai.ts
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function generateReply(context: {
  leadName: string;
  conversationHistory: string;
  playbook: string;
}) {
  const response = await openai.chat.completions.create({
    model: 'gpt-4',
    messages: [
      { role: 'system', content: context.playbook },
      { role: 'user', content: context.conversationHistory },
    ],
  });

  return response.choices[0].message.content;
}
```

### Environment Variables

```bash
# .env.local

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=xxx
SUPABASE_SERVICE_ROLE_KEY=xxx

# OpenAI
OPENAI_API_KEY=sk-xxx

# GetSales
GETSALES_API_KEY=xxx
GETSALES_API_URL=https://amazing.getsales.io
GETSALES_SENDER_PROFILE_UUID=xxx
GETSALES_WEBHOOK_SECRET=xxx

# Unipile
UNIPILE_DSN=xxx
UNIPILE_ACCESS_TOKEN=xxx
UNIPILE_ACCOUNT_ID=xxx

# Application
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## Security & Compliance

### Row-Level Security (RLS)

All tables enforce RLS policies:

```sql
-- Assets example
CREATE POLICY "Users see assets based on disclosure level"
  ON assets FOR SELECT
  USING (
    -- Admin sees all
    check_permission(auth.uid(), 'assets', 'view_all')
    OR
    -- Seller sees own
    seller_client_id IN (
      SELECT client_id FROM client_members WHERE user_id = auth.uid()
    )
    OR
    -- Active assets visible to authenticated users
    (status = 'active' AND auth.uid() IS NOT NULL)
  );
```

### Authentication

- **JWT-based**: Supabase Auth with HTTP-only cookies
- **Session Management**: `@supabase/ssr` for Next.js integration
- **Token Refresh**: Automatic via Supabase client

### Authorization

- **Role-Based**: Enforced via `permissions` table
- **Resource-Level**: `check_permission(user_id, resource, action, client_id)`
- **Audit Trail**: All mutations logged with `created_by` / `updated_by`

### Data Protection

- **Encryption at Rest**: Supabase default (AES-256)
- **Encryption in Transit**: HTTPS only
- **PII Handling**: Separate tables for sensitive data
- **Document Access**: Expiring signed URLs with view tracking

### Compliance Features

- **Audit Logs**: Full trail of all actions
- **Document Tracking**: Who viewed what, when
- **Disclosure Controls**: L0/L1/L2 tiered access
- **KYC/AML**: Workflow with approval gates
- **Opt-Out Handling**: Immediate cessation of outreach

---

## Deployment & Infrastructure

### Next.js Deployment (Vercel Recommended)

```bash
# Build
npm run build

# Start production server
npm start

# Environment variables
# Set in Vercel dashboard or .env.local
```

### Supabase Setup

```bash
# Install Supabase CLI
npm install -g supabase

# Initialize project
supabase init

# Link to remote project
supabase link --project-ref xxx

# Run migrations
supabase db push

# Generate TypeScript types
supabase gen types typescript --local > src/types/database.types.ts
```

### Database Migrations

```sql
-- supabase/migrations/00013_new_module.sql
CREATE TABLE new_module_table (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ...
);

-- Apply migration
```bash
supabase db push
```

---

## Creating New Modules - Guidelines

### Step-by-Step Module Creation

#### 1. Database Schema (SQL Migration)

```sql
-- supabase/migrations/00015_module_name.sql

-- Create core table
CREATE TABLE module_table (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES clients(id),  -- For multi-tenancy
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_module_table_client ON module_table(client_id);

-- Enable RLS
ALTER TABLE module_table ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view own client data"
  ON module_table FOR SELECT
  USING (
    client_id IN (
      SELECT client_id FROM client_members WHERE user_id = auth.uid()
    )
    OR check_permission(auth.uid(), 'module', 'view_all')
  );

CREATE POLICY "Users can insert own client data"
  ON module_table FOR INSERT
  WITH CHECK (
    client_id IN (
      SELECT client_id FROM client_members WHERE user_id = auth.uid()
    )
  );

-- Create update trigger
CREATE TRIGGER update_module_table_updated_at
  BEFORE UPDATE ON module_table
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Add comments for documentation
COMMENT ON TABLE module_table IS 'Description of module purpose';
```

#### 2. Backend API Routes

```typescript
// src/app/api/module/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const supabase = await createClient();

  // Check authentication
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Query with RLS
  const { data, error } = await supabase
    .from('module_table')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[Module] Error fetching data:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();

  const { data, error } = await supabase
    .from('module_table')
    .insert({
      ...body,
      created_by: user.id,
    })
    .select()
    .single();

  if (error) {
    console.error('[Module] Error creating record:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data }, { status: 201 });
}
```

```typescript
// src/app/api/module/[id]/route.ts
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  // Fetch single record
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  // Update record
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  // Delete record
}
```

#### 3. Frontend Pages

```typescript
// src/app/(app)/module/page.tsx
import { createClient } from "@/lib/supabase/server"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default async function ModulePage() {
  const supabase = await createClient()

  const { data: records } = await supabase
    .from('module_table')
    .select('*')
    .order('created_at', { ascending: false })

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Module Name</h1>
          <p className="text-gray-600">Module description</p>
        </div>
        <div className="flex gap-2">
          <Link href="/dashboard">
            <Button variant="outline">← Back to Dashboard</Button>
          </Link>
          <Link href="/module/new">
            <Button>Create New</Button>
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Total</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{records?.length || 0}</div>
          </CardContent>
        </Card>
      </div>

      {/* Data Grid */}
      <Card>
        <CardHeader>
          <CardTitle>Records</CardTitle>
        </CardHeader>
        <CardContent>
          {records && records.length > 0 ? (
            <div className="space-y-4">
              {records.map((record) => (
                <div key={record.id} className="border p-4 rounded">
                  {/* Record display */}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500">
              No records found
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
```

#### 4. Interactive Components (Client-side)

```typescript
// src/app/(app)/module/new/page.tsx
"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function CreateModulePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    field1: '',
    field2: '',
  })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    try {
      const response = await fetch('/api/module', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to create')
      }

      router.push('/module')
    } catch (error) {
      alert(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container mx-auto p-6 max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle>Create New Record</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Field 1</label>
              <Input
                type="text"
                required
                value={formData.field1}
                onChange={(e) => setFormData({ ...formData, field1: e.target.value })}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => router.back()}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? 'Creating...' : 'Create'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
```

#### 5. Integration Library (if needed)

```typescript
// src/lib/integrations/external-service.ts

export interface ExternalServiceConfig {
  apiKey: string;
  baseUrl?: string;
}

export class ExternalServiceClient {
  private apiKey: string;
  private baseUrl: string;

  constructor(config: ExternalServiceConfig) {
    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl || 'https://api.example.com';
  }

  private async request<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    endpoint: string,
    data?: any
  ): Promise<T> {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method,
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: data ? JSON.stringify(data) : undefined,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => null);
      throw new Error(error?.message || `API error: ${response.statusText}`);
    }

    return response.json();
  }

  async doSomething(params: any): Promise<any> {
    return this.request('POST', '/endpoint', params);
  }
}

// Singleton factory
let client: ExternalServiceClient | null = null;

export function getExternalServiceClient(): ExternalServiceClient {
  if (!client) {
    const apiKey = process.env.EXTERNAL_SERVICE_API_KEY;
    if (!apiKey) {
      throw new Error('EXTERNAL_SERVICE_API_KEY is not set');
    }
    client = new ExternalServiceClient({ apiKey });
  }
  return client;
}
```

### Module Checklist

- [ ] SQL migration with tables, indexes, RLS policies
- [ ] API routes (GET, POST, PUT, DELETE)
- [ ] Frontend pages (list, create, edit, detail)
- [ ] UI components (cards, forms, tables)
- [ ] Integration libraries (if external APIs)
- [ ] Environment variables documented
- [ ] Navigation links added to dashboard
- [ ] Permissions defined in `permissions` table
- [ ] Audit logging implemented
- [ ] Error handling & validation
- [ ] Testing completed

---

## Summary

This CRE Platform architecture provides:

1. **Modular Design**: Each feature is a self-contained module
2. **Secure by Default**: RLS, JWT auth, audit trails
3. **Scalable**: Supabase handles horizontal scaling
4. **Type-Safe**: TypeScript throughout
5. **Modern Stack**: Next.js 14, React 18, Tailwind CSS
6. **AI-Enhanced**: OpenAI, document extraction, message generation
7. **Multi-Channel**: LinkedIn, Email, Telegram, WhatsApp
8. **Compliance-Ready**: KYC/AML, disclosure controls, tracking

### Key Patterns to Follow

- **Database**: UUID primary keys, RLS on all tables, JSONB for flexibility
- **Backend**: Next.js API routes, Supabase client, error handling
- **Frontend**: Server components by default, client components when needed
- **Security**: Always check auth, rely on RLS, log actions
- **UI**: shadcn/ui components, Tailwind CSS, consistent navigation

### For New Modules

1. Start with database schema (migration)
2. Create API routes with proper auth checks
3. Build frontend pages (server + client as needed)
4. Add navigation links
5. Test with real data
6. Document in this file

---

**Platform Version**: 1.0
**Last Updated**: 2025-01-01
**Maintainer**: CRE Platform Team
