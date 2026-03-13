import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validateImage, validateImageBytes, stripExifData } from "@/lib/image-validation";
import { createClient } from "@supabase/supabase-js";
import { checkRateLimit, uploadLimiter } from "@/lib/rate-limit";

// Initialize Supabase client for storage
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const supabase = supabaseUrl ? createClient(supabaseUrl, supabaseKey) : null;

export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        // Rate limit uploads
        const rateLimited = await checkRateLimit(req, uploadLimiter);
        if (rateLimited) return rateLimited;

        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { id: listingId } = await params;

        // Verify listing ownership
        const listing = await prisma.listing.findFirst({
            where: { id: listingId, sellerId: session.user.id, deletedAt: null },
        });

        if (!listing) {
            return NextResponse.json({ error: "Listing not found" }, { status: 404 });
        }

        const formData = await req.formData();
        const files = formData.getAll("images") as File[];

        if (!files || files.length === 0) {
            return NextResponse.json({ error: "No images provided" }, { status: 400 });
        }

        if (files.length > 10) {
            return NextResponse.json({ error: "Maximum 10 images" }, { status: 400 });
        }

        // Validate each file using the image-validation library
        for (const file of files) {
            const validationResult = validateImage(file);
            if (!validationResult.valid) {
                return NextResponse.json(
                    { error: validationResult.error },
                    { status: 400 }
                );
            }
        }

        // Get existing image count
        const existingCount = await prisma.listingImage.count({ where: { listingId } });

        const savedImages = [];
        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            const position = existingCount + i;

            // Read file bytes
            let buffer = await file.arrayBuffer();

            // Validate magic bytes
            const bytes = new Uint8Array(buffer.slice(0, 16));
            const bytesResult = validateImageBytes(bytes, file.type);
            if (!bytesResult.valid) {
                return NextResponse.json(
                    { error: bytesResult.error },
                    { status: 400 }
                );
            }

            // Strip EXIF data (removes GPS, camera info, personal metadata)
            buffer = stripExifData(buffer);

            let url: string;

            if (supabase) {
                // Upload to Supabase Storage
                const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
                const fileName = `listings/${listingId}/${Date.now()}-${i}.${ext}`;

                const { error: uploadError } = await supabase.storage
                    .from("listings")
                    .upload(fileName, Buffer.from(buffer), {
                        contentType: file.type,
                        cacheControl: "31536000", // 1 year cache
                        upsert: false,
                    });

                if (uploadError) {
                    console.error("Supabase upload error:", uploadError);
                    return NextResponse.json(
                        { error: `Failed to upload image ${i + 1}` },
                        { status: 500 }
                    );
                }

                const { data: publicUrlData } = supabase.storage
                    .from("listings")
                    .getPublicUrl(fileName);

                url = publicUrlData.publicUrl;
            } else {
                // Dev fallback: generate placeholder URL
                console.log(`⚠️  [DEV] Supabase not configured, using placeholder for image ${i}`);
                url = `https://placehold.co/800x600/f97316/white?text=Listing+${listingId.slice(0, 6)}`;
            }

            const image = await prisma.listingImage.create({
                data: {
                    listingId,
                    url,
                    position,
                    isPrimary: position === 0,
                },
            });

            savedImages.push(image);
        }

        return NextResponse.json({ images: savedImages }, { status: 201 });
    } catch (error) {
        console.error("Image upload error:", error);
        return NextResponse.json({ error: "Upload failed" }, { status: 500 });
    }
}
