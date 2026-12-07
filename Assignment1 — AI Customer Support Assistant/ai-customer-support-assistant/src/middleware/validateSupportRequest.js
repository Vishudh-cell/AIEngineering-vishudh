import { ALLOWED_TONES } from '../policies/companyPolicies.js';

/**
 * Validates and sanitizes the POST /support/reply request body before any model call.
 * Rejects non-string, blank, or missing fields and unsupported tones with HTTP 400.
 */
export function validateSupportRequest(req, res, next) {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({ error: 'Request body must be a JSON object.' });
  }

  const { customerName, complaint, tone } = body;

  if (typeof customerName !== 'string' || customerName.trim().length === 0) {
    return res.status(400).json({ error: 'customerName must be a non-empty string.' });
  }

  if (typeof complaint !== 'string' || complaint.trim().length === 0) {
    return res.status(400).json({ error: 'complaint must be a non-empty string.' });
  }

  if (typeof tone !== 'string' || tone.trim().length === 0) {
    return res.status(400).json({ error: 'tone must be a non-empty string.' });
  }

  const normalizedTone = tone.trim();
  if (!ALLOWED_TONES.includes(normalizedTone)) {
    return res.status(400).json({
      error: `Unsupported tone. Allowed values are: ${ALLOWED_TONES.join(', ')}.`,
    });
  }

  req.validatedSupportRequest = {
    customerName: customerName.trim(),
    complaint: complaint.trim(),
    tone: normalizedTone,
  };

  return next();
}
