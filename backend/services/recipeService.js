import axios from 'axios';
import crypto from 'crypto';
import prisma from '../config/db.js';

// Simple in-memory cache for recipes
// In production, use Redis, but for this project a map is fine.
const recipeCache = new Map();

const hashIngredients = (ingredients) => {
  return crypto.createHash('sha256').update(ingredients).digest('hex');
};

export const getRecipeSuggestions = async (userId) => {
  // 1. Fetch user's active pantry items, sorted by expiryDate ASC
  const items = await prisma.pantryItem.findMany({
    where: { userId, isConsumed: false, expiryDate: { not: null } },
    orderBy: { expiryDate: 'asc' },
    take: 10,
  });

  if (items.length === 0) {
    return []; // No expiring items
  }

  // 2. Extract ingredient names as comma-separated string
  const ingredientsStr = items.map(i => i.name.split(' ')[0]).join(','); // Simplistic extraction
  const hash = hashIngredients(ingredientsStr);

  // 3. Check Cache
  const cached = recipeCache.get(hash);
  if (cached && cached.timestamp > Date.now() - 6 * 60 * 60 * 1000) { // 6 hours
    return cached.data;
  }

  // 4. Call Spoonacular
  if (!process.env.SPOONACULAR_API_KEY) {
    console.warn("SPOONACULAR_API_KEY not configured.");
    return [];
  }

  try {
    const res = await axios.get(`https://api.spoonacular.com/recipes/findByIngredients`, {
      params: {
        ingredients: ingredientsStr,
        number: 10,
        ranking: 1,
        ignorePantry: true,
        apiKey: process.env.SPOONACULAR_API_KEY
      }
    });

    const recipes = res.data.map(r => ({
      id: r.id,
      title: r.title,
      image: r.image,
      usedIngredients: r.usedIngredientCount,
      missedIngredients: r.missedIngredientCount,
      sourceUrl: `https://spoonacular.com/recipes/${r.title.replace(/ /g, '-')}-${r.id}`
    }));

    recipeCache.set(hash, {
      timestamp: Date.now(),
      data: recipes
    });

    return recipes;
  } catch (error) {
    console.error('Spoonacular API Error:', error.message);
    return [];
  }
};
