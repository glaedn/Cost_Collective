import express from 'express';
import prisma from '../lib/prisma.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// Submit validation
router.post('/', auth, async (req, res) => {
  try {
    const { receiptId, accuracyScore, notes } = req.body;

    const validation = await prisma.validation.create({
      data: {
        receiptId: parseInt(receiptId),
        validatorId: req.user.id,
        accuracyScore: parseFloat(accuracyScore),
        notes,
      },
    });

    // Update receipt status if validation is good
    if (accuracyScore >= 0.8) {
      await prisma.receipt.update({
        where: { id: parseInt(receiptId) },
        data: { status: 'VALIDATED' },
      });

      // Issue credits
      await prisma.credit.create({
        data: {
          userId: req.user.id,
          creditType: 'VERIFICATION',
          amount: 10,
          sourceId: validation.id,
        },
      });

      // Also issue credits to uploader
      const receipt = await prisma.receipt.findUnique({ where: { id: parseInt(receiptId) } });
      await prisma.credit.create({
        data: {
          userId: receipt.userId,
          creditType: 'CONTRIBUTION',
          amount: 50,
          sourceId: receipt.id,
        },
      });
    }

    res.status(201).json(validation);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
