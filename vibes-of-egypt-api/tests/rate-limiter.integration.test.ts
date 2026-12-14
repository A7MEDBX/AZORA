import { describe, it, expect } from 'vitest';
import express from 'express';
import request from 'supertest';
import { submissionBurstLimiter } from '../src/middleware/rateLimiter';

describe('Rate Limiter Isolation (429 Too Many Requests)', () => {
  it('allows initial requests within burst threshold and returns 429 on excess burst', async () => {
    const testApp = express();
    testApp.post('/test-submit', submissionBurstLimiter, (_req, res) => {
      res.status(201).json({ ok: true });
    });

    // Default FORM_BURST_LIMIT_MAX is 2 (or configured env value); fire up to limit + 1
    let saw429 = false;
    for (let i = 0; i < 15; i++) {
      const res = await request(testApp).post('/test-submit').send({});
      if (res.status === 429) {
        saw429 = true;
        expect(res.body.error.code).toBe('TOO_MANY_REQUESTS');
        break;
      }
      expect(res.status).toBe(201);
    }
    expect(saw429).toBe(true);
  });
});
