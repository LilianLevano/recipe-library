import { createApp } from "./app";
import { getAdminApiKey } from "./config";

const PORT = Number(process.env.PORT) || 3002;

// Fail fast: stop right away if ADMIN_API_KEY is missing, instead of failing when requested
getAdminApiKey();

const app = createApp();

app.listen(PORT, () => {
  console.log(`pdf-service listening on http://localhost:${PORT}`);
});
