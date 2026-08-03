async function gatewayRoutes(fastify, options) {

    fastify.get("/api/hello", async (request, reply) => {


        // Check current circuit state
        const circuitState = await fastify.redis.get(
            "circuit:state"
        );


        if (circuitState === "OPEN") {


            const openedAt = Number(
                await fastify.redis.get("circuit:openedAt")
            );


            const elapsed = Date.now() - openedAt;


            // Wait 30 seconds before HALF_OPEN
            if (elapsed < 30000) {


                console.log(
                    "🔴 Circuit OPEN - Request blocked"
                );


                return reply.code(503).send({
                    message: "Circuit breaker OPEN"
                });

            }


            // Timeout completed → HALF_OPEN
            await fastify.redis.set(
                "circuit:state",
                "HALF_OPEN"
            );


            request.circuitState = "HALF_OPEN";


            console.log(
                "🟡 Circuit moved to HALF_OPEN"
            );

        }



        try {


            const response = await fetch(
                "http://localhost:4000/hello"
            );


            const data = await response.json();



            // Backend recovered
            await fastify.redis.set(
                "circuit:failures",
                0
            );


            await fastify.redis.set(
                "circuit:state",
                "CLOSED"
            );


            console.log(
                "🟢 Circuit CLOSED"
            );


            return data;



        } catch (err) {



            let failures =
                Number(
                    await fastify.redis.get(
                        "circuit:failures"
                    )
                ) || 0;



            failures++;



            await fastify.redis.set(
                "circuit:failures",
                failures
            );



            if (request.circuitState === "HALF_OPEN") {



                await fastify.redis.set(
                    "circuit:state",
                    "OPEN"
                );


                await fastify.redis.set(
                    "circuit:openedAt",
                    Date.now()
                );


                console.log(
                    "🔴 HALF_OPEN failed → OPEN"
                );



            } 
            else if (failures >= 5) {



                await fastify.redis.set(
                    "circuit:state",
                    "OPEN"
                );


                await fastify.redis.set(
                    "circuit:openedAt",
                    Date.now()
                );


                console.log(
                    "🔴 Circuit OPEN"
                );

            }



            return reply.code(502).send({
                message: "Backend unavailable"
            });

        }

    });

}


module.exports = gatewayRoutes;