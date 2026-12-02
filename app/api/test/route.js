export async function POST(request) {
  try {
    const { baseURL = "https://api.x.ai/v1", apiKey } = await request.json();
    const url = baseURL.replace(/\/$/, "") + "/models";
    const headers = {};
    if (apiKey) headers["Authorization"] = `Bearer ${apiKey}`;

    const response = await fetch(url, { headers, cache: "no-store" });
    if (!response.ok) {
      return Response.json({ error: `Provider returned ${response.status}` }, { status: 502 });
    }
    const data = await response.json();
    const models = (data.data || data.models || []).map(m => m.id || m.name).filter(Boolean);
    return Response.json({ ok: true, models: models.slice(0, 10) });
  } catch {
    return Response.json({ error: "Could not reach provider" }, { status: 500 });
  }
}
