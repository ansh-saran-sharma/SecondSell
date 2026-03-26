import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

const pool = new pg.Pool({ connectionString: process.env.DIRECT_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
    console.log("Seeding reviews...");
    await prisma.review.createMany({
        data: [
            {
                name: "Priya Sharma",
                city: "Mumbai",
                text: "Sold my old MacBook in 2 days! The AI listed it perfectly and the escrow gave the buyer confidence. Got ₹45,000 directly in my bank.",
                rating: 5,
                isFeatured: true,
            },
            {
                name: "Rahul Verma",
                city: "Delhi",
                text: "Found a barely-used PS5 for ₹30K. The condition was exactly as described. Shipping was fast and I had 48 hours to verify. Absolutely love this platform!",
                rating: 5,
                isFeatured: true,
            },
            {
                name: "Ananya Patel",
                city: "Bangalore",
                text: "I've sold 15+ items on SecondSell. The AI description feature saves me so much time. Just snap a photo and it does the rest. Highly recommend!",
                rating: 5,
                isFeatured: true,
            },
        ],
    });
    console.log("Reviews seeded successfully.");
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
