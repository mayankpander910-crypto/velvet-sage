import express from 'express';

const app = express();
const hopByHopHeaders = new Set([
  'connection',
  'content-length',
  'host',
  'keep-alive',
  'origin',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
    'content-encoding',
]);

app.disable('x-powered-by');

app.all('*', async (req, res) => {
  const backendUrl = process.env.BACKEND_URL;
  if (!backendUrl) {
    return res.status(503).json({
      success: false,
      error: { code: 'BACKEND_UNAVAILABLE', message: 'The API service is not configured' },
    });
  }

  const destination = new URL(req.originalUrl, backendUrl);
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (value !== undefined && !hopByHopHeaders.has(name.toLowerCase())) {
      headers.set(name, Array.isArray(value) ? value.join(', ') : value);
    }
  }

  try {
    const hasBody = !['GET', 'HEAD'].includes(req.method);
    const upstream = await fetch(destination, {
      method: req.method,
      headers,
      ...(hasBody ? { body: req, duplex: 'half' } : {}),
      redirect: 'manual',
    });

    res.status(upstream.status);
    upstream.headers.forEach((value, name) => {
      if (name !== 'set-cookie' && !hopByHopHeaders.has(name.toLowerCase())) {
        res.setHeader(name, value);
      }
    });

    const cookies = typeof upstream.headers.getSetCookie === 'function'
      ? upstream.headers.getSetCookie()
      : upstream.headers.get('set-cookie');
    if (cookies?.length) res.setHeader('set-cookie', cookies);

    res.end(Buffer.from(await upstream.arrayBuffer()));
  } catch (error) {
    console.error('[api-gateway] Backend service request failed:', error.message);
    if (!res.headersSent) {
      res.status(502).json({
        success: false,
        error: { code: 'BACKEND_UNAVAILABLE', message: 'The API service could not be reached' },
      });
    } else {
      res.end();
    }
  }
});

export default app;
