import express from 'express';
import prisma from '../lib/prisma.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// 1. LEADERBOARD
router.get('/leaderboard', async (req, res) => {
  try {
    const { city, categoryId } = req.query;

    // Fetch credits grouped by user
    const creditWhere = {};
    if (categoryId) {
      // Find credits associated with receipts of categoryId
      const targetCategoryId = parseInt(categoryId);
      creditWhere.creditType = 'CONTRIBUTION';
    }

    const allCredits = await prisma.credit.findMany({
      where: creditWhere,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            reputationScore: true
          }
        }
      }
    });

    // Group and aggregate in memory
    const userMap = {};
    for (const credit of allCredits) {
      const u = credit.user;
      if (!userMap[u.id]) {
        userMap[u.id] = {
          userId: u.id,
          email: u.email,
          reputationScore: u.reputationScore,
          totalCredits: 0,
          contributionsCount: 0,
          verificationsCount: 0
        };
      }
      userMap[u.id].totalCredits += parseFloat(credit.amount);
      if (credit.creditType === 'CONTRIBUTION') {
        userMap[u.id].contributionsCount++;
      } else {
        userMap[u.id].verificationsCount++;
      }
    }

    let leaderboard = Object.values(userMap);

    // Apply city filter if requested (by fetching users who submitted receipts in that city)
    if (city) {
      const normalizedCity = city.trim().toLowerCase();
      const usersInCity = await prisma.user.findMany({
        where: {
          receipts: {
            some: {
              location: {
                city: { equals: normalizedCity, mode: 'insensitive' }
              }
            }
          }
        },
        select: { id: true }
      });
      const cityUserIds = new Set(usersInCity.map(u => u.id));
      leaderboard = leaderboard.filter(item => cityUserIds.has(item.userId));
    }

    // Sort by total credits desc
    leaderboard.sort((a, b) => b.totalCredits - a.totalCredits);

    // Mask emails for privacy
    const maskedLeaderboard = leaderboard.map((item, idx) => {
      const parts = item.email.split('@');
      const name = parts[0];
      const maskedName = name.length > 3 ? name.substring(0, 3) + '***' : name + '***';
      const domain = parts[1] || 'collective.com';
      return {
        rank: idx + 1,
        ...item,
        email: `${maskedName}@${domain}`
      };
    });

    res.json(maskedLeaderboard);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// 2. LOCAL GROUPS
