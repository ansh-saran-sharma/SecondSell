import { z } from "zod";
import { IMAGE_CONFIG } from "@/lib/constants";

// ============================================================
// Listing creation schema
// ============================================================

export const createListingSchema = z.object({
    title: z
        .string()
        .min(5, "Title must be at least 5 characters")
        .max(100, "Title must be at most 100 characters"),
    description: z
        .string()
        .min(20, "Description must be at least 20 characters")
        .max(5000, "Description must be at most 5000 characters"),
    categoryId: z
        .string()
        .min(1, "Please select a category"),
    subcategoryId: z
        .string()
        .optional()
        .or(z.literal("")),
    condition: z.enum(["LIKE_NEW", "GOOD", "FAIR", "POOR"]).describe("Select an item condition"),
    price: z
        .number({ error: "Enter a valid price" })
        .min(100, "Minimum price is ₹1")        // 100 paise = ₹1
        .max(50000000, "Maximum price is ₹5,00,000"), // 5 lakh in paise
    city: z
        .string()
        .min(2, "City is required"),
    state: z
        .string()
        .min(2, "State is required"),
    pincode: z
        .string()
        .regex(/^\d{6}$/, "Enter a valid 6-digit pincode"),
});

export type CreateListingInput = z.infer<typeof createListingSchema>;

// ============================================================
// Listing update schema (all fields optional)
// ============================================================

export const updateListingSchema = z.object({
    title: z
        .string()
        .min(5, "Title must be at least 5 characters")
        .max(100, "Title must be at most 100 characters")
        .optional(),
    description: z
        .string()
        .min(20, "Description must be at least 20 characters")
        .max(5000, "Description must be at most 5000 characters")
        .optional(),
    categoryId: z.string().optional(),
    subcategoryId: z.string().optional().or(z.literal("")),
    condition: z.enum(["LIKE_NEW", "GOOD", "FAIR", "POOR"]).optional(),
    price: z
        .number()
        .min(100)
        .max(50000000)
        .optional(),
    city: z.string().min(2).optional(),
    state: z.string().min(2).optional(),
    pincode: z.string().regex(/^\d{6}$/).optional(),
    // Note: status is intentionally excluded — status transitions should use dedicated endpoints
});

export type UpdateListingInput = z.infer<typeof updateListingSchema>;

// ============================================================
// Search/filter schema
// ============================================================

export const listingSearchSchema = z.object({
    q: z.string().optional(),
    category: z.string().optional(),
    subcategory: z.string().optional(),
    condition: z.enum(["LIKE_NEW", "GOOD", "FAIR", "POOR"]).optional(),
    minPrice: z.coerce.number().min(0).optional(),
    maxPrice: z.coerce.number().min(0).optional(),
    city: z.string().optional(),
    sort: z.enum(["newest", "oldest", "price_asc", "price_desc", "popular"]).optional(),
    page: z.coerce.number().min(1).default(1),
    limit: z.coerce.number().min(1).max(50).default(20),
});

export type ListingSearchInput = z.infer<typeof listingSearchSchema>;

// ============================================================
// AI description generation request
// ============================================================

export const aiDescriptionSchema = z.object({
    imageUrls: z
        .array(z.string().url())
        .min(1, "At least one image is required")
        .max(IMAGE_CONFIG.maxFiles),
    category: z.string().optional(),
    condition: z.enum(["LIKE_NEW", "GOOD", "FAIR", "POOR"]).optional(),
});

export type AiDescriptionInput = z.infer<typeof aiDescriptionSchema>;
