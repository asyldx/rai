/**
 * GetSales.io API Integration
 *
 * Provides integration with GetSales.io for LinkedIn outreach automation.
 * Supports both semi-automatic and fully-automatic modes.
 *
 * @see https://getsales.io/api-docs
 */

// Types
export interface GetSalesConfig {
  apiKey: string;
  baseUrl?: string;
}

export interface GetSalesContact {
  id: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  email?: string;
  linkedinUrl?: string;
  company?: string;
  title?: string;
  location?: string;
  customFields?: Record<string, any>;
  tags?: string[];
  automationId?: string;
  lastMessageAt?: string;
  lastReplyAt?: string;
  status?: 'NEW' | 'IN_PROGRESS' | 'REPLIED' | 'UNRESPONSIVE' | 'OPTED_OUT';
}

export interface GetSalesMessage {
  id: string;
  contactId: string;
  direction: 'outbound' | 'inbound';
  content: string;
  timestamp: string;
  status: 'draft' | 'pending' | 'sent' | 'delivered' | 'read' | 'failed';
  channel: 'linkedin' | 'email';
}

export interface GetSalesAutomation {
  id: string;
  name: string;
  status: 'active' | 'paused' | 'archived';
  totalContacts: number;
  messagesPerDay: number;
  createdAt: string;
}

export interface GetSalesMessagePayload {
  contactId: string;
  content: string;
  isDraft?: boolean; // If true, saves as draft instead of sending
}

export interface GetSalesWebhookPayload {
  event: 'message.received' | 'message.sent' | 'contact.replied' | 'contact.opted_out';
  contactId: string;
  messageId?: string;
  message?: string;
  timestamp: string;
}

// Error class
export class GetSalesError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public response?: any
  ) {
    super(message);
    this.name = 'GetSalesError';
  }
}

/**
 * GetSales API Client
 */
export class GetSalesClient {
  private apiKey: string;
  private baseUrl: string;
  private leadsBaseUrl: string;
  private flowsBaseUrl: string;

  constructor(config: GetSalesConfig) {
    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl || 'https://amazing.getsales.io';
    this.leadsBaseUrl = `${this.baseUrl}/leads/api`;
    this.flowsBaseUrl = `${this.baseUrl}/flows/api`;
  }

