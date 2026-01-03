/**
 * Automation Sync API Route
 *
 * Syncs contacts and messages from a GetSales automation to the local database
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getGetSalesClient } from '@/lib/integrations/getsales';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Check authentication and admin role
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user is admin
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('user_id', user.id)
      .single();

    if (!profile || profile.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    // Parse request body
    const body = await request.json();
    const { automationId, syncMessages = true, syncLeads = true } = body;

    if (!automationId) {
      return NextResponse.json({ error: 'automationId is required' }, { status: 400 });
    }

    // Get GetSales client
    const getsalesClient = getGetSalesClient();

    // Fetch automation details from GetSales API
    const automationRes = await fetch(
      `${process.env.GETSALES_API_URL || 'https://amazing.getsales.io'}/flows/api/automations/${automationId}`,
      {
        headers: {
          'Authorization': `Bearer ${process.env.GETSALES_API_KEY}`,
          'Accept': 'application/json',
        },
      }
    );

    if (!automationRes.ok) {
      return NextResponse.json(
        { error: 'Failed to fetch automation from GetSales' },
        { status: automationRes.status }
      );
    }

    const automationData = await automationRes.json();
    const automation = automationData.data || automationData;

    // Create or update campaign
    const { data: campaign, error: campaignError } = await supabase
      .from('outreach_campaigns')
      .upsert(
        {
          automation_id: automationId,
          name: automation.name || `Automation ${automationId}`,
          status: automation.status === 'active' ? 'active' : 'paused',
          channel: 'linkedin',
          total_leads: automation.contacts_count || 0,
          created_by: user.id,
        },
        { onConflict: 'automation_id' }
      )
      .select()
      .single();

    if (campaignError) {
      console.error('Error creating campaign:', campaignError);
      return NextResponse.json({ error: 'Failed to create campaign' }, { status: 500 });
    }

    // Fetch leads from GetSales
    const leadsRes = await fetch(
      `${process.env.GETSALES_API_URL || 'https://amazing.getsales.io'}/leads/api/leads?limit=1000`,
      {
        headers: {
          'Authorization': `Bearer ${process.env.GETSALES_API_KEY}`,
          'Accept': 'application/json',
        },
      }
    );

    if (!leadsRes.ok) {
      return NextResponse.json(
        { error: 'Failed to fetch leads from GetSales' },
        { status: leadsRes.status }
      );
    }

    const leadsData = await leadsRes.json();
    const contacts = leadsData.data || leadsData;

    // Fetch messages if requested
    let allMessages: Record<string, any[]> = {};
    if (syncMessages) {
      const messagesRes = await fetch(
        `${process.env.GETSALES_API_URL || 'https://amazing.getsales.io'}/flows/api/linkedin-messages?limit=1000`,
        {
          headers: {
            'Authorization': `Bearer ${process.env.GETSALES_API_KEY}`,
            'Accept': 'application/json',
          },
        }
      );

      if (messagesRes.ok) {
        const messagesData = await messagesRes.json();
        const messages = messagesData.data || messagesData;

        // Group messages by lead_uuid
        for (const msg of messages) {
          const leadUuid = msg.lead_uuid;
          if (!allMessages[leadUuid]) {
            allMessages[leadUuid] = [];
          }
          allMessages[leadUuid].push(msg);
        }
      }
    }

    const syncResult = {
      contacts: Array.isArray(contacts) ? contacts : [],
      messages: allMessages,
    };

    const { contacts, messages } = syncResult;

    let syncedCount = 0;
    let updatedCount = 0;
    let errorCount = 0;

    // Process each contact
    for (const contactWrapper of contacts) {
      try {
        // GetSales wraps leads in {lead: {...}}
        const contact = contactWrapper.lead || contactWrapper;
        const contactUuid = contact.uuid || contact.id;

        // Check if lead already exists
        const { data: existingLead } = await supabase
          .from('outreach_leads')
          .select('id')
          .eq('getsales_contact_id', contactUuid)
          .single();

        const leadData = {
          first_name: contact.first_name || contact.firstName || '',
          last_name: contact.last_name || contact.lastName || '',
          email: contact.email || null,
          company: contact.company || null,
          title: contact.title || null,
          linkedin_url: contact.linkedin_url || contact.linkedinUrl || null,
          getsales_contact_id: contactUuid,
          getsales_automation_id: automationId,
          getsales_tags: contact.tags || [],
          last_message_at: contact.last_message_at || contact.lastMessageAt || null,
          last_reply_at: contact.last_reply_at || contact.lastReplyAt || null,
          status: mapGetSalesStatus(contact.status),
        };

        if (existingLead) {
          // Update existing lead
          await supabase.from('outreach_leads').update(leadData).eq('id', existingLead.id);

          updatedCount++;

          // Link to campaign
          await supabase
            .from('campaign_leads')
            .upsert(
              {
                campaign_id: campaign.id,
                lead_id: existingLead.id,
              },
              { onConflict: 'campaign_id,lead_id' }
            );
        } else {
          // Create new lead
          const { data: newLead, error: createError } = await supabase
            .from('outreach_leads')
            .insert(leadData)
            .select()
            .single();

          if (createError) {
            console.error('Error creating lead:', createError);
            errorCount++;
            continue;
          }

          syncedCount++;

          // Link to campaign
          await supabase.from('campaign_leads').insert({
            campaign_id: campaign.id,
            lead_id: newLead.id,
          });

          // Import messages if available
          if (syncMessages && allMessages[contactUuid]) {
            for (const message of allMessages[contactUuid]) {
              await supabase.from('outreach_messages').insert({
                lead_id: newLead.id,
                message_type: 'linkedin',
                direction: message.direction || 'outbound',
                content: message.message || message.content || '',
                getsales_message_id: message.uuid || message.id,
                status: message.status || 'sent',
                sent_at: message.sent_at || message.timestamp || new Date().toISOString(),
              });
            }
          }
        }
      } catch (error) {
        console.error(`Error processing contact ${contact.id}:`, error);
        errorCount++;
      }
    }

    // Update campaign totals
    await supabase
      .from('outreach_campaigns')
      .update({
        total_leads: contacts.length,
      })
      .eq('id', campaign.id);

    return NextResponse.json({
      success: true,
      campaign_id: campaign.id,
      stats: {
        total_contacts: contacts.length,
        synced: syncedCount,
        updated: updatedCount,
        errors: errorCount,
      },
    });
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * Map GetSales status to our lead status
 */
function mapGetSalesStatus(getsalesStatus?: string): string {
  switch (getsalesStatus) {
    case 'NEW':
      return 'NEW';
    case 'IN_PROGRESS':
      return 'QUALIFYING';
    case 'REPLIED':
      return 'QUALIFYING';
    case 'UNRESPONSIVE':
      return 'DORMANT';
    case 'OPTED_OUT':
      return 'OPTED_OUT';
    default:
      return 'NEW';
  }
}
