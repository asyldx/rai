/**
 * 3-Tier Asset Rotation Engine
 *
 * Implements the logic for rotating assets across 3 tiers with follow-up sequences
 */

import { createClient } from '@/lib/supabase/server';

export interface RotationState {
  leadId: string;
  currentTier: 1 | 2 | 3;
  currentFollowup: 0 | 1 | 2 | 3 | 4;
  nextAction: 'send_initial' | 'send_followup' | 'pivot_tier' | 'channel_switch' | 'mark_dormant';
  nextAssetId?: string;
  shouldSend: boolean;
  reasoning: string;
}

export interface RotationConfig {
  maxFollowupsPerTier: number;
  followupDays: number[];
  maxTiers: number;
}

const DEFAULT_CONFIG: RotationConfig = {
  maxFollowupsPerTier: 4,
  followupDays: [3, 7, 14, 21],
  maxTiers: 3,
};

/**
 * Rotation Engine Class
 */
export class RotationEngine {
  private config: RotationConfig;

  constructor(config?: Partial<RotationConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Evaluate the current state of a lead and determine next action
   */
  async evaluateLeadState(leadId: string): Promise<RotationState> {
    const supabase = await createClient();

    // Fetch lead with message history
    const { data: lead, error } = await supabase
      .from('leads')
      .select(
        `
        *,
        messages:outreach_messages(*)
      `
      )
      .eq('id', leadId)
      .single();

    if (error || !lead) {
      throw new Error('Lead not found');
    }

    const currentTier = lead.outreach_tier as 1 | 2 | 3;
    const currentFollowup = lead.current_tier_followup_count as 0 | 1 | 2 | 3 | 4;

    // Check if lead has opted out
    if (lead.status === 'OPTED_OUT') {
      return {
        leadId,
        currentTier,
        currentFollowup,
        nextAction: 'mark_dormant',
        shouldSend: false,
        reasoning: 'Lead has opted out',
      };
    }

    // Check if lead has replied recently
    if (lead.last_reply_at) {
      const daysSinceReply = this.getDaysSince(lead.last_reply_at);
      if (daysSinceReply < 7) {
        return {
          leadId,
          currentTier,
          currentFollowup,
          nextAction: 'send_followup',
          shouldSend: false,
          reasoning: 'Waiting for lead to respond to recent reply',
        };
      }
    }

    // Check if we should send a follow-up
    if (currentFollowup < this.config.maxFollowupsPerTier) {
      const daysSinceLastMessage = lead.last_message_at
        ? this.getDaysSince(lead.last_message_at)
        : 999;

      const requiredDays = this.config.followupDays[currentFollowup] || 0;

      if (currentFollowup === 0 || daysSinceLastMessage >= requiredDays) {
        return {
          leadId,
          currentTier,
          currentFollowup,
          nextAction: currentFollowup === 0 ? 'send_initial' : 'send_followup',
          shouldSend: true,
          reasoning:
            currentFollowup === 0
              ? `Ready to send initial Tier ${currentTier} message`
              : `${daysSinceLastMessage} days since last message (required: ${requiredDays})`,
        };
      } else {
        return {
          leadId,
          currentTier,
          currentFollowup,
          nextAction: 'send_followup',
          shouldSend: false,
          reasoning: `Waiting ${requiredDays - daysSinceLastMessage} more days before next follow-up`,
        };
      }
    }

    // All follow-ups for current tier exhausted
    if (currentTier < this.config.maxTiers) {
      // Pivot to next tier
      return {
        leadId,
        currentTier,
        currentFollowup,
        nextAction: 'pivot_tier',
        shouldSend: true,
        reasoning: `All follow-ups exhausted for Tier ${currentTier}, pivoting to Tier ${currentTier + 1}`,
      };
    }

    // All tiers exhausted - offer channel switch or mark dormant
    if (lead.preferred_channel === 'linkedin') {
      return {
        leadId,
        currentTier,
        currentFollowup,
        nextAction: 'channel_switch',
        shouldSend: true,
        reasoning: 'All tiers exhausted, offering email channel switch',
      };
    } else {
      return {
        leadId,
        currentTier,
        currentFollowup,
        nextAction: 'mark_dormant',
        shouldSend: true,
        reasoning: 'All tiers and channels exhausted, sending goodbye message',
      };
    }
  }

  /**
   * Execute the next action for a lead
   */
  async executeNextAction(leadId: string): Promise<{
    success: boolean;
    action: string;
    messageId?: string;
    error?: string;
  }> {
    const state = await this.evaluateLeadState(leadId);

    if (!state.shouldSend) {
      return {
        success: false,
        action: state.nextAction,
        error: state.reasoning,
      };
    }

    const supabase = await createClient();

    try {
      switch (state.nextAction) {
        case 'send_initial':
        case 'send_followup':
          // Generate and send message via API
          // This would typically call the /api/outreach/messages/generate endpoint
          return {
            success: true,
            action: state.nextAction,
          };

        case 'pivot_tier':
          // Increment tier and reset follow-up count
          await supabase
            .from('leads')
            .update({
              outreach_tier: state.currentTier + 1,
              current_tier_followup_count: 0,
            })
            .eq('id', leadId);

          return {
            success: true,
            action: 'pivot_tier',
          };

        case 'channel_switch':
          // Send channel switch offer message
          return {
            success: true,
            action: 'channel_switch',
          };

        case 'mark_dormant':
          // Mark lead as dormant and send goodbye
          await supabase
            .from('leads')
            .update({
              status: 'DORMANT',
            })
            .eq('id', leadId);

          // Add dormant tag
          const { data: lead } = await supabase
            .from('leads')
            .select('getsales_tags')
            .eq('id', leadId)
            .single();

          if (lead) {
            const tags = lead.getsales_tags || [];
            if (!tags.includes('dormant')) {
              tags.push('dormant');
              await supabase.from('leads').update({ getsales_tags: tags }).eq('id', leadId);
            }
          }

          return {
            success: true,
            action: 'mark_dormant',
          };

        default:
          return {
            success: false,
            action: state.nextAction,
            error: 'Unknown action',
          };
      }
    } catch (error) {
      return {
        success: false,
        action: state.nextAction,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Process multiple leads in batch
   */
  async processBatch(leadIds: string[]): Promise<{
    processed: number;
    succeeded: number;
    failed: number;
    results: Array<{ leadId: string; success: boolean; action: string; error?: string }>;
  }> {
    const results = [];
    let succeeded = 0;
    let failed = 0;

    for (const leadId of leadIds) {
      try {
        const result = await this.executeNextAction(leadId);
        results.push({ leadId, ...result });

        if (result.success) {
          succeeded++;
        } else {
          failed++;
        }

        // Rate limiting: wait 500ms between leads
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (error) {
        results.push({
          leadId,
          success: false,
          action: 'error',
          error: error instanceof Error ? error.message : 'Unknown error',
        });
        failed++;
      }
    }

    return {
      processed: leadIds.length,
      succeeded,
      failed,
      results,
    };
  }

  /**
   * Get leads ready for action
   */
  async getLeadsReadyForAction(
    status?: string[],
    outreachMode?: string
  ): Promise<string[]> {
    const supabase = await createClient();

    let query = supabase.from('leads').select('id');

    // Filter by status
    if (status && status.length > 0) {
      query = query.in('status', status);
    } else {
      query = query.in('status', ['NEW', 'QUALIFYING']);
    }

    // Filter by outreach mode
    if (outreachMode) {
      query = query.eq('outreach_mode', outreachMode);
    }

    const { data: leads, error } = await query;

    if (error || !leads) {
      return [];
    }

    // Evaluate each lead and filter those ready for action
    const readyLeads: string[] = [];

    for (const lead of leads) {
      try {
        const state = await this.evaluateLeadState(lead.id);
        if (state.shouldSend) {
          readyLeads.push(lead.id);
        }
      } catch (error) {
        console.error(`Error evaluating lead ${lead.id}:`, error);
      }
    }

    return readyLeads;
  }

  /**
   * Helper: Calculate days since a timestamp
   */
  private getDaysSince(timestamp: string): number {
    const now = new Date();
    const then = new Date(timestamp);
    const diffMs = now.getTime() - then.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    return diffDays;
  }
}

/**
 * Singleton instance
 */
let rotationEngine: RotationEngine | null = null;

export function getRotationEngine(config?: Partial<RotationConfig>): RotationEngine {
  if (!rotationEngine) {
    rotationEngine = new RotationEngine(config);
  }
  return rotationEngine;
}

/**
 * Helper function to get next asset for a lead based on tier
 */
export async function getNextAssetForLead(
  leadId: string,
  tierNumber: number
): Promise<any | null> {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc('get_next_asset_for_lead', {
    p_lead_id: leadId,
    p_tier_number: tierNumber,
  });

  if (error || !data || data.length === 0) {
    return null;
  }

  // Get full asset details
  const assetId = data[0].asset_id;
  const { data: asset } = await supabase
    .from('assets')
    .select('*')
    .eq('id', assetId)
    .single();

  return asset;
}

/**
 * Helper function to record asset being shared with a lead
 */
export async function recordAssetShared(
  leadId: string,
  assetId: string,
  tierNumber: number
): Promise<void> {
  const supabase = await createClient();

  await supabase.from('lead_asset_history').insert({
    lead_id: leadId,
    asset_id: assetId,
    tier_number: tierNumber,
  });
}
