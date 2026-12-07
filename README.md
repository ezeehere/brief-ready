# BriefReady

BriefReady turns a pasted client request into an editable project brief with confirmed, unclear, and missing details kept distinct.

## Start locally

1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and set `GEMINI_API_KEY` to a key from Google AI Studio. Keep the key in `.env`; never add it to frontend code or commit it.
4. Run `npm run dev` and open the local Vite URL shown in the terminal.

The Bean & Bloom sample is a prepared example preview and works without an API key. Custom request analysis uses the server-side Gemini endpoint. Set `GEMINI_MODEL` to a model enabled for your AI Studio project; the current default is `gemini-2.5-flash`.

## MVP behavior

- One pasted request, limited to 6,000 characters.
- Gemini returns structured JSON; the server validates the shape and checks that quotes for confirmed and unclear findings occur verbatim in the source request.
- Brief and question edits are kept in browser memory only. The app does not save requests or require accounts.
- If the API key is not configured, the sample preview still works and custom analysis displays a setup message.

This is a hackathon MVP, not a production service. Add deployment-level rate limits, request-size controls, and an agreed privacy notice before opening it to public traffic.
