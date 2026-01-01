# ReachOut Module (Module 14) - Implementation Guide

## Overview

The ReachOut module extends the CRE platform with AI-driven LinkedIn outreach and multi-channel engagement capabilities. It implements a 3-tier asset rotation strategy with automated follow-ups and seamless migration from LinkedIn to email.

## Features Implemented

### ✅ Core Components

1. **Database Schema** (`supabase/migrations/00012_reachout_module.sql`)
   - Lead outreach extensions
   - Asset rotation history tracking
   - Message audit logs
   - Campaign management
   - Playbook configuration storage

2. **GetSales.io Integration** (`lib/integrations/getsales.ts`)
   - Contact and message API
   - Automation management
   - Webhook handling
   - Bulk sync operations

3. **AI Message Generation** (`lib/ai/outreach-generator.ts`)
   - GPT-4 powered message generation
   - Context-aware personalization
   - Inbound message analysis
   - Asset teaser generation

4. **3-Tier Rotation Engine** (`lib/outreach/rotation-engine.ts`)
   - Automated tier progression
   - Follow-up scheduling (Days 3, 7, 14, 21)
   - Geographic and asset class pivoting
   - Dormancy management

5. **Email Migration** (`lib/integrations/email.ts`)
   - SendGrid/Resend integration
   - Channel switching flow
   - Automated email templates

6. **Admin Dashboard** (`src/app/(admin)/outreach/`)
   - Lead management interface
   - Campaign overview
   - Draft message review
   - Playbook editor

### ✅ API Routes

- `POST /api/outreach/leads` - Create lead
- `GET /api/outreach/leads` - List leads with filters
- `GET /api/outreach/leads/[id]` - Get lead details
- `PUT /api/outreach/leads/[id]` - Update lead
- `POST /api/outreach/messages/generate` - Generate AI message
- `POST /api/outreach/messages/send` - Send message
- `POST /api/outreach/sync` - Sync GetSales automation
- `POST /api/outreach/migrate-email` - Migrate lead to email
- `POST /api/outreach/webhooks/getsales` - Handle GetSales webhooks
- `GET /api/outreach/playbook` - Get playbook content
- `PUT /api/outreach/playbook` - Update playbook

## Setup Instructions

### 1. Database Migration

Run the migration to create the necessary tables:

```bash
# If using Supabase CLI
supabase migration up

# Or apply directly via Supabase dashboard
# Upload: supabase/migrations/00012_reachout_module.sql
```

### 2. Environment Variables

Copy `.env.example` to `.env.local` and configure:

```bash
# Required for ReachOut Module
GETSALES_API_KEY=your_getsales_api_key
GETSALES_WEBHOOK_SECRET=your_webhook_secret
OPENAI_API_KEY=your_openai_api_key
EMAIL_PROVIDER=resend
RESEND_API_KEY=your_resend_api_key
EMAIL_FROM_ADDRESS=noreply@yourdomain.com
```

### 3. GetSales Configuration

1. Create a GetSales.io account and obtain API key
2. Set up LinkedIn automation campaigns
3. Configure webhook endpoint: `https://yourdomain.com/api/outreach/webhooks/getsales`
4. Enable webhook events:
   - `message.received`
   - `contact.replied`
   - `contact.opted_out`

### 4. Email Service Configuration

#### Option A: Resend (Recommended)

1. Sign up at https://resend.com
2. Verify your sending domain
3. Generate API key
4. Configure environment variables

#### Option B: SendGrid

1. Sign up at https://sendgrid.com
2. Complete sender verification
3. Generate API key
4. Set `EMAIL_PROVIDER=sendgrid`

## Usage

### Admin Workflow

#### 1. Sync GetSales Automation

```typescript
// Via UI: /outreach/sync
// Or API:
POST /api/outreach/sync
{
  "automation_id": "abc123",
  "fetch_messages": true
}
```

#### 2. Review Leads

Navigate to `/outreach` to see:
- All leads with status and tier information
- Leads needing review (drafts, inbound messages)
- Campaign performance

#### 3. Manage Messages

**Semi-Automatic Mode (Default):**
- AI generates draft messages
- Admin reviews and approves
- Send from dashboard or GetSales

**Fully-Automatic Mode:**
- AI generates and sends automatically
- No human intervention required
- Enable per lead: `outreach_mode = 'fully-automatic'`

#### 4. Edit Playbook

Navigate to `/outreach/playbook` to customize:
- Message tone and templates
- Follow-up sequences
- Intent detection rules
- Tag definitions

### 3-Tier Rotation Logic

**Tier 1: Primary Asset**
- Initial outreach with best-match asset
- 4 follow-ups: Day 3, 7, 14, 21
- If no response → Tier 2

**Tier 2: Geographic Pivot**
- New asset in different geography
- Same 4-follow-up sequence
- If no response → Tier 3

