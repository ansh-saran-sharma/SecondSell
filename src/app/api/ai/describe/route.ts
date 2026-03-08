import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { aiDescriptionSchema } from "@/validators/listing.schema";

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

        // In production: Call OpenAI GPT-4o Vision API
        // const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
        // const response = await openai.chat.completions.create({
        //   model: "gpt-4o",
        //   messages: [
        //     {
        //       role: "system",
        //       content: "You are an expert marketplace listing writer. Generate a compelling title and description for a second-hand item listing. Focus on: condition, key features, brand/model if identifiable, and any defects visible. Be honest and concise. Format: JSON with 'title' and 'description'."
        //     },
        //     {
        //       role: "user",
        //       content: [
        //         { type: "text", text: `Category: ${category || 'Unknown'}. Condition: ${condition || 'Unknown'}. Generate a title and description.` },
        //         ...imageUrls.map(url => ({ type: "image_url" as const, image_url: { url } })),
        //       ],
        //     },
        //   ],
        //   response_format: { type: "json_object" },
        //   max_tokens: 500,
        // });

        // Mock AI response for development
        const conditionDescriptions: Record<string, string> = {
            LIKE_NEW: "practically brand new with minimal signs of use",
            GOOD: "in great condition with minor wear from normal use",
            FAIR: "in fair condition with visible signs of use but fully functional",
            POOR: "working but shows significant wear and some cosmetic issues",
        };

        const condText = condition ? conditionDescriptions[condition] || "" : "";
        const catText = category || "item";

        const mockResponse = {
            title: `Pre-Owned ${catText.charAt(0).toUpperCase() + catText.slice(1)} — Excellent Value`,
            description: `This ${catText.toLowerCase()} is ${condText || "in good condition"}. It comes from a clean, smoke-free environment and has been well maintained throughout its use.\n\nKey highlights:\n• Fully functional with all original features working perfectly\n• Clean and well-maintained appearance\n• Great value at the listed price\n• Ready for immediate use\n\nPlease feel free to message me with any questions about this item. Serious buyers only, no lowball offers please.`,
        };

        return NextResponse.json(mockResponse);
    } catch (error) {
        console.error("AI description error:", error);
        return NextResponse.json({ error: "Failed to generate description" }, { status: 500 });
    }
}
