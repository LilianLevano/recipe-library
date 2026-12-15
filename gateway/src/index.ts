import express from "express";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.get("/health", (_req, res) => {
  res.json({ service: "gateway", status: "ok" });
});

app.listen(PORT, () => {
  console.log(`gateway listening on http://localhost:${PORT}`);
});
