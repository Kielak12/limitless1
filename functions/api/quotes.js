
export async function onRequest(context) {
  const { request, env } = context;

  if (request.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders(request) });
  }

  const db = env.QUOTES_DB;
  if (!db) {
    return new Response("Missing D1 binding QUOTES_DB", { status: 500 });
  }

  if (request.method === 'GET') {
    const { results } = await db.prepare(
      `SELECT id, created_at, name, email, phone, company, website, selected_plan, message, status
       FROM quotes
       ORDER BY datetime(created_at) DESC
       LIMIT 500`
    ).all();
    return json(results, request);
  }

  if (request.method === 'POST') {
    const data = await safeJson(request);
    const name = (data?.name || "").toString().trim();
    const email = (data?.email || "").toString().trim();
    const message = (data?.message || "").toString().trim();
    const phone = (data?.phone || "").toString().trim();
    const company = (data?.company || "").toString().trim();
    const website = (data?.website || "").toString().trim();
    const selected_plan = (data?.selected_plan || data?.plan || "").toString().trim();

    if (!name || !email || !message) {
      return new Response("Wymagane pola: imię, e-mail, wiadomość.", { status: 400 });
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    await db.prepare(
      `INSERT INTO quotes (id, created_at, name, email, phone, company, website, selected_plan, message, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'new')`
    ).bind(id, now, name, email, phone, company, website, selected_plan, message).run();

    return json({ ok: true, id }, request, 201);
  }

  return new Response("Method Not Allowed", { status: 405 });
}

// Helpers
function corsHeaders(req){
  const origin = req.headers.get('Origin') || '*';
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
}

function json(data, req, status=200){
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders(req) }
  });
}

async function safeJson(req){
  try { return await req.json(); } catch { return {}; }
}
