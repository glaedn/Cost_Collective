import express from 'express';
import prisma from '../lib/prisma.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// Get Price Aggregation
router.get('/aggregate', async (req, res) => {
  try {
    const { item, city, state } = req.query;

    const whereClause = {
      itemName: { contains: item, mode: 'insensitive' },
      receipt: { status: 'VALIDATED' }
    };

    if (city || state) {
      whereClause.receipt.location = {};
      if (city) whereClause.receipt.location.city = { contains: city, mode: 'insensitive' };
      if (state) whereClause.receipt.location.state = { equals: state.toUpperCase() };
    }

    const aggregation = await prisma.lineItem.aggregate({
      where: whereClause,
      _avg: { price: true },
      _min: { price: true },
      _max: { price: true },
      _count: { price: true }
    });

    // Calculate stddev using raw SQL for accuracy
    const rawStats = await prisma.$queryRaw`
      SELECT STDDEV(CAST(price AS DOUBLE PRECISION)) as stddev
      FROM "LineItem" li
      JOIN "Receipt" r ON li."receiptId" = r.id
      JOIN "Location" l ON r."locationId" = l.id
      WHERE li."itemName" ILIKE ${'%' + item + '%'}
      AND r.status = 'VALIDATED'
      ${city ? prisma.sql`AND l.city ILIKE ${'%' + city + '%'}` : prisma.sql``}
      ${state ? prisma.sql`AND l.state = ${state.toUpperCase()}` : prisma.sql``}
    `;

    const stddev = rawStats[0]?.stddev || 0;

    // Historical Bucketing (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const history = await prisma.lineItem.findMany({
      where: {
        ...whereClause,
        receipt: {
          ...whereClause.receipt,
          uploadedAt: { gte: sixMonthsAgo }
        }
      },
      select: {
        price: true,
        receipt: { select: { uploadedAt: true } }
      },
      orderBy: { receipt: { uploadedAt: 'asc' } }
    });

    // Group by month
    const monthlyHistory = history.reduce((acc, curr) => {
      const month = curr.receipt.uploadedAt.toISOString().substring(0, 7); // YYYY-MM
      if (!acc[month]) acc[month] = { month, avgPrice: 0, count: 0, sum: 0 };
      acc[month].sum += parseFloat(curr.price);
      acc[month].count += 1;
      acc[month].avgPrice = acc[month].sum / acc[month].count;
      return acc;
    }, {});

    res.json({
      avg: aggregation._avg.price,
      min: aggregation._min.price,
      max: aggregation._max.price,
      count: aggregation._count.price,
      stddev,
      history: Object.values(monthlyHistory)
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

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

    // Implement Anomaly Detection
    const prices = lineItems.map(item => parseFloat(item.price));
    const avg = prices.length ? prices.reduce((a, b) => a + b, 0) / prices.length : 0;
    const stddev = prices.length ? Math.sqrt(prices.map(x => Math.pow(x - avg, 2)).reduce((a, b) => a + b, 0) / prices.length) : 0;

    const resultsWithAnomalies = lineItems.map(item => ({
      ...item,
      isAnomaly: stddev > 0 && Math.abs(parseFloat(item.price) - avg) > 2 * stddev
    }));

    res.json(resultsWithAnomalies);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Flag a price record
router.post('/:lineItemId/flag', auth, async (req, res) => {
  try {
    const { lineItemId } = req.params;
    const { reason } = req.body;

    const dispute = await prisma.dispute.create({
      data: {
        userId: req.user.id,
        lineItemId: parseInt(lineItemId),
        reason: reason || 'OTHER'
      }
    });

    // Mark the associated receipt as PENDING again for re-validation if it was VALIDATED
    const lineItem = await prisma.lineItem.findUnique({
      where: { id: parseInt(lineItemId) },
      include: { receipt: true }
    });

    if (lineItem.receipt.status === 'VALIDATED') {
      await prisma.receipt.update({
        where: { id: lineItem.receiptId },
        data: { status: 'PENDING' }
      });
    }

    res.status(201).json(dispute);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update Dispute Status (and potentially revoke credits)
router.patch('/disputes/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { id } = req.params;
    const { status } = req.body;

    const dispute = await prisma.dispute.update({
      where: { id: parseInt(id) },
      data: { status },
      include: { lineItem: { include: { receipt: true } } }
    });

    if (status === 'UPHELD') {
      // Revoke credits from the uploader
      const contributionCredit = await prisma.credit.findFirst({
        where: {
          userId: dispute.lineItem.receipt.userId,
          sourceId: dispute.lineItem.receiptId,
          creditType: 'CONTRIBUTION'
        }
      });

      if (contributionCredit) {
        await prisma.credit.delete({ where: { id: contributionCredit.id } });
      }

      // Mark receipt as REJECTED
      await prisma.receipt.update({
        where: { id: dispute.lineItem.receiptId },
        data: { status: 'REJECTED' }
      });
    }

    res.json(dispute);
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