  /**
   * Make authenticated API request
   */
  private async request<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    fullUrl: string,
    data?: any
  ): Promise<T> {
    try {
      console.log(`[GetSales] ${method} ${fullUrl}`, data ? { payload: data } : '');

      const response = await fetch(fullUrl, {
        method,
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: data ? JSON.stringify(data) : undefined,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        console.error(`[GetSales] Error ${response.status}:`, errorData);
        throw new GetSalesError(
          errorData?.message || `GetSales API error: ${response.statusText}`,
          response.status,
          errorData
        );
      }

      const result = await response.json();
      console.log(`[GetSales] Success:`, { status: response.status, hasData: !!result.data });
      // GetSales wraps responses in {data: [...]}
      return (result.data !== undefined ? result.data : result) as T;
    } catch (error) {
      if (error instanceof GetSalesError) {
        throw error;
      }
      throw new GetSalesError(
        `Network error: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  // ===============================
  // Contacts API
  // ===============================

  /**
   * Get all leads/contacts
   */
  async getLeads(params?: { limit?: number; offset?: number }): Promise<GetSalesContact[]> {
    const query = new URLSearchParams();
    if (params?.limit) query.set('limit', params.limit.toString());
    if (params?.offset) query.set('offset', params.offset.toString());

    const url = `${this.leadsBaseUrl}/leads${query.toString() ? '?' + query.toString() : ''}`;
    return this.request<GetSalesContact[]>('GET', url);
  }

  /**
   * Get all contacts from an automation
   */
  async getAutomationContacts(automationId: string): Promise<GetSalesContact[]> {
    // Use the leads endpoint with filtering
    return this.getLeads();
  }

  /**
   * Get a specific contact by ID
   */
  async getContact(contactId: string): Promise<GetSalesContact> {
    return this.request<GetSalesContact>(
      'GET',
      `${this.leadsBaseUrl}/leads/${contactId}`
    );
  }

  /**
   * Upsert a lead (create or update)
   */
  async upsertLead(data: {
    list_uuid: string;
    first_name?: string;
    last_name?: string;
    email?: string;
    linkedin_id?: string;
    company?: string;
    title?: string;
  }): Promise<GetSalesContact> {
    return this.request<GetSalesContact>(
      'POST',
      `${this.leadsBaseUrl}/leads/upsert`,
      data
    );
  }

  /**
   * Update contact custom fields (placeholder - may need to use upsert)
   */
  async updateContactCustomFields(
    contactId: string,
    customFields: Record<string, any>
  ): Promise<GetSalesContact> {
    // This may need to be implemented differently based on actual API
    return this.request<GetSalesContact>(
      'PUT',
      `${this.leadsBaseUrl}/leads/${contactId}`,
      customFields
    );
  }

  /**
   * Add tags to a contact
   */
  async addContactTags(contactId: string, tags: string[]): Promise<GetSalesContact> {
    return this.request<GetSalesContact>(
      'POST',
      `${this.leadsBaseUrl}/leads/${contactId}/tags`,
      { tags }
    );
  }

  /**
   * Remove tags from a contact
   */
  async removeContactTags(contactId: string, tags: string[]): Promise<GetSalesContact> {
    return this.request<GetSalesContact>(
      'DELETE',
      `${this.leadsBaseUrl}/leads/${contactId}/tags`,
      { tags }
    );
  }

  /**
   * Update contact status
   */
  async updateContactStatus(
    contactId: string,
    status: GetSalesContact['status']
  ): Promise<GetSalesContact> {
    return this.request<GetSalesContact>(
      'PUT',
      `${this.leadsBaseUrl}/leads/${contactId}/status`,
      { status }
    );
  }

  // ===============================
  // Messages API
  // ===============================

  /**
   * Get LinkedIn messages with optional filters
   */
  async getLinkedInMessages(params?: {
    limit?: number;
    offset?: number;
    lead_uuid?: string;
    sender_profile_uuid?: string;
  }): Promise<GetSalesMessage[]> {
    const query = new URLSearchParams();
    if (params?.limit) query.set('limit', params.limit.toString());
    if (params?.offset) query.set('offset', params.offset.toString());
    if (params?.lead_uuid) query.set('lead_uuid', params.lead_uuid);
    if (params?.sender_profile_uuid) query.set('sender_profile_uuid', params.sender_profile_uuid);

    const url = `${this.flowsBaseUrl}/linkedin-messages${query.toString() ? '?' + query.toString() : ''}`;
    return this.request<GetSalesMessage[]>('GET', url);
  }

  /**
   * Get message history for a contact
   */
  async getContactMessages(contactId: string): Promise<GetSalesMessage[]> {
    return this.getLinkedInMessages({ lead_uuid: contactId });
  }

  /**
   * Send a LinkedIn message
   * @param payload Message data
   * @param automationMode 'manual' for approval queue, 'auto' for immediate send
   */
  async sendMessage(
    payload: {
      sender_profile_uuid: string;
      lead_uuid: string;
      text: string;
    },
    automationMode: 'manual' | 'auto' = 'manual'
  ): Promise<GetSalesMessage> {
    return this.request<GetSalesMessage>(
      'POST',
      `${this.flowsBaseUrl}/linkedin-messages`,
      {
        ...payload,
        automation: automationMode
      }
    );
  }

  /**
   * Send an email via GetSales
   * @param payload Email data
   */
  async sendEmail(payload: {
    sender_profile_uuid: string;
    lead_uuid: string;
    subject: string;
    text: string;
  }): Promise<GetSalesMessage> {
    return this.request<GetSalesMessage>(
      'POST',
      `${this.flowsBaseUrl}/emails`,
      payload
    );
  }

  /**
   * Create a draft message (Semi-Automatic mode)
   * This saves the message to a custom field for admin review
   */
  async createDraftMessage(contactId: string, content: string): Promise<GetSalesContact> {
    return this.updateContactCustomFields(contactId, {
      draft_reply_msg: content,
      draft_created_at: new Date().toISOString(),
    });
  }

  /**
   * Approve and send a draft message
   */
  async approveDraftMessage(contactId: string, draftContent: string): Promise<GetSalesMessage> {
    // Send the message
    const message = await this.sendMessage({
      contactId,
      content: draftContent,
    });

    // Clear the draft custom field
    await this.updateContactCustomFields(contactId, {
      draft_reply_msg: null,
      draft_created_at: null,
    });

    return message;
  }

  // ===============================
  // Automations API
  // ===============================

  /**
   * Get automation details
   */
  async getAutomation(automationId: string): Promise<GetSalesAutomation> {
    return this.request<GetSalesAutomation>(
      'GET',
      `/automations/${automationId}`
    );
  }

  /**
   * List all automations
   */
  async listAutomations(): Promise<GetSalesAutomation[]> {
    return this.request<GetSalesAutomation[]>(
      'GET',
      `/automations`
    );
  }

  /**
   * Pause an automation
   */
  async pauseAutomation(automationId: string): Promise<GetSalesAutomation> {
    return this.request<GetSalesAutomation>(
      'PUT',
      `/automations/${automationId}/pause`
    );
  }

  /**
   * Resume an automation
   */
  async resumeAutomation(automationId: string): Promise<GetSalesAutomation> {
    return this.request<GetSalesAutomation>(
      'PUT',
      `/automations/${automationId}/resume`
    );
  }

  /**
   * Stop automation for a specific contact (for opt-outs)
   */
  async stopContactAutomation(contactId: string): Promise<void> {
    await this.request(
      'POST',
      `/contacts/${contactId}/stop-automation`
    );
  }

  // ===============================
  // Bulk Operations
  // ===============================

  /**
   * Sync all contacts from an automation to local database
   * This is used by the admin "Automation Sync" function
   */
  async syncAutomationContacts(
    automationId: string,
    options?: {
      onProgress?: (current: number, total: number) => void;
      fetchMessages?: boolean;
    }
  ): Promise<{
    contacts: GetSalesContact[];
    messages: Record<string, GetSalesMessage[]>;
  }> {
    const contacts = await this.getAutomationContacts(automationId);
    const messages: Record<string, GetSalesMessage[]> = {};

    if (options?.fetchMessages) {
      for (let i = 0; i < contacts.length; i++) {
        const contact = contacts[i];
        messages[contact.id] = await this.getContactMessages(contact.id);

        if (options.onProgress) {
          options.onProgress(i + 1, contacts.length);
        }

        // Rate limiting: wait 200ms between requests
        await new Promise(resolve => setTimeout(resolve, 200));
      }
    }

    return { contacts, messages };
  }
}

/**
 * Singleton instance factory
 */
let getsalesClient: GetSalesClient | null = null;

export function getGetSalesClient(): GetSalesClient {
  if (!getsalesClient) {
    const apiKey = process.env.GETSALES_API_KEY;

    if (!apiKey) {
      throw new Error('GETSALES_API_KEY environment variable is not set');
    }

    getsalesClient = new GetSalesClient({
      apiKey,
      baseUrl: process.env.GETSALES_API_URL,
    });
  }

  return getsalesClient;
}

/**
 * Webhook signature verification
 */
export function verifyGetSalesWebhook(
  payload: string,
  signature: string,
  secret: string
): boolean {
  // Implement HMAC signature verification
  // This is a placeholder - actual implementation depends on GetSales webhook spec
  const crypto = require('crypto');
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');

  return signature === expectedSignature;
}

/**
 * Helper to extract email from message content
 */
export function extractEmailFromMessage(message: string): string | null {
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
  const match = message.match(emailRegex);
  return match ? match[0] : null;
}

/**
 * Helper to detect opt-out intent
 */
export function detectOptOutIntent(message: string): boolean {
  const optOutPhrases = [
    'not interested',
    'remove me',
    'unsubscribe',
    'stop contacting',
    'don\'t contact',
    'no longer interested',
    'opt out',
    'opt-out',
  ];

  const lowerMessage = message.toLowerCase();
  return optOutPhrases.some(phrase => lowerMessage.includes(phrase));
}

/**
 * Helper to detect specific rejection (geography, asset class)
 */
export function detectSpecificRejection(message: string): {
  type: 'geography' | 'asset_class' | null;
  value: string | null;
} {
  const lowerMessage = message.toLowerCase();

  // Common geography rejections
  const geographyPatterns = [
    /not interested in (.+?)(?:\s|$|\.)/,
    /don't (?:invest|focus) (?:in|on) (.+?)(?:\s|$|\.)/,
    /(?:avoid|exclude) (.+?) (?:market|region|country)/,
  ];

  for (const pattern of geographyPatterns) {
    const match = lowerMessage.match(pattern);
    if (match) {
      return { type: 'geography', value: match[1].trim() };
    }
  }

  // Common asset class rejections
  const assetClassPatterns = [
    /not interested in (.+?)(?:\s|$|\.)/,
    /don't (?:invest|focus) (?:in|on) (.+?)(?:\s|$|\.)/,
    /no (.+?) (?:properties|assets)/,
  ];

  const assetClasses = ['office', 'retail', 'industrial', 'multifamily', 'residential', 'hotel', 'land'];

  for (const pattern of assetClassPatterns) {
    const match = lowerMessage.match(pattern);
    if (match) {
      const value = match[1].trim();
      if (assetClasses.some(ac => value.includes(ac))) {
        return { type: 'asset_class', value };
      }
    }
  }

  return { type: null, value: null };
}
