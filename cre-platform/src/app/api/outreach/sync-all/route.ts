/**
 * Sync All GetSales Data API Route
 *
 * Syncs all leads and messages from GetSales account
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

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

    // Check if user is admin (optional - remove check for now to allow all authenticated users)
    // For production, you may want to add role-based access control
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle();

    // Allow sync for all authenticated users for now
    // Uncomment below to restrict to admins only:
    // if (!profile || profile.role !== 'admin') {
    //   return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    // }

    const apiKey = process.env.GETSALES_API_KEY;
    const baseUrl = process.env.GETSALES_API_URL || 'https://amazing.getsales.io';

    if (!apiKey) {
      return NextResponse.json(
        { error: 'GetSales API key not configured' },
        { status: 500 }
      );
    }

    // Fetch all tags from GetSales to create a mapping
    const tagMapping: Record<string, string> = {};
    try {
      const tagsRes = await fetch(`${baseUrl}/leads/api/tags?limit=1000`, {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Accept': 'application/json',
        },
      });
      if (tagsRes.ok) {
        const tagsData = await tagsRes.json();
        const tags = tagsData.data || [];
        tags.forEach((tag: any) => {
          tagMapping[tag.uuid] = tag.name;
        });
        console.log(`Fetched ${tags.length} tags from GetSales`);
      }
    } catch (error) {
      console.error('Failed to fetch tags:', error);
    }

    // Fetch all leads from GetSales with pagination (up to 100,000)
    const allLeads: any[] = [];
    const leadsPerPage = 1000;
    const maxLeads = 100000;

    for (let offset = 0; offset < maxLeads; offset += leadsPerPage) {
      const leadsRes = await fetch(
        `${baseUrl}/leads/api/leads?limit=${leadsPerPage}&offset=${offset}`,
        {
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Accept': 'application/json',
          },
        }
      );

      if (!leadsRes.ok) {
        console.error(`Failed to fetch leads at offset ${offset}`);
        break;
      }

      const leadsData = await leadsRes.json();
      const leads = leadsData.data || leadsData;

      if (!Array.isArray(leads) || leads.length === 0) {
        break; // No more leads
      }

      allLeads.push(...leads);

      if (leads.length < leadsPerPage) {
        break; // Last page
      }
    }

    // Fetch all messages from GetSales with pagination (up to 100,000)
    const allMessages: Record<string, any[]> = {};
    const messagesPerPage = 1000;
    const maxMessages = 100000;

    for (let offset = 0; offset < maxMessages; offset += messagesPerPage) {
      const messagesRes = await fetch(
        `${baseUrl}/flows/api/linkedin-messages?limit=${messagesPerPage}&offset=${offset}`,
        {
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Accept': 'application/json',
          },
        }
      );

      if (!messagesRes.ok) {
        console.error(`Failed to fetch messages at offset ${offset}`);
        break;
      }

      const messagesData = await messagesRes.json();
      const messages = messagesData.data || messagesData;

      if (!Array.isArray(messages) || messages.length === 0) {
        break; // No more messages
      }

      // Group messages by lead_uuid
      for (const msg of messages) {
        const leadUuid = msg.lead_uuid;
        if (!allMessages[leadUuid]) {
          allMessages[leadUuid] = [];
        }
        allMessages[leadUuid].push(msg);
      }

      if (messages.length < messagesPerPage) {
        break; // Last page
      }
    }

    console.log(`Fetched ${Object.keys(allMessages).length} leads with messages, total messages: ${Object.values(allMessages).flat().length}`);

    let syncedCount = 0;
    let updatedCount = 0;
    let messagesImported = 0;

    // Process each lead
    for (const leadWrapper of allLeads) {
      try {
        const lead = leadWrapper.lead || leadWrapper;
        const leadUuid = lead.uuid || lead.id;

        if (!leadUuid) continue;

        // Check if lead already exists
        const { data: existingLead } = await supabase
          .from('outreach_leads')
          .select('id')
          .eq('getsales_contact_id', leadUuid)
          .maybeSingle();

        // Map tag IDs to tag names
        const tagNames = (lead.tags || []).map((tagId: string) => tagMapping[tagId] || tagId);

        const leadData = {
          first_name: lead.first_name || lead.firstName || '',
          last_name: lead.last_name || lead.lastName || '',
          email: lead.email || null,
          company: lead.company || null,
          title: lead.title || null,
          linkedin_url: lead.linkedin_url || lead.linkedinUrl || null,
          getsales_contact_id: leadUuid,
          getsales_automation_id: lead.automation_uuid || lead.automation_id || lead.automationId || null,
          getsales_tags: tagNames,
          status: 'NEW',
        };

        let leadId: string;

        if (existingLead) {
          // Update existing lead
          await supabase.from('outreach_leads').update(leadData).eq('id', existingLead.id);
          leadId = existingLead.id;
          updatedCount++;
        } else {
          // Create new lead
          const { data: newLead, error: createError } = await supabase
            .from('outreach_leads')
            .insert(leadData)
            .select()
            .single();

          if (createError) {
            console.error('Error creating lead:', createError);
            continue;
          }

          leadId = newLead.id;
          syncedCount++;
        }

        // Import messages for this lead (both new and existing leads)
        if (allMessages[leadUuid]) {
          for (const message of allMessages[leadUuid]) {
            try {
              // Check if message already exists
              const { data: existingMessage } = await supabase
                .from('outreach_messages')
                .select('id')
                .eq('getsales_message_id', message.uuid || message.id)
                .maybeSingle();

              if (!existingMessage) {
                // Map GetSales message type: "outbox" -> "outbound", "inbox" -> "inbound"
                const direction = message.type === 'inbox' ? 'inbound' : 'outbound';

                const { error: insertError } = await supabase.from('outreach_messages').insert({
                  lead_id: leadId,
                  message_type: 'linkedin',
                  direction: direction,
                  content: message.text || message.message || message.content || '',
                  getsales_message_id: message.uuid || message.id,
                  status: 'sent',
                  sent_at: message.sent_at || message.timestamp || new Date().toISOString(),
                });

                if (insertError) {
                  console.error('Error inserting message:', insertError, 'for lead:', leadId);
                } else {
                  messagesImported++;
                }
              }
            } catch (msgError) {
              console.error('Error importing message:', msgError);
            }
          }

          // Update lead timestamps based on messages
          const leadMessages = allMessages[leadUuid];
          const lastMessage = leadMessages
            .filter((m) => m.type === 'outbox')
            .sort((a, b) => new Date(b.sent_at || b.timestamp).getTime() - new Date(a.sent_at || a.timestamp).getTime())[0];
          const lastReply = leadMessages
            .filter((m) => m.type === 'inbox')
            .sort((a, b) => new Date(b.sent_at || b.timestamp).getTime() - new Date(a.sent_at || a.timestamp).getTime())[0];

          const timestampUpdates: any = {};
          if (lastMessage) {
            timestampUpdates.last_message_at = lastMessage.sent_at || lastMessage.timestamp;
          }
          if (lastReply) {
            timestampUpdates.last_reply_at = lastReply.sent_at || lastReply.timestamp;
          }

          if (Object.keys(timestampUpdates).length > 0) {
            await supabase.from('outreach_leads').update(timestampUpdates).eq('id', leadId);
          }
        }
      } catch (error) {
        console.error('Error processing lead:', error);
      }
    }

    return NextResponse.json({
      success: true,
      stats: {
        total_leads: allLeads.length,
        synced: syncedCount,
        updated: updatedCount,
        messages_imported: messagesImported,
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
