require("dotenv").config();

const Fastify = require("fastify");
const jwt = require("@fastify/jwt");

const redisPlugin = require("./plugins/redis");
const authPlugin = require("./plugins/auth");

const healthRoutes = require("./routes/health");
const authRoutes = require("./routes/auth");
const protectedRoutes = require("./routes/protected");
const gatewayRoutes = require("./routes/gateway");

const app = Fastify({
  logger: true,
});

// Register plugins
app.register(redisPlugin);

app.register(jwt, {
  secret: process.env.JWT_SECRET,
});

app.register(authPlugin);

// Register routes
app.register(healthRoutes);
app.register(authRoutes);
app.register(protectedRoutes);
app.register(gatewayRoutes);

async function start() {
  try {
    await app.listen({
      port: process.env.PORT || 3000,
    });

    console.log("🚀 Sentinel Gateway Running");
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

start();