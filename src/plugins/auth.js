const fp = require("fastify-plugin");

async function authPlugin(fastify) {

    fastify.decorate("verifyAuth", async function (request, reply) {

        try {

            await request.jwtVerify();

        } catch (err) {

            reply.code(401).send({
                message: "Unauthorized",
            });

        }

    });

}

module.exports = fp(authPlugin);