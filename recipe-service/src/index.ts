import express from "express";

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.get("/health", (_req, res) => {
  res.json({ service: "recipe-service", status: "ok" });
});

app.listen(PORT, () => {
  console.log(`recipe-service listening on http://localhost:${PORT}`);
});
