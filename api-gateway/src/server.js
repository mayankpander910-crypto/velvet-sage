import app from './app.js';

const port = Number(process.env.PORT || 4100);
app.listen(port, '127.0.0.1', () => {
  console.log(`[api-gateway] listening on http://127.0.0.1:${port}`);
});
