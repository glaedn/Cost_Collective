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

    // 3. Quorum logic (Weighted by Reputation)
    if (parsedScore >= 0.8) {
      // Sum reputation of all high-accuracy validators for this receipt
      const validValidations = await prisma.validation.findMany({
        where: {
          receiptId: parsedReceiptId,
          accuracyScore: { gte: 0.8 },
        },
        include: { validator: true }
      });

      const totalReputationWeight = validValidations.reduce((sum, v) => sum + v.validator.reputationScore, 0);

      // Fetch MIN_REPUTATION_QUORUM from settings
      const quorumSetting = await prisma.settings.findUnique({
        where: { key: 'MIN_REPUTATION_QUORUM' },
      });
      const minRepQuorum = parseFloat(quorumSetting?.value || '3.0');

      // Only mark VALIDATED and issue credits if reputation weight met
      if (totalReputationWeight >= minRepQuorum) {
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

        // Reputation Adjustment for matching quorum outcome
        const allValidations = await prisma.validation.findMany({
          where: { receiptId: parsedReceiptId },
          include: { validator: { include: { expertNotes: true } } }
        });

        for (const v of allValidations) {
          let adjustment = 0;
          if (v.accuracyScore >= 0.8) {
            adjustment = 0.1;
            // Expertise integration
            if (v.validator.role === 'EXPERT' || v.validator.role === 'ADMIN') {
              const avgExpertScore = v.validator.expertNotes.length
                ? v.validator.expertNotes.reduce((s, n) => s + n.accuracyScore, 0) / v.validator.expertNotes.length
                : 0;
              adjustment += avgExpertScore / 10;
            }
          } else if (v.accuracyScore < 0.5) {
            adjustment = -0.2;
          }

          if (adjustment !== 0) {
            await prisma.user.update({
              where: { id: v.validatorId },
              data: {
                reputationScore: {
                  increment: adjustment,
                }
              }
            });

            // Post-update boundary check to keep it within 0.1 - 5.0
            const updatedUser = await prisma.user.findUnique({ where: { id: v.validatorId } });
            if (updatedUser.reputationScore > 5.0 || updatedUser.reputationScore < 0.1) {
              await prisma.user.update({
                where: { id: v.validatorId },
                data: {
                  reputationScore: Math.min(5.0, Math.max(0.1, updatedUser.reputationScore))
                }
              });
            }
          }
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
