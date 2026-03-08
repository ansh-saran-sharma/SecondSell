"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createListingSchema, type CreateListingInput } from "@/validators/listing.schema";
import { INDIAN_STATES } from "@/lib/constants";
import {
    Upload,
    Camera,
    X,
    Loader2,
    CheckCircle2,
    Sparkles,
    ArrowRight,
    ArrowLeft,
    Package,
    MapPin,
    Tag,
    FileText,
    IndianRupee,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Category {
    id: string;
    name: string;
    slug: string;
    subcategories: { id: string; name: string; slug: string }[];
}

const conditionOptions = [
    { value: "LIKE_NEW", label: "Like New", desc: "Barely used, looks brand new" },
    { value: "GOOD", label: "Good", desc: "Minor wear, fully functional" },
    { value: "FAIR", label: "Fair", desc: "Visible wear, works fine" },
    { value: "POOR", label: "Poor", desc: "Significant wear, still works" },
] as const;

export default function SellPage() {
    const { user, isAuthenticated, isLoading: authLoading, requireAuth } = useAuth();
    const router = useRouter();

    const [step, setStep] = useState(1);
    const [images, setImages] = useState<File[]>([]);
    const [imagePreviews, setImagePreviews] = useState<string[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [isLoadingCategories, setIsLoadingCategories] = useState(true);
    const [isGeneratingAI, setIsGeneratingAI] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

    const {
        register,
        handleSubmit,
        setValue,
        watch,
        formState: { errors },
    } = useForm<CreateListingInput>({
        resolver: zodResolver(createListingSchema),
        defaultValues: {
            title: "",
            description: "",
            categoryId: "",
            subcategoryId: "",
            condition: undefined,
            price: undefined,
            city: "",
            state: "",
            pincode: "",
        },
    });

    const watchCategory = watch("categoryId");
    const selectedCategory = categories.find((c) => c.id === watchCategory);

    // Auth check
    useEffect(() => {
        if (!authLoading) requireAuth("/sell");
    }, [authLoading, requireAuth]);

    // Fetch categories
    useEffect(() => {
        fetch("/api/categories")
            .then((res) => res.json())
            .then((data) => setCategories(data))
            .catch(() => { })
            .finally(() => setIsLoadingCategories(false));
    }, []);

    // Handle image selection
    const handleImageSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        const validFiles = files.filter((f) => {
            if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) return false;
            if (f.size > 10 * 1024 * 1024) return false;
            return true;
        });

        const combined = [...images, ...validFiles].slice(0, 10);
        setImages(combined);

        // Generate previews
        const newPreviews: string[] = [];
        combined.forEach((file) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                newPreviews.push(reader.result as string);
                if (newPreviews.length === combined.length) {
                    setImagePreviews([...newPreviews]);
                }
            };
            reader.readAsDataURL(file);
        });
    }, [images]);

    const removeImage = (index: number) => {
        const newImages = images.filter((_, i) => i !== index);
        const newPreviews = imagePreviews.filter((_, i) => i !== index);
        setImages(newImages);
        setImagePreviews(newPreviews);
    };

    // AI Description Generation
    const generateAIDescription = async () => {
        if (imagePreviews.length === 0) return;
        setIsGeneratingAI(true);
        try {
            const res = await fetch("/api/ai/describe", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    imageUrls: imagePreviews.slice(0, 3), // Send first 3 images
                    category: selectedCategory?.name,
                    condition: watch("condition"),
                }),
            });
            if (res.ok) {
                const data = await res.json();
                if (data.title) setValue("title", data.title);
                if (data.description) setValue("description", data.description);
            }
        } catch {
            // Silently fail — user can type manually
        } finally {
            setIsGeneratingAI(false);
        }
    };

    // Submit listing
    const onSubmit = async (data: CreateListingInput) => {
        if (images.length === 0) {
            setStep(1);
            return;
        }

        setIsSubmitting(true);
        try {
            // 1. Create listing
            const listingRes = await fetch("/api/listings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data),
            });

            if (!listingRes.ok) {
                const err = await listingRes.json();
                throw new Error(err.error || "Failed to create listing");
            }

            const listing = await listingRes.json();

            // 2. Upload images
            const formData = new FormData();
            images.forEach((file) => formData.append("images", file));

            await fetch(`/api/listings/${listing.id}/images`, {
                method: "POST",
                body: formData,
            });

            // 3. Publish listing (DRAFT → ACTIVE)
            await fetch(`/api/listings/${listing.id}/publish`, {
                method: "POST",
            });

            setSubmitSuccess(listing.id);
        } catch (error) {
            console.error("Listing creation error:", error);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (authLoading) {
        return (
            <div className="min-h-[80vh] flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    if (submitSuccess) {
        return (
            <div className="min-h-[80vh] flex items-center justify-center px-4">
                <div className="text-center animate-fade-in max-w-md">
                    <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mx-auto mb-4">
                        <CheckCircle2 className="w-8 h-8 text-emerald-600" />
                    </div>
                    <h1 className="text-2xl font-bold mb-2">Listing Published! 🎉</h1>
                    <p className="text-sm text-muted-foreground mb-6">
                        Your item is now live on SecondSell. Buyers can find it immediately.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                        <button
                            onClick={() => router.push(`/listing/${submitSuccess}`)}
                            className="px-6 py-2.5 bg-gradient-primary text-white font-semibold rounded-xl shadow-md hover:shadow-lg transition-all"
                        >
                            View Listing
                        </button>
                        <button
                            onClick={() => { setSubmitSuccess(null); setStep(1); setImages([]); setImagePreviews([]); }}
                            className="px-6 py-2.5 border rounded-xl font-medium hover:bg-accent transition-all"
                        >
                            Sell Another
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950/50">
            <div className="max-w-3xl mx-auto px-4 py-8 lg:py-12">
                {/* Header */}
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold mb-2">Sell Your Item</h1>
                    <p className="text-muted-foreground">List in minutes with AI-powered descriptions</p>
                </div>

                {/* Step Indicator */}
                <div className="flex items-center justify-center gap-2 mb-8">
                    {[1, 2, 3].map((s) => (
                        <div key={s} className="flex items-center gap-2">
                            <button
                                onClick={() => s <= step && setStep(s)}
                                className={cn(
                                    "w-9 h-9 rounded-full font-bold text-sm flex items-center justify-center transition-all",
                                    s === step
                                        ? "bg-gradient-primary text-white shadow-lg shadow-primary/20"
                                        : s < step
                                            ? "bg-emerald-500 text-white"
                                            : "bg-muted text-muted-foreground"
                                )}
                            >
                                {s < step ? "✓" : s}
                            </button>
                            {s < 3 && (
                                <div className={cn(
                                    "w-12 sm:w-20 h-0.5 transition-colors",
                                    s < step ? "bg-emerald-500" : "bg-muted"
                                )} />
                            )}
                        </div>
                    ))}
                </div>

                <div className="rounded-2xl border bg-card shadow-lg p-6 sm:p-8 animate-fade-in">
                    {/* Step 1: Photos */}
                    {step === 1 && (
                        <div>
                            <div className="flex items-center gap-2 mb-6">
                                <Camera className="w-5 h-5 text-primary" />
                                <h2 className="text-lg font-bold">Add Photos</h2>
                                <span className="text-xs text-muted-foreground ml-auto">{images.length}/10</span>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 mb-4">
                                {imagePreviews.map((preview, i) => (
                                    <div key={i} className="relative aspect-square rounded-xl overflow-hidden border-2 border-primary/20 group">
                                        <img src={preview} alt="" className="w-full h-full object-cover" />
                                        <button
                                            onClick={() => removeImage(i)}
                                            className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                        >
                                            <X className="w-3.5 h-3.5" />
                                        </button>
                                        {i === 0 && (
                                            <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 bg-primary text-white text-[10px] font-bold rounded-full">
                                                Cover
                                            </span>
                                        )}
                                    </div>
                                ))}

                                {images.length < 10 && (
                                    <label className="aspect-square rounded-xl border-2 border-dashed border-primary/30 hover:border-primary/60 flex flex-col items-center justify-center cursor-pointer transition-colors bg-primary/5 hover:bg-primary/10">
                                        <Upload className="w-6 h-6 text-primary/60 mb-1" />
                                        <span className="text-xs text-primary/60 font-medium">Add Photo</span>
                                        <input
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            multiple
                                            onChange={handleImageSelect}
                                            className="hidden"
                                        />
                                    </label>
                                )}
                            </div>

                            <p className="text-xs text-muted-foreground mb-6">
                                JPEG, PNG, or WebP · Max 10MB each · First image is the cover photo
                            </p>

                            <div className="flex justify-end">
                                <button
                                    onClick={() => images.length > 0 && setStep(2)}
                                    disabled={images.length === 0}
                                    className="px-6 h-11 bg-gradient-primary text-white font-semibold rounded-xl shadow-md hover:shadow-lg transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Continue
                                    <ArrowRight className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Step 2: Details */}
                    {step === 2 && (
                        <form onSubmit={(e) => { e.preventDefault(); setStep(3); }}>
                            <div className="flex items-center gap-2 mb-6">
                                <FileText className="w-5 h-5 text-primary" />
                                <h2 className="text-lg font-bold">Item Details</h2>
                            </div>

                            {/* AI Button */}
                            <button
                                type="button"
                                onClick={generateAIDescription}
                                disabled={isGeneratingAI || images.length === 0}
                                className="w-full mb-6 p-3 rounded-xl border-2 border-dashed border-violet-300 dark:border-violet-700 bg-violet-50 dark:bg-violet-950/20 hover:bg-violet-100 dark:hover:bg-violet-950/40 transition-colors flex items-center justify-center gap-2 text-sm font-medium text-violet-700 dark:text-violet-400 disabled:opacity-50"
                            >
                                {isGeneratingAI ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    <Sparkles className="w-4 h-4" />
                                )}
                                {isGeneratingAI ? "Generating with AI..." : "✨ Auto-Generate Title & Description"}
                            </button>

                            <div className="space-y-5">
                                {/* Title */}
                                <div>
                                    <label className="text-sm font-medium mb-1.5 block">Title <span className="text-red-500">*</span></label>
                                    <input
                                        {...register("title")}
                                        placeholder="e.g. iPhone 14 Pro Max 256GB — Deep Purple"
                                        className="w-full h-11 px-4 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                                    />
                                    {errors.title && <p className="text-xs text-red-500 mt-1">{errors.title.message}</p>}
                                </div>

                                {/* Description */}
                                <div>
                                    <label className="text-sm font-medium mb-1.5 block">Description <span className="text-red-500">*</span></label>
                                    <textarea
                                        {...register("description")}
                                        rows={5}
                                        placeholder="Describe your item in detail..."
                                        className="w-full px-4 py-3 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all resize-none"
                                    />
                                    {errors.description && <p className="text-xs text-red-500 mt-1">{errors.description.message}</p>}
                                </div>

                                {/* Category */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-sm font-medium mb-1.5 block">Category <span className="text-red-500">*</span></label>
                                        <select
                                            {...register("categoryId")}
                                            className="w-full h-11 px-4 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 appearance-none cursor-pointer"
                                        >
                                            <option value="">Select category</option>
                                            {categories.map((cat) => (
                                                <option key={cat.id} value={cat.id}>{cat.name}</option>
                                            ))}
                                        </select>
                                        {errors.categoryId && <p className="text-xs text-red-500 mt-1">{errors.categoryId.message}</p>}
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium mb-1.5 block">Subcategory</label>
                                        <select
                                            {...register("subcategoryId")}
                                            disabled={!selectedCategory?.subcategories?.length}
                                            className="w-full h-11 px-4 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 appearance-none cursor-pointer disabled:opacity-50"
                                        >
                                            <option value="">Select subcategory</option>
                                            {selectedCategory?.subcategories?.map((sub) => (
                                                <option key={sub.id} value={sub.id}>{sub.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                {/* Condition */}
                                <div>
                                    <label className="text-sm font-medium mb-2 block">Condition <span className="text-red-500">*</span></label>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                        {conditionOptions.map((opt) => (
                                            <label
                                                key={opt.value}
                                                className={cn(
                                                    "relative flex flex-col items-center p-3 rounded-xl border-2 cursor-pointer transition-all text-center",
                                                    watch("condition") === opt.value
                                                        ? "border-primary bg-primary/5 shadow-md"
                                                        : "border-transparent bg-muted/50 hover:bg-muted"
                                                )}
                                            >
                                                <input
                                                    type="radio"
                                                    value={opt.value}
                                                    {...register("condition")}
                                                    className="sr-only"
                                                />
                                                <span className="text-sm font-semibold">{opt.label}</span>
                                                <span className="text-[10px] text-muted-foreground mt-0.5">{opt.desc}</span>
                                            </label>
                                        ))}
                                    </div>
                                    {errors.condition && <p className="text-xs text-red-500 mt-1">{errors.condition.message}</p>}
                                </div>
                            </div>

                            <div className="flex justify-between mt-8">
                                <button
                                    type="button"
                                    onClick={() => setStep(1)}
                                    className="px-4 h-11 border rounded-xl font-medium hover:bg-accent transition-all flex items-center gap-2 text-sm"
                                >
                                    <ArrowLeft className="w-4 h-4" />
                                    Back
                                </button>
                                <button
                                    type="submit"
                                    className="px-6 h-11 bg-gradient-primary text-white font-semibold rounded-xl shadow-md hover:shadow-lg transition-all flex items-center gap-2"
                                >
                                    Continue
                                    <ArrowRight className="w-4 h-4" />
                                </button>
                            </div>
                        </form>
                    )}

                    {/* Step 3: Price & Location */}
                    {step === 3 && (
                        <form onSubmit={handleSubmit(onSubmit)}>
                            <div className="flex items-center gap-2 mb-6">
                                <Tag className="w-5 h-5 text-primary" />
                                <h2 className="text-lg font-bold">Price & Location</h2>
                            </div>

                            <div className="space-y-5">
                                {/* Price */}
                                <div>
                                    <label className="text-sm font-medium mb-1.5 block">Price (₹) <span className="text-red-500">*</span></label>
                                    <div className="relative">
                                        <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                        <input
                                            type="number"
                                            {...register("price", { valueAsNumber: true })}
                                            placeholder="e.g. 15000"
                                            className="w-full h-11 pl-10 pr-4 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                                        />
                                    </div>
                                    {errors.price && <p className="text-xs text-red-500 mt-1">{errors.price.message}</p>}
                                    <p className="text-xs text-muted-foreground mt-1">Enter the amount in rupees. The buyer will see this price.</p>
                                </div>

                                {/* City + State */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-sm font-medium mb-1.5 block">City <span className="text-red-500">*</span></label>
                                        <div className="relative">
                                            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                            <input
                                                {...register("city")}
                                                placeholder="e.g. Mumbai"
                                                className="w-full h-11 pl-10 pr-4 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                                            />
                                        </div>
                                        {errors.city && <p className="text-xs text-red-500 mt-1">{errors.city.message}</p>}
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium mb-1.5 block">State <span className="text-red-500">*</span></label>
                                        <select
                                            {...register("state")}
                                            className="w-full h-11 px-4 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 appearance-none cursor-pointer"
                                        >
                                            <option value="">Select state</option>
                                            {INDIAN_STATES.map((s) => (
                                                <option key={s} value={s}>{s}</option>
                                            ))}
                                        </select>
                                        {errors.state && <p className="text-xs text-red-500 mt-1">{errors.state.message}</p>}
                                    </div>
                                </div>

                                {/* Pincode */}
                                <div>
                                    <label className="text-sm font-medium mb-1.5 block">Pincode <span className="text-red-500">*</span></label>
                                    <input
                                        {...register("pincode")}
                                        placeholder="400001"
                                        maxLength={6}
                                        className="w-full h-11 px-4 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                                    />
                                    {errors.pincode && <p className="text-xs text-red-500 mt-1">{errors.pincode.message}</p>}
                                </div>
                            </div>

                            <div className="flex justify-between mt-8">
                                <button
                                    type="button"
                                    onClick={() => setStep(2)}
                                    className="px-4 h-11 border rounded-xl font-medium hover:bg-accent transition-all flex items-center gap-2 text-sm"
                                >
                                    <ArrowLeft className="w-4 h-4" />
                                    Back
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="px-6 h-11 bg-gradient-primary text-white font-semibold rounded-xl shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {isSubmitting ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <Package className="w-4 h-4" />
                                    )}
                                    Publish Listing
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}
