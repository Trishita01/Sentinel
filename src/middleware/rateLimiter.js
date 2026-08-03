const WINDOW_SIZE = 60; // seconds
const MAX_REQUESTS = 10;

async function rateLimiter(request, reply) {

    const username = request.user.username;

    const key = `rate_limit:${username}`;

    const now = Date.now();

    const windowStart = now - WINDOW_SIZE * 1000;

    // Remove expired requests
    await request.server.redis.zremrangebyscore(
        key,
        0,
        windowStart
    );

    // Count remaining requests
    const requestCount =
        await request.server.redis.zcard(key);

    if (requestCount >= MAX_REQUESTS) {

        return reply.code(429).send({
            message: "Too Many Requests"
        });

    }

    // Store current request timestamp
    await request.server.redis.zadd(
        key,
        now,
        now.toString()
    );

}

module.exports = rateLimiter;