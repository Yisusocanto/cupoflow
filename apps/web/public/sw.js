const OFFLINE_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Offline — CupoFlow</title>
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
    <h1 id="t">No internet connection</h1>
    <p id="d">We could not connect to CupoFlow. Check your connection and try again to view your live schedule.</p>
    <button id="b" type="button" onclick="window.location.reload()">Retry</button>
  </div>
  <script>
    if ((navigator.language || '').toLowerCase().startsWith('es')) {
      document.documentElement.lang = 'es';
      document.title = 'Sin conexión — CupoFlow';
      document.getElementById('t').textContent = 'Sin conexión a internet';
      document.getElementById('d').textContent = 'No pudimos conectar con CupoFlow. Verifica tu red e intenta nuevamente para ver tu agenda en vivo.';
      document.getElementById('b').textContent = 'Reintentar';
    }
  </script>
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
