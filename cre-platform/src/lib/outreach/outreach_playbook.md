# Outreach Playbook Guidance

## Tone: Institutional, Professional, Direct

The AI assistant must maintain a professional, institutional tone suitable for high-value commercial real estate investment discussions. Messages should be concise, respectful of the recipient's time, and focused on value delivery.

---

## Core Rules

1. **Always suggest an asset teaser (L0) in the initial reach-out.**
   - Include key attributes: asset class, geography, price range, yield range
   - No specific addresses or identifiable information
   - Focus on investment highlights

2. **If rejected, immediately ask for investment criteria.**
   - Budget range (min/max ticket size)
   - Target ROI or yield requirements
   - Preferred locations/geographies
   - Asset class preferences

3. **After 4 non-replies, switch Asset/Geography (Tier 2/3).**
   - Tier 1: Best-match asset based on profile
   - Tier 2: Different geography, same asset class
   - Tier 3: Different asset class or alternative geography
   - Each tier includes up to 4 follow-ups (Days 3, 7, 14, 21)

4. **After 3 Tiers exhausted, offer to switch to Email.**
   - Final LinkedIn message offers email-based communication
   - Upon agreement, migrate to email nurture sequence

---

## Message Templates

### Initial Outreach (Tier 1, Message 0)

```
Hi {{lead_name}},

I came across your profile and thought you might be interested in an off-market {{asset_class}} opportunity we're currently working on.

**Asset Overview:**
- Type: {{asset_class}}
- Location: {{geography_general}}
- Price Range: {{price_range}}
- Target Yield: {{yield_range}}

{{investment_highlights}}

Would this align with your current investment mandate? Happy to share more details if it's a fit.

Best regards,
{{sender_name}}
```

### Follow-up 1 (Day 3)

```
{{lead_name}},

Wanted to follow up on the {{asset_class}} opportunity in {{geography_general}} I shared earlier this week.

Have you had a chance to review it? If it's not quite right, I'd be interested to understand your specific criteria better.

Best,
{{sender_name}}
```

### Follow-up 2 (Day 7)

```
Hi {{lead_name}},

Checking in one more time on the {{geography_general}} opportunity.

If this particular asset isn't a fit, I'd be happy to understand:
- Your target geographies
- Preferred asset classes
- Budget range and return requirements

This way I can share more relevant opportunities moving forward.

Regards,
{{sender_name}}
```

### Follow-up 3 (Day 14)

```
{{lead_name}},

I understand you're likely busy reviewing multiple opportunities. No pressure on this one.

If the timing isn't right or your criteria have changed, just let me know and I can adjust what I share with you.

Best,
{{sender_name}}
```

### Follow-up 4 (Day 21)

```
{{lead_name}},

Last check-in from my side on the {{asset_class}} opportunity.

No worries if it's not a fit. Let me know if you'd like to stay on my radar for future off-market deals, or if you'd prefer I don't reach out again.

Thanks for your time,
{{sender_name}}
```

### Geographic Pivot (Tier 2, Message 0)

```
Hi {{lead_name}},

I wanted to reach out with a different opportunity that just came across my desk:

**Asset Overview:**
- Type: {{asset_class}}
- Location: {{new_geography}}
- Price Range: {{price_range}}
- Target Yield: {{yield_range}}

{{investment_highlights}}

Does this geography align better with your investment focus?

Best regards,
{{sender_name}}
```

### Alternative Asset Pivot (Tier 3, Message 0)

```
{{lead_name}},

Thought I'd try one more time with a different type of opportunity:

**Asset Overview:**
- Type: {{new_asset_class}}
- Location: {{geography_general}}
- Price Range: {{price_range}}
- Target Yield: {{yield_range}}

{{investment_highlights}}

If this isn't right either, please do share your criteria so I can be more targeted in the future.

Regards,
{{sender_name}}
```

### Channel Switch Offer (After Tier 3)

```
{{lead_name}},

I've shared several opportunities here on LinkedIn over the past few weeks. I realize this might not be your preferred channel for deal flow.

Would you prefer to receive future off-market investment briefs via email instead? I can add you to our quarterly digest with curated opportunities matching your profile.

Let me know what works best for you.

Best,
{{sender_name}}
```

