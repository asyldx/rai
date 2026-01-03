/**
 * GetSales Webhook Handler
 *
 * Receives webhooks from GetSales for inbound messages and events
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { verifyGetSalesWebhook, detectOptOutIntent, extractEmailFromMessage } from '@/lib/integrations/getsales';
import { getOutreachMessageGenerator } from '@/lib/ai/outreach-generator';

// Use service role client for webhooks (not bound to a user session)
function getServiceClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  return createClient(supabaseUrl, supabaseServiceKey);
}

export async function POST(request: NextRequest) {
  try {
    // Verify webhook signature
    const signature = request.headers.get('x-getsales-signature') || '';
    const payload = await request.text();

    const webhookSecret = process.env.GETSALES_WEBHOOK_SECRET;
    if (webhookSecret && !verifyGetSalesWebhook(payload, signature, webhookSecret)) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    const data = JSON.parse(payload);
    const { event, contactId, message, messageId, timestamp } = data;

    const supabase = getServiceClient();

    // Find lead by GetSales contact ID
    const { data: lead, error: leadError } = await supabase
      .from('outreach_leads')
      .select('*')
      .eq('getsales_contact_id', contactId)
      .single();

    if (leadError || !lead) {
      console.error('Lead not found for contact:', contactId);
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
    }

    // Handle different event types
    switch (event) {
      case 'message.received':
      case 'contact.replied':
        await handleInboundMessage(supabase, lead, message, messageId, timestamp);
        break;

      case 'message.sent':
        await handleMessageSent(supabase, lead, messageId, timestamp);
        break;

      case 'contact.opted_out':
        await handleOptOut(supabase, lead);
        break;

      default:
        console.log('Unhandled event type:', event);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * Handle inbound message from lead
 */
async function handleInboundMessage(
  supabase: any,
  lead: any,
  message: string,
  messageId: string,
  timestamp: string
) {
  // Save inbound message
  await supabase.from('outreach_messages').insert({
    lead_id: lead.id,
    message_type: lead.preferred_channel || 'linkedin',
    direction: 'inbound',
    content: message,
    getsales_message_id: messageId,
    status: 'delivered',
    delivered_at: timestamp,
  });

  // Update lead last_reply_at
  await supabase
    .from('outreach_leads')
    .update({ last_reply_at: timestamp })
    .eq('id', lead.id);

  // Detect opt-out intent
  if (detectOptOutIntent(message)) {
    await handleOptOut(supabase, lead);
    return;
  }

  // Extract email if provided
  const email = extractEmailFromMessage(message);
  if (email && !lead.email) {
    await supabase
      .from('outreach_leads')
      .update({
        email: email,
        preferred_channel: 'email',
      })
      .eq('id', lead.id);

    // Add viaEmail tag
    const tags = lead.getsales_tags || [];
    if (!tags.includes('viaEmail')) {
      tags.push('viaEmail');
      await supabase.from('outreach_leads').update({ getsales_tags: tags }).eq('id', lead.id);
    }
  }

  // Analyze message intent
  const generator = getOutreachMessageGenerator();
  const analysis = await generator.analyzeInboundMessage(message, {
    firstName: lead.first_name,
    company: lead.company,
    investmentCriteria: lead.investment_criteria,
  });

  // Handle based on intent
  switch (analysis.intent) {
    case 'interest':
      // Update status and add qualified tag
      await supabase
        .from('outreach_leads')
        .update({ status: 'QUALIFYING' })
        .eq('id', lead.id);

      const tags = lead.getsales_tags || [];
      if (!tags.includes('qualified')) {
        tags.push('qualified');
        await supabase.from('outreach_leads').update({ getsales_tags: tags }).eq('id', lead.id);
      }
      break;

    case 'criteria_shared':
      // Update investment criteria
      if (analysis.extractedData?.investmentCriteria) {
        await supabase
          .from('outreach_leads')
          .update({
            investment_criteria: {
              ...lead.investment_criteria,
              ...analysis.extractedData.investmentCriteria,
            },
          })
          .eq('id', lead.id);

        const tags = lead.getsales_tags || [];
        if (!tags.includes('investment_criteria_true')) {
          tags.push('investment_criteria_true');
          await supabase.from('outreach_leads').update({ getsales_tags: tags }).eq('id', lead.id);
        }
      }
      break;

    case 'rejection_service':
      await handleOptOut(supabase, lead);
      break;

    case 'rejection_specific':
      // Reset tier to try new approach
      await supabase
        .from('outreach_leads')
        .update({
          outreach_tier: Math.min(lead.outreach_tier + 1, 3),
          current_tier_followup_count: 0,
        })
        .eq('id', lead.id);
      break;
  }

  // If in fully-automatic mode, generate and send reply
  if (lead.outreach_mode === 'fully-automatic') {
    // TODO: Trigger auto-reply generation
    // This would call the /api/outreach/messages/generate and /send endpoints
    console.log('Auto-reply generation not yet implemented');
  } else {
    // Add NeedAnswer tag for manual review
    const tags = lead.getsales_tags || [];
    if (!tags.includes('NeedAnswer')) {
      tags.push('NeedAnswer');
      await supabase.from('outreach_leads').update({ getsales_tags: tags }).eq('id', lead.id);
    }
  }
}

/**
 * Handle message sent confirmation
 */
async function handleMessageSent(
  supabase: any,
  lead: any,
  messageId: string,
  timestamp: string
) {
  // Update message status
  await supabase
    .from('outreach_messages')
    .update({
      status: 'sent',
      sent_at: timestamp,
    })
    .eq('getsales_message_id', messageId);
}

/**
 * Handle opt-out
 */
async function handleOptOut(supabase: any, lead: any) {
  // Update lead status
  await supabase
    .from('outreach_leads')
    .update({
      status: 'OPTED_OUT',
    })
    .eq('id', lead.id);

  // Add opted_out tag
  const tags = lead.getsales_tags || [];
  if (!tags.includes('opted_out')) {
    tags.push('opted_out');
    await supabase.from('outreach_leads').update({ getsales_tags: tags }).eq('id', lead.id);
  }

  // TODO: Stop GetSales automation for this contact
  console.log('Stopping automation for opted-out lead:', lead.id);
}
