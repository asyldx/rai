import OpenAI from 'openai'
import { getPlaybook, type ExtractionPlaybook } from './extraction-playbooks'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export interface ExtractionResult {
  success: boolean
  data: Record<string, any>
  confidence: Record<string, number>
  snippets?: Record<string, string>
  errors?: string[]
}

export async function extractAssetData(
  documentText: string,
  playbookKey: string
): Promise<ExtractionResult> {
  try {
    // Get the playbook for this asset type
    const playbook = getPlaybook(playbookKey)
    if (!playbook) {
      throw new Error(`Playbook not found: ${playbookKey}`)
    }

    // Build field list from playbook
    const fieldDescriptions = Object.entries(playbook.fields)
      .map(([name, field]) => {
        const required = field.required ? '(required)' : '(optional)'
        const desc = field.description ? ` - ${field.description}` : ''
        return `- ${name} (${field.type}) ${required}${desc}`
      })
      .join('\n')

    const prompt = `${playbook.prompt}

Extract data from the following ${playbook.name} document and return a JSON object with these fields:

${fieldDescriptions}

For each field, also provide:
1. A confidence score (0-1) in a separate "confidence" object
2. The exact text snippet from the document where you found this information in a "snippets" object (max 100 characters per snippet)

Document:
${documentText}

Return ONLY valid JSON in this format:
{
  "data": { /* extracted fields */ },
  "confidence": { /* field_name: score */ },
  "snippets": { /* field_name: "exact text from document" */ }
}

No additional text.`

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: `You are an expert at extracting structured data from ${playbook.description} documents. Extract all available information with high accuracy.`,
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.1,
    })

    let responseText = completion.choices[0].message.content || '{}'

    // Remove markdown code blocks if present
    if (responseText.startsWith('```json')) {
      responseText = responseText.replace(/^```json\s*\n?/, '').replace(/\n?```\s*$/, '')
    } else if (responseText.startsWith('```')) {
      responseText = responseText.replace(/^```\s*\n?/, '').replace(/\n?```\s*$/, '')
    }

    const result = JSON.parse(responseText)

    return {
      success: true,
      data: result.data || result,
      confidence: result.confidence || {},
      snippets: result.snippets || {},
    }
  } catch (error) {
    console.error('AI extraction failed:', error)
    return {
      success: false,
      data: {},
      confidence: {},
      errors: [(error as Error).message],
    }
  }
}

export async function generateTeaser(
  assetData: Record<string, any>,
  level: 'L0' | 'L1' | 'L2'
): Promise<{ title: string; summary: string; highlights: string[] }> {
  const anonymization = {
    L0: 'Provide only general information: asset class, region (not city), price range, yield range. No specific details.',
    L1: 'Anonymize the property: approximate location (city but not address), investment highlights, key metrics. Do not mention tenant names.',
    L2: 'Provide full details: exact location, tenant names, detailed financials, complete property information.',
  }

  try {
    const prompt = `Create a compelling ${level} teaser for this commercial real estate investment opportunity.

${anonymization[level]}

Asset Data:
${JSON.stringify(assetData, null, 2)}

Return JSON with:
- title (string, compelling headline)
- summary (string, 2-3 paragraphs)
- highlights (array of 5-7 key selling points)

Return ONLY valid JSON.`

    const completion = await openai.chat.completions.create({
      model: 'gpt-4-turbo',
      messages: [
        {
          role: 'system',
          content: 'You are an expert commercial real estate marketing professional.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.7,
    })

    return JSON.parse(completion.choices[0].message.content || '{}')
  } catch (error) {
    console.error('Teaser generation failed:', error)
    return {
      title: 'Investment Opportunity',
      summary: 'Property details available upon request.',
      highlights: [],
    }
  }
}

export async function extractTextFromPDF(pdfBuffer: Buffer): Promise<string> {
  // Placeholder - implement with pdf-parse or similar library
  // This would be implemented with actual PDF parsing logic
  return 'Extracted text from PDF would appear here'
}
