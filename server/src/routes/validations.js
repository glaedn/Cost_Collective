import express from 'express';
import prisma from '../lib/prisma.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// Submit validation
router.post('/', auth, async (req, res) => {
  try {
    const { receiptId, accuracyScore, notes } = req.body;
    const parsedReceiptId = parseInt(receiptId);
    const parsedScore = parseFloat(accuracyScore);

    // 1. Ownership check (Self-validation block)
    const receipt = await prisma.receipt.findUnique({
      where: { id: parsedReceiptId },
    });

    if (!receipt) {
      return res.status(404).json({ error: 'Receipt not found' });
    }

    if (receipt.userId === req.user.id) {
      return res.status(403).json({ error: 'You cannot validate your own receipt' });
    }

    // 2. Create validation (Double-validation block handled by DB unique constraint)
    let validation;
    try {
      validation = await prisma.validation.create({
        data: {
          receiptId: parsedReceiptId,
          validatorId: req.user.id,
          accuracyScore: parsedScore,
          notes,
        },
      });
    } catch (dbError) {
      if (dbError.code === 'P2002') {
        return res.status(400).json({ error: 'You have already validated this receipt' });
      }
      throw dbError;
    }

    // 3. Quorum logic
    if (parsedScore >= 0.8) {
      // Count total valid validations for this receipt
      const validValidationsCount = await prisma.validation.count({
        where: {
          receiptId: parsedReceiptId,
          accuracyScore: { gte: 0.8 },
        },
      });

      // Fetch MIN_QUORUM from settings
      const quorumSetting = await prisma.settings.findUnique({
        where: { key: 'MIN_QUORUM' },
      });
      const minQuorum = parseInt(quorumSetting?.value || '3');

      // Only mark VALIDATED and issue credits if quorum met
      if (validValidationsCount >= minQuorum) {
        await prisma.receipt.update({
          where: { id: parsedReceiptId },
          data: { status: 'VALIDATED' },
        });

        // Issue credits to the uploader if not already issued (avoid multiple issues for same receipt)
        // We check if a CONTRIBUTION credit for this receipt already exists
        const existingUploaderCredit = await prisma.credit.findFirst({
          where: {
            sourceId: parsedReceiptId,
            creditType: 'CONTRIBUTION',
          },
        });

        if (!existingUploaderCredit) {
          await prisma.credit.create({
            data: {
              userId: receipt.userId,
              creditType: 'CONTRIBUTION',
              amount: 50,
              sourceId: receipt.id,
            },
          });
        }
      }

      // Always issue credits to the validator for a high-quality validation
      await prisma.credit.create({
        data: {
          userId: req.user.id,
          creditType: 'VERIFICATION',
          amount: 10,
          sourceId: validation.id,
        },
      });
    }

    res.status(201).json(validation);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