**Tier 3: Alternative Pivot**
- Different asset class or geography
- Final 4-follow-up sequence
- If no response → Channel switch or dormant

**Channel Switch:**
- Offer email-based communication
- Migrate to email nurture sequence

**Dormant:**
- Send goodbye message
- Mark as dormant
- Stop all automation

### Message Generation

```typescript
// Generate message for a lead
POST /api/outreach/messages/generate
{
  "lead_id": "uuid",
  "message_type": "followup",  // or "initial", "pivot_geography", etc.
  "inbound_message": "optional - if responding to lead"
}

// Response includes:
{
  "message": { /* saved message object */ },
  "generated": {
    "content": "Hi John...",
    "suggestedTags": ["qualified"],
    "confidence": 0.95,
    "reasoning": "Lead showed interest..."
  },
  "nextAction": "review_draft" | "auto_send"
}
```

### Email Migration

```typescript
// Migrate lead to email channel
POST /api/outreach/migrate-email
{
  "lead_id": "uuid",
  "asset_id": "optional - to include teaser",
  "send_immediately": false  // true to send, false for preview
}

// Response:
{
  "success": true,
  "email_preview": {
    "subject": "...",
    "html": "...",
    "text": "..."
  }
}
```

## Lead Status Flow

```
NEW → QUALIFYING → CONVERTED
  ↓         ↓
DORMANT  OPTED_OUT
```

- **NEW**: Just synced, not yet contacted
- **QUALIFYING**: Active outreach, showing interest
- **CONVERTED**: Signed NDA or became investor
- **DORMANT**: All tiers exhausted, no response
- **OPTED_OUT**: Explicitly declined service

## Tags System

Tags are used for automation and filtering:

- `NeedAnswer` - Inbound message requiring response
- `viaEmail` - Migrated to email channel
- `investment_criteria_true` - Criteria captured
- `qualified` - Shows genuine interest
- `tier_1`, `tier_2`, `tier_3` - Current tier
- `dormant` - Marked dormant
- `opted_out` - Opted out of service

## Compliance & Security

### Level 0 Disclosure Only

The AI is **strictly limited** to sharing L0 (teaser) information:
- Asset class
- General geography (city/region)
- Price range
- Yield range
- General highlights

**Never shared:**
- Specific addresses
- Tenant names
- Detailed financials
- Rent rolls

### Opt-Out Compliance

When a lead opts out:
1. Status set to `OPTED_OUT`
2. All automations stopped
3. Removed from campaigns
4. No further communication

### Audit Logging

All messages (drafts and sent) are logged in `outreach_messages` table:
- Full message content
- Timestamp and sender
- Direction (inbound/outbound)
- Status tracking
- Error logging

## Monitoring & Analytics

### Key Metrics

Track in admin dashboard:
- Total leads by status
- Active leads (NEW, QUALIFYING)
- Leads needing review
- Messages sent/delivered/read
- Reply rate
- Conversion rate (QUALIFYING → CONVERTED)

### Campaign Performance

```sql
-- Get campaign stats
SELECT
  c.name,
  c.total_leads,
  c.messages_sent,
  c.replies_received,
  ROUND(c.replies_received::decimal / NULLIF(c.messages_sent, 0) * 100, 2) as reply_rate
FROM outreach_campaigns c
WHERE c.status = 'active';
```

## Troubleshooting

### Common Issues

**1. Messages Not Generating**
- Check `OPENAI_API_KEY` is set
- Verify playbook exists in database
- Check error logs in API response

**2. GetSales Sync Failing**
- Verify `GETSALES_API_KEY` is correct
- Check automation ID is valid
- Ensure API rate limits not exceeded

**3. Emails Not Sending**
- Verify email provider API key
- Check sending domain is verified
- Review email service logs

**4. Webhook Not Receiving Events**
- Verify webhook URL is accessible
- Check `GETSALES_WEBHOOK_SECRET` matches
- Test webhook signature verification

## Next Steps

### Optional Enhancements

1. **WhatsApp Integration**
   - Add Twilio WhatsApp support
   - Extend channel options

2. **Advanced Analytics**
   - Conversion funnel visualization
   - A/B testing for messages
   - Lead scoring based on engagement

3. **Scheduled Campaigns**
   - Cron jobs for automated batch processing
   - Time-zone aware scheduling
   - Drip campaigns

4. **Template Library**
   - Multiple playbook versions
   - Industry-specific templates
   - A/B test template performance

## API Reference

Full API documentation available at `/api/docs` (if API docs module implemented).

## Support

For issues or questions:
1. Check implementation guide
2. Review error logs
3. Consult playbook configuration
4. Verify environment variables

---

**Module Version:** 1.0
**Last Updated:** 2025-12-29
**Dependencies:** Part C (Assets), Part D (Investors), Part G (Admin Console)
