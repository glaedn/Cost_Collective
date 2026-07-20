import prisma from '../src/lib/prisma.js';

async function test() {
  console.log('--- Testing Phase 3 Logic ---');

  // 1. Setup Test Data
  const user = await prisma.user.upsert({
    where: { email: 'tester@example.com' },
    update: { reputationScore: 1.0 },
    create: { email: 'tester@example.com', passwordHash: 'hash', reputationScore: 1.0 }
  });

  const category = await prisma.category.findUnique({ where: { name: 'Groceries' } });
  const location = await prisma.location.upsert({
    where: { name_city_state_country_postalCode: { name: 'test', city: 'test', state: 'TS', country: 'USA', postalCode: '12345' } },
    update: {},
    create: { name: 'test', city: 'test', state: 'TS', country: 'USA', postalCode: '12345' }
  });

  const receipt = await prisma.receipt.create({
    data: {
      userId: user.id,
      imageUrl: 'https://example.com/image.jpg',
      categoryId: category.id,
      locationId: location.id,
      lineItems: {
        create: [
          { itemName: 'Milk', price: 3.50, quantity: 1, confidence: 1.0 },
          { itemName: 'Milk', price: 100.00, quantity: 1, confidence: 1.0 } // Anomaly
        ]
      }
    },
    include: { lineItems: true }
  });

  console.log('Test data created.');

  // 2. Test Weighted Quorum
  // Total reputation for this user is 1.0. Quorum is 3.0. One validation should NOT validate it.
  const v1 = await prisma.validation.create({
    data: { receiptId: receipt.id, validatorId: user.id, accuracyScore: 1.0 }
  });

  const rUpdated = await prisma.receipt.findUnique({ where: { id: receipt.id } });
  console.log(`Status after 1.0 rep validation: ${rUpdated.status} (Expected: PENDING)`);

  // 3. Test Anomaly Detection logic (via manual check of the logic we implemented)
  const prices = [3.50, 100.00, 3.60, 3.40];
  const avg = prices.reduce((a, b) => a + b, 0) / prices.length;
  const stddev = Math.sqrt(prices.map(x => Math.pow(x - avg, 2)).reduce((a, b) => a + b, 0) / prices.length);
  console.log(`Manual Anomaly Check: Avg=${avg.toFixed(2)}, StdDev=${stddev.toFixed(2)}`);
  prices.forEach(p => {
      const isAnomaly = Math.abs(p - avg) > 2 * stddev;
      console.log(`Price ${p}: ${isAnomaly ? 'ANOMALY' : 'NORMAL'}`);
  });

  // Cleanup
  await prisma.dispute.deleteMany({ where: { userId: user.id } });
  await prisma.validation.deleteMany({ where: { receiptId: receipt.id } });
  await prisma.lineItem.deleteMany({ where: { receiptId: receipt.id } });
  await prisma.receipt.delete({ where: { id: receipt.id } });

  console.log('--- Test Finished ---');
}

test()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
