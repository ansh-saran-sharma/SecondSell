import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

const pool = new pg.Pool({ connectionString: process.env.DIRECT_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const categories = [
    {
        name: "Electronics",
        slug: "electronics",
        icon: "Smartphone",
        description: "Phones, Laptops, TVs, Cameras & Accessories",
        sortOrder: 1,
        subcategories: [
            { name: "Mobile Phones", slug: "mobile-phones" },
            { name: "Laptops & Computers", slug: "laptops-computers" },
            { name: "Televisions", slug: "televisions" },
            { name: "Cameras & Photography", slug: "cameras-photography" },
            { name: "Audio & Headphones", slug: "audio-headphones" },
            { name: "Tablets & E-Readers", slug: "tablets-ereaders" },
            { name: "Accessories", slug: "electronics-accessories" },
        ],
    },
    {
        name: "Furniture & Home",
        slug: "furniture-home",
        icon: "Sofa",
        description: "Sofas, Tables, Beds, Appliances & Decor",
        sortOrder: 2,
        subcategories: [
            { name: "Sofas & Seating", slug: "sofas-seating" },
            { name: "Tables & Desks", slug: "tables-desks" },
            { name: "Beds & Mattresses", slug: "beds-mattresses" },
            { name: "Home Appliances", slug: "home-appliances" },
            { name: "Home Decor", slug: "home-decor" },
            { name: "Kitchen & Dining", slug: "kitchen-dining" },
            { name: "Storage & Organization", slug: "storage-organization" },
        ],
    },
    {
        name: "Clothing & Accessories",
        slug: "clothing-accessories",
        icon: "Shirt",
        description: "Men, Women, Kids, Bags, Shoes & Jewellery",
        sortOrder: 3,
        subcategories: [
            { name: "Men's Clothing", slug: "mens-clothing" },
            { name: "Women's Clothing", slug: "womens-clothing" },
            { name: "Kids' Clothing", slug: "kids-clothing" },
            { name: "Bags & Luggage", slug: "bags-luggage" },
            { name: "Shoes & Footwear", slug: "shoes-footwear" },
            { name: "Jewellery & Watches", slug: "jewellery-watches" },
        ],
    },
    {
        name: "Books, Stationery & Media",
        slug: "books-stationery-media",
        icon: "BookOpen",
        description: "Books, Magazines, DVDs & Games",
        sortOrder: 4,
        subcategories: [
            { name: "Books", slug: "books" },
            { name: "Magazines & Comics", slug: "magazines-comics" },
            { name: "DVDs & Blu-ray", slug: "dvds-bluray" },
            { name: "Stationery & Art Supplies", slug: "stationery-art" },
        ],
    },
    {
        name: "Sports & Outdoors",
        slug: "sports-outdoors",
        icon: "Dumbbell",
        description: "Gym, Cycling, Cricket & Outdoor Gear",
        sortOrder: 5,
        subcategories: [
            { name: "Gym & Fitness", slug: "gym-fitness" },
            { name: "Cycling", slug: "cycling" },
            { name: "Cricket & Bat Sports", slug: "cricket-bat-sports" },
            { name: "Outdoor & Camping", slug: "outdoor-camping" },
            { name: "Swimming & Water Sports", slug: "swimming-water" },
        ],
    },
    {
        name: "Toys & Games",
        slug: "toys-games",
        icon: "Gamepad2",
        description: "Board Games, Kids Toys & Video Games",
        sortOrder: 6,
        subcategories: [
            { name: "Board Games & Puzzles", slug: "board-games-puzzles" },
            { name: "Kids' Toys", slug: "kids-toys" },
            { name: "Video Games & Consoles", slug: "video-games-consoles" },
            { name: "Action Figures & Collectibles", slug: "action-figures" },
        ],
    },
    {
        name: "Vehicles & Parts",
        slug: "vehicles-parts",
        icon: "Car",
        description: "Bicycles, Scooters & Car Accessories",
        sortOrder: 7,
        subcategories: [
            { name: "Bicycles", slug: "bicycles" },
            { name: "Scooters & Mopeds", slug: "scooters-mopeds" },
            { name: "Car Accessories", slug: "car-accessories" },
            { name: "Bike Accessories", slug: "bike-accessories" },
            { name: "Spare Parts", slug: "spare-parts" },
        ],
    },
    {
        name: "Collectibles & Antiques",
        slug: "collectibles-antiques",
        icon: "Crown",
        description: "Vintage items, rare collectibles & antiques",
        sortOrder: 8,
        subcategories: [
            { name: "Vintage Items", slug: "vintage-items" },
            { name: "Coins & Stamps", slug: "coins-stamps" },
            { name: "Art & Paintings", slug: "art-paintings" },
            { name: "Rare Collectibles", slug: "rare-collectibles" },
        ],
    },
    {
        name: "Musical Instruments",
        slug: "musical-instruments",
        icon: "Music",
        description: "Guitars, keyboards, drums & audio equipment",
        sortOrder: 9,
        subcategories: [
            { name: "Guitars", slug: "guitars" },
            { name: "Keyboards & Pianos", slug: "keyboards-pianos" },
            { name: "Drums & Percussion", slug: "drums-percussion" },
            { name: "Wind Instruments", slug: "wind-instruments" },
            { name: "Audio Equipment", slug: "audio-equipment" },
        ],
    },
    {
        name: "Others",
        slug: "others",
        icon: "Package",
        description: "Everything else that doesn't fit other categories",
        sortOrder: 10,
        subcategories: [
            { name: "Pet Supplies", slug: "pet-supplies" },
            { name: "Garden & Outdoor", slug: "garden-outdoor" },
            { name: "Baby & Kids", slug: "baby-kids" },
            { name: "Health & Beauty", slug: "health-beauty" },
            { name: "Miscellaneous", slug: "miscellaneous" },
        ],
    },
];

const platformConfigDefaults = [
    {
        key: "buyer_commission_percent",
        value: "5",
        description: "Commission percentage charged to buyer (added on top of item price)",
    },
    {
        key: "seller_commission_percent",
        value: "10",
        description: "Commission percentage deducted from seller payout",
    },
    {
        key: "gst_rate_percent",
        value: "18",
        description: "GST rate on platform commission (Indian regulation)",
    },
    {
        key: "promoted_listing_fee_paise",
        value: "9900",
        description: "Fee for listing promotion in paise (₹99)",
    },
    {
        key: "promoted_listing_duration_days",
        value: "7",
        description: "Number of days a promoted listing stays boosted",
    },
    {
        key: "escrow_auto_release_hours",
        value: "48",
        description: "Hours after delivery to auto-release escrow if buyer doesn't respond",
    },
    {
        key: "seller_ship_within_days",
        value: "3",
        description: "Business days within which seller must ship the item",
    },
    {
        key: "max_images_per_listing",
        value: "10",
        description: "Maximum number of images allowed per listing",
    },
    {
        key: "ai_generations_per_hour",
        value: "5",
        description: "Maximum AI description generation calls per user per hour",
    },
    {
        key: "max_image_size_mb",
        value: "10",
        description: "Maximum image file size in megabytes",
    },
];

async function main() {
    console.log("🌱 Seeding database...\n");

    // Seed categories and subcategories
    for (const cat of categories) {
        const { subcategories: subs, ...categoryData } = cat;
        const category = await prisma.category.upsert({
            where: { slug: categoryData.slug },
            update: categoryData,
            create: categoryData,
        });
        console.log(`  ✅ Category: ${category.name}`);

        for (let i = 0; i < subs.length; i++) {
            await prisma.subcategory.upsert({
                where: {
                    categoryId_slug: {
                        categoryId: category.id,
                        slug: subs[i].slug,
                    },
                },
                update: { ...subs[i], sortOrder: i + 1 },
                create: {
                    ...subs[i],
                    categoryId: category.id,
                    sortOrder: i + 1,
                },
            });
        }
    }

    // Seed platform config
    console.log("\n  ⚙️  Platform Config:");
    for (const config of platformConfigDefaults) {
        await prisma.platformConfig.upsert({
            where: { key: config.key },
            update: config,
            create: config,
        });
        console.log(`    ✅ ${config.key} = ${config.value}`);
    }

    console.log("\n🎉 Seed completed successfully!");
}

main()
    .then(async () => {
        await prisma.$disconnect();
    })
    .catch(async (e) => {
        console.error("❌ Seed failed:", e);
        await prisma.$disconnect();
        process.exit(1);
    });
