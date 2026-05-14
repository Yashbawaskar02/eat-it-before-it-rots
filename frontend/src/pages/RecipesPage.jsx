import React from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { ChefHat, ExternalLink, Clock, Users } from 'lucide-react';

const fetchRecipes = async () => {
  const { data } = await api.get('/recipes/suggestions');
  return data;
};

export default function RecipesPage() {
  const { data: recipes, isLoading, isError, refetch } = useQuery({
    queryKey: ['recipeSuggestions'],
    queryFn: fetchRecipes,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold font-serif">Recipe Suggestions</h1>
          <p className="text-muted-foreground mt-1">Smart ideas to use up what's expiring soon.</p>
        </div>
        <button 
          onClick={() => refetch()}
          className="px-4 py-2 bg-secondary text-secondary-foreground hover:bg-secondary/80 border rounded-md shadow-sm font-medium transition-colors"
        >
          Refresh Suggestions
        </button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="bg-card border rounded-xl overflow-hidden shadow-sm animate-pulse">
              <div className="h-48 bg-muted"></div>
              <div className="p-4 space-y-3">
                <div className="h-6 bg-muted rounded w-3/4"></div>
                <div className="h-4 bg-muted rounded w-1/2"></div>
              </div>
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="p-6 bg-destructive/10 text-destructive rounded-xl text-center border border-destructive/20">
          Failed to load recipes. Please ensure your Spoonacular API key is configured.
        </div>
      ) : recipes?.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <ChefHat size={64} className="text-muted-foreground mb-4 opacity-50" />
          <h3 className="text-xl font-medium text-foreground">No expiring items!</h3>
          <p className="text-muted-foreground mt-2 max-w-md">
            We don't have any recipe suggestions right now because none of your pantry items are expiring soon. Keep up the great work!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {recipes.map(recipe => (
            <div key={recipe.id} className="bg-card border rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow group flex flex-col">
              <div className="relative h-48 overflow-hidden">
                <img 
                  src={recipe.image} 
                  alt={recipe.title} 
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute top-2 right-2 flex gap-2">
                  <span className="px-2 py-1 bg-black/60 backdrop-blur-md text-white text-xs font-medium rounded-full shadow-sm">
                    Uses {recipe.usedIngredients} pantry item(s)
                  </span>
                </div>
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <h3 className="font-bold text-lg mb-2 line-clamp-2" style={{ fontFamily: 'Playfair Display' }}>
                  {recipe.title}
                </h3>
                
                <div className="mt-auto pt-4 flex items-center justify-between border-t border-border/50">
                  <div className="text-sm text-muted-foreground">
                    Missing {recipe.missedIngredients} item(s)
                  </div>
                  <a 
                    href={recipe.sourceUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center text-sm font-medium text-primary hover:text-primary-dark transition-colors"
                  >
                    View Recipe <ExternalLink size={14} className="ml-1" />
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
