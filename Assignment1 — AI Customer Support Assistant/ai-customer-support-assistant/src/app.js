import express from 'express';
import { createSupportRouter } from './routes/supportRoutes.js';

/**
 * Creates and configures the Express application.
 * @param {{ replyGenerator?: Function }} [options]
 * @returns {import('express').Express}
 */
export function createApp(options = {}) {
  const app = express();

  app.use(express.json());

  // Handle malformed JSON request bodies cleanly with HTTP 400
  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return res.status(400).json({ error: 'Invalid JSON payload.' });
    }
    return next(err);
  });

  app.use('/support', createSupportRouter(options));

  return app;
}
