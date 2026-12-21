/**
 * Demo data:  npm run seed
 *  - waste categories, service areas, recycling centers
 *  - demo Operator + demo Customer accounts (+ admin if missing)
 *  - a few sample collection requests in REQUESTED status
 * Safe to run more than once (it skips data that already exists).
 */
import mongoose from "mongoose";
import env from "../config/env.js";
import { User, Category, Area, RecyclingCenter, CollectionRequest } from "../models/index.js";
import { createAccount, closeAuthClient } from "../lib/authAccounts.js";
import { calcEstimatedFee, generateRequestNo } from "../utils/fee.js";

const img = (name) => `${env.clientUrl}/images/categories/${name}.svg`;

const CATEGORIES = [
  { name: "Plastic", pricePerKg: 25, image: img("plastic"), description: "Bottles, containers, packaging and other household plastic that can be shredded and remade.", examples: ["PET bottles", "Food containers", "Shampoo bottles", "Plastic bags (clean)"] },
  { name: "Paper & Cardboard", pricePerKg: 15, image: img("paper"), description: "Dry paper, newspapers, office paper and flattened cardboard boxes for pulping and reuse.", examples: ["Newspapers", "Cardboard boxes", "Office paper", "Books & copies"] },
  { name: "Metal", pricePerKg: 40, image: img("metal"), description: "Aluminium cans, tins and scrap metal that can be melted and recycled again and again.", examples: ["Aluminium cans", "Tin cans", "Steel utensils", "Scrap iron"] },
  { name: "Glass", pricePerKg: 12, image: img("glass"), description: "Glass bottles and jars sorted by colour and crushed into cullet for new glass.", examples: ["Glass bottles", "Jars", "Broken glass (wrapped)"] },
  { name: "E-Waste", pricePerKg: 60, image: img("ewaste"), description: "Old electronics handled safely so metals are recovered and toxic parts don't reach landfills.", examples: ["Mobile phones", "Chargers & cables", "Laptops", "Batteries"] },
  { name: "Organic", pricePerKg: 8, image: img("organic"), description: "Kitchen and garden waste turned into compost and biogas instead of rotting in dumps.", examples: ["Vegetable peels", "Food scraps", "Garden leaves", "Tea leaves"] },
];

const AREAS = [
  { name: "Dhanmondi", city: "Dhaka", description: "Dhanmondi R/A and nearby roads" },
  { name: "Mirpur", city: "Dhaka", description: "Mirpur 1 – 14, Pallabi, Kazipara" },
  { name: "Uttara", city: "Dhaka", description: "Uttara sectors 1 – 18" },
  { name: "Gulshan", city: "Dhaka", description: "Gulshan 1 & 2, Banani, Baridhara" },
  { name: "Ashulia (DIU Smart City)", city: "Savar", description: "Daffodil Smart City, Birulia, Ashulia" },
  { name: "Agrabad", city: "Chattogram", description: "Agrabad commercial area", isActive: false },
];

async function ensureUser({ name, email, password, phone, role }) {
  const existing = await User.findOne({ email }).lean();
  if (existing) return existing._id;
  const id = await createAccount({ name, email, password, phone, role });
  console.log(`  + ${role}: ${email} / ${password}`);
  return new mongoose.Types.ObjectId(id);
}

async function main() {
  await mongoose.connect(env.mongoUri);
  console.log("🌱 Seeding demo data...");

  for (const c of CATEGORIES) {
    const slug = c.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    await Category.updateOne({ slug }, { $setOnInsert: { ...c, slug, isActive: true } }, { upsert: true });
  }
  for (const a of AREAS) {
    await Area.updateOne({ name: a.name, city: a.city }, { $setOnInsert: { isActive: true, ...a } }, { upsert: true });
  }
  const cats = await Category.find().lean();
  const byName = (n) => cats.find((c) => c.name === n)?._id;
  const CENTERS = [
    { name: "GreenCycle Plastic Recovery", address: "Tongi BSCIC, Gazipur", phone: "01711000001", acceptedCategories: [byName("Plastic"), byName("Glass")] },
    { name: "PaperLoop Pulp Mill", address: "Kanchpur, Narayanganj", phone: "01711000002", acceptedCategories: [byName("Paper & Cardboard")] },
    { name: "MetalWorks Scrap Center", address: "Dholaikhal, Old Dhaka", phone: "01711000003", acceptedCategories: [byName("Metal"), byName("E-Waste")] },
    { name: "BioCompost Savar", address: "Hemayetpur, Savar", phone: "01711000004", acceptedCategories: [byName("Organic")] },
  ];
  for (const c of CENTERS) await RecyclingCenter.updateOne({ name: c.name }, { $setOnInsert: { ...c, isActive: true } }, { upsert: true });
  console.log(`  ✓ ${CATEGORIES.length} categories, ${AREAS.length} areas, ${CENTERS.length} recycling centers`);

  console.log("👤 Demo accounts:");
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    await ensureUser({ name: process.env.ADMIN_NAME || "Platform Admin", email: process.env.ADMIN_EMAIL.toLowerCase(), password: process.env.ADMIN_PASSWORD, phone: process.env.ADMIN_PHONE || "", role: "admin" });
  }
  await ensureUser({ name: "Karim Operator", email: "operator@ecocollect.com", password: "Operator@123", phone: "01811111111", role: "operator" });
  await ensureUser({ name: "Sadia Operator", email: "operator2@ecocollect.com", password: "Operator@123", phone: "01822222222", role: "operator" });
  const customerId = await ensureUser({ name: "Rahim Customer", email: "customer@ecocollect.com", password: "Customer@123", phone: "01911111111", role: "customer" });

  if (!(await CollectionRequest.exists({ "customer.id": customerId }))) {
    const customer = await User.findById(customerId).lean();
    const area = await Area.findOne({ name: "Dhanmondi" }).lean();
    const pick = (names) =>
      names.map(([n, w]) => {
        const c = cats.find((x) => x.name === n);
        return { category: c._id, name: c.name, image: c.image, unitPrice: c.pricePerKg, estimatedWeight: w, description: "" };
      });
    const samples = [pick([["Plastic", 8], ["Paper & Cardboard", 12]]), pick([["Metal", 5]]), pick([["E-Waste", 3], ["Glass", 6]])];
    for (const [i, items] of samples.entries()) {
      await CollectionRequest.create({
        requestNo: generateRequestNo(),
        customer: { id: customer._id, name: customer.name, email: customer.email, phone: customer.phone },
        items,
        pickup: {
          address: `House ${12 + i}, Road ${4 + i}, Dhanmondi`,
          area: area._id,
          areaName: area.name,
          city: area.city,
          preferredDate: new Date(Date.now() + (i + 2) * 86400000),
          timeSlot: "10:00 AM - 12:00 PM",
          instructions: i === 0 ? "Please call before coming" : "",
        },
        estimatedFee: calcEstimatedFee(items),
        timeline: [{ status: "REQUESTED", note: "Collection request submitted", by: customer.name }],
      });
    }
    console.log("  ✓ 3 sample requests created for the demo customer");
  }
  console.log("✅ Done");
}

main()
  .catch((e) => {
    console.error("❌", e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
    await closeAuthClient();
  });
