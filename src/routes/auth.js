async function authRoutes(fastify) {

    fastify.post("/login", async (request) => {

        const { username } = request.body;

        if (!username) {
            return fastify.code(400).send({
                message: "Username is required",
            });
        }

        const token = fastify.jwt.sign({
            username,
        });

        return {
            token,
        };
    });

}

module.exports = authRoutes;