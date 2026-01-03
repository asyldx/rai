/**
 * Unipile API Integration
 *
 * Provides integration with Unipile for multi-channel messaging.
 * Supports Email, Telegram, and WhatsApp.
 *
 * @see https://developer.unipile.com/docs
 */

import { UnipileClient } from 'unipile-node-sdk';

// Types
export interface UnipileConfig {
  dsn: string;
  accessToken: string;
}

export interface UnipileAccount {
  id: string;
  provider: string;
  status: string;
  name?: string;
  email?: string;
}

export interface UnipileMessage {
  id: string;
  text: string;
  chat_id: string;
  timestamp: string;
  status: 'sent' | 'delivered' | 'failed';
}

export interface UnipileSendMessagePayload {
  account_id: string;
  attendees: Array<{
    identifier: string; // email, phone number, or user ID
    type?: 'email' | 'phone' | 'username';
  }>;
  text: string;
  provider_id?: string;
}

export interface UnipileEmailPayload {
  account_id: string;
  to: string[];
  subject: string;
  body: string;
  html?: boolean;
}

// Error class
export class UnipileError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public response?: any
  ) {
    super(message);
    this.name = 'UnipileError';
  }
}

/**
 * Unipile API Client Wrapper
 */
export class UnipileClientWrapper {
  private client: UnipileClient;
  private dsn: string;
  private accessToken: string;

  constructor(config: UnipileConfig) {
    this.dsn = config.dsn;
    this.accessToken = config.accessToken;

    // Initialize Unipile SDK client
    // The DSN should be in format: https://{YOUR_DSN}
    const baseUrl = config.dsn.startsWith('http') ? config.dsn : `https://${config.dsn}`;
    this.client = new UnipileClient(baseUrl, config.accessToken);
  }

  // ===============================
  // Account Management
  // ===============================

  /**
   * Get all connected accounts
   */
  async getAccounts(): Promise<UnipileAccount[]> {
    try {
      const accounts = await this.client.account.getAccounts();
      return accounts as UnipileAccount[];
    } catch (error) {
      throw new UnipileError(
        `Failed to get accounts: ${error instanceof Error ? error.message : 'Unknown error'}`,
        undefined,
        error
      );
    }
  }

  /**
   * Get account by ID
   */
  async getAccount(accountId: string): Promise<UnipileAccount> {
    try {
      const account = await this.client.account.getAccount({ account_id: accountId });
      return account as UnipileAccount;
    } catch (error) {
      throw new UnipileError(
        `Failed to get account: ${error instanceof Error ? error.message : 'Unknown error'}`,
        undefined,
        error
      );
    }
  }

  // ===============================
  // Email Messaging
  // ===============================

  /**
   * Send an email via Unipile
   */
  async sendEmail(payload: UnipileEmailPayload): Promise<UnipileMessage> {
    try {
      console.log('[Unipile] Sending email:', {
        account_id: payload.account_id,
        to: payload.to,
        subject: payload.subject,
      });

      // Use the messaging API to send email
      const result = await this.client.messaging.sendMessage({
        account_id: payload.account_id,
        attendees: payload.to.map(email => ({
          identifier: email,
          type: 'email' as const,
        })),
        text: payload.body,
        // If HTML is supported, we might need to use a different field
        // For now, using text as the body
      });

      console.log('[Unipile] Email sent successfully:', result);
      return result as UnipileMessage;
    } catch (error) {
      console.error('[Unipile] Error sending email:', error);
      throw new UnipileError(
        `Failed to send email: ${error instanceof Error ? error.message : 'Unknown error'}`,
        undefined,
        error
      );
    }
  }

  // ===============================
  // Telegram Messaging
  // ===============================

