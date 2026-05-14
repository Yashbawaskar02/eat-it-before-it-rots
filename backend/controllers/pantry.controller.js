import prisma from '../config/db.js';

const allowedUnits = ["pcs", "kg", "g", "L", "mL", "oz"];

export const addPantryItem = async (req, res, next) => {
  try {
    const { name, brand, barcode, category, location, quantity, unit, expiryDate } = req.body;
    
    if (!name) return res.status(400).json({ error: { field: 'name', message: 'Name is required' }});
    if (!category) return res.status(400).json({ error: { field: 'category', message: 'Category is required' }});
    if (quantity === undefined || quantity <= 0) return res.status(400).json({ error: { field: 'quantity', message: 'Quantity must be a positive number' }});
    if (unit && !allowedUnits.includes(unit)) return res.status(400).json({ error: { field: 'unit', message: 'Invalid unit' }});
    if (expiryDate && new Date(expiryDate) < new Date()) {
      return res.status(400).json({ error: { field: 'expiryDate', message: 'Expiry date must be in the future' }});
    }

    const item = await prisma.pantryItem.create({
      data: {
        userId: req.user.userId,
        name,
        brand,
        barcode,
        category,
        location: location || 'Pantry',
        quantity,
        unit: unit || 'pcs',
        expiryDate: expiryDate ? new Date(expiryDate) : null,
      }
    });

    res.status(201).json(item);
  } catch (error) {
    next(error);
  }
};

export const getPantryItems = async (req, res, next) => {
  try {
    const { category, location, expiringSoon, consumed, sortBy, order } = req.query;
    
    const where = {
      userId: req.user.userId,
      isConsumed: consumed === 'true' ? true : false,
    };

    if (category) where.category = category;
    if (location) where.location = location;
    if (expiringSoon === 'true') {
      const threeDaysFromNow = new Date();
      threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);
      where.expiryDate = {
        lte: threeDaysFromNow,
        gte: new Date(),
      };
    }

    const orderBy = {};
    if (sortBy === 'expiryDate') {
      orderBy.expiryDate = order === 'desc' ? 'desc' : 'asc';
    } else if (sortBy === 'name') {
      orderBy.name = order === 'desc' ? 'desc' : 'asc';
    } else {
      orderBy.createdAt = 'desc';
    }

    const items = await prisma.pantryItem.findMany({ where, orderBy });
    res.json(items);
  } catch (error) {
    next(error);
  }
};

export const updatePantryItem = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, brand, barcode, category, location, quantity, unit, expiryDate } = req.body;

    const existing = await prisma.pantryItem.findUnique({ where: { id } });
    if (!existing || existing.userId !== req.user.userId) {
      return res.status(403).json({ error: 'Not authorized or item not found' });
    }

    if (!name) return res.status(400).json({ error: { field: 'name', message: 'Name is required' }});
    if (quantity === undefined || quantity <= 0) return res.status(400).json({ error: { field: 'quantity', message: 'Quantity must be a positive number' }});
    if (unit && !allowedUnits.includes(unit)) return res.status(400).json({ error: { field: 'unit', message: 'Invalid unit' }});

    const updated = await prisma.pantryItem.update({
      where: { id },
      data: {
        name, brand, barcode, category, location, quantity, unit,
        expiryDate: expiryDate ? new Date(expiryDate) : null,
      }
    });

    res.json(updated);
  } catch (error) {
    next(error);
  }
};

export const consumePantryItem = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await prisma.pantryItem.findUnique({ where: { id } });
    if (!existing || existing.userId !== req.user.userId) {
      return res.status(403).json({ error: 'Not authorized or item not found' });
    }

    const updated = await prisma.pantryItem.update({
      where: { id },
      data: {
        isConsumed: true,
        consumedAt: new Date(),
      }
    });

    res.json(updated);
  } catch (error) {
    next(error);
  }
};

export const restockPantryItem = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { quantity, expiryDate } = req.body;

    const existing = await prisma.pantryItem.findUnique({ where: { id } });
    if (!existing || existing.userId !== req.user.userId) {
      return res.status(403).json({ error: 'Not authorized or item not found' });
    }

    if (quantity === undefined || quantity <= 0) {
      return res.status(400).json({ error: { field: 'quantity', message: 'Quantity must be a positive number' }});
    }

    const updated = await prisma.pantryItem.update({
      where: { id },
      data: {
        isConsumed: false,
        consumedAt: null,
        quantity,
        expiryDate: expiryDate ? new Date(expiryDate) : null,
      }
    });

    res.json(updated);
  } catch (error) {
    next(error);
  }
};

export const deletePantryItem = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await prisma.pantryItem.findUnique({ where: { id } });
    if (!existing || existing.userId !== req.user.userId) {
      return res.status(403).json({ error: 'Not authorized or item not found' });
    }

    await prisma.pantryItem.delete({ where: { id } });
    res.json({ success: true, message: 'Item deleted' });
  } catch (error) {
    next(error);
  }
};

export const getPantryStats = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const now = new Date();
    const threeDaysFromNow = new Date();
    threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const [totalItems, expiringSoon, expired, usedThisWeek] = await Promise.all([
      prisma.pantryItem.count({ where: { userId, isConsumed: false } }),
      prisma.pantryItem.count({ where: { userId, isConsumed: false, expiryDate: { gte: now, lte: threeDaysFromNow } } }),
      prisma.pantryItem.count({ where: { userId, isConsumed: false, expiryDate: { lt: now } } }),
      prisma.pantryItem.count({ where: { userId, isConsumed: true, consumedAt: { gte: oneWeekAgo } } }),
    ]);

    const activeItems = await prisma.pantryItem.findMany({ where: { userId, isConsumed: false } });
    
    const categoryCounts = {};
    const locationCounts = {};
    
    activeItems.forEach(item => {
      categoryCounts[item.category] = (categoryCounts[item.category] || 0) + 1;
      locationCounts[item.location] = (locationCounts[item.location] || 0) + 1;
    });

    res.json({
      totalItems,
      expiringSoon,
      expired,
      usedThisWeek,
      categoryCounts,
      locationCounts
    });
  } catch (error) {
    next(error);
  }
};