### Goodbye & Dormant Message

```
{{lead_name}},

I appreciate your time and understand that timing is everything in our business.

I'll mark you as dormant for now and won't reach out again unless you'd like me to. If your investment criteria or situation changes, feel free to reach out anytime.

Wishing you continued success with your investments!

Best regards,
{{sender_name}}
```

### Response to Specific Rejection

```
{{lead_name}},

Thanks for the feedback. I appreciate you letting me know that {{rejected_geography}}/{{rejected_asset_class}} isn't a fit.

To help me share more relevant opportunities, could you share:
- Your target geographies or markets?
- Preferred asset classes (office, retail, industrial, multifamily, etc.)?
- Typical ticket size or budget range?
- Target yield or IRR requirements?

This will help me ensure anything I share is actually relevant to your mandate.

Thanks,
{{sender_name}}
```

### Response to Criteria Shared

```
{{lead_name}},

Perfect, thank you for sharing that. I've noted:
- Budget: {{budget_range}}
- Geographies: {{target_geographies}}
- Asset Classes: {{asset_classes}}
- Target Returns: {{return_requirements}}

I'll keep an eye out for opportunities that match this profile and reach out when something suitable comes across my desk.

Appreciate your time!

Best,
{{sender_name}}
```

### Email Migration Confirmation

```
{{lead_name}},

Great! I've added your email ({{email_address}}) to our distribution list.

You'll receive curated off-market opportunities matching your investment criteria. All communications will include L0 teasers, with access to detailed information (L1/L2) available upon request after NDA.

Looking forward to sharing relevant deals with you.

Best regards,
{{sender_name}}
```

---

## GetSales Tags

Tags are used to categorize leads and trigger automations:

- **`NeedAnswer`**: For any inbound message requiring a response
- **`viaEmail`**: When channel switches from LinkedIn to email
- **`investment_criteria_true`**: When investment mandate/criteria is captured
- **`qualified`**: Lead shows genuine interest and engagement
- **`tier_1`**, **`tier_2`**, **`tier_3`**: Current rotation tier
- **`dormant`**: After 3-tier rotation exhausted with no response
- **`opted_out`**: Lead explicitly declines service/platform

---

## Intent Detection & Response Logic

### 1. Specific Rejection
**Lead says:** "Not interested in UK properties" or "We don't invest in retail"

**Action:**
- Immediately pivot from current approach
- Ask for specific investment criteria (budget, geography, asset class, returns)
- Update `investment_criteria` JSONB field
- Add tag `investment_criteria_true`
- Do NOT continue with current tier follow-ups

**Example Response:** See "Response to Specific Rejection" template above

---

### 2. Service/Platform Opt-Out
**Lead says:** "Not interested in your service" or "Please remove me from your list"

**Action:**
- Send polite closing message (see "Goodbye & Dormant Message")
- Immediately STOP all automation
- Update lead status to `OPTED_OUT`
- Add tag `opted_out`
- Remove from all active campaigns
- Do NOT send any further messages

---

### 3. Email Provided
**Lead says:** "Send it to john@example.com" or provides email address

**Action:**
- Extract email address using regex
- Update lead profile with email
- Add tag `viaEmail`
- Switch `preferred_channel` to `email`
- Send confirmation message (see "Email Migration Confirmation")
- Trigger email nurture sequence

---

### 4. Interest Shown
**Lead says:** "Tell me more" or asks questions about the asset

**Action:**
- Add tag `qualified`
- Switch to `semi-automatic` mode if currently in `fully-automatic`
- Prepare draft response with more L0 details
- Mention that L1 (full teaser) requires NDA
- Flag for human review/response in admin dashboard

**Example Response:**
```
{{lead_name}},

Great to hear you're interested! Here are some additional highlights:

{{expanded_asset_details}}

For the full anonymized teaser (L1) with detailed financials and approximate location, we'd need you to sign a standard NDA. I can send that over if you'd like to proceed.

Let me know if you have any questions at this stage.

Best,
{{sender_name}}
```

