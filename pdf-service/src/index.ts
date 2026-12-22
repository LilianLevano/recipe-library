import { createApp } from "./app";
import { getAdminApiKey } from "./config";
import { connectPublisher } from "./data/pdfEventPublisher";

const PORT = Number(process.env.PORT) || 3002;

// Fail fast: stop right away if ADMIN_API_KEY is missing, instead of failing when requested
getAdminApiKey();

connectPublisher().catch((error) => {
  console.error(error);
});

const app = createApp();

app.listen(PORT, () => {
  console.log(`pdf-service listening on http://localhost:${PORT}`);
});
