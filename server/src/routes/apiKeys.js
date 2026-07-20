import express from 'express';
import crypto from 'crypto';
import prisma from '../lib/prisma.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// Get active API keys and subscription info for the authenticated user
router.get('/', auth, async (req, res) => {
  try {
    const apiKeys = await prisma.apiKey.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' }
    });

    // Default or user level tier (simulated subscription model)
    // To make it easy, we store the tier on each ApiKey, but we can also return a default tier
    res.json({
      apiKeys,
      tier: apiKeys[0]?.tier || 'FREE'
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Generate a new API key
router.post('/', auth, async (req, res) => {
  try {
    const { tier } = req.body;
    const selectedTier = ['FREE', 'PRO', 'INSTITUTIONAL'].includes(tier) ? tier : 'FREE';

    // Limit to 3 keys per user to prevent abuse
    const count = await prisma.apiKey.count({
      where: { userId: req.user.id }
    });

    if (count >= 3) {
      return res.status(400).json({ error: 'Maximum of 3 active API keys allowed per user.' });
    }

    const rawKey = 'cc_live_' + crypto.randomBytes(24).toString('hex');

    const apiKey = await prisma.apiKey.create({
      data: {
        key: rawKey,
        userId: req.user.id,
        tier: selectedTier
      }
    });

    res.status(201).json(apiKey);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Change tier for all user's API keys (simulates subscribing to PRO/INSTITUTIONAL)
router.post('/tier', auth, async (req, res) => {
  try {
    const { tier } = req.body;
    if (!['FREE', 'PRO', 'INSTITUTIONAL'].includes(tier)) {
      return res.status(400).json({ error: 'Invalid subscription tier' });
    }

    await prisma.apiKey.updateMany({
      where: { userId: req.user.id },
      data: { tier: tier }
    });

    res.json({ message: `Successfully updated your developer tier to ${tier}` });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Revoke (delete) an API key
router.delete('/:id', auth, async (req, res) => {
  try {
    const apiKeyId = parseInt(req.params.id);

    const apiKey = await prisma.apiKey.findUnique({
      where: { id: apiKeyId }
    });

    if (!apiKey) {
      return res.status(404).json({ error: 'API key not found' });
    }

    if (apiKey.userId !== req.user.id) {
      return res.status(403).json({ error: 'Permission denied' });
    }

    await prisma.apiKey.delete({
      where: { id: apiKeyId }
    });

    res.json({ message: 'API key successfully revoked' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
