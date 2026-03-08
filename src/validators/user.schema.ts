import { z } from "zod";

// Profile completion schema
export const completeProfileSchema = z.object({
    displayName: z
        .string()
        .min(2, "Display name must be at least 2 characters")
        .max(50, "Display name must be at most 50 characters")
        .regex(/^[a-zA-Z0-9_ ]+$/, "Only letters, numbers, spaces, and underscores"),
    phone: z
        .string()
        .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
    city: z
        .string()
        .min(2, "City is required")
        .max(100, "City must be at most 100 characters"),
    state: z
        .string()
        .min(2, "State is required"),
    pincode: z
        .string()
        .regex(/^\d{6}$/, "Enter a valid 6-digit pincode"),
    bio: z
        .string()
        .max(300, "Bio must be at most 300 characters")
        .optional()
        .or(z.literal("")),
});

export type CompleteProfileInput = z.infer<typeof completeProfileSchema>;

// Edit profile schema (all fields optional)
export const editProfileSchema = z.object({
    displayName: z
        .string()
        .min(2, "Display name must be at least 2 characters")
        .max(50, "Display name must be at most 50 characters")
        .regex(/^[a-zA-Z0-9_ ]+$/, "Only letters, numbers, spaces, and underscores")
        .optional(),
    phone: z
        .string()
        .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number")
        .optional(),
    city: z
        .string()
        .min(2, "City is required")
        .max(100)
        .optional(),
    state: z.string().min(2).optional(),
    pincode: z.string().regex(/^\d{6}$/, "Enter a valid 6-digit pincode").optional(),
    bio: z.string().max(300).optional().or(z.literal("")),
});

export type EditProfileInput = z.infer<typeof editProfileSchema>;

// Phone OTP verification
export const phoneOtpSchema = z.object({
    phone: z
        .string()
        .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
    otp: z
        .string()
        .length(6, "OTP must be 6 digits")
        .regex(/^\d{6}$/, "OTP must be 6 digits"),
});

export type PhoneOtpInput = z.infer<typeof phoneOtpSchema>;

// Send OTP
export const sendOtpSchema = z.object({
    phone: z
        .string()
        .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
});

export type SendOtpInput = z.infer<typeof sendOtpSchema>;
