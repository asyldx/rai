/**
 * Message Generation API Route
 *
 * Generates AI-powered outreach messages
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getOutreachMessageGenerator, formatPriceRange, formatYieldRange } from '@/lib/ai/outreach-generator';
import { getGetSalesClient } from '@/lib/integrations/getsales';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Parse request body
    const body = await request.json();
    const { lead_id, message_type, inbound_message } = body;

    if (!lead_id) {
      return NextResponse.json({ error: 'lead_id is required' }, { status: 400 });
    }

    // Fetch lead with full context
    const { data: lead, error: leadError } = await supabase
      .from('leads')
      .select(
        `
        *,
        asset_history:lead_asset_history(
          *,
          asset:assets(*)
        ),
        messages:outreach_messages(content, direction, created_at)
      `
      )
      .eq('id', lead_id)
      .single();

    if (leadError || !lead) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
    }

    // Get next asset for current tier
    let asset = null;
    const { data: nextAssets } = await supabase.rpc('get_next_asset_for_lead', {
      p_lead_id: lead_id,
      p_tier_number: lead.outreach_tier,
    });

    if (nextAssets && nextAssets.length > 0) {
      const assetId = nextAssets[0].asset_id;
      const { data: assetData } = await supabase
        .from('assets')
        .select('*')
        .eq('id', assetId)
        .single();

      if (assetData) {
        asset = {
          id: assetData.id,
          assetClass: assetData.asset_class,
          country: assetData.country,
          city: assetData.city,
          priceRange: formatPriceRange(assetData.asking_price),
          yieldRange: formatYieldRange(assetData.noi_yield),
          investmentHighlights: assetData.investment_highlights || [],
          areaSize: assetData.total_area,
        };
      }
    }

    // Determine message type and context
    const tier = lead.outreach_tier as 1 | 2 | 3;
    const followupNumber = lead.current_tier_followup_count as 0 | 1 | 2 | 3 | 4;

    let determinedMessageType = message_type;
    if (!determinedMessageType) {
      if (followupNumber === 0) {
        determinedMessageType = tier === 1 ? 'initial' : tier === 2 ? 'pivot_geography' : 'pivot_asset';
      } else {
        determinedMessageType = 'followup';
      }
    }

    // Build message context
    const context = {
      lead: {
        id: lead.id,
        firstName: lead.first_name,
        lastName: lead.last_name,
        fullName: `${lead.first_name} ${lead.last_name}`,
        company: lead.company,
        title: lead.title,
        investmentCriteria: lead.investment_criteria,
      },
      asset: asset || undefined,
      tier,
      followupNumber,
      messageType: determinedMessageType,
      previousMessages: lead.messages
        ?.sort((a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
        .map((m: any) => m.content),
      inboundMessage: inbound_message,
      sender: {
        name: 'Your Name', // TODO: Get from user profile
        title: 'Investment Director',
        company: 'CRE Platform',
      },
    };

    // Generate message
    const generator = getOutreachMessageGenerator();
    const generatedMessage = await generator.generateMessage(context);

    // Save as draft message in outreach_messages table
    const { data: savedMessage, error: saveError } = await supabase
      .from('outreach_messages')
      .insert({
        lead_id: lead_id,
        message_type: 'linkedin',
        direction: 'outbound',
        content: generatedMessage.content,
        tier_number: tier,
        followup_number: followupNumber,
        status: 'draft',
        created_by: user.id,
      })
      .select()
      .single();

    if (saveError) {
      console.error('Error saving message:', saveError);
      return NextResponse.json({ error: 'Failed to save message' }, { status: 500 });
    }

    // If semi-automatic mode, also update lead's draft_reply_msg field
    if (lead.outreach_mode === 'semi-automatic') {
      await supabase
        .from('leads')
        .update({ draft_reply_msg: generatedMessage.content })
        .eq('id', lead_id);

      // Also sync to GetSales if getsales_contact_id exists
      if (lead.getsales_contact_id) {
        try {
          const getsalesClient = getGetSalesClient();
          await getsalesClient.createDraftMessage(
            lead.getsales_contact_id,
            generatedMessage.content
          );
        } catch (error) {
          console.error('Failed to sync draft to GetSales:', error);
          // Continue anyway - draft is saved in our DB
        }
      }
    }

    return NextResponse.json({
      message: savedMessage,
      generated: generatedMessage,
      nextAction: lead.outreach_mode === 'semi-automatic' ? 'review_draft' : 'auto_send',
    });
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
