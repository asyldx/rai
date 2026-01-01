import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import * as pdfParse from "pdf-parse"
import mammoth from "mammoth"

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get the uploaded file
    const formData = await request.formData()
    const file = formData.get("file") as File

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 })
    }

    // Validate file type
    const validTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]

    if (!validTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Invalid file type. Please upload PDF or Word document" },
        { status: 400 }
      )
    }

    // Validate file size (50MB)
    if (file.size > 50 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File size exceeds 50MB limit" },
        { status: 400 }
      )
    }

    // Upload to Supabase Storage
    const fileExt = file.name.split('.').pop()
    const fileName = `${user.id}/${Date.now()}.${fileExt}`

    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('asset-documents')
      .upload(fileName, file, {
        contentType: file.type,
        upsert: false
      })

    if (uploadError) {
      console.error("Upload error:", uploadError)
      return NextResponse.json(
        { error: `Failed to upload document: ${uploadError.message}` },
        { status: 500 }
      )
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('asset-documents')
      .getPublicUrl(fileName)

    // Extract text from document
    let extractedText = ""
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    try {
      if (file.type === 'application/pdf') {
        const pdfData = await pdfParse(buffer, {
          max: 50, // Limit to 50 pages for performance
          version: 'v2.0.550', // Use specific version
        })
        extractedText = pdfData.text
        console.log(`PDF extracted: ${pdfData.numpages} pages, ${extractedText.length} characters`)
      } else if (
        file.type === 'application/msword' ||
        file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ) {
        const result = await mammoth.extractRawText({ buffer })
        extractedText = result.value
        console.log(`Word doc extracted: ${extractedText.length} characters`)
      }
    } catch (extractError) {
      console.error("Text extraction error:", extractError)
      return NextResponse.json(
        { error: `Failed to extract text from document: ${extractError instanceof Error ? extractError.message : 'Unknown error'}` },
        { status: 500 }
      )
    }

    if (!extractedText || extractedText.trim().length === 0) {
      return NextResponse.json(
        { error: "No text could be extracted from the document. The PDF may contain only images or scanned content. Please try a text-based PDF or Word document." },
        { status: 400 }
      )
    }

    if (extractedText.trim().length < 100) {
      console.warn(`Very little text extracted (${extractedText.length} chars). Document may be image-based.`)
    }

    return NextResponse.json({
      documentUrl: publicUrl,
      text: extractedText,
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type
    })

  } catch (error) {
    console.error("Error uploading document:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
