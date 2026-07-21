import express from 'express';
import prisma from '../lib/prisma.js';

const router = express.Router();

// Middleware to authenticate API key and enforce tier-based rate limits
const apiKeyAuth = async (req, res, next) => {
  const apiKeyString = req.headers['x-api-key'] || req.query.apiKey;

  if (!apiKeyString) {
    return res.status(401).json({ error: 'API key is required. Please provide it via x-api-key header or apiKey query parameter.' });
  }

  const apiKey = await prisma.apiKey.findUnique({
    where: { key: apiKeyString },
    include: { user: true }
  });

  if (!apiKey) {
    return res.status(401).json({ error: 'Invalid API key.' });
  }

  // Rate Limiting Logic (Calendar-Day comparison to prevent continuous lockout cooling down issue)
  const now = new Date();
  let isNewDay = true;

  if (apiKey.lastUsed) {
    const lastUsed = new Date(apiKey.lastUsed);
    isNewDay = now.getUTCDate() !== lastUsed.getUTCDate() ||
               now.getUTCMonth() !== lastUsed.getUTCMonth() ||
               now.getUTCFullYear() !== lastUsed.getUTCFullYear();
  }

  let updatedCallsCount = apiKey.callsCount;
  if (isNewDay) {
    updatedCallsCount = 0; // Reset count for the calendar day
  }

  const limitMap = {
    FREE: 100,
    PRO: 10000,
    INSTITUTIONAL: Infinity
  };

  const limit = limitMap[apiKey.tier] || 100;

  if (updatedCallsCount >= limit) {
    return res.status(429).json({
      error: `Rate limit exceeded for tier ${apiKey.tier}. Limit is ${limit} requests per day.`
    });
  }

  // Update lastUsed and callsCount
  await prisma.apiKey.update({
    where: { id: apiKey.id },
    data: {
      callsCount: updatedCallsCount + 1,
      lastUsed: now
    }
  });

  req.apiKey = apiKey;
  req.apiUser = apiKey.user;
  next();
};

// Expose /v1/categories
router.get('/categories', apiKeyAuth, async (req, res) => {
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

// Expose /v1/prices/search
router.get('/prices/search', apiKeyAuth, async (req, res) => {
  try {
    const { q, city, state } = req.query;

    if (!q) {
      return res.status(400).json({ error: 'Search query parameter q is required' });
    }

    const whereClause = {
      itemName: { contains: q, mode: 'insensitive' },
      receipt: { status: 'VALIDATED' }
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

// Expose /v1/prices/aggregate
router.get('/prices/aggregate', apiKeyAuth, async (req, res) => {
  try {
    const { item, city, state } = req.query;

    if (!item) {
      return res.status(400).json({ error: 'Item name query parameter is required' });
    }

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

    // Simple stddev calculation in js
    const lineItems = await prisma.lineItem.findMany({
      where: whereClause,
      select: { price: true }
    });

    const prices = lineItems.map(li => parseFloat(li.price));
    const avg = prices.length ? prices.reduce((a, b) => a + b, 0) / prices.length : 0;
    const stddev = prices.length ? Math.sqrt(prices.map(x => Math.pow(x - avg, 2)).reduce((a, b) => a + b, 0) / prices.length) : 0;

    res.json({
      item,
      avg: aggregation._avg.price,
      min: aggregation._min.price,
      max: aggregation._max.price,
      count: aggregation._count.price,
      stddev
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Expose /v1/prices/export (restricted to PRO/INSTITUTIONAL)
router.get('/prices/export', apiKeyAuth, async (req, res) => {
  try {
    if (req.apiKey.tier !== 'PRO' && req.apiKey.tier !== 'INSTITUTIONAL') {
      return res.status(403).json({ error: 'Access denied. Bulk data export is restricted to PRO and INSTITUTIONAL tiers.' });
    }

    const { format } = req.query; // json or csv

    const lineItems = await prisma.lineItem.findMany({
      where: {
        receipt: { status: 'VALIDATED' }
      },
      include: {
        receipt: {
          include: {
            category: true,
            location: true
          }
        }
      }
    });

    const formattedData = lineItems.map(item => ({
      id: item.id,
      itemName: item.itemName,
      price: parseFloat(item.price),
      quantity: item.quantity,
      category: item.receipt.category.name,
      subcategory: item.receipt.subcategoryName || '',
      store: item.receipt.location.name,
      city: item.receipt.location.city,
      state: item.receipt.location.state,
      postalCode: item.receipt.location.postalCode,
      date: item.receipt.uploadedAt.toISOString()
    }));

    if (format === 'csv') {
      const headers = ['id', 'itemName', 'price', 'quantity', 'category', 'subcategory', 'store', 'city', 'state', 'postalCode', 'date'];
      const csvRows = [
        headers.join(','),
        ...formattedData.map(row =>
          headers.map(header => {
            const val = row[header];
            // Escape double quotes and wrap strings in quotes
            if (typeof val === 'string') {
              return `"${val.replace(/"/g, '""')}"`;
            }
            return val;
          }).join(',')
        )
      ];

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=prices_export.csv');
      return res.send(csvRows.join('\n'));
    }

    res.json({
      count: formattedData.length,
      license: 'GPL with Cost Collective Attribution Requirement',
      data: formattedData
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
