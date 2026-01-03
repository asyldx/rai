/**
 * AI Reply Generation API Route
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getOutreachMessageGenerator, formatPriceRange, formatYieldRange } from '@/lib/ai/outreach-generator';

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
    const { lead_id, message_id } = body;

    if (!lead_id) {
      return NextResponse.json({ error: 'lead_id is required' }, { status: 400 });
    }

    // Fetch lead with full context (use 'leads' table like other APIs)
    const { data: lead, error: leadError } = await supabase
      .from('leads')
      .select('*')
      .eq('id', lead_id)
      .single();

    if (leadError || !lead) {
      console.error('Lead fetch error:', leadError);
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
    }

    // Fetch all messages for this lead
    const { data: messages, error: messagesError } = await supabase
      .from('outreach_messages')
      .select('*')
      .eq('lead_id', lead_id)
      .order('sent_at', { ascending: true });

    if (messagesError) {
      console.error('Messages fetch error:', messagesError);
      return NextResponse.json({ error: 'Failed to fetch messages' }, { status: 500 });
    }

    // Get the specific message to reply to (if provided)
    let inboundMessage = null;
    if (message_id) {
      const targetMessage = messages?.find((m) => m.id === message_id);
      if (targetMessage && targetMessage.direction === 'inbound') {
        inboundMessage = targetMessage.content;
      }
    } else {
      // Find the last inbound message
      const lastInbound = messages
        ?.filter((m) => m.direction === 'inbound')
        .sort((a, b) => new Date(b.sent_at).getTime() - new Date(a.sent_at).getTime())[0];

      if (lastInbound) {
        inboundMessage = lastInbound.content;
      }
    }

    if (!inboundMessage) {
      return NextResponse.json({ error: 'No inbound message to reply to' }, { status: 400 });
    }

    // Analyze the inbound message first
    const generator = getOutreachMessageGenerator();
    const analysis = await generator.analyzeInboundMessage(inboundMessage, {
      firstName: lead.first_name,
      lastName: lead.last_name,
      company: lead.company,
      status: lead.status,
      investmentCriteria: lead.investment_criteria,
    });

    // Build context for reply generation
    const previousMessages = messages
      ?.sort((a, b) => new Date(a.sent_at).getTime() - new Date(b.sent_at).getTime())
      .map((m) => `[${m.direction === 'inbound' ? 'Lead' : 'You'}]: ${m.content}`);

    // Determine message type based on intent
    let messageType: any = 'followup';
    if (analysis.intent === 'interest') {
      messageType = 'followup';
    } else if (analysis.intent === 'rejection_specific') {
      messageType = 'criteria_request';
    } else if (analysis.intent === 'rejection_service') {
      messageType = 'goodbye';
    } else if (analysis.intent === 'criteria_shared') {
      messageType = 'criteria_confirm';
    }

    // Fetch matching assets from database
    let matchingAsset = null;
    const investmentCriteria = lead.investment_criteria || analysis.extractedData?.investmentCriteria;

    if (investmentCriteria) {
      // Build asset query based on investment criteria
      let assetQuery = supabase
        .from('assets')
        .select('*')
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(3);

      // Filter by asset class if specified
      if (investmentCriteria.assetClasses && investmentCriteria.assetClasses.length > 0) {
        assetQuery = assetQuery.in('asset_class', investmentCriteria.assetClasses);
      }

      // Filter by geography if specified
      if (investmentCriteria.geographies && investmentCriteria.geographies.length > 0) {
        assetQuery = assetQuery.or(
          investmentCriteria.geographies.map((g: string) => `country.ilike.%${g}%,city.ilike.%${g}%`).join(',')
        );
      }

      // Filter by price range if specified
      if (investmentCriteria.budgetMin) {
        assetQuery = assetQuery.gte('asking_price', investmentCriteria.budgetMin);
      }
      if (investmentCriteria.budgetMax) {
        assetQuery = assetQuery.lte('asking_price', investmentCriteria.budgetMax);
      }

      // Filter by yield if specified
      if (investmentCriteria.targetYield || investmentCriteria.targetYieldMin) {
        const minYield = investmentCriteria.targetYieldMin || investmentCriteria.targetYield;
        assetQuery = assetQuery.gte('noi_yield', minYield);
      }

      const { data: matchedAssets } = await assetQuery;

      if (matchedAssets && matchedAssets.length > 0) {
        // Pick the top matching asset
        const topAsset = matchedAssets[0];
        matchingAsset = {
          id: topAsset.id,
          assetClass: topAsset.asset_class,
          country: topAsset.country,
          city: topAsset.city,
          priceRange: formatPriceRange(topAsset.asking_price),
          price: topAsset.asking_price,
          yieldRange: formatYieldRange(topAsset.noi_yield),
          yield: topAsset.noi_yield,
          investmentHighlights: topAsset.investment_highlights || [],
          areaSize: topAsset.total_area,
          description: topAsset.description,
        };
      }
    }

    // If no criteria-based match, get general available assets
    if (!matchingAsset) {
      const { data: generalAssets } = await supabase
        .from('assets')
        .select('*')
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(1);

      if (generalAssets && generalAssets.length > 0) {
        const topAsset = generalAssets[0];
        matchingAsset = {
          id: topAsset.id,
          assetClass: topAsset.asset_class,
          country: topAsset.country,
          city: topAsset.city,
          priceRange: formatPriceRange(topAsset.asking_price),
          price: topAsset.asking_price,
          yieldRange: formatYieldRange(topAsset.noi_yield),
          yield: topAsset.noi_yield,
          investmentHighlights: topAsset.investment_highlights || [],
          areaSize: topAsset.total_area,
          description: topAsset.description,
        };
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
      asset: matchingAsset,
      tier: (lead.outreach_tier || 1) as 1 | 2 | 3,
      followupNumber: (lead.current_tier_followup_count || 0) as 0 | 1 | 2 | 3 | 4,
      messageType,
      previousMessages,
      inboundMessage,
      sender: {
        name: 'Investment Team',
        title: 'Investment Director',
        company: 'CRE Platform',
      },
    };

    // Generate reply
    const generatedMessage = await generator.generateMessage(context);

    // Save as draft message
    const { data: savedMessage, error: saveError } = await supabase
      .from('outreach_messages')
      .insert({
        lead_id: lead_id,
        message_type: 'linkedin',
        direction: 'outbound',
        content: generatedMessage.content,
        tier_number: lead.outreach_tier || 1,
        followup_number: lead.current_tier_followup_count || 0,
        status: 'draft',
        created_by: user.id,
      })
      .select()
      .single();

    if (saveError) {
      console.error('Error saving message:', saveError);
      return NextResponse.json({ error: 'Failed to save message' }, { status: 500 });
    }

    // Update lead's draft_reply_msg field
    await supabase
      .from('leads')
      .update({ draft_reply_msg: generatedMessage.content })
      .eq('id', lead_id);

    // Update lead based on analysis
    const updates: any = {};
    const newTags = [...(lead.getsales_tags || [])];

    if (analysis.extractedData?.investmentCriteria) {
      updates.investment_criteria = analysis.extractedData.investmentCriteria;
      if (!newTags.includes('investment_criteria_true')) {
        newTags.push('investment_criteria_true');
      }
    }

    if (analysis.intent === 'rejection_service') {
      updates.status = 'OPTED_OUT';
      if (!newTags.includes('opted_out')) {
        newTags.push('opted_out');
      }
    }

    if (analysis.extractedData?.email) {
      updates.email = analysis.extractedData.email;
      if (!newTags.includes('viaEmail')) {
        newTags.push('viaEmail');
      }
    }

    if (Object.keys(updates).length > 0 || newTags.length !== (lead.getsales_tags || []).length) {
      updates.getsales_tags = newTags;
      await supabase
        .from('leads')
        .update(updates)
        .eq('id', lead_id);
    }

    return NextResponse.json({
      message: savedMessage,
      generated: generatedMessage,
      analysis,
      nextAction: 'review_draft',
    });
  } catch (error) {
    console.error('Unexpected error in generate-reply:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
