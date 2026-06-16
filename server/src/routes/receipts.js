import express from 'express';
import multer from 'multer';
import prisma from '../lib/prisma.js';
import auth from '../middleware/auth.js';

const router = express.Router();
const upload = multer({ dest: 'uploads/' });

// Upload receipt
router.post('/', auth, upload.single('receipt'), async (req, res) => {
  try {
    const { categoryName, locationName, lineItems } = req.body;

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
        imageUrl: req.file ? req.file.path : 'placeholder-url',
        categoryId: category.id,
        locationId: location.id,
        lineItems: {
          create: JSON.parse(lineItems).map(item => ({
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
