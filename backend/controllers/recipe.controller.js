import { getRecipeSuggestions } from '../services/recipeService.js';

export const getSuggestions = async (req, res, next) => {
  try {
    const recipes = await getRecipeSuggestions(req.user.userId);
    res.json(recipes);
  } catch (error) {
    next(error);
  }
};
