export async function POST(request) {
  try {
    const { messages, baseURL = "https://api.x.ai/v1", model = "grok-4.7", apiKey, temperature = 0.7 } = await request.json();
    const key = apiKey || process.env.XAI_API_KEY;

    if (!baseURL) {
      return Response.json({ error: "baseURL is required" }, { status: 400 });
    }

    const url = baseURL.replace(/\/$/, "") + "/chat/completions";
    const headers = { "Content-Type": "application/json" };
    if (key) headers["Authorization"] = `Bearer ${key}`;

    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({ model, messages, stream: true, temperature }),
    });

    if (!response.ok) {
      const text = await response.text();
      return Response.json({ error: `Provider error ${response.status}: ${text.slice(0, 200)}` }, { status: 502 });
    }

    const stream = new ReadableStream({
      async start(controller) {
        const reader = response.body.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          controller.enqueue(value);
        }
        controller.close();
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
      },
    });
  } catch {
    return Response.json({ error: "Request failed" }, { status: 500 });
  }
}
