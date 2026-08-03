async function healthRoutes(fastify) {
    fastify.get("/health", async () => {
        return {
            status: "ok",
            uptime: process.uptime(),
            redis: await fastify.redis.ping(),
        };
    });
}

module.exports = healthRoutes;