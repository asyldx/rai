# Supabase Setup Guide

## Step-by-Step Supabase Configuration

### 1. Create Supabase Project

1. Go to [https://supabase.com](https://supabase.com)
2. Click **"New Project"**
3. Fill in the details:
   - **Name**: `cre-platform` (or your choice)
   - **Database Password**: Choose a strong password (save it!)
   - **Region**: Choose closest to your users
   - **Pricing Plan**: Free (for development)
4. Click **"Create new project"**
5. Wait ~2 minutes for provisioning

### 2. Get Your API Credentials

1. Go to **Project Settings** (gear icon in sidebar)
2. Click on **API** in the left menu
3. Copy these values:
   - **Project URL** (e.g., `https://xxxxx.supabase.co`)
   - **anon public** key
   - **service_role** key (⚠️ Keep this secret!)

### 3. Configure Environment Variables

In your project directory:

```bash
cd /Users/andreykhmelevskiy/rai_claude/cre-platform
cp .env.local.example .env.local
```

Edit `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...your-anon-key
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...your-service-role-key
```

### 4. Enable PostGIS Extension

1. In Supabase Dashboard, go to **SQL Editor**
2. Click **"+ New Query"**
3. Paste and run:

```sql
CREATE EXTENSION IF NOT EXISTS postgis;
```

4. Click **"Run"** or press `Cmd+Enter`

### 5. Run Database Migrations

**Important**: Run migrations in order!

#### Migration 1: Users & Security

1. In **SQL Editor**, click **"+ New Query"**
2. Copy contents from `supabase/migrations/00001_users_security.sql`
3. Paste and click **"Run"**
4. Verify: Should see "Success. No rows returned"

#### Migration 2: Onboarding & RBAC

1. Click **"+ New Query"**
2. Copy contents from `supabase/migrations/00002_onboarding_rbac.sql`
3. Paste and click **"Run"**
4. Verify: Check the **Database** tab → **Tables** - you should see `clients`, `client_members`, etc.

#### Migration 3: Assets & Documents

1. Click **"+ New Query"**
2. Copy contents from `supabase/migrations/00003_assets_documents.sql`
3. Paste and click **"Run"**
4. Verify: Should see `assets`, `asset_documents` tables

#### Migration 4: Disclosure & Investors

1. Click **"+ New Query"**
2. Copy contents from `supabase/migrations/00004_disclosure_investors.sql`
3. Paste and click **"Run"**
4. Verify: Should see `investor_profiles`, `asset_investor_matches` tables

#### Migration 5: Compliance & Deals

1. Click **"+ New Query"**
2. Copy contents from `supabase/migrations/00005_compliance_deals.sql`
3. Paste and click **"Run"**
4. Verify: Should see `deals`, `kyc_applications`, `data_rooms` tables

### 6. Set Up Storage Buckets

1. Go to **Storage** in the sidebar
2. Click **"Create a new bucket"**
3. Create these buckets:

#### Bucket 1: asset-documents
- **Name**: `asset-documents`
- **Public**: ❌ No (private)
- Click **"Create bucket"**

#### Bucket 2: kyc-documents
- **Name**: `kyc-documents`
- **Public**: ❌ No (private)
- Click **"Create bucket"**

#### Bucket 3: data-room-documents
- **Name**: `data-room-documents`
- **Public**: ❌ No (private)
- Click **"Create bucket"**

#### Bucket 4: user-avatars
- **Name**: `user-avatars`
- **Public**: ✅ Yes (public)
- Click **"Create bucket"**

### 7. Configure Storage Policies

For each **private bucket** (asset-documents, kyc-documents, data-room-documents):

1. Click on the bucket name
2. Click **"Policies"** tab
3. Click **"New Policy"**
4. Use this template:

**Upload Policy:**
```sql
CREATE POLICY "Authenticated users can upload"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'asset-documents');
```

**Download Policy:**
```sql
CREATE POLICY "Users can download own documents"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'asset-documents');
```

**Note**: Adjust bucket name for each bucket.

For **user-avatars** (public bucket):
- No policies needed (publicly accessible)

### 8. Enable Email Authentication

1. Go to **Authentication** → **Providers**
2. Enable **Email**
3. Configure email templates:
   - Go to **Email Templates**
   - Customize **Confirmation**, **Magic Link**, **Reset Password**

### 9. Configure Email Settings (Optional)

For production, set up custom SMTP:

1. Go to **Project Settings** → **Auth**
2. Scroll to **SMTP Settings**
3. Add your SMTP provider details:
   - Resend, SendGrid, or Postmark recommended
4. Click **"Save"**

### 10. Set Up Authentication Redirects

1. Go to **Authentication** → **URL Configuration**
2. Add your site URL:
   - Development: `http://localhost:3000`
   - Production: `https://yourdomain.com`
3. Add redirect URLs:
   - `http://localhost:3000/auth/callback`
   - `https://yourdomain.com/auth/callback`

### 11. Verify Database Setup

Run this query in **SQL Editor** to verify:

```sql
-- Check all tables were created
SELECT
  schemaname,
  tablename
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- Should return ~50+ tables
```

Expected tables:
- access_requests
- agreement_signatories
- agreement_templates
- aml_screenings
- asset_documents
- asset_field_requirements
- asset_investor_matches
- asset_teasers
- assets
- audit_log
- client_agreements
- client_members
- clients
- data_room_access
- data_room_documents
- data_room_folders
- data_room_qa
- data_rooms
- deal_notes
- deal_stage_history
- deals
- disclosure_access
- document_access_links
- document_views
- interest_expressions
- invite_links
- investor_profiles
- kyc_applications
- kyc_documents
- outreach_campaigns
- outreach_links
- permissions
- saved_searches
- teaser_change_log
- ubo_records
- user_2fa_backup_codes
- user_devices
- user_profiles
- whitelisted_domains

### 12. Test Database Functions

```sql
-- Test permission check function
SELECT check_permission(
  'some-user-id'::uuid,
  'assets',
  'view',
  null
);

-- Should return true/false
```

### 13. Seed Initial Data (Optional)

Create a first admin user manually:

```sql
-- This will be done through the Supabase Auth UI
-- Go to Authentication → Users → Add User
```

Or create via SQL:

```sql
-- Insert a test client
INSERT INTO clients (legal_name, entity_type, kyc_status)
VALUES ('Test Company', 'corporate', 'approved')
RETURNING *;

-- Note the returned client ID

-- After creating a user via Auth UI, link them to the client
INSERT INTO client_members (client_id, user_id, role, is_signatory)
VALUES (
  'client-id-from-above',
  'user-id-from-auth',
  'admin',
  true
);
```

### 14. Test Your Setup

In your project directory:

```bash
# Install dependencies
npm install

# Start dev server
npm run dev
```

Open http://localhost:3000

### 15. Verify Connection

Create a test file to verify Supabase connection:

```typescript
// test-connection.ts
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

async function testConnection() {
  const { data, error } = await supabase
    .from('permissions')
    .select('count')
    .limit(1)

  if (error) {
    console.error('❌ Connection failed:', error)
  } else {
    console.log('✅ Connection successful!')
  }
}

testConnection()
```

Run it:
```bash
npx tsx test-connection.ts
```

## Common Issues & Solutions

### Issue: "relation does not exist"
**Solution**: You forgot to run one of the migrations. Go back to step 5.

### Issue: "permission denied for table"
**Solution**: RLS policies are blocking access. Check your user session and permissions.

### Issue: "invalid input syntax for type uuid"
**Solution**: Make sure you're passing valid UUIDs to functions.

### Issue: "function does not exist"
**Solution**: The migration with database functions didn't run. Re-run migrations.

### Issue: Authentication redirects not working
**Solution**: Check URL Configuration in Supabase Auth settings (step 10).

## Security Checklist

Before going to production:

- [ ] Change database password from default
- [ ] Never commit `.env.local` to Git
- [ ] Use service role key only on server
- [ ] Set up proper SMTP for emails
- [ ] Configure proper CORS settings
- [ ] Enable MFA for Supabase dashboard
- [ ] Set up database backups
- [ ] Configure rate limiting
- [ ] Review all RLS policies
- [ ] Set up monitoring/alerts

## Next Steps

After completing setup:

1. ✅ Verify all migrations ran successfully
2. ✅ Test database connection from Next.js
3. ✅ Create first admin user
4. 🔄 Start building authentication pages
5. 🔄 Build asset management features
6. 🔄 Implement disclosure system

---

**Setup Complete!** 🎉

You now have a fully configured Supabase backend ready for development.

Refer to `QUICK_START.md` for next steps in building your application.
