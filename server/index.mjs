import { createServer } from 'node:http';
import { analyzeRequest } from './analysis.mjs';

const port = Number(process.env.PORT || 8787);

function send(res, status, body) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 30_000) throw new Error('Request is too large.');
  }
  return JSON.parse(raw);
}

const server = createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/api/health') {
    return send(res, 200, {
      ok: true,
      configured: Boolean(process.env.GEMINI_API_KEY),
    });
  }

  if (req.method !== 'POST' || req.url !== '/api/analyze') {
    return send(res, 404, { error: 'Route not found.' });
  }

  try {
    const body = await readJson(req);
    const result = await analyzeRequest(body.request);
    return send(res, 200, { result });
  } catch (error) {
    console.error('BriefReady analysis failed:', error?.message || 'Unknown error');
    return send(res, error.status || 502, {
      error: error.status
        ? error.message
        : 'The request could not be analyzed right now. Please try again.',
    });
  }
});

server.listen(port, '0.0.0.0', () => {
  console.log(`BriefReady API listening on ${port}`);
});