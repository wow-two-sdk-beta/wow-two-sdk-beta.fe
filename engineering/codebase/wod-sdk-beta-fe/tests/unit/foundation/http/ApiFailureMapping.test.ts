import { describe, expect, it, vi } from 'vitest';
import {
  ApiFailureExtensions,
  ApiFailureFactory,
  createApiClient,
  optionalEnvelope,
  type ApiDecoder,
} from '@src/foundation/http';
import { ResultExtensions } from '@src/foundation/results';

const respond = (status: number) => ({ status, headers: new Headers() });

describe('ApiFailureFactory type mapping', () => {
  it.each([
    [401, 'unauthorized'],
    [403, 'forbidden'],
    [404, 'notFound'],
    [409, 'conflict'],
    [429, 'unavailable'],
    [500, 'unavailable'],
    [503, 'unavailable'],
    [418, 'unexpected'],
    [400, 'unexpected'],
  ])('maps http %i to %s', (status, type) => {
    expect(ApiFailureFactory.create('http', respond(status)).type).toBe(type);
  });

  it.each([400, 422])('maps %i with field errors to validation, with or without a list', (status) => {
    expect(ApiFailureFactory.create('http', respond(status), { errors: { name: ['Required'] } }).type).toBe(
      'validation',
    );
    expect(ApiFailureFactory.create('http', respond(status), { errors: [{ property: 'name' }] }).type).toBe(
      'validation',
    );
  });

  it('keeps 400 and 422 without field errors unexpected', () => {
    expect(ApiFailureFactory.create('http', respond(422), { errors: [] }).type).toBe('unexpected');
    expect(ApiFailureFactory.create('http', respond(400), { title: 'Bad' }).type).toBe('unexpected');
  });
});

describe('ApiFailureExtensions.isTransient', () => {
  it('treats transport, timeout and the default transient statuses as transient', () => {
    expect(ApiFailureExtensions.isTransient(ApiFailureFactory.create('transport'))).toBe(true);
    expect(ApiFailureExtensions.isTransient(ApiFailureFactory.create('timeout'))).toBe(true);
    for (const status of [408, 429, 500, 502, 503, 504])
      expect(ApiFailureExtensions.isTransient(ApiFailureFactory.create('http', respond(status)))).toBe(true);
  });

  it('treats cancellation, protocol, validation and client errors as final', () => {
    for (const code of ['cancelled', 'protocol', 'validation'] as const)
      expect(ApiFailureExtensions.isTransient(ApiFailureFactory.create(code))).toBe(false);
    expect(ApiFailureExtensions.isTransient(ApiFailureFactory.create('http', respond(404)))).toBe(false);
  });

  it('takes the caller own statuses', () => {
    const failure = ApiFailureFactory.create('http', respond(404));
    expect(ApiFailureExtensions.isTransient(failure, [404])).toBe(true);
    expect(ApiFailureExtensions.isTransient(ApiFailureFactory.create('http', respond(503)), [404])).toBe(false);
  });
});

describe('optional response bodies', () => {
  const asIs: ApiDecoder<{ id: number }> = (value) => ResultExtensions.ok(value as { id: number });

  function clientFor(body: string, status = 200) {
    const fetch = vi.fn(
      async () => new Response(body === '' ? null : body, { status, headers: { 'Content-Type': 'application/json' } }),
    );
    return createApiClient({ fetch: fetch as unknown as typeof globalThis.fetch });
  }

  it('yields null for an empty body and skips the decoder', async () => {
    const decode = vi.fn(asIs);
    const result = await clientFor('', 204).post('/in', { response: 'optionalJson', decode });
    expect(result).toEqual(ResultExtensions.ok(null));
    expect(decode).not.toHaveBeenCalled();
  });

  it('decodes a wrapped body with the client envelope and a bare one with optionalEnvelope', async () => {
    const wrapped = await clientFor('{"data":{"id":1}}').post('/in', { response: 'optionalJson', decode: asIs });
    expect(wrapped).toEqual(ResultExtensions.ok({ id: 1 }));

    const bare = await clientFor('{"id":2}').post('/in', {
      response: 'optionalJson',
      decode: asIs,
      envelope: optionalEnvelope,
    });
    expect(bare).toEqual(ResultExtensions.ok({ id: 2 }));

    const wrappedToo = await clientFor('{"data":{"id":3}}').post('/in', {
      response: 'optionalJson',
      decode: asIs,
      envelope: optionalEnvelope,
    });
    expect(wrappedToo).toEqual(ResultExtensions.ok({ id: 3 }));
  });

  it('still rejects a non-empty body that is not JSON', async () => {
    const fetch = vi.fn(async () => new Response('ok', { status: 200, headers: { 'Content-Type': 'text/plain' } }));
    const client = createApiClient({ fetch: fetch as unknown as typeof globalThis.fetch });
    const result = await client.post('/in', { response: 'optionalJson', decode: asIs });
    expect(result.ok).toBe(false);
  });
});
