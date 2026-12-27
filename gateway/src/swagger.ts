import swaggerJsdoc from "swagger-jsdoc";

// General info about the API. The routes come from the @openapi comments.
export const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: "3.0.3",
    info: {
      title: "Recipe Library API",
      version: "1.0.0",
      description:
        "All routes of the gateway, the recipe-service and the pdf-service. " +
        "Every error looks like { error: { status, message } }. " +
        "Every /api route answers 429 after 100 requests in 15 minutes.",
    },
    servers: [{ url: "http://localhost:3000", description: "Gateway" }],
    components: {
      securitySchemes: {
        // Adds the "Authorize" button: the token goes in the Authorization header
        bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
        // Only for the pdf-service: the key goes in the X-API-Key header
        apiKeyAuth: { type: "apiKey", in: "header", name: "X-API-Key" },
      },
    },
  },
  // Files that contain the comments (relative to the gateway folder)
  apis: [
    "./src/app.ts",
    "./src/api/routes/*.ts",
    "../recipe-service/src/api/routes/*.ts",
    "../pdf-service/src/app.ts",
    "../pdf-service/src/api/routes/*.ts",
  ],
});
