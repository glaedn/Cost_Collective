import express from 'express';
import prisma from '../lib/prisma.js';
import auth from '../middleware/auth.js';
import { analyzeReceipt } from '../lib/ocr.js';

const router = express.Router();

// Helper to validate image URL
const isValidImageUrl = (url) => {
  try {
    const parsedUrl = new URL(url);
    if (parsedUrl.protocol !== 'https:') return false;
    if (parsedUrl.hostname === 'localhost' || parsedUrl.hostname === '127.0.0.1') return false;
    if (url.startsWith('data:')) return false;
    return true;
  } catch (e) {
    return false;
  }
};

// Upload receipt
router.post('/', auth, async (req, res) => {
  try {
    const { categoryName, locationData, lineItems, imageUrl } = req.body;

    if (!imageUrl || !isValidImageUrl(imageUrl)) {
      return res.status(400).json({ error: 'A valid HTTPS image URL is required' });
    }

    // Ensure category and location exist
    let category = await prisma.category.findUnique({ where: { name: categoryName } });
    if (!category) {
      category = await prisma.category.create({ data: { name: categoryName } });
    }

    // Validate and Normalize location data
    if (!locationData || !locationData.name || !locationData.city || !locationData.state || !locationData.postalCode) {
      return res.status(400).json({ error: 'Incomplete location data provided' });
    }

    const normalizedLocation = {
      name: locationData.name.trim().toLowerCase(),
      city: locationData.city.trim().toLowerCase(),
      state: locationData.state.trim().toUpperCase(),
      country: (locationData.country || 'USA').trim().toUpperCase(),
      postalCode: locationData.postalCode.trim(),
    };

    let location = await prisma.location.findUnique({
      where: {
        name_city_state_country_postalCode: normalizedLocation
      }
    });

    if (!location) {
      location = await prisma.location.create({ data: normalizedLocation });
    }

    const items = typeof lineItems === 'string' ? JSON.parse(lineItems) : lineItems;

    const receipt = await prisma.receipt.create({
      data: {
        userId: req.user.id,
        imageUrl: imageUrl,
        categoryId: category.id,
        locationId: location.id,
        lineItems: {
          create: items.map(item => ({
            itemName: item.itemName,
            price: item.price,
            quantity: parseInt(item.quantity) || 1,
            confidence: parseFloat(item.confidence) || 1.0,
          })),
        },
      },
      include: {
        lineItems: true,
      },
    });

    res.status(201).json(receipt);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get pending receipts for validation
router.get('/pending', auth, async (req, res) => {
  try {
    // Ownership check (limit to admin or validator roles)
    if (req.user.role !== 'ADMIN' && req.user.role !== 'VALIDATOR') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const receipts = await prisma.receipt.findMany({
      where: { status: 'PENDING' },
      include: {
        lineItems: true,
        category: true,
        location: true,
      },
    });
    res.json(receipts);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Analyze receipt image URL
router.post('/analyze', auth, async (req, res) => {
  try {
    const { imageUrl } = req.body;
    if (!imageUrl || !isValidImageUrl(imageUrl)) {
      return res.status(400).json({ error: 'A valid HTTPS image URL is required' });
    }

    const lineItems = await analyzeReceipt(imageUrl);
    res.json({ lineItems });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get receipt by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const receipt = await prisma.receipt.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        lineItems: true,
        category: true,
        location: true,
        user: { select: { email: true } },
      },
    });
    if (!receipt) return res.status(404).json({ error: 'Receipt not found' });
    res.json(receipt);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
