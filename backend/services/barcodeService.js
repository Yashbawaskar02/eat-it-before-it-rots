import axios from 'axios';
import prisma from '../config/db.js';

const mapCategory = (tags) => {
  if (!tags || !tags.length) return 'Other';
  const tagStr = tags.join(' ').toLowerCase();
  if (tagStr.includes('dairy') || tagStr.includes('milk') || tagStr.includes('cheese')) return 'Dairy';
  if (tagStr.includes('meat') || tagStr.includes('beef') || tagStr.includes('chicken')) return 'Meat';
  if (tagStr.includes('fruit') || tagStr.includes('vegetable')) return 'Produce';
  if (tagStr.includes('beverage') || tagStr.includes('drink')) return 'Beverages';
  if (tagStr.includes('frozen')) return 'Frozen';
  if (tagStr.includes('cereal') || tagStr.includes('grain')) return 'Grains';
  return 'Other';
};

export const fetchProductByBarcode = async (barcode) => {
  // 1. Check DB Cache
  const cached = await prisma.productCache.findUnique({ where: { barcode } });
  
  if (cached) {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    if (cached.updatedAt > thirtyDaysAgo) {
      return cached;
    }
  }

  let productData = null;

  // 2. Try Open Food Facts
  try {
    const offRes = await axios.get(`https://world.openfoodfacts.org/api/v0/product/${barcode}.json`);
    if (offRes.data.status === 1) {
      const p = offRes.data.product;
      productData = {
        barcode,
        name: p.product_name || p.product_name_en || 'Unknown Product',
        brand: p.brands || null,
        category: mapCategory(p.categories_tags),
        imageUrl: p.image_front_url || null,
        suggestedUnit: 'pcs',
      };
    }
  } catch (error) {
    console.error('OpenFoodFacts error:', error.message);
  }

  // 3. Try UPC Item DB if not found
  if (!productData) {
    try {
      const upcRes = await axios.get(`https://api.upcitemdb.com/prod/trial/lookup?upc=${barcode}`);
      if (upcRes.data.items?.length > 0) {
        const item = upcRes.data.items[0];
        productData = {
          barcode,
          name: item.title || 'Unknown Product',
          brand: item.brand || null,
          category: mapCategory([item.category]),
          imageUrl: item.images?.[0] || null,
          suggestedUnit: 'pcs',
        };
      }
    } catch (error) {
      console.error('UPCItemDB error:', error.message);
    }
  }

  // 4. Cache and return
  if (productData) {
    const upserted = await prisma.productCache.upsert({
      where: { barcode },
      update: productData,
      create: productData,
    });
    return upserted;
  }

  return null;
};
