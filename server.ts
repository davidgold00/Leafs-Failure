import express, { type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { requestReplayOpinion } from './src/data/replayAgent.ts';
import { defaultReplayId, isReplayCaseId, replayCases } from './src/data/replayCatalog.ts';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  app.use(express.json());

  // Initialize server-side Gemini client
  const apiKey = process.env.GEMINI_API_KEY || '';
  let ai: GoogleGenAI | null = null;

  if (apiKey) {
    try {
      ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
      console.log('Server-side Gemini AI initialized with Google Search Grounding (gemini-3.8-flash)');
    } catch (err) {
      console.error('Failed to initialize GoogleGenAI client:', err);
    }
  }

  const ANALYST_SYSTEM_INSTRUCTION = `You are the official Real-Time Playoff Analyst and NHL Intelligence Agent for the Toronto Maple Leafs analytics platform.
You have access to Google Search grounding to retrieve live, current, and verified information about the Toronto Maple Leafs and the NHL.
Always use Google Search to verify real-time facts, current rosters, lines, injuries, trades, contract numbers, coaching staff, standings, recent scores, and advanced tracking metrics.
Synthesize deep analytical insights with live web verification. Structure your answers with clear takeaways, bullet points, data figures (xG, 5v5 SV%, PP%, cap figures), and comparative championship context (vs Florida, Vegas, Colorado).
Always provide clear, objective, data-dense analysis with journalistic authority.`;

  // Health and Agent Capability status
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      hasApiKey: !!apiKey,
      model: 'gemini-3.8-flash',
      groundingTool: 'googleSearch',
      agentVersion: '2026.11',
      serverTime: new Date().toISOString(),
    });
  });

  // Real-time Agent Query Endpoint with Google Search Grounding
  app.post('/api/analyst/query', async (req: Request, res: Response) => {
    const { prompt, history = [] } = req.body;

    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    // If Gemini client is active and key exists, attempt live Search-grounded query
    if (ai && apiKey) {
      try {
        console.log(`[Analyst Agent] Executing Search Grounding (gemini-3.8-flash) for: "${prompt.slice(0, 60)}"`);

        const contents: any[] = [];
        if (Array.isArray(history) && history.length > 0) {
          for (const item of history.slice(-4)) {
            if (item.q && item.a) {
              contents.push({ role: 'user', parts: [{ text: item.q }] });
              contents.push({ role: 'model', parts: [{ text: item.a.slice(0, 500) }] });
            }
          }
        }
        contents.push({ role: 'user', parts: [{ text: prompt }] });

        const response = await ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents,
          config: {
            systemInstruction: ANALYST_SYSTEM_INSTRUCTION,
            tools: [{ googleSearch: {} }],
          },
        });

        const text = response.text || '';
        const candidate = response.candidates?.[0];
        const groundingMetadata = candidate?.groundingMetadata;
        const searchQueries: string[] = groundingMetadata?.webSearchQueries || [];
        const groundingChunks = groundingMetadata?.groundingChunks || [];

        const sources = groundingChunks
          .map((chunk: any) => {
            if (chunk.web?.uri) {
              return {
                title: chunk.web.title || chunk.web.uri,
                url: chunk.web.uri,
              };
            }
            return null;
          })
          .filter(Boolean);

        if (sources.length > 0 && text.trim()) return res.json({
          text,
          sources,
          searchQueries,
          grounded: true,
          model: 'gemini-3.8-flash (Search Grounded)',
          timestamp: new Date().toISOString(),
        });
      } catch (err: any) {
        console.warn('[Analyst Agent] Search grounding call failed.');
      }
    }

    const historicalExample = /2024.*boston|boston.*2024/i.test(prompt);
    return res.json({
      text: historicalExample
        ? 'Historical reference, not a live answer: Toronto scored once in 21 power-play opportunities against Boston in 2024, compared with 24.0% in the regular season. That shows a conversion drop, not its cause.'
        : 'Live search is unavailable or returned no sources. This app cannot verify current roster, standings, or other current claims. For a historical example, ask about the 2024 Boston series.',
      sources: historicalExample ? [{
        title: 'NHL: Toronto’s 2024 postseason recap',
        url: 'https://www.nhl.com/news/why-2023-24-toronto-maple-leafs-are-eliminated-from-postseason',
      }] : [],
      searchQueries: [],
      grounded: false,
      model: 'No live answer',
      timestamp: new Date().toISOString(),
    });
  });

  // Optional second opinion on frozen historical evidence; never accept a free-form prompt.
  app.post('/api/replay/second-opinion', async (req: Request, res: Response) => {
    const caseId = req.body?.caseId ?? defaultReplayId;
    if (!isReplayCaseId(caseId)) return res.status(400).json({ error: 'Unknown replay case.' });
    const { packet } = replayCases[caseId];
    if (packet.rulesTopic === null) return res.status(409).json({ error: 'The full series failed the stability check.' });
    const model = process.env.REPLAY_GEMINI_MODEL;
    if (!ai || !model) return res.status(503).json({ error: 'Optional agent is not enabled.' });
    try {
      const decision = await requestReplayOpinion(ai, model, packet);
      if (!decision) return res.status(422).json({ error: 'No evidence-checked agent answer.' });
      return res.json(decision);
    } catch {
      return res.status(502).json({ error: 'The agent did not return a usable answer.' });
    }
  });

  // The overview is a historical dashboard, not a live feed.
  app.get('/api/analyst/live-intel', (_req: Request, res: Response) => {
    return res.json({ verified: false, sources: [], liveTimestamp: null, isLiveWebGrounded: false });
  });

  // Serve static assets in production or Vite middleware in dev
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Leafs Playoff Analytics server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal error starting server:', err);
  process.exit(1);
});
