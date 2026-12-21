import { createApp } from "./app";
import { getJwtConfig, getPdfServiceConfig } from "./config";

const PORT = Number(process.env.PORT) || 3000;

// Fail fast: stop right await if JWT_SECRET is missing,
// instead of crashing later on the first login
getJwtConfig();
getPdfServiceConfig();

const app = createApp();

app.listen(PORT, () => {
  console.log(`gateway listening on http://localhost:${PORT}`);
});
