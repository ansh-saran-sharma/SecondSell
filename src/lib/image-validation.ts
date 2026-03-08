/**
 * Image Upload Validation
 *
 * Validates uploaded images before storing:
 * - MIME type check (only common image formats)
 * - File size limit
 * - Basic magic byte verification
 * - Dimension check (optional)
 */

// Allowed MIME types
const ALLOWED_MIME_TYPES = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/avif",
]);

// Max file size: 10MB
const MAX_FILE_SIZE = 10 * 1024 * 1024;

// Max dimensions
const MAX_DIMENSION = 8192;

// Magic bytes for image formats
const MAGIC_BYTES: Record<string, number[][]> = {
    "image/jpeg": [[0xff, 0xd8, 0xff]],
    "image/png": [[0x89, 0x50, 0x4e, 0x47]],
    "image/gif": [
        [0x47, 0x49, 0x46, 0x38, 0x37, 0x61], // GIF87a
        [0x47, 0x49, 0x46, 0x38, 0x39, 0x61], // GIF89a
    ],
    "image/webp": [[0x52, 0x49, 0x46, 0x46]], // RIFF
};

export interface ImageValidationResult {
    valid: boolean;
    error?: string;
}

/**
 * Validate an image file
 */
export function validateImage(
    file: File | { name: string; type: string; size: number; arrayBuffer: () => Promise<ArrayBuffer> },
    options?: { maxSizeMb?: number; allowedTypes?: string[] }
): ImageValidationResult {
    const maxSize = (options?.maxSizeMb || 10) * 1024 * 1024;
    const allowedTypes = options?.allowedTypes
        ? new Set(options.allowedTypes)
        : ALLOWED_MIME_TYPES;

    // Check MIME type
    if (!allowedTypes.has(file.type)) {
        return {
            valid: false,
            error: `File type "${file.type}" is not allowed. Accepted: ${[...allowedTypes].join(", ")}`,
        };
    }

    // Check file size
    if (file.size > maxSize) {
        const maxMb = Math.round(maxSize / (1024 * 1024));
        return {
            valid: false,
            error: `File size (${Math.round(file.size / (1024 * 1024))}MB) exceeds the ${maxMb}MB limit`,
        };
    }

    // Check file extension
    const ext = file.name.split(".").pop()?.toLowerCase();
    const validExtensions = ["jpg", "jpeg", "png", "webp", "gif", "avif"];
    if (ext && !validExtensions.includes(ext)) {
        return {
            valid: false,
            error: `File extension ".${ext}" is not allowed`,
        };
    }

    return { valid: true };
}

/**
 * Validate image bytes (magic number check)
 * Call with the first 16 bytes of the file
 */
export function validateImageBytes(
    bytes: Uint8Array,
    declaredType: string
): ImageValidationResult {
    const patterns = MAGIC_BYTES[declaredType];
    if (!patterns) {
        // AVIF and other newer formats may not have simple magic bytes
        return { valid: true };
    }

    const matches = patterns.some((pattern) =>
        pattern.every((byte, i) => bytes[i] === byte)
    );

    if (!matches) {
        return {
            valid: false,
            error: "File content does not match declared MIME type (possible spoofing)",
        };
    }

    return { valid: true };
}

/**
 * Strip EXIF data from JPEG by finding and removing APP1 markers
 * Returns a new buffer without EXIF or the original if not JPEG
 */
export function stripExifData(buffer: ArrayBuffer): ArrayBuffer {
    const view = new Uint8Array(buffer);

    // Only process JPEG
    if (view[0] !== 0xff || view[1] !== 0xd8) return buffer;

    const chunks: Uint8Array[] = [];
    chunks.push(new Uint8Array([0xff, 0xd8])); // SOI marker

    let i = 2;
    while (i < view.length - 1) {
        if (view[i] !== 0xff) {
            // Shouldn't happen in valid JPEG, include rest
            chunks.push(view.slice(i));
            break;
        }

        const marker = view[i + 1];

        // SOS marker — rest is image data
        if (marker === 0xda) {
            chunks.push(view.slice(i));
            break;
        }

        // Get segment length
        if (i + 3 >= view.length) break;
        const segLen = (view[i + 2] << 8) | view[i + 3];

        // Skip APP1 (EXIF) and APP13 (IPTC)
        if (marker === 0xe1 || marker === 0xed) {
            i += 2 + segLen;
            continue;
        }

        // Keep other segments
        chunks.push(view.slice(i, i + 2 + segLen));
        i += 2 + segLen;
    }

    // Concatenate
    const totalLen = chunks.reduce((sum, c) => sum + c.length, 0);
    const result = new Uint8Array(totalLen);
    let offset = 0;
    for (const chunk of chunks) {
        result.set(chunk, offset);
        offset += chunk.length;
    }

    return result.buffer;
}
