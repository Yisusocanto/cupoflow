import { createBullConnectionOptions } from './queue.constants';

describe('createBullConnectionOptions', () => {
  it('parses plain redis URLs without TLS', () => {
    const opts = createBullConnectionOptions('redis://localhost:6380/2');
    expect(opts).toEqual({
      host: 'localhost',
      port: 6380,
      db: 2,
      maxRetriesPerRequest: null,
    });
  });

  it('parses rediss URLs with ACL username, password and TLS configuration', () => {
    const opts = createBullConnectionOptions('rediss://default:s%40cret@redis.example.com:12345/0');
    expect(opts).toEqual({
      host: 'redis.example.com',
      port: 12345,
      username: 'default',
      password: 's@cret',
      db: 0,
      tls: { rejectUnauthorized: false },
      maxRetriesPerRequest: null,
    });

    const strictOpts = createBullConnectionOptions('rediss://redis.example.com:6379', {
      rejectUnauthorized: true,
    });
    expect(strictOpts).toEqual({
      host: 'redis.example.com',
      port: 6379,
      tls: { rejectUnauthorized: true },
      maxRetriesPerRequest: null,
    });
  });
});
