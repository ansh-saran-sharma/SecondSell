import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { aiDescriptionSchema } from "@/validators/listing.schema";
import { GoogleGenerativeAI } from "@google/generative-ai";

export async function POST(req: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json();
        const parsed = aiDescriptionSchema.safeParse(body);

        if (!parsed.success) {
            return NextResponse.json(
                { error: "Validation failed", details: parsed.error.flatten() },
                { status: 400 }
            );
        }

        const { imageUrls, category, condition } = parsed.data;

        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            return NextResponse.json({ error: "Gemini API key not configured" }, { status: 500 });
        }

        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

        const prompt = `You are an expert marketplace listing writer. Generate a compelling, honest, and concise title and description for a second-hand item listing. 
Category: ${category || 'Unknown'}
Condition: ${condition || 'Unknown'}
Analyze the attached images to identify the brand, model, features, and apparent condition.

Return EXACTLY a JSON object with this structure, and nothing else (no markdown wrappers like \`\`\`json):
{
  "title": "A short, catchy title specifying the item",
  "description": "A detailed multi-line description covering its condition, features, value, etc."
}`;

        const inlineDataParts = imageUrls.map((dataUrl: string) => {
            const [header, base64] = dataUrl.split(',');
            const mimeType = header.split(':')[1]?.split(';')[0] || "image/jpeg";
            return {
                inlineData: {
                    data: base64,
                    mimeType,
                }
            };
        });

        const result = await model.generateContent([prompt, ...inlineDataParts]);
        const responseText = result.response.text();
        
        let aiResponse;
        try {
            // Strip markdown JSON block if it unexpectedly returns one
            const cleanedText = responseText.replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim();
            aiResponse = JSON.parse(cleanedText);
        } catch (e) {
            console.error("Failed to parse Gemini response:", responseText);
            return NextResponse.json({ error: "AI returned invalid format" }, { status: 500 });
        }

        return NextResponse.json({
            title: aiResponse.title,
            description: aiResponse.description 
        });
    } catch (error) {
        console.error("AI description error:", error);
        return NextResponse.json({ error: "Failed to generate description" }, { status: 500 });
    }
}
