const rateLimiter = require("../middleware/rateLimiter");

async function protectedRoutes(fastify) {
  fastify.get(
    "/protected",
    {
      preHandler: [
        fastify.verifyAuth,
        rateLimiter
      ],
    },
    async (request, reply) => {
      return {
        message: "Access granted",
        user: request.user,
      };
    }
  );
}

module.exports = protectedRoutes;