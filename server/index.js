import 'dotenv/config';
import express from 'express';
import { GoogleGenAI } from '@google/genai';

const app = express();
const port = Number(process.env.PORT || 3001);
app.use(express.json({ limit: '20kb' }));

const apiKey = process.env.GEMINI_API_KEY;
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;
const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
const allowedTones = new Set(['warm', 'short', 'poetic', 'reflective']);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, aiConfigured: Boolean(ai), provider: 'gemini' });
});

app.post('/api/carry', async (req, res) => {
  try {
    if (!ai) {
      return res.status(503).json({ error: 'Carry AI is not configured. Add GEMINI_API_KEY to the server .env file.' });
    }

    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const tone = allowedTones.has(req.body?.tone) ? req.body.tone : 'warm';
    if (!text) return res.status(400).json({ error: 'Add a thought for Carry to help with.' });
    if (text.length > 2500) return res.status(400).json({ error: 'Please keep your thought under 2,500 characters.' });

    const toneGuide = {
      warm: 'warm and heartfelt',
      short: 'short, clear and simple',
      poetic: 'gently poetic but natural',
      reflective: 'thoughtful and reflective',
    }[tone];

    const response = await ai.models.generateContent({
      model,
      contents: `Rewrite this personal memory in a ${toneGuide} tone. Preserve the writer's meaning and point of view. Do not invent events, names, relationships, feelings, achievements, dates, or other details. Do not add facts. Return only one polished version, without an introduction or quotation marks. Keep it concise (usually 1–3 sentences) and suitable for a general audience.\n\nOriginal thought:\n${text}`,
      config: {
        systemInstruction: 'You are Carry, a careful writing helper inside a personal memory-card creator. Help users express their own thoughts more clearly. Never fabricate personal details or pressure users to share sensitive information.',
        maxOutputTokens: 220,
        temperature: 0.7,
      },
    });

    const suggestion = response.text?.trim();
    if (!suggestion) return res.status(502).json({ error: 'Carry could not create a suggestion. Please try again.' });
    return res.json({ suggestion });
  } catch (error) {
    console.error('Carry Gemini API error:', error?.message || error);
    const status = Number(error?.status) || 500;
    if (status === 429) return res.status(429).json({ error: 'Carry has reached the current API usage limit. Please try again later.' });
    if (status === 401 || status === 403) return res.status(502).json({ error: 'Gemini could not authenticate this request. Check the server API key and project settings.' });
    return res.status(500).json({ error: 'Carry is temporarily unavailable. Please try again in a moment.' });
  }
});

app.listen(port, () => {
  console.log(`Carry Gemini API server running at http://localhost:${port}`);
  console.log(`Gemini configured: ${Boolean(ai)} | Model: ${model}`);
});
