import express from "express";
import fetch from "node-fetch";

const AUTH = process.env.AUTH_TOKEN; // même valeur que sur Notion MCP
const TARGET = process.env.MCP_URL;  // URL /mcp de ton Notion MCP

if (!AUTH || !TARGET) {
  console.error("Missing AUTH_TOKEN or MCP_URL env");
  process.exit(1);
}

const app = express();
app.use(express.json({ limit: "2mb" }));

// Relais MCP : ChatGPT -> (proxy) -> Notion MCP (avec Bearer injecté)
app.post("/mcp", async (req, res) => {
  try {
    const r = await fetch(TARGET, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${AUTH}`,
        "Content-Type": "application/json",
        "mcp-session-id": req.headers["mcp-session-id"] || ""
      },
      body: JSON.stringify(req.body)
    });
    res.status(r.status);
    for (const [k, v] of r.headers) res.setHeader(k, v);
    res.send(await r.text());
  } catch (e) {
    console.error(e);
    res.status(502).send("Proxy error");
  }
});

app.get("/health", (_, res) => res.send("ok"));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("proxy up on " + PORT));