/**
 * AI Message Generation Service for Outreach Module
 *
 * Generates personalized outreach messages using OpenAI GPT-4
 * based on the outreach playbook and lead/asset context.
 */

import OpenAI from 'openai';
import { createClient } from '@/lib/supabase/server';
import fs from 'fs/promises';
import path from 'path';

// Types
export interface MessageContext {
  lead: {
    id: string;
    firstName?: string;
    lastName?: string;
    fullName?: string;
    company?: string;
    title?: string;
    investmentCriteria?: any;
  };
  asset?: {
    id: string;
    assetClass: string;
    country: string;
    city?: string;
    priceRange: string;
    yieldRange?: string;
    investmentHighlights?: string[];
    areaSize?: number;
  };
  tier: 1 | 2 | 3;
  followupNumber: 0 | 1 | 2 | 3 | 4;
  messageType: 'initial' | 'followup' | 'pivot_geography' | 'pivot_asset' | 'channel_switch' | 'goodbye' | 'criteria_request' | 'criteria_confirm';
  previousMessages?: string[];
  inboundMessage?: string;
  sender?: {
    name: string;
    title: string;
    company: string;
  };
}

export interface GeneratedMessage {
  content: string;
  suggestedTags?: string[];
  confidence: number;
  reasoning?: string;
}

/**
 * AI Message Generator Class
 */
export class OutreachMessageGenerator {
  private openai: OpenAI;
  private playbook: string | null = null;

  constructor() {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY environment variable is not set');
    }

    this.openai = new OpenAI({ apiKey });
  }

  /**
   * Load the outreach playbook from database or file
   */
  private async loadPlaybook(): Promise<string> {
    if (this.playbook) {
      return this.playbook;
    }

    try {
      // Try to load from database first
      const supabase = await createClient();
      const { data, error } = await supabase
        .from('outreach_configs')
        .select('content')
        .eq('key', 'primary_playbook')
        .single();

      if (data && !error) {
        this.playbook = data.content;
        return this.playbook;
      }
    } catch (error) {
      console.warn('Could not load playbook from database, falling back to file');
    }

    // Fallback to file
    const playbookPath = path.join(process.cwd(), 'src/lib/outreach/outreach_playbook.md');
    this.playbook = await fs.readFile(playbookPath, 'utf-8');
    return this.playbook;
  }

  /**
   * Generate a message based on context
   */
  async generateMessage(context: MessageContext): Promise<GeneratedMessage> {
    const playbook = await this.loadPlaybook();

    // Build the prompt
    const prompt = this.buildPrompt(context, playbook);

    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: `You are an AI assistant specialized in generating professional, institutional-grade outreach messages for commercial real estate investment opportunities. Your messages must be concise, professional, and strictly follow the playbook guidance provided.

IMPORTANT RULES:
1. Only share Level 0 (teaser) information - no specific addresses or sensitive details
2. Keep messages brief and scannable (3-5 sentences max for initial outreach)
3. Maintain professional, institutional tone
4. Personalize with lead's name and context
5. Include clear call-to-action
6. Never be pushy or use salesy language
7. Respect the tier and follow-up sequence logic

Your response MUST be valid JSON in this exact format:
{
  "content": "The message content here",
  "suggestedTags": ["tag1", "tag2"],
  "confidence": 0.95,
  "reasoning": "Brief explanation of approach"
}`,
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 1000,
      });

      let responseText = completion.choices[0].message.content?.trim() || '{}';

      // Remove markdown code blocks if present
      if (responseText.startsWith('```json')) {
        responseText = responseText.replace(/^```json\s*\n?/, '').replace(/\n?```\s*$/, '');
      } else if (responseText.startsWith('```')) {
        responseText = responseText.replace(/^```\s*\n?/, '').replace(/\n?```\s*$/, '');
      }

      // Parse the JSON response
      const parsed = JSON.parse(responseText);

      return {
        content: parsed.content || '',
        suggestedTags: parsed.suggestedTags || [],
        confidence: parsed.confidence || 0.5,
        reasoning: parsed.reasoning || '',
      };
    } catch (error) {
      console.error('Error generating message:', error);
      throw new Error(`Failed to generate message: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Build the prompt for the AI
   */
  private buildPrompt(context: MessageContext, playbook: string): string {
    const {
      lead,
      asset,
      tier,
      followupNumber,
      messageType,
      previousMessages,
      inboundMessage,
      sender,
    } = context;

    let prompt = `# Outreach Playbook\n\n${playbook}\n\n---\n\n`;

    prompt += `# Current Task\n\n`;
    prompt += `Generate a ${messageType} message for:\n\n`;

    // Lead information
    prompt += `## Lead Information\n`;
    prompt += `- Name: ${lead.firstName || lead.fullName || 'there'}\n`;
    if (lead.company) prompt += `- Company: ${lead.company}\n`;
    if (lead.title) prompt += `- Title: ${lead.title}\n`;
    if (lead.investmentCriteria) {
      prompt += `- Investment Criteria: ${JSON.stringify(lead.investmentCriteria, null, 2)}\n`;
    }
    prompt += `\n`;

    // Asset information (if applicable)
    if (asset) {
      prompt += `## Asset Information (Level 0 Only)\n`;
      prompt += `- Asset Class: ${asset.assetClass}\n`;
      prompt += `- Geography: ${asset.city || asset.country}\n`;
      prompt += `- Price Range: ${asset.priceRange}\n`;
      if (asset.yieldRange) prompt += `- Yield Range: ${asset.yieldRange}\n`;
      if (asset.areaSize) prompt += `- Approximate Size: ${Math.round(asset.areaSize)} sqm\n`;
      if (asset.investmentHighlights && asset.investmentHighlights.length > 0) {
        prompt += `- Investment Highlights:\n`;
        asset.investmentHighlights.slice(0, 3).forEach(highlight => {
          prompt += `  • ${highlight}\n`;
        });
      }
      prompt += `\n`;
    }

    // Message context
    prompt += `## Message Context\n`;
    prompt += `- Tier: ${tier} (${tier === 1 ? 'Primary Asset' : tier === 2 ? 'Geographic Pivot' : 'Alternative Pivot'})\n`;
    prompt += `- Follow-up Number: ${followupNumber} ${followupNumber === 0 ? '(Initial)' : `(Day ${[3, 7, 14, 21][followupNumber - 1]})`}\n`;
    prompt += `- Message Type: ${messageType}\n`;
    prompt += `\n`;

    // Previous conversation
    if (previousMessages && previousMessages.length > 0) {
      prompt += `## Previous Messages (Context)\n`;
      previousMessages.slice(-3).forEach((msg, idx) => {
        prompt += `${idx + 1}. ${msg}\n\n`;
      });
    }

    // Inbound message (if responding)
    if (inboundMessage) {
      prompt += `## Inbound Message to Respond To\n`;
      prompt += `"${inboundMessage}"\n\n`;
    }

    // Sender information
    if (sender) {
      prompt += `## Sender Information\n`;
      prompt += `- Name: ${sender.name}\n`;
      prompt += `- Title: ${sender.title}\n`;
      prompt += `- Company: ${sender.company}\n`;
      prompt += `\n`;
    }

    // Instructions
    prompt += `## Instructions\n\n`;
    prompt += `Using the playbook above and the context provided, generate a professional outreach message.\n\n`;

    switch (messageType) {
      case 'initial':
        prompt += `This is the first message in Tier ${tier}. ${tier === 1 ? 'Introduce the asset and gauge interest.' : tier === 2 ? 'Pivot to a different geography and re-engage.' : 'Pivot to a different asset class for final attempt.'}\n`;
        break;
      case 'followup':
        prompt += `This is follow-up #${followupNumber}. Be respectful, brief, and avoid being pushy. ${followupNumber === 4 ? 'This is the last follow-up for this tier.' : ''}\n`;
        if (asset) {
          prompt += `IMPORTANT: Include a brief mention of the available asset in your response. Present it as a relevant opportunity that matches their interests or criteria. Keep it concise - just 2-3 sentences about the asset.\n`;
        }
        break;
      case 'pivot_geography':
        prompt += `The lead hasn't responded to Tier 1. Introduce a new asset in a different geography.\n`;
        break;
      case 'pivot_asset':
        prompt += `The lead hasn't responded to Tier 2. Introduce a different type of asset as a final attempt.\n`;
        break;
      case 'channel_switch':
        prompt += `All 3 tiers are exhausted. Offer to switch to email communication.\n`;
        break;
      case 'goodbye':
        prompt += `Send a polite goodbye message and mark lead as dormant. Leave the door open for future contact.\n`;
        break;
      case 'criteria_request':
        prompt += `The lead rejected the specific asset. Ask for their investment criteria politely.\n`;
        break;
      case 'criteria_confirm':
        prompt += `The lead shared their criteria. Confirm understanding and thank them.\n`;
        break;
    }

    prompt += `\n**IMPORTANT:** Only include Level 0 information. Do NOT include specific addresses, tenant names, or detailed financials.\n`;
    prompt += `\nReturn your response as JSON with: content, suggestedTags, confidence, and reasoning.`;

    return prompt;
  }

  /**
   * Analyze an inbound message and determine intent
   */
  async analyzeInboundMessage(message: string, leadContext: any): Promise<{
    intent: 'interest' | 'rejection_specific' | 'rejection_service' | 'criteria_shared' | 'email_provided' | 'question' | 'neutral';
    extractedData?: {
      email?: string;
      investmentCriteria?: {
        budgetMin?: number;
        budgetMax?: number;
        geographies?: string[];
        assetClasses?: string[];
        targetYield?: number;
      };
      rejectionReason?: string;
    };
    confidence: number;
    suggestedAction: string;
  }> {
    const playbook = await this.loadPlaybook();

    const prompt = `# Outreach Playbook\n\n${playbook}\n\n---\n\n# Task: Analyze Inbound Message\n\nAnalyze the following message from a lead and determine their intent:\n\n**Lead Message:**\n"${message}"\n\n**Lead Context:**\n${JSON.stringify(leadContext, null, 2)}\n\n**Instructions:**\n1. Determine the primary intent (interest, rejection_specific, rejection_service, criteria_shared, email_provided, question, neutral)\n2. Extract any structured data (email, investment criteria, rejection reasons)\n3. Suggest the appropriate next action based on the playbook\n\n**Return JSON format:**\n{\n  "intent": "one of the intent types",\n  "extractedData": {\n    "email": "if email found",\n    "investmentCriteria": {\n      "budgetMin": number,\n      "budgetMax": number,\n      "geographies": ["array"],\n      "assetClasses": ["array"],\n      "targetYield": number\n    },\n    "rejectionReason": "if rejected"\n  },\n  "confidence": 0.0 to 1.0,\n  "suggestedAction": "what to do next"\n}`;

    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: 'You are an AI assistant specialized in analyzing inbound messages for commercial real estate outreach. Return valid JSON only.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.3,
        max_tokens: 800,
      });

      let responseText = completion.choices[0].message.content?.trim() || '{}';

      // Remove markdown code blocks if present
      if (responseText.startsWith('```json')) {
        responseText = responseText.replace(/^```json\s*\n?/, '').replace(/\n?```\s*$/, '');
      } else if (responseText.startsWith('```')) {
        responseText = responseText.replace(/^```\s*\n?/, '').replace(/\n?```\s*$/, '');
      }

      return JSON.parse(responseText);
    } catch (error) {
      console.error('Error analyzing message:', error);
      return {
        intent: 'neutral',
        confidence: 0,
        suggestedAction: 'Manual review required',
      };
    }
  }

  /**
   * Generate asset teaser (L0) text for use in messages
   */
  async generateAssetTeaser(asset: any): Promise<string> {
    const prompt = `Generate a brief, professional Level 0 asset teaser (2-3 sentences) for use in a LinkedIn outreach message.

**Asset Information:**
- Asset Class: ${asset.assetClass}
- Location: ${asset.city || asset.country}
- Price: ${asset.priceRange}
- Yield: ${asset.yieldRange || 'N/A'}
- Key Highlights: ${asset.investmentHighlights?.join(', ') || 'Prime location, stable cash flow'}

**Requirements:**
- Institutional, professional tone
- Brief and scannable (50-80 words max)
- Focus on investment appeal
- NO specific addresses or tenant names
- General location only (city/region)

Return ONLY the teaser text, no JSON or extra formatting.`;

    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: 'You are a commercial real estate copywriter. Generate concise, professional asset teasers.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 200,
      });

      return completion.choices[0].message.content?.trim() || '';
    } catch (error) {
      console.error('Error generating teaser:', error);
      // Fallback to template-based teaser
      return `${asset.assetClass} opportunity in ${asset.city || asset.country}. ${asset.priceRange} price range with ${asset.yieldRange || 'attractive'} returns. ${asset.investmentHighlights?.[0] || 'Prime institutional-grade asset'}.`;
    }
  }
}

/**
 * Singleton instance
 */
let generatorInstance: OutreachMessageGenerator | null = null;

export function getOutreachMessageGenerator(): OutreachMessageGenerator {
  if (!generatorInstance) {
    generatorInstance = new OutreachMessageGenerator();
  }
  return generatorInstance;
}

/**
 * Helper function to format price range
 */
export function formatPriceRange(price?: number): string {
  if (!price) return 'Price on request';

  if (price < 1000000) {
    return `Under €${Math.round(price / 1000)}K`;
  } else if (price < 5000000) {
    return '€1M - €5M';
  } else if (price < 10000000) {
    return '€5M - €10M';
  } else if (price < 25000000) {
    return '€10M - €25M';
  } else {
    return 'Over €25M';
  }
}

/**
 * Helper function to format yield range
 */
export function formatYieldRange(yield_value?: number): string {
  if (!yield_value) return 'Attractive returns';

  const lowerBound = Math.floor(yield_value);
  const upperBound = Math.ceil(yield_value);

  return `${lowerBound}% - ${upperBound}% net yield`;
}
