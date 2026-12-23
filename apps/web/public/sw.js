const OFFLINE_HTML = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Sin conexión — CupoFlow</title>
  <style>
    body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#141311;color:#F4F1EA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:24px;text-align:center;}
    .card{max-width:380px;background:#1D1B18;border:1px solid rgba(244,241,234,0.12);border-radius:18px;padding:28px;}
    h1{margin:0 0 10px 0;font-size:20px;letter-spacing:-0.02em;}
    p{margin:0 0 18px 0;font-size:14px;line-height:1.5;color:#B5AEA3;}
    button{background:#6B9BFF;color:#0B1120;border:0;border-radius:999px;padding:10px 20px;font-weight:600;font-size:14px;cursor:pointer;}
  </style>
</head>
<body>
  <div class="card">
    <h1>Sin conexión a internet</h1>
    <p>No pudimos conectar con CupoFlow. Verifica tu red e intenta nuevamente para ver tu agenda en vivo.</p>
    <button type="button" onclick="window.location.reload()">Reintentar</button>
  </div>
</body>
</html>`;

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate') {
    return;
  }

  event.respondWith(
    fetch(event.request).catch(
      () =>
        new Response(OFFLINE_HTML, {
          status: 503,
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        }),
    ),
  );
});
