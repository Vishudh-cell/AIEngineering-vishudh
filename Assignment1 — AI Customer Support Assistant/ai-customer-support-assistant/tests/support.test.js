import assert from 'node:assert/strict';
import http from 'node:http';
import { describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import { ALLOWED_TONES, COMPANY_POLICIES } from '../src/policies/companyPolicies.js';
import { buildSupportPrompt } from '../src/prompts/supportPrompt.js';
import { generateSupportReply } from '../src/services/geminiClient.js';

async function postJson(app, path, body, rawBody = null) {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const payload = rawBody ?? JSON.stringify(body);
    const res = await fetch(`http://127.0.0.1:${port}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
    });
    const json = await res.json();
    return { status: res.status, json };
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

describe('buildSupportPrompt', () => {
  it('separates role, company policies, tone, and untrusted customer data', () => {
    const prompt = buildSupportPrompt({
      customerName: 'Rahul',
      complaint: 'I received a damaged product yesterday.',
      tone: 'professional',
    });

    assert.match(prompt, /\[ASSISTANT ROLE\]/);
    assert.match(prompt, /\[COMPANY POLICIES\]/);
    assert.match(prompt, /\[REQUESTED TONE\]/);
    assert.match(prompt, /\[CUSTOMER DATA\]/);

    for (const policy of COMPANY_POLICIES) {
      assert.ok(prompt.includes(policy), `Expected prompt to include policy: ${policy}`);
    }

    assert.ok(prompt.includes('Tone: professional'));
    assert.ok(prompt.includes('Customer Name: Rahul'));
    assert.ok(prompt.includes('I received a damaged product yesterday.'));
  });
});

describe('generateSupportReply', () => {
  it('calls models.generateContent and returns trimmed text', async () => {
    let capturedArgs = null;
    const mockClient = {
      models: {
        async generateContent(args) {
          capturedArgs = args;
          return { text: '  Dear Rahul, we apologize for the inconvenience.  ' };
        },
      },
    };

    const reply = await generateSupportReply(
      {
        customerName: 'Rahul',
        complaint: 'I received a damaged product yesterday.',
        tone: 'professional',
      },
      { client: mockClient, model: 'gemini-2.5-flash' },
    );

    assert.equal(reply, 'Dear Rahul, we apologize for the inconvenience.');
    assert.equal(capturedArgs.model, 'gemini-2.5-flash');
    assert.ok(capturedArgs.contents.includes('Damaged products are eligible for replacement after verification.'));
  });

  it('throws when Gemini returns an empty response', async () => {
    const mockClient = {
      models: {
        async generateContent() {
          return { text: '   ' };
        },
      },
    };

    await assert.rejects(
      () =>
        generateSupportReply(
          { customerName: 'Rahul', complaint: 'Order issue', tone: 'friendly' },
          { client: mockClient, model: 'gemini-2.5-flash' },
        ),
      /empty response/i,
    );
  });
});

describe('POST /support/reply', () => {
  it('returns 200 with only the response field for all allowed tones', async () => {
    for (const tone of ALLOWED_TONES) {
      let called = false;
      const app = createApp({
        replyGenerator: async ({ customerName, tone: reqTone }) => {
          called = true;
          return `Hello ${customerName} (${reqTone})`;
        },
      });

      const { status, json } = await postJson(app, '/support/reply', {
        customerName: 'Rahul',
        complaint: 'I received a damaged product yesterday.',
        tone,
      });

      assert.equal(called, true);
      assert.equal(status, 200);
      assert.deepEqual(json, { response: `Hello Rahul (${tone})` });
    }
  });

  it('returns 400 for empty complaint without calling the model', async () => {
    let modelCalled = false;
    const app = createApp({
      replyGenerator: async () => {
        modelCalled = true;
        return 'should not be called';
      },
    });

    const { status, json } = await postJson(app, '/support/reply', {
      customerName: 'Rahul',
      complaint: '   ',
      tone: 'professional',
    });

    assert.equal(status, 400);
    assert.equal(modelCalled, false);
    assert.match(json.error, /complaint/i);
  });

  it('returns 400 for unsupported tone without calling the model', async () => {
    let modelCalled = false;
    const app = createApp({
      replyGenerator: async () => {
        modelCalled = true;
        return 'should not be called';
      },
    });

    const { status, json } = await postJson(app, '/support/reply', {
      customerName: 'Rahul',
      complaint: 'I want to cancel my order.',
      tone: 'aggressive',
    });

    assert.equal(status, 400);
    assert.equal(modelCalled, false);
    assert.match(json.error, /Unsupported tone/i);
  });

  it('returns 400 for missing or non-string fields without calling the model', async () => {
    let modelCalled = false;
    const app = createApp({
      replyGenerator: async () => {
        modelCalled = true;
        return 'should not be called';
      },
    });

    const invalidPayloads = [
      { complaint: 'Damaged', tone: 'professional' },
      { customerName: 123, complaint: 'Damaged', tone: 'professional' },
      { customerName: 'Rahul', complaint: null, tone: 'professional' },
      { customerName: 'Rahul', complaint: 'Damaged' },
    ];

    for (const payload of invalidPayloads) {
      const { status } = await postJson(app, '/support/reply', payload);
      assert.equal(status, 400);
      assert.equal(modelCalled, false);
    }
  });

  it('returns 400 for malformed JSON payload', async () => {
    const app = createApp({
      replyGenerator: async () => 'unused',
    });

    const { status, json } = await postJson(app, '/support/reply', null, '{bad json');
    assert.equal(status, 400);
    assert.match(json.error, /Invalid JSON/i);
  });

  it('returns generic 502 when the model or network fails', async () => {
    const app = createApp({
      replyGenerator: async () => {
        throw new Error('Upstream network timeout with secret details');
      },
    });

    const { status, json } = await postJson(app, '/support/reply', {
      customerName: 'Rahul',
      complaint: 'I received a damaged product yesterday.',
      tone: 'apologetic',
    });

    assert.equal(status, 502);
    assert.deepEqual(json, {
      error: 'Unable to generate a support reply at this time. Please try again later.',
    });
  });
});
