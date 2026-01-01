/**
 * Email Service Integration
 *
 * Handles email sending via SendGrid/Resend for email migration flow
 */

export interface EmailConfig {
  apiKey: string;
  fromEmail: string;
  fromName: string;
  provider: 'sendgrid' | 'resend';
}

export interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
}

export class EmailError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public response?: any
  ) {
    super(message);
    this.name = 'EmailError';
  }
}

/**
 * Email Service Client
 */
export class EmailClient {
  private config: EmailConfig;

  constructor(config: EmailConfig) {
    this.config = config;
  }

  /**
   * Send an email
   */
  async send(payload: EmailPayload): Promise<{ id: string; success: boolean }> {
    if (this.config.provider === 'sendgrid') {
      return this.sendViaSendGrid(payload);
    } else {
      return this.sendViaResend(payload);
    }
  }

  /**
   * Send via SendGrid
   */
  private async sendViaSendGrid(payload: EmailPayload): Promise<{ id: string; success: boolean }> {
    try {
      const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.config.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          personalizations: [
            {
              to: [{ email: payload.to }],
            },
          ],
          from: {
            email: this.config.fromEmail,
            name: this.config.fromName,
          },
          reply_to: payload.replyTo
            ? {
                email: payload.replyTo,
              }
            : undefined,
          subject: payload.subject,
          content: [
            {
              type: 'text/html',
              value: payload.html,
            },
            payload.text
              ? {
                  type: 'text/plain',
                  value: payload.text,
                }
              : null,
          ].filter(Boolean),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new EmailError(
          errorData?.errors?.[0]?.message || `SendGrid error: ${response.statusText}`,
          response.status,
          errorData
        );
      }

      // SendGrid returns 202 with X-Message-Id header
      const messageId = response.headers.get('X-Message-Id') || '';

      return {
        id: messageId,
        success: true,
      };
    } catch (error) {
      if (error instanceof EmailError) {
        throw error;
      }
      throw new EmailError(
        `Network error: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Send via Resend
   */
  private async sendViaResend(payload: EmailPayload): Promise<{ id: string; success: boolean }> {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.config.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: `${this.config.fromName} <${this.config.fromEmail}>`,
          to: [payload.to],
          subject: payload.subject,
          html: payload.html,
          text: payload.text,
          reply_to: payload.replyTo,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new EmailError(
          errorData?.message || `Resend error: ${response.statusText}`,
          response.status,
          errorData
        );
      }

      const data = await response.json();

      return {
        id: data.id,
        success: true,
      };
    } catch (error) {
      if (error instanceof EmailError) {
        throw error;
      }
      throw new EmailError(
        `Network error: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Send bulk emails (batch)
   */
  async sendBulk(
    payloads: EmailPayload[]
  ): Promise<Array<{ email: string; success: boolean; id?: string; error?: string }>> {
    const results = [];

    for (const payload of payloads) {
      try {
        const result = await this.send(payload);
        results.push({
          email: payload.to,
          success: true,
          id: result.id,
        });

        // Rate limiting: wait 100ms between emails
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        results.push({
          email: payload.to,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    return results;
  }
}

/**
 * Singleton instance
 */
let emailClient: EmailClient | null = null;

export function getEmailClient(): EmailClient {
  if (!emailClient) {
    const apiKey = process.env.EMAIL_API_KEY || process.env.RESEND_API_KEY || process.env.SENDGRID_API_KEY;
    const provider = (process.env.EMAIL_PROVIDER as 'sendgrid' | 'resend') || 'resend';

    if (!apiKey) {
      throw new Error('Email API key not configured');
    }

    emailClient = new EmailClient({
      apiKey,
      fromEmail: process.env.EMAIL_FROM_ADDRESS || 'noreply@example.com',
      fromName: process.env.EMAIL_FROM_NAME || 'CRE Platform',
      provider,
    });
  }

  return emailClient;
}

/**
 * Email template for outreach migration
 */
export function generateOutreachEmailTemplate(data: {
  leadName: string;
  assetTeaser?: string;
  platformUrl: string;
  unsubscribeUrl: string;
}): { subject: string; html: string; text: string } {
  const { leadName, assetTeaser, platformUrl, unsubscribeUrl } = data;

  const subject = assetTeaser
    ? 'Exclusive Off-Market Opportunity'
    : 'Stay Updated on Off-Market Commercial Real Estate';

  const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #1a1a1a; color: white; padding: 20px; text-align: center; }
    .content { padding: 30px 20px; }
    .asset-teaser { background-color: #f5f5f5; padding: 20px; margin: 20px 0; border-left: 4px solid #0066cc; }
    .cta-button { display: inline-block; background-color: #0066cc; color: white; padding: 12px 30px; text-decoration: none; border-radius: 4px; margin: 20px 0; }
    .footer { background-color: #f5f5f5; padding: 20px; text-align: center; font-size: 12px; color: #666; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>CRE Platform</h1>
      <p>Off-Market Commercial Real Estate</p>
    </div>

    <div class="content">
      <p>Hi ${leadName},</p>

      <p>Following our LinkedIn conversation, I wanted to continue sharing relevant off-market opportunities with you via email.</p>

      ${
        assetTeaser
          ? `
      <div class="asset-teaser">
        <h3>Current Opportunity</h3>
        ${assetTeaser}
      </div>
      `
          : ''
      }

      <p>You'll now receive curated off-market investment briefs matching your investment criteria. All opportunities are pre-vetted and available exclusively to registered investors.</p>

      <p>To access full details, teasers, and our data room:</p>

      <a href="${platformUrl}" class="cta-button">Access Platform</a>

      <p>Looking forward to connecting you with opportunities that match your mandate.</p>

      <p>Best regards,<br>
      <strong>Your Name</strong><br>
      Investment Director<br>
      CRE Platform</p>
    </div>

    <div class="footer">
      <p>This email was sent because you expressed interest in off-market commercial real estate opportunities.</p>
      <p><a href="${unsubscribeUrl}">Unsubscribe</a> from these emails</p>
    </div>
  </div>
</body>
</html>
  `;

  const text = `
Hi ${leadName},

Following our LinkedIn conversation, I wanted to continue sharing relevant off-market opportunities with you via email.

${assetTeaser ? `Current Opportunity:\n${assetTeaser}\n` : ''}

You'll now receive curated off-market investment briefs matching your investment criteria. All opportunities are pre-vetted and available exclusively to registered investors.

To access full details, teasers, and our data room, visit:
${platformUrl}

Looking forward to connecting you with opportunities that match your mandate.

Best regards,
Your Name
Investment Director
CRE Platform

---
This email was sent because you expressed interest in off-market commercial real estate opportunities.
Unsubscribe: ${unsubscribeUrl}
  `;

  return { subject, html, text };
}
