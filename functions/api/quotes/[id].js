
export async function onRequest(context) {
  const { request, env, params } = context;
  const db = env.QUOTES_DB;
  if(!db){ return new Response("Missing D1 binding QUOTES_DB", { status: 500 }); }

  const id = params.id;

  if (request.method === 'PATCH' || request.method === 'PUT') {
    const data = await safeJson(request);
    const status = (data?.status || "").toString().trim();
    if(!status){ return new Response("Brak statusu", { status: 400 }); }
    await db.prepare("UPDATE quotes SET status = ? WHERE id = ?").bind(status, id).run();
    return new Response(null, { status: 204 });
  }

  if (request.method === 'DELETE') {
    await db.prepare("DELETE FROM quotes WHERE id = ?").bind(id).run();
    return new Response(null, { status: 204 });
  }

  return new Response("Method Not Allowed", { status: 405 });
}

async function safeJson(req){
  try { return await req.json(); } catch { return {}; }
}
