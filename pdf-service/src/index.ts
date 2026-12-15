import express from "express";

const app = express();
const PORT = Number(process.env.PORT) || 3002;

app.get("/health", (_req, res) => {
  res.json({ service: "pdf-service", status: "ok" });
});

app.listen(PORT, () => {
  console.log(`pdf-service listening on http://localhost:${PORT}`);
});
