import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { extractAssetData, extractAssetDataWithPlaybook } from "@/lib/ai/extractor"
import { getPlaybookWithOverrides } from "@/lib/ai/extraction-playbooks"

const EXTRACTION_PROMPT = `You are an expert real estate analyst. Extract the following information from the property document.

Extract these fields with high accuracy:
- internal_name: The property name or project name
- asset_class: One of: office, retail, industrial, residential, hotel, mixed_use, land, other
- city: The city where the property is located
- country: The country where the property is located
- address: Full street address
- postal_code: Postal/ZIP code
- asking_price: The asking price in EUR (convert if needed, number only)
- net_yield: Net yield percentage (number only, e.g., 5.5 for 5.5%)
- gross_yield: Gross yield percentage (number only)
- target_irr: Target IRR percentage (number only)
- noi: Net Operating Income in EUR (number only)
- gross_area_sqm: Gross area in square meters (number only)
- net_lettable_area_sqm: Net lettable area in square meters (number only)
- year_built: Year the property was built (number only)
- year_renovated: Year of last renovation (number only)
- occupancy_rate: Occupancy rate percentage (number only, e.g., 95 for 95%)
- wault_years: Weighted Average Unexpired Lease Term in years (number only)
- number_of_units: Number of units/tenants (number only)
- major_tenants: Array of major tenant names (array of strings)
- property_highlights: Array of key property highlights (array of strings)
- location_highlights: Array of key location highlights (array of strings)
- capex_requirements: Required capital expenditure in EUR (number only)
- bid_deadline: Bid deadline date (ISO format YYYY-MM-DD)
- target_closing_date: Target closing date (ISO format YYYY-MM-DD)

For each field, also provide:
1. A confidence score from 0 to 1
2. The exact text snippet from the document where you found this information (for highlighting purposes)

Return a JSON object with three keys:
1. "data": object with all the extracted fields (use null if not found)
2. "confidence": object with confidence scores for each field (0.0 to 1.0)
3. "snippets": object with the exact text from the document for each field (string, max 100 characters)

Example:
{
  "data": {
    "internal_name": "Vienna Office Tower",
    "asset_class": "office",
    "city": "Vienna",
    "asking_price": 25000000,
    ...
  },
  "confidence": {
    "internal_name": 0.95,
    "asset_class": 0.98,
    "city": 1.0,
    "asking_price": 0.85,
    ...
  },
  "snippets": {
    "internal_name": "The Vienna Office Tower is a prestigious...",
    "asset_class": "...prime office building in the central...",
    "city": "...located in Vienna, Austria...",
    "asking_price": "Asking Price: EUR 25,000,000",
    ...
  }
}`

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { text, documentUrl, filename, playbookKey } = body

    if (!text) {
      return NextResponse.json(
        { error: "No text provided for extraction" },
        { status: 400 }
      )
    }

    // Check if OpenAI API key is configured
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: "OpenAI API key not configured" },
        { status: 500 }
      )
    }

    // Get playbook with any database overrides
    const playbook = await getPlaybookWithOverrides(
      playbookKey || 'office',
      supabase
    );

    if (!playbook) {
      return NextResponse.json(
        { error: 'Invalid playbook specified' },
        { status: 400 }
      );
    }

    // Use the playbook-based extraction
    const extractionResult = await extractAssetData(
      text.substring(0, 15000), // Limit to ~15k chars to stay within token limits
      playbookKey || 'office' // Default to office if no playbook specified
    )

    if (!extractionResult.success) {
      console.error('Extraction failed:', extractionResult.errors)
      return NextResponse.json(
        {
          success: false,
          error: extractionResult.errors?.[0] || "Failed to extract data. The document may contain only images or the text extraction failed. Please try a different document."
        },
        { status: 400 }
      )
    }

    // Return successful extraction
    return NextResponse.json({
      success: true,
      data: {
        ...extractionResult.data,
        extractedText: text, // Full text for searching
        confidence: extractionResult.confidence,
        snippets: extractionResult.snippets || {},
        source_document_url: documentUrl,
        source_filename: filename,
      },
      confidence: extractionResult.confidence,
      snippets: extractionResult.snippets || {},
    })

  } catch (error: any) {
    console.error("Error extracting data:", error)

    // Handle OpenAI specific errors
    if (error?.error?.type === 'insufficient_quota') {
      return NextResponse.json(
        {
          success: false,
          error: "OpenAI API quota exceeded. Please check your API key or billing."
        },
        { status: 500 }
      )
    }

    return NextResponse.json(
      {
        success: false,
        error: error.message || "Internal server error"
      },
      { status: 500 }
    )
  }
}
