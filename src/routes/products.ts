import { Router, Response, Request } from 'express';
import { db } from '../db/index.ts';
import { categories, products, reviews, favorites, users } from '../db/schema.ts';
import { requireAuth, AuthRequest } from '../middleware/auth.ts';
import { eq, and, lte, gte, ilike, or, desc } from 'drizzle-orm';
import { GoogleGenAI, Type } from '@google/genai';

const router = Router();

// Initialize Gemini for AI Search
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// 1. Get Categories
router.get('/categories', async (req: Request, res: Response) => {
  try {
    const list = await db.select().from(categories);
    res.json(list);
  } catch (error: any) {
    console.error('Fetch categories error:', error);
    res.status(500).json({ error: 'Failed to fetch categories', details: error.message });
  }
});

// 2. Search & Filter Products
router.get('/', async (req: Request, res: Response) => {
  const { categoryId, brand, minPrice, maxPrice, search, aiSearch, sort } = req.query;

  try {
    let allProducts = await db.select().from(products);

    // AI-Powered Search
    if (aiSearch && typeof aiSearch === 'string' && aiSearch.trim() !== '') {
      try {
        const productCatalogBrief = allProducts.map(p => ({
          id: p.id,
          name: p.name,
          brand: p.brand,
          price: p.price,
          alcoholPercentage: p.alcoholPercentage,
          description: p.description || '',
          size: p.size,
        }));

        const systemPrompt = `You are a sommelier search engine. Given a natural query from a user looking for a drink, and a catalog of available products, analyze the query and the catalog.
Identify which products match the user's intent. Consider factors like price, taste notes described in description, alcohol percentage, type of occasion, or specific drink preferences.
Return a structured JSON with an array of matched product IDs. Let us be generous but accurate. Try to select between 1 and 6 matches. Only include product IDs that exist in the catalog.`;

        const queryPrompt = `User query: "${aiSearch}"
Available Catalog: ${JSON.stringify(productCatalogBrief)}`;

        const aiResponse = await ai.models.generateContent({
          model: 'gemini-3.5-flash',
          contents: queryPrompt,
          config: {
            systemInstruction: systemPrompt,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              required: ['matchedIds', 'explanation'],
              properties: {
                matchedIds: {
                  type: Type.ARRAY,
                  items: { type: Type.INTEGER },
                  description: 'List of matching product IDs from the catalog',
                },
                explanation: {
                  type: Type.STRING,
                  description: 'A brief, friendly sentence explaining why these were selected.',
                },
              },
            },
          },
        });

        const result = JSON.parse(aiResponse.text || '{"matchedIds": [], "explanation": ""}');
        const matchedIds = result.matchedIds || [];

        // Filter original product records by matches
        if (matchedIds.length > 0) {
          const filtered = allProducts.filter(p => matchedIds.includes(p.id));
          return res.json({
            products: filtered,
            aiExplanation: result.explanation,
            isAiMatched: true,
          });
        }
      } catch (aiErr) {
        console.error('AI Search Failed, falling back to standard text search:', aiErr);
      }
    }

    // Standard Query Filtering
    let filtered = allProducts;

    if (categoryId) {
      filtered = filtered.filter(p => p.categoryId === Number(categoryId));
    }
    if (brand && typeof brand === 'string') {
      filtered = filtered.filter(p => p.brand.toLowerCase() === brand.toLowerCase());
    }
    if (minPrice) {
      filtered = filtered.filter(p => p.price >= Number(minPrice));
    }
    if (maxPrice) {
      filtered = filtered.filter(p => p.price <= Number(maxPrice));
    }
    if (search && typeof search === 'string' && search.trim() !== '') {
      const s = search.toLowerCase();
      filtered = filtered.filter(p => 
        p.name.toLowerCase().includes(s) || 
        p.brand.toLowerCase().includes(s) || 
        (p.description && p.description.toLowerCase().includes(s))
      );
    }

    // Sorting
    if (sort === 'price_asc') {
      filtered.sort((a, b) => a.price - b.price);
    } else if (sort === 'price_desc') {
      filtered.sort((a, b) => b.price - a.price);
    } else if (sort === 'rating') {
      filtered.sort((a, b) => b.rating - a.rating);
    }

    res.json({ products: filtered, isAiMatched: false });
  } catch (error: any) {
    console.error('Fetch products error:', error);
    res.status(500).json({ error: 'Failed to fetch products', details: error.message });
  }
});

// 3. Get Single Product Details & Reviews
router.get('/:id', async (req: Request, res: Response) => {
  const pId = Number(req.params.id);

  try {
    const productRecord = await db.select().from(products).where(eq(products.id, pId)).limit(1);
    if (productRecord.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Get reviews
    const productReviews = await db.select({
      id: reviews.id,
      rating: reviews.rating,
      comment: reviews.comment,
      createdAt: reviews.createdAt,
      userName: users.name,
    })
    .from(reviews)
    .innerJoin(users, eq(reviews.userId, users.id))
    .where(eq(reviews.productId, pId))
    .orderBy(desc(reviews.createdAt));

    // Get similar brand products
    const similarProducts = await db.select()
      .from(products)
      .where(and(eq(products.categoryId, productRecord[0].categoryId), eq(products.brand, productRecord[0].brand)))
      .limit(4);

    res.json({
      product: productRecord[0],
      reviews: productReviews,
      similar: similarProducts.filter(p => p.id !== pId),
    });
  } catch (error: any) {
    console.error('Fetch product details error:', error);
    res.status(500).json({ error: 'Failed to fetch product details', details: error.message });
  }
});

// 4. Create Product Review
router.post('/:id/reviews', requireAuth, async (req: AuthRequest, res: Response) => {
  const pId = Number(req.params.id);
  const userId = req.user!.id;
  const { rating, comment } = req.body;

  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Rating must be between 1 and 5' });
  }

  try {
    const newReview = await db.insert(reviews)
      .values({
        userId,
        productId: pId,
        rating: Number(rating),
        comment: comment || '',
      })
      .returning();

    res.status(201).json(newReview[0]);
  } catch (error: any) {
    console.error('Create review error:', error);
    res.status(500).json({ error: 'Failed to submit review', details: error.message });
  }
});

// 5. Toggle Favorite (Wishlist)
router.post('/:id/favorite', requireAuth, async (req: AuthRequest, res: Response) => {
  const pId = Number(req.params.id);
  const userId = req.user!.id;

  try {
    const existing = await db.select().from(favorites)
      .where(and(eq(favorites.userId, userId), eq(favorites.productId, pId)))
      .limit(1);

    if (existing.length > 0) {
      // Remove from favorites
      await db.delete(favorites).where(eq(favorites.id, existing[0].id));
      return res.json({ favorited: false, message: 'Removed from favorites' });
    } else {
      // Add to favorites
      await db.insert(favorites).values({ userId, productId: pId });
      return res.json({ favorited: true, message: 'Added to favorites' });
    }
  } catch (error: any) {
    console.error('Toggle favorite error:', error);
    res.status(500).json({ error: 'Failed to toggle favorite status', details: error.message });
  }
});

// 6. Get Wishlist
router.get('/wishlist/all', requireAuth, async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;

  try {
    const wishlist = await db.select({
      product: products,
    })
    .from(favorites)
    .innerJoin(products, eq(favorites.productId, products.id))
    .where(eq(favorites.userId, userId));

    res.json(wishlist.map(w => w.product));
  } catch (error: any) {
    console.error('Fetch wishlist error:', error);
    res.status(500).json({ error: 'Failed to fetch wishlist', details: error.message });
  }
});

export default router;