  /**
   * Send a Telegram message via Unipile
   */
  async sendTelegramMessage(payload: {
    account_id: string;
    recipient: string; // Telegram username or phone number
    text: string;
  }): Promise<UnipileMessage> {
    try {
      console.log('[Unipile] Sending Telegram message:', {
        account_id: payload.account_id,
        recipient: payload.recipient,
      });

      const result = await this.client.messaging.sendMessage({
        account_id: payload.account_id,
        attendees: [{
          identifier: payload.recipient,
          type: 'username' as const,
        }],
        text: payload.text,
      });

      console.log('[Unipile] Telegram message sent successfully:', result);
      return result as UnipileMessage;
    } catch (error) {
      console.error('[Unipile] Error sending Telegram message:', error);
      throw new UnipileError(
        `Failed to send Telegram message: ${error instanceof Error ? error.message : 'Unknown error'}`,
        undefined,
        error
      );
    }
  }

  // ===============================
  // WhatsApp Messaging
  // ===============================

  /**
   * Send a WhatsApp message via Unipile
   */
  async sendWhatsAppMessage(payload: {
    account_id: string;
    recipient: string; // Phone number in international format
    text: string;
  }): Promise<UnipileMessage> {
    try {
      console.log('[Unipile] Sending WhatsApp message:', {
        account_id: payload.account_id,
        recipient: payload.recipient,
      });

      const result = await this.client.messaging.sendMessage({
        account_id: payload.account_id,
        attendees: [{
          identifier: payload.recipient,
          type: 'phone' as const,
        }],
        text: payload.text,
      });

      console.log('[Unipile] WhatsApp message sent successfully:', result);
      return result as UnipileMessage;
    } catch (error) {
      console.error('[Unipile] Error sending WhatsApp message:', error);
      throw new UnipileError(
        `Failed to send WhatsApp message: ${error instanceof Error ? error.message : 'Unknown error'}`,
        undefined,
        error
      );
    }
  }

  // ===============================
  // Generic Messaging
  // ===============================

  /**
   * Send a message via any supported channel
   */
  async sendMessage(payload: UnipileSendMessagePayload): Promise<UnipileMessage> {
    try {
      console.log('[Unipile] Sending message:', payload);

      const result = await this.client.messaging.sendMessage({
        account_id: payload.account_id,
        attendees: payload.attendees,
        text: payload.text,
      });

      console.log('[Unipile] Message sent successfully:', result);
      return result as UnipileMessage;
    } catch (error) {
      console.error('[Unipile] Error sending message:', error);
      throw new UnipileError(
        `Failed to send message: ${error instanceof Error ? error.message : 'Unknown error'}`,
        undefined,
        error
      );
    }
  }

  /**
   * Get message history for a chat
   */
  async getChatMessages(chatId: string): Promise<UnipileMessage[]> {
    try {
      const messages = await this.client.messaging.getChatMessages({ chat_id: chatId });
      return messages as UnipileMessage[];
    } catch (error) {
      throw new UnipileError(
        `Failed to get chat messages: ${error instanceof Error ? error.message : 'Unknown error'}`,
        undefined,
        error
      );
    }
  }
}

/**
 * Singleton instance factory
 */
let unipileClient: UnipileClientWrapper | null = null;

export function getUnipileClient(): UnipileClientWrapper {
  if (!unipileClient) {
    const dsn = process.env.UNIPILE_DSN;
    const accessToken = process.env.UNIPILE_ACCESS_TOKEN;

    if (!dsn || !accessToken) {
      throw new Error('UNIPILE_DSN and UNIPILE_ACCESS_TOKEN environment variables must be set');
    }

    unipileClient = new UnipileClientWrapper({
      dsn,
      accessToken,
    });
  }

  return unipileClient;
}

/**
 * Helper to detect valid email address
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(email);
}

/**
 * Helper to detect valid phone number (international format)
 */
export function isValidPhoneNumber(phone: string): boolean {
  // Basic validation for international phone numbers starting with +
  const phoneRegex = /^\+[1-9]\d{1,14}$/;
  return phoneRegex.test(phone);
}

/**
 * Helper to format phone number for WhatsApp
 */
export function formatPhoneForWhatsApp(phone: string): string {
  // Remove all non-digit characters except leading +
  let formatted = phone.replace(/[^\d+]/g, '');

  // Ensure it starts with +
  if (!formatted.startsWith('+')) {
    formatted = '+' + formatted;
  }

  return formatted;
}
