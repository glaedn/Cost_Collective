import express from 'express';
import prisma from '../lib/prisma.js';
import auth from '../middleware/auth.js';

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
    const { categoryName, locationName, lineItems, imageUrl } = req.body;

    if (!imageUrl || !isValidImageUrl(imageUrl)) {
      return res.status(400).json({ error: 'A valid HTTPS image URL is required' });
    }

    // Ensure category and location exist
    let category = await prisma.category.findUnique({ where: { name: categoryName } });
    if (!category) {
      category = await prisma.category.create({ data: { name: categoryName } });
    }

    let location = await prisma.location.findUnique({ where: { name: locationName } });
    if (!location) {
      location = await prisma.location.create({ data: { name: locationName } });
    }

    const receipt = await prisma.receipt.create({
      data: {
        userId: req.user.id,
        imageUrl: imageUrl,
        categoryId: category.id,
        locationId: location.id,
        lineItems: {
          create: (typeof lineItems === 'string' ? JSON.parse(lineItems) : lineItems).map(item => ({
            itemName: item.itemName,
            price: item.price,
            quantity: item.quantity,
            confidence: item.confidence || 1.0,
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
