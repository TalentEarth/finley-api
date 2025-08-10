// index.js — Finley API (Render-ready)

// 1) Env + deps
require('dotenv').config();                // safe locally; Render injects env vars
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const OpenAI = require('openai');

// 2) App setup
const app = express();
app.use(cors());
app.use(bodyParser.json());

// 3) OpenAI client (expects OPENAI_API_KEY in env)
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// 4) Health check
app.get('/', (_req, res) => {
  res.send('Finley API is running (AI mode)');
});

// 5) Chat endpoint
// Body: { name?: string, text: string, category?: string }
app.post('/message', async (req, res) => {
  try {
    const { name = 'Guest', text = '', category = 'General' } = req.body || {};
    const userText = (text || '').trim();
    if (!userText) {
      return res.status(400).json({ reply: 'Please include a message.' });
    }

    const systemPrompt =
      `You are Finley, the concise, professional intake assistant for Finley Pro, ` +
      `a creative production studio. Ask focused follow-up questions when needed ` +
      `and suggest next steps. If a category is provided, tailor terminology to it.`;

    const messages = [
      { role: 'system', content: systemPrompt },
      {
        role: 'user',
        content:
          `User: ${name}\n` +
          `Category: ${category}\n` +
          `Message: ${userText}`
      }
    ];

    // Call OpenAI (fast, lower-cost default)
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages,
      temperature: 0.6,
      max_tokens: 400
    });

    const reply =
      completion?.choices?.[0]?.message?.content?.trim() ||
      'Sorry — I could not generate a response.';

    res.json({ reply });
  } catch (err) {
    // Log enough for debugging, but don’t leak internals to clients
    const detail = err?.response?.data || err?.message || String(err);
    console.error('Error in /message:', detail);
    res.status(500).json({ reply: 'Finley hit a temporary issue reaching the AI service. Please retry.' });
  }
});

// 6) Start (Render requires dynamic port)
const port = process.env.PORT || 3000;
app.listen(port, '0.0.0.0', () => {
  console.log(`Server running on port ${port}`);
});