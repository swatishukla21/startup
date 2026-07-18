import { Router, Response } from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import { requireAuth, AuthRequest } from '../middleware/auth.ts';

const router = Router();

// Initialize the modern @google/genai SDK
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// 1. AI Recommendation & Chat Assistant
router.post('/chat', requireAuth, async (req: AuthRequest, res: Response) => {
  const { message, context } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  try {
    const systemPrompt = `You are "drinkit AI Assistant", a premium and friendly cocktail expert, sommelier, and smart alcohol delivery advisor.
We are a premium, super-fast delivery app similar to Blinkit/Instamart, selling beer, whisky, vodka, rum, gin, wine, tequila, brandy, champagne, and RTD drinks.
Your goals are:
- Help users select perfect drinks based on their mood, taste preferences, budget, or foods they are eating.
- Answer questions about cocktails, tasting notes, and drink history.
- Give responsible drinking tips. Always maintain a professional, fun, and safe tone.
- Do NOT encourage underage drinking or excessive consumption.
- Present answers in a beautiful, structured Markdown format with bold highlights.

Current user conversation context: ${context || 'None'}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: message,
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.7,
      },
    });

    const reply = response.text || "I'm having trouble thinking of a suggestion right now. Please try again!";
    res.json({ reply });
  } catch (error: any) {
    console.error('Gemini AI Chat Error:', error);
    res.status(500).json({ error: 'Failed to generate AI recommendations', details: error.message });
  }
});

// 2. Party Planner Smart Calculator
router.post('/party-planner', requireAuth, async (req: AuthRequest, res: Response) => {
  const { guests, budget, occasion, preferences } = req.body;

  if (!guests || !budget) {
    return res.status(400).json({ error: 'Number of guests and budget are required.' });
  }

  try {
    const prompt = `Plan a party for ${guests} guests on the occasion of "${occasion || 'Get Together'}".
The total budget is ₹${budget}.
User preferences: ${preferences || 'Mixed drinks, some beer and whiskey, mocktails/mixers requested'}.

Calculate the exact items required, keeping it realistic for the budget and group size. Output a structured JSON response matching the following schema. Use Indian Rupee values. Avoid exceeding the total budget.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          required: ['summary', 'drinks', 'mixers', 'snacks', 'budgetBreakdown'],
          properties: {
            summary: {
              type: Type.STRING,
              description: 'A brief summary of the party plan vibe and advice.',
            },
            drinks: {
              type: Type.ARRAY,
              description: 'Recommended alcohol items with quantities',
              items: {
                type: Type.OBJECT,
                required: ['name', 'category', 'qty', 'estimatedCost'],
                properties: {
                  name: { type: Type.STRING },
                  category: { type: Type.STRING },
                  qty: { type: Type.STRING, description: 'e.g., "3 Bottles of 750ml", "12 Cans"' },
                  estimatedCost: { type: Type.NUMBER, description: 'Total cost for this item in INR' },
                },
              },
            },
            mixers: {
              type: Type.ARRAY,
              description: 'Necessary mixers/soft drinks and ice packages',
              items: {
                type: Type.OBJECT,
                required: ['name', 'qty', 'estimatedCost'],
                properties: {
                  name: { type: Type.STRING },
                  qty: { type: Type.STRING },
                  estimatedCost: { type: Type.NUMBER },
                },
              },
            },
            snacks: {
              type: Type.ARRAY,
              description: 'Pairing snacks suggestions',
              items: {
                type: Type.OBJECT,
                required: ['name', 'qty', 'estimatedCost'],
                properties: {
                  name: { type: Type.STRING },
                  qty: { type: Type.STRING },
                  estimatedCost: { type: Type.NUMBER },
                },
              },
            },
            budgetBreakdown: {
              type: Type.OBJECT,
              required: ['alcoholCost', 'otherCost', 'totalPlannedCost', 'remainingBuffer'],
              properties: {
                alcoholCost: { type: Type.NUMBER },
                otherCost: { type: Type.NUMBER, description: 'Cost of ice, mixers, snacks combined' },
                totalPlannedCost: { type: Type.NUMBER },
                remainingBuffer: { type: Type.NUMBER },
              },
            },
          },
        },
      },
    });

    const data = JSON.parse(response.text || '{}');
    res.json(data);
  } catch (error: any) {
    console.error('Gemini AI Party Planner Error:', error);
    res.status(500).json({ error: 'Failed to calculate party details', details: error.message });
  }
});

export default router;
