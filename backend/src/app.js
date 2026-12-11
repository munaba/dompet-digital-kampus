const express = require("express");
const cors = require("cors");
const swaggerUi = require("swagger-ui-express");
const { corsOrigin } = require("./config");
const { errorHandler } = require("./errors");
const { requireAuth, requireRole } = require("./middleware/auth");
const openapi = require("../docs/openapi.json");

const app = express();
app.use(
  cors({
    origin: corsOrigin,
    allowedHeaders: ["Content-Type", "Authorization", "Idempotency-Key"],
  }),
);
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(openapi));

app.use("/api/auth", require("./routes/auth"));
app.use(
  "/api/admin",
  requireAuth,
  requireRole("ADMIN"),
  require("./routes/admin"),
);
app.use(
  "/api/wallet",
  requireAuth,
  requireRole("USER"),
  require("./routes/wallet"),
);

app.use((req, res) =>
  res.status(404).json({ error: "Endpoint tidak ditemukan" }),
);
app.use(errorHandler);

module.exports = app;
