// this is for mock backend for our circuit breaker implementation 


const Fastify = require("fastify");

const app = Fastify({
  logger: true,
});

app.get("/hello", async () => {
  return {
    message: "Hello from Backend!",
  };
});

app.listen({
  port: 4000,
});