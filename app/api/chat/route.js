export async function POST(request) {
  try {
    const { message } = await request.json();
    const apiKey = process.env.XAI_API_KEY;

    if (!apiKey) {
      return Response.json({ error: "XAI_API_KEY is not set. Add it to your .env file." }, { status: 500 });
    }

    const response = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.XAI_MODEL || "grok-4.7",
        messages: [{ role: "user", content: message }],
        stream: false,
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      return Response.json({ error: `API error ${response.status}: ${text.slice(0, 200)}` }, { status: 502 });
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content || "No content";
    return Response.json({ reply });
  } catch (error) {
    return Response.json({ error: "Request failed" }, { status: 500 });
  }
}
