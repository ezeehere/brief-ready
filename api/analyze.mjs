import { analyzeRequest } from '../server/analysis.mjs';

export default {
  async fetch(request) {
    if (request.method !== 'POST') {
      return Response.json(
        { error: 'Method not allowed.' },
        { status: 405 }
      );
    }

    try {
      const body = await request.json();
      const result = await analyzeRequest(body?.request);
      return Response.json({ result });
    } catch (error) {
      console.error('BriefReady analysis failed:', error?.message || 'Unknown error');

      const status =
        error.status || (error instanceof SyntaxError ? 400 : 502);

      const message = error.status
        ? error.message
        : error instanceof SyntaxError
          ? 'The request body must be valid JSON.'
          : 'The request could not be analyzed right now. Please try again.';

      return Response.json({ error: message }, { status });
    }
  },
};