import express from 'express';
import prisma from '../lib/prisma.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// Create expert note
router.post('/', auth, async (req, res) => {
  try {
    const { categoryId, content } = req.body;
    const note = await prisma.expertNote.create({
      data: {
        expertId: req.user.id,
        categoryId: parseInt(categoryId),
        content,
        accuracyScore: 1.0, // Initial score
      },
    });
    res.status(201).json(note);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get notes by category
router.get('/category/:id', async (req, res) => {
  try {
    const notes = await prisma.expertNote.findMany({
      where: { categoryId: parseInt(req.params.id) },
      orderBy: { upvotes: 'desc' },
    });
    res.json(notes);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
