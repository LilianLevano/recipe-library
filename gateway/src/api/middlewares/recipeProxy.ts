import { ServerResponse } from "node:http";
import { createProxyMiddleware, fixRequestBody } from "http-proxy-middleware";

const recipeServiceUrl =
  process.env.RECIPE_SERVICE_URL || "http://localhost:3001";

export const recipeProxy = createProxyMiddleware({
  target: `${recipeServiceUrl}/recipes`,
  changeOrigin: true,
  on: {
    proxyReq: fixRequestBody,
    error: (err, _req, res) => {
      console.error(err);

      if (!(res instanceof ServerResponse)) {
        return;
      }

      if (res.headersSent) {
        res.end();
        return;
      }

      res.writeHead(502, { "content-type": "application/json" });
      res.end(
        JSON.stringify({
          error: { status: 502, message: "Recipe service unavailable" },
        }),
      );
    },
  },
});