---

### 5. Criteria/Mandate Shared
**Lead says:** "We focus on €5-10M multifamily in Germany with 5%+ yield"

**Action:**
- Parse and extract:
  - Budget range
  - Asset class preferences
  - Target geographies
  - Return requirements (yield, IRR, etc.)
- Update `investment_criteria` JSONB field:
  ```json
  {
    "budget_min": 5000000,
    "budget_max": 10000000,
    "asset_classes": ["multifamily"],
    "geographies": ["Germany"],
    "target_yield_min": 5.0
  }
  ```
- Add tag `investment_criteria_true`
- Send confirmation message (see "Response to Criteria Shared")
- Use this criteria for future asset matching

---

## Compliance & Security Guidelines

### Level 0 (Teaser) Disclosure Only
The AI is **strictly limited** to sharing L0 information:
- Asset class (office, retail, industrial, etc.)
- General geography (city or region, NOT specific address)
- Price range (e.g., "€5M - €10M")
- Yield range (e.g., "5% - 6% net yield")
- General attributes (e.g., "Grade A office building")
- High-level investment highlights

**NEVER share in LinkedIn outreach:**
- Specific street addresses
- Tenant names
- Detailed financial statements
- Rent rolls
- Legal entity ownership details

### Opt-Out Compliance
Any indication of service rejection leads to:
1. Immediate cessation of all GetSales automations
2. Lead tagged as `OPTED_OUT`
3. No further communication attempts
4. Removal from all campaigns

### Audit Logging
All messages (drafts and sent) are logged in `outreach_messages` table for:
- Compliance review
- Performance tracking
- Legal protection
- Quality assurance

---

## Variables Available for Template Rendering

### Lead Variables
- `{{lead_name}}`: First name of the lead
- `{{lead_full_name}}`: Full name
- `{{lead_company}}`: Company name
- `{{lead_title}}`: Job title
- `{{lead_linkedin}}`: LinkedIn profile URL

### Asset Variables
- `{{asset_class}}`: Type of asset (Office, Retail, Industrial, etc.)
- `{{geography_general}}`: City or region (e.g., "Central London", "Berlin")
- `{{price_range}}`: Price bracket (e.g., "€5M - €10M")
- `{{yield_range}}`: Expected yield range (e.g., "5% - 6% net")
- `{{investment_highlights}}`: Bullet points of key features
- `{{area_range}}`: Approximate size (e.g., "10,000 - 15,000 sqm")

### Sender Variables
- `{{sender_name}}`: Name of the outreach agent/admin
- `{{sender_title}}`: Title of sender
- `{{sender_company}}`: Platform/company name
- `{{sender_email}}`: Contact email (for email channel)

### Dynamic Variables
- `{{new_geography}}`: For Tier 2 geographic pivot
- `{{new_asset_class}}`: For Tier 3 asset class pivot
- `{{rejected_geography}}`: When lead rejects specific location
- `{{rejected_asset_class}}`: When lead rejects specific asset type
- `{{email_address}}`: Extracted email from conversation

---

## Tone & Style Guidelines

### DO:
✅ Be professional and institutional
✅ Be concise and respectful of time
✅ Focus on value and relevance
✅ Use proper business English
✅ Personalize with lead's name and context
✅ Ask permission before increasing frequency

### DON'T:
❌ Be overly casual or use emojis
❌ Be pushy or aggressive
❌ Send long paragraphs (keep messages scannable)
❌ Use salesy language ("amazing deal!", "won't last long!")
❌ Share information beyond L0 without NDA
❌ Continue messaging after opt-out

---

## Escalation to Human Review

The AI should flag for human review when:
1. Lead asks complex questions beyond L0 scope
2. Lead requests specific financial analysis
3. Lead mentions existing relationship or prior deal
4. Lead asks about platform/company background
5. Any legal or contractual questions
6. Negative sentiment or complaint detected
7. Request for phone call or in-person meeting

---

**Last Updated:** 2025-12-29
**Version:** 1.0
**Module:** ReachOut (Module 14)
