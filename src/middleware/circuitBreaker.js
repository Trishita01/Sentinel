const RESET_TIMEOUT = 30000; // 30 seconds

async function circuitBreaker(request, reply) {
    const redis = request.server.redis;

    let state = await redis.get("circuit:state");

    if (!state) {
        state = "CLOSED";
        await redis.set("circuit:state", state);
    }

    // Circuit OPEN
    if (state === "OPEN") {

        const openedAt = Number(await redis.get("circuit:openedAt"));

        if (Date.now() - openedAt >= RESET_TIMEOUT) {

            // Allow one trial request
            await redis.set("circuit:state", "HALF_OPEN");

            console.log("🟡 Circuit moved to HALF_OPEN");

        } else {

            return reply.code(503).send({
                message: "Circuit Open"
            });

        }

    }

    request.circuitState = state;
}

module.exports = circuitBreaker;