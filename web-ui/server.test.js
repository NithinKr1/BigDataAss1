const test = require('node:test');
const assert = require('node:assert/strict');
const axios = require('axios');

async function withEnv(env, fn) {
  const previous = {};
  const keys = Object.keys(env);

  for (const key of keys) {
    previous[key] = process.env[key];
    const value = env[key];
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }

  delete require.cache[require.resolve('./server')];

  try {
    return await fn();
  } finally {
    delete require.cache[require.resolve('./server')];
    for (const key of keys) {
      if (previous[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = previous[key];
      }
    }
  }
}

test('fetchPageData normalizes image metadata', async () => {
  await withEnv(
    {
      API_URL: 'http://api.example.com',
    },
    async () => {
      const originalGet = axios.get;
      axios.get = async (url) => {
        if (url === 'http://api.example.com/images') {
          return {
            data: [
              { filename: 'cat.png', path: '/uploads/cat.png' },
              { filename: 'dog.png', path: '../dog.png' },
            ],
          };
        }
        throw new Error(`Unexpected URL ${url}`);
      };

      try {
        const { fetchPageData } = require('./server');
        const data = await fetchPageData();
        assert.deepStrictEqual(data.images, [
          {
            filename: 'cat.png',
            path: '/uploads/cat.png',
            proxyUrl: '/proxy/uploads/cat.png',
          },
          {
            filename: 'dog.png',
            path: '/uploads/dog.png',
            proxyUrl: '/proxy/uploads/dog.png',
          },
        ]);
      } finally {
        axios.get = originalGet;
      }
    }
  );
});

test('fetchPageData tolerates upstream failures', async () => {
  await withEnv(
    {
      API_URL: 'http://api.example.com',
    },
    async () => {
      const originalGet = axios.get;
      axios.get = async () => {
        throw new Error('boom');
      };

      try {
        const { fetchPageData } = require('./server');
        const data = await fetchPageData();
        assert.deepStrictEqual(data, { images: [] });
      } finally {
        axios.get = originalGet;
      }
    }
  );
});
