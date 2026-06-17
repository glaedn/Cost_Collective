import express from 'express';
import prisma from '../lib/prisma.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// Get user credits
router.get('/user', auth, async (req, res) => {
  try {
    const credits = await prisma.credit.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
    });

    const totalAmount = credits.reduce((sum, c) => sum + parseFloat(c.amount), 0);

    res.json({ totalAmount, history: credits });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get credit summary and ownership share
router.get('/summary', auth, async (req, res) => {
  try {
    const userId = req.user.id;

    // Get user's total credits
    const userCreditsAggregate = await prisma.credit.aggregate({
      where: { userId },
      _sum: { amount: true }
    });
    const userTotalCredits = parseFloat(userCreditsAggregate._sum.amount || 0);

    // Get global total credits
    const globalCreditsAggregate = await prisma.credit.aggregate({
      _sum: { amount: true }
    });
    const globalTotalCredits = parseFloat(globalCreditsAggregate._sum.amount || 0);

    // Calculate ownership percentage
    const ownershipPercent = globalTotalCredits > 0
      ? (userTotalCredits / globalTotalCredits) * 100
      : 0;

    // Determine tier
    let tier = 'Observer';
    if (userTotalCredits >= 2000) tier = 'Founding Member';
    else if (userTotalCredits >= 500) tier = 'Steward';
    else if (userTotalCredits >= 100) tier = 'Contributor';

    res.json({
      userTotalCredits,
      globalTotalCredits,
      ownershipPercent: parseFloat(ownershipPercent.toFixed(4)),
      tier
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Nightly/Triggered job to recalculate ownership weights
router.post('/recalculate-ownership', async (req, res) => {
  try {
    const users = await prisma.user.findMany();
    const allCredits = await prisma.credit.findMany();
    const totalSystemCredits = allCredits.reduce((sum, c) => sum + parseFloat(c.amount), 0);

    for (const user of users) {
      const userCredits = allCredits
        .filter(c => c.userId === user.id)
        .reduce((sum, c) => sum + parseFloat(c.amount), 0);

      const weight = totalSystemCredits > 0 ? userCredits / totalSystemCredits : 0;

      await prisma.ownershipLedger.upsert({
        where: { userId: user.id },
        update: { totalCredits: userCredits, ownershipWeight: weight, lastCalculated: new Date() },
        create: { userId: user.id, totalCredits: userCredits, ownershipWeight: weight },
      });
    }

    res.json({ message: 'Ownership weights recalculated' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