router.get('/groups', auth, async (req, res) => {
  try {
    const groups = await prisma.localGroup.findMany({
      include: {
        members: {
          include: {
            user: { select: { id: true, email: true } }
          }
        }
      }
    });

    // Mark groups that current user is a member of
    const formattedGroups = groups.map(g => ({
      ...g,
      memberCount: g.members.length,
      isMember: g.members.some(m => m.userId === req.user.id)
    }));

    res.json(formattedGroups);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/groups', auth, async (req, res) => {
  try {
    const { name, city, state } = req.body;
    if (!name || !city || !state) {
      return res.status(400).json({ error: 'Group name, city, and state are required.' });
    }

    const group = await prisma.localGroup.create({
      data: {
        name,
        city: city.trim().toLowerCase(),
        state: state.trim().toUpperCase()
      }
    });

    // Auto join group creator
    await prisma.groupMember.create({
      data: {
        groupId: group.id,
        userId: req.user.id
      }
    });

    res.status(201).json(group);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/groups/:id/join', auth, async (req, res) => {
  try {
    const groupId = parseInt(req.params.id);

    const existingMembership = await prisma.groupMember.findUnique({
      where: {
        groupId_userId: {
          groupId,
          userId: req.user.id
        }
      }
    });

    if (existingMembership) {
      return res.status(400).json({ error: 'You are already a member of this group.' });
    }

    const membership = await prisma.groupMember.create({
      data: {
        groupId,
        userId: req.user.id
      }
    });

    res.status(201).json(membership);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.get('/groups/:id/feed', auth, async (req, res) => {
  try {
    const groupId = parseInt(req.params.id);
    const group = await prisma.localGroup.findUnique({
      where: { id: groupId }
    });

    if (!group) {
      return res.status(404).json({ error: 'Group not found.' });
    }

    // Fetch validated price updates in group's city with case-insensitive city match
    const lineItems = await prisma.lineItem.findMany({
      where: {
        receipt: {
          status: 'VALIDATED',
          location: {
            city: { equals: group.city, mode: 'insensitive' }
          }
        }
      },
      include: {
        receipt: {
          include: {
            category: true,
            location: true,
            user: { select: { email: true } }
          }
        }
      },
      orderBy: { receipt: { uploadedAt: 'desc' } },
      take: 15
    });

    res.json({
      group,
      feed: lineItems.map(item => ({
        id: item.id,
        itemName: item.itemName,
        price: parseFloat(item.price),
        store: item.receipt.location.name,
        category: item.receipt.category.name,
        contributor: item.receipt.user.email.split('@')[0] + '***',
        date: item.receipt.uploadedAt
      }))
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// 3. PRICE ALERTS
router.get('/alerts', auth, async (req, res) => {
  try {
    const alerts = await prisma.priceAlert.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' }
    });
    res.json(alerts);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/alerts', auth, async (req, res) => {
  try {
    const { itemName, city, threshold, condition } = req.body;
    if (!itemName || !city || threshold === undefined || !condition) {
      return res.status(400).json({ error: 'Item name, city, threshold price, and alert condition are required.' });
    }

    const alert = await prisma.priceAlert.create({
      data: {
        userId: req.user.id,
        itemName,
        city: city.trim().toLowerCase(),
        threshold: parseFloat(threshold),
        condition // ABOVE or BELOW
      }
    });

    res.status(201).json(alert);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/alerts/:id', auth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const alert = await prisma.priceAlert.findUnique({ where: { id } });

    if (!alert) return res.status(404).json({ error: 'Alert not found' });
    if (alert.userId !== req.user.id) return res.status(403).json({ error: 'Permission denied' });

    await prisma.priceAlert.delete({ where: { id } });
    res.json({ message: 'Price alert deleted successfully.' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/alerts/:id/toggle', auth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const alert = await prisma.priceAlert.findUnique({ where: { id } });

    if (!alert) return res.status(404).json({ error: 'Alert not found' });
    if (alert.userId !== req.user.id) return res.status(403).json({ error: 'Permission denied' });

    const updated = await prisma.priceAlert.update({
      where: { id },
      data: { isActive: !alert.isActive }
    });

    res.json(updated);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Simulate Alert Trigger Check
router.post('/alerts/simulate-check', auth, async (req, res) => {
  try {
    const { itemName, city, price } = req.body;
    if (!itemName || !city || price === undefined) {
      return res.status(400).json({ error: 'itemName, city, and price are required to check alerts.' });
    }

    const testPrice = parseFloat(price);
    const targetCity = city.trim().toLowerCase();

    // Find all active price alerts matching this item name and city (case-insensitive)
    const activeAlerts = await prisma.priceAlert.findMany({
      where: {
        itemName: { contains: itemName, mode: 'insensitive' },
        city: { equals: targetCity, mode: 'insensitive' },
        isActive: true
      },
      include: { user: true }
    });

    const triggered = [];
    for (const alert of activeAlerts) {
      let isTriggered = false;
      if (alert.condition === 'ABOVE' && testPrice > alert.threshold) {
        isTriggered = true;
      } else if (alert.condition === 'BELOW' && testPrice < alert.threshold) {
        isTriggered = true;
      }

      if (isTriggered) {
        triggered.push({
          alertId: alert.id,
          itemName: alert.itemName,
          city: alert.city,
          condition: alert.condition,
          threshold: alert.threshold,
          triggeredPrice: testPrice,
          userEmail: alert.user.email
        });
      }
    }

    res.json({
      checkedCount: activeAlerts.length,
      triggeredCount: triggered.length,
      triggeredAlerts: triggered
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// 4. PUSH NOTIFICATIONS REGISTRATION
router.post('/notifications/register', auth, async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({ error: 'Push token is required.' });
    }

    const pushToken = await prisma.pushToken.upsert({
      where: { token },
      update: { userId: req.user.id },
      create: { token, userId: req.user.id }
    });

    res.status(201).json(pushToken);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Simulate trigger of push notifications (demonstrating community notification loop)
router.post('/notifications/simulate', auth, async (req, res) => {
  try {
    const { title, body } = req.body;
    if (!title || !body) {
      return res.status(400).json({ error: 'Title and body are required' });
    }

    // Get active push tokens for user
    const tokens = await prisma.pushToken.findMany({
      where: { userId: req.user.id }
    });

    res.json({
      success: true,
      sentCount: tokens.length,
      recipientId: req.user.id,
      notification: { title, body, timestamp: new Date() }
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
