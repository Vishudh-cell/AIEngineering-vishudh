import { Router } from 'express';
import { validateSupportRequest } from '../middleware/validateSupportRequest.js';
import { generateSupportReply } from '../services/geminiClient.js';

/**
 * Creates the /support router.
 * @param {{ replyGenerator?: (input: { customerName: string, complaint: string, tone: string }) => Promise<string> }} [options]
 * @returns {Router}
 */
export function createSupportRouter({ replyGenerator = generateSupportReply } = {}) {
  const router = Router();

  router.post('/reply', validateSupportRequest, async (req, res) => {
    try {
      const responseText = await replyGenerator(req.validatedSupportRequest);
      return res.status(200).json({ response: responseText });
    } catch (error) {
      console.error('Support reply generation failed:', error?.message || 'Unknown error');
      return res.status(502).json({
        error: 'Unable to generate a support reply at this time. Please try again later.',
      });
    }
  });

  return router;
}
