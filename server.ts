import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '25mb' }));

// Initialize Google GenAI client
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;
if (apiKey) {
  ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Card detection API
app.post('/api/scan-cards', async (req, res) => {
  try {
    const { imageBase64, mode = 'all' } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: 'Missing imageBase64 data' });
    }

    if (!ai) {
      return res.status(503).json({
        error: 'Gemini API is not configured. Please ensure GEMINI_API_KEY is available in Secrets.',
      });
    }

    // Clean base64 string
    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');

    const promptText = `
You are a World Series of Poker dealer and computer vision expert.
Carefully examine this image to identify all visible standard 52-card playing cards.
The user is scanning cards for a Texas Hold'em poker odds tracker.
Target mode is: "${mode}".

Valid Card Ranks: "2", "3", "4", "5", "6", "7", "8", "9", "T" (or "10"), "J", "Q", "K", "A". Always use single uppercase letters ("T", "J", "Q", "K", "A") or single digit ("2"-"9").
Valid Suits:
- "s" = Spades (♠)
- "h" = Hearts (♥)
- "d" = Diamonds (♦)
- "c" = Clubs (♣)

For each card found:
1. rank: e.g. "A", "K", "Q", "J", "T", "9", "8", "7", "6", "5", "4", "3", "2"
2. suit: "s", "h", "d", or "c"
3. confidence: number between 0.0 and 1.0
4. suggestedRole:
   - "hole": player's 2 private cards (usually held in hand, closer to user, or grouped together in a pair)
   - "community": community board cards (Flop, Turn, River - usually laid out horizontally in the center)
   - "other": another player's cards or unused
5. boundingBox: approximate coordinates [ymin, xmin, ymax, xmax] scaled 0 to 1000.

Ensure there are NO duplicates of the same rank and suit (e.g., there cannot be two Ace of Spades in one standard deck). If in doubt, pick the most confident one.
`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Data,
            },
          },
          { text: promptText },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            detectedCards: {
              type: Type.ARRAY,
              description: 'List of detected playing cards in the image',
              items: {
                type: Type.OBJECT,
                properties: {
                  rank: {
                    type: Type.STRING,
                    description: 'Card rank (2, 3, 4, 5, 6, 7, 8, 9, T, J, Q, K, A)',
                  },
                  suit: {
                    type: Type.STRING,
                    description: 'Card suit: s (spades), h (hearts), d (diamonds), c (clubs)',
                  },
                  confidence: {
                    type: Type.NUMBER,
                    description: 'Confidence between 0 and 1',
                  },
                  suggestedRole: {
                    type: Type.STRING,
                    description: 'Either "hole", "community", or "other"',
                  },
                  label: {
                    type: Type.STRING,
                    description: 'Human-readable card name like "Ace of Spades" or "King of Hearts"',
                  },
                  box_2d: {
                    type: Type.ARRAY,
                    description: '[ymin, xmin, ymax, xmax] coordinates 0-1000',
                    items: { type: Type.INTEGER },
                  },
                },
                required: ['rank', 'suit', 'confidence'],
              },
            },
            summary: {
              type: Type.STRING,
              description: 'Brief summary of what was spotted in the image',
            },
          },
          required: ['detectedCards'],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{"detectedCards":[]}');
    return res.json(parsed);
  } catch (err: any) {
    console.error('Error scanning cards with Gemini:', err);
    return res.status(500).json({
      error: err.message || 'Failed to detect cards from image',
    });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    hasApiKey: Boolean(process.env.GEMINI_API_KEY),
  });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PokerLens server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
