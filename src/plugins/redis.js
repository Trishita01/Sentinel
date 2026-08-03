const fp = require("fastify-plugin");
const Redis = require("ioredis");

async function redisPlugin(fastify) {
  const redis = new Redis({
    host: process.env.REDIS_HOST,
    port: process.env.REDIS_PORT,
  });

  redis.on("connect", () => {
    console.log("✅ Redis connected");
  });

  redis.on("error", (err) => {
    console.error("❌ Redis Error:", err.message);
  });

  fastify.decorate("redis", redis);
}

module.exports = fp(redisPlugin);