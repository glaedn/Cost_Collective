import express from 'express';
import prisma from '../lib/prisma.js';

const router = express.Router();

// Search prices
router.get('/search', async (req, res) => {
  try {
    const { q, city, state } = req.query;

    const whereClause = {
      itemName: { contains: q, mode: 'insensitive' },
      receipt: {
        status: 'VALIDATED'
      }
    };

    if (city || state) {
      whereClause.receipt.location = {};
      if (city) whereClause.receipt.location.city = { contains: city, mode: 'insensitive' };
      if (state) whereClause.receipt.location.state = { equals: state.toUpperCase() };
    }

    const lineItems = await prisma.lineItem.findMany({
      where: whereClause,
      include: {
        receipt: {
          include: {
            category: true,
            location: true,
          }
        }
      }
    });
    res.json(lineItems);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get categories with sample data
router.get('/categories', async (req, res) => {
  try {
    const categories = await prisma.category.findMany({
      include: {
        _count: {
          select: { receipts: { where: { status: 'VALIDATED' } } }
        }
      }
    });
    res.json(categories);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
