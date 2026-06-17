import prisma from '../src/lib/prisma.js';

const canonicalCategories = [
  { name: 'Groceries', subcategories: ['Produce', 'Dairy', 'Meat', 'Bakery', 'Beverages', 'Frozen', 'Pantry'] },
  { name: 'Electronics', subcategories: ['Computers', 'Phones', 'Audio', 'Video', 'Gaming'] },
  { name: 'Gas & Fuel', subcategories: ['Regular', 'Premium', 'Diesel', 'Electric'] },
  { name: 'Restaurants', subcategories: ['Fast Food', 'Casual', 'Fine Dining', 'Cafe'] },
  { name: 'Healthcare', subcategories: ['Pharmacy', 'Personal Care', 'Supplements'] },
  { name: 'Household', subcategories: ['Cleaning', 'Supplies', 'Decor', 'Kitchen'] },
  { name: 'Clothing', subcategories: ['Mens', 'Womens', 'Kids', 'Accessories'] },
  { name: 'Other', subcategories: [] }
];

async function seed() {
  console.log('Seeding canonical categories...');
  for (const cat of canonicalCategories) {
    await prisma.category.upsert({
      where: { name: cat.name },
      update: { subcategories: cat.subcategories },
      create: { name: cat.name, subcategories: cat.subcategories }
    });
    console.log(`- ${cat.name} (${cat.subcategories.length} subcategories)`);
  }
  console.log('Seeding complete.');
}

seed()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
