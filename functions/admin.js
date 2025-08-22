
const ADMIN_LOGIN = "123";
const ADMIN_PASS = "123";

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const cookies = parseCookies(request.headers.get('Cookie') || "");

  // Simple session
  if(url.pathname.endsWith('/logout')){
    return new Response('', { status: 302, headers: { 'Set-Cookie': 'session=; Path=/; HttpOnly; Max-Age=0; SameSite=Lax', 'Location': '/admin' } });
  }

  if(request.method === 'POST' && url.pathname === '/admin/login'){
    const form = await request.formData();
    const u = String(form.get('u') || '');
    const p = String(form.get('p') || '');
    if(u === ADMIN_LOGIN && p === ADMIN_PASS){
      return new Response('', { status: 302, headers: { 'Set-Cookie': 'session=ok; Path=/; HttpOnly; Max-Age=86400; SameSite=Lax', 'Location': '/admin' } });
    }
    return renderLogin("Nieprawidłowe dane logowania.");
  }

  if(cookies.session !== 'ok'){
    return renderLogin();
  }

  // Authenticated: render dashboard
  return renderDashboard();
}

function parseCookies(header){
  const out = {};
  header.split(';').forEach(p=>{
    const [k,v] = p.split('=');
    if(k && v) out[k.trim()] = v.trim();
  });
  return out;
}

function baseHead(){
  return `<!doctype html>
<html lang="pl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Panel admina — Limitless Web</title>
  <link rel="stylesheet" href="/styles.css">
</head>`;
}

function siteHeader(){
  return `<header class="site-header">
    <div class="container header-inner">
      <a href="/" class="brand">
        <img src="/assets/logo.svg" alt="Limitless Web" width="28" height="28">
        <span>Limitless Web</span>
      </a>
      <nav aria-label="Główne">
        <ul class="nav-list" id="nav-list">
          <li><a href="/">Start</a></li>
          <li><a href="/#oferta">Oferta</a></li>
          <li><a href="/#proces">Proces</a></li>
          <li><a href="/#kontakt">Kontakt</a></li>
          <li><a href="/admin/logout" class="btn btn-ghost">Wyloguj</a></li>
        </ul>
      </nav>
    </div>
  </header>`;
}

function renderLogin(errorMsg=""){
  return new Response(`${baseHead()}
<body>
  ${siteHeader()}
  <main class="section">
    <div class="container" style="max-width:580px">
      <h1 class="h2">Logowanie do panelu</h1>
      ${errorMsg ? `<div class="card" style="margin:12px 0; padding:12px; color:#ffb4b4; border:1px solid rgba(255,120,120,.3)">`+errorMsg+`</div>` : ``}
      <form method="POST" action="/admin/login" class="card form-card">
        <div class="form-row">
          <label for="u">Login</label>
          <input id="u" name="u" type="text" placeholder="123" required>
        </div>
        <div class="form-row">
          <label for="p">Hasło</label>
          <input id="p" name="p" type="password" placeholder="123" required>
        </div>
        <button class="btn btn-primary" type="submit">Zaloguj</button>
      </form>
    </div>
  </main>
  <script src="/main.js" defer></script>
</body>
</html>`, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

function renderDashboard(){
  return new Response(`${baseHead()}
<body>
  ${siteHeader()}
  <main class="section">
    <div class="container">
      <header class="section-head">
        <h1 class="h2">Panel — zgłoszenia do wyceny</h1>
        <p>Tu lądują dane z formularza „Skontaktuj się / wycena”.</p>
      </header>

      <div class="card" style="overflow:auto">
        <table class="table" id="quotes-table" style="width:100%">
          <thead>
            <tr>
              <th>Data</th>
              <th>Imię</th>
              <th>E-mail</th>
              <th>Telefon</th>
              <th>Firma</th>
              <th>WWW</th>
              <th>Plan</th>
              <th>Wiadomość</th>
              <th>Status</th>
              <th>Akcje</th>
            </tr>
          </thead>
          <tbody></tbody>
        </table>
      </div>
    </div>
  </main>

  <script>
  async function loadQuotes(){
    const resp = await fetch('/api/quotes');
    const rows = await resp.json();
    const tbody = document.querySelector('#quotes-table tbody');
    tbody.innerHTML = rows.map(r=>{
      const created = new Date(r.created_at || r.createdAt || Date.now()).toLocaleString('pl-PL');
      const esc = s => (s||'').toString().replace(/[&<>]/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[m]));
      return \`
        <tr>
          <td>\${esc(created)}</td>
          <td>\${esc(r.name)}</td>
          <td><a href="mailto:\${esc(r.email)}">\${esc(r.email)}</a></td>
          <td>\${esc(r.phone||'')}</td>
          <td>\${esc(r.company||'')}</td>
          <td>\${r.website ? '<a href="'+esc(r.website)+'" target="_blank" rel="noopener">'+esc(r.website)+'</a>' : ''}</td>
          <td>\${esc(r.selected_plan||'')}</td>
          <td style="max-width:360px">\${esc(r.message)}</td>
          <td>
            <select data-id="\${r.id}" class="status-select">
              \${['new','in_progress','done','archived'].map(s=>'<option '+(s===(r.status||'new')?'selected':'')+' value="'+s+'">'+s+'</option>').join('')}
            </select>
          </td>
          <td>
            <button class="btn btn-ghost btn-sm del" data-id="\${r.id}">Usuń</button>
          </td>
        </tr>\`;
    }).join('');
  }

  document.addEventListener('change', async (e)=>{
    const sel = e.target.closest('.status-select');
    if(!sel) return;
    const id = sel.getAttribute('data-id');
    await fetch('/api/quotes/'+id, { method:'PATCH', headers:{'Content-Type':'application/json'}, body: JSON.stringify({status: sel.value}) });
  });

  document.addEventListener('click', async (e)=>{
    const btn = e.target.closest('button.del');
    if(!btn) return;
    const id = btn.getAttribute('data-id');
    if(confirm('Na pewno usunąć zgłoszenie?')){
      await fetch('/api/quotes/'+id, { method:'DELETE' });
      loadQuotes();
    }
  });

  loadQuotes();
  </script>
  <script src="/main.js" defer></script>
</body>
</html>`, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
