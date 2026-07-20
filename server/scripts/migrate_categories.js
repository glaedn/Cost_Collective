import prisma from '../src/lib/prisma.js';

const categoryMap = {
  'grocery': 'Groceries',
  'groceries': 'Groceries',
  'food': 'Groceries',
  'supermarket': 'Groceries',
  'electronics': 'Electronics',
  'tech': 'Electronics',
  'gas': 'Gas & Fuel',
  'fuel': 'Gas & Fuel',
  'restaurant': 'Restaurants',
  'dining': 'Restaurants',
  'health': 'Healthcare',
  'medical': 'Healthcare',
  'household': 'Household',
  'home': 'Household',
  'clothing': 'Clothing',
  'apparel': 'Clothing',
};

async function migrate() {
  console.log('Migrating categories...');
  const categories = await prisma.category.findMany();

  for (const cat of categories) {
    const canonical = categoryMap[cat.name.toLowerCase()];
    if (canonical && canonical !== cat.name) {
      console.log(`Mapping "${cat.name}" to "${canonical}"`);

      // Find the canonical category record
      const canonicalCat = await prisma.category.findUnique({
        where: { name: canonical }
      });

      if (canonicalCat) {
        // Update all receipts and expert notes using this category
        await prisma.receipt.updateMany({
          where: { categoryId: cat.id },
          data: { categoryId: canonicalCat.id }
        });

        await prisma.expertNote.updateMany({
          where: { categoryId: cat.id },
          data: { categoryId: canonicalCat.id }
        });

        // Delete the old category if it's not a canonical one
        // (Wait, we should only delete it if no other records use it,
        // but since we just moved them, it should be safe if it's not in CANONICAL_CATEGORIES)
        const isCanonical = Object.values(categoryMap).includes(cat.name);
        if (!isCanonical) {
            try {
                await prisma.category.delete({ where: { id: cat.id } });
                console.log(`Deleted non-canonical category "${cat.name}"`);
            } catch (e) {
                console.log(`Could not delete "${cat.name}", it might still be in use.`);
            }
        }
      }
    } else if (!Object.values(categoryMap).includes(cat.name) && cat.name !== 'Other') {
        // For anything else that's not canonical, map it to 'Other'
        console.log(`Mapping unknown category "${cat.name}" to "Other"`);
        const otherCat = await prisma.category.findUnique({ where: { name: 'Other' } });
        if (otherCat) {
            await prisma.receipt.updateMany({
                where: { categoryId: cat.id },
                data: { categoryId: otherCat.id }
            });
            await prisma.expertNote.updateMany({
                where: { categoryId: cat.id },
                data: { categoryId: otherCat.id }
            });
            try {
                await prisma.category.delete({ where: { id: cat.id } });
            } catch (e) {}
        }
    }
  }
  console.log('Migration complete.');
}

migrate()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
