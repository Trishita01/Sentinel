# Sentinel — API Gateway & Security Layer

A lightweight API Gateway built with **Fastify** and **Redis** that implements important backend reliability and security patterns used in microservice architectures.

Sentinel provides centralized request handling with:

* Stateless JWT authentication
* Redis-based sliding window rate limiting
* Redis-backed circuit breaker pattern
* Backend failure detection and recovery

The project focuses on understanding and implementing production-style gateway concepts in a simple, explainable system.

---

# What it does

Every request to the backend service passes through the gateway layer.

The gateway handles:

### 1. JWT Authentication

The gateway verifies incoming JWT tokens before allowing requests to reach backend services.

Benefits:

* Stateless authentication
* No server-side session storage
* Secure API access control

---

### 2. Sliding Window Rate Limiting

Sentinel uses Redis to track request activity and control excessive traffic.

The rate limiter prevents:

* API abuse
* Excessive requests from a single user
* Backend overload

Redis stores request tracking information so the gateway remains scalable.

---

### 3. Circuit Breaker

Sentinel monitors backend availability using a Redis-backed circuit breaker.

The circuit breaker follows three states:

```
              Success
                 |
                 v
             HALF_OPEN
            /        \
           /          \
      Failure       Success
         |             |
         v             v
       OPEN -------- CLOSED
```

### CLOSED

Requests flow normally to the backend.

### OPEN

After repeated backend failures, the gateway stops forwarding requests and immediately returns an error instead of continuously hitting an unhealthy service.

### HALF_OPEN

After a timeout period, the gateway allows a trial request.

* Success → Circuit moves to CLOSED
* Failure → Circuit returns to OPEN

---

# Architecture

```
                 Client
                    |
                    v
        +-------------------------+
        |   SENTINEL GATEWAY      |
        |                         |
        |  JWT Authentication     |
        |  Rate Limiting          |
        |  Circuit Breaker        |
        +------------+------------+
                     |
                     |
                     v
              Backend Service


              Redis
                |
                |
   +------------+-------------+
   |                          |
Rate Limit Data        Circuit State
                         CLOSED
                         OPEN
                         HALF_OPEN
```

---

# Why Redis?

The gateway stores shared state in Redis instead of local memory.

Redis manages:

* Rate limit counters
* Circuit breaker state
* Failure counts
* Circuit timestamps

This makes the gateway easier to scale horizontally because multiple gateway instances can share the same state.

---

# Tech Stack

| Component        | Technology     |
| ---------------- | -------------- |
| Runtime          | Node.js        |
| Framework        | Fastify        |
| Authentication   | JWT            |
| State Management | Redis          |
| Redis Client     | ioredis        |
| Containerization | Docker         |
| API Testing      | Curl / Postman |

---

# Getting Started

## Prerequisites

Install:

* Node.js 18+
* Docker Desktop

---

## Installation

Clone the repository:

```bash
git clone https://github.com/Trishita01/Sentinel.git

cd Sentinel
```

Install dependencies:

```bash
npm install
```

Start Redis:

```bash
docker compose up -d
```

Create environment variables:

```
PORT=3000
JWT_SECRET=your_secret_key
REDIS_URL=redis://localhost:6379
```

Start the gateway:

```bash
npm run dev
```

The gateway runs on:

```
http://localhost:3000
```

---

# Project Structure

```
Sentinel
│
├── src
│   ├── server.js
│   ├── routes
│   │   └── gateway.js
│   └── plugins
│       └── redis.js
│
├── backend
│   └── Backend service used for testing
│
├── docker-compose.yml
├── package.json
├── package-lock.json
└── .env
```

---

# Testing

The project was tested manually using:

* Curl requests
* Redis CLI
* Docker Redis container

## Circuit Breaker Testing

### Backend unavailable

Repeated backend failures increase the failure counter.

Example:

```
Failure 1
Failure 2
Failure 3
Failure 4
Failure 5
```

After reaching the threshold:

```
Circuit OPEN
```

The gateway stops forwarding requests.

---

### OPEN State

Requests are blocked immediately:

Response:

```json
{
  "message": "Circuit breaker OPEN"
}
```

---

### HALF_OPEN Recovery

After the timeout period:

```
OPEN → HALF_OPEN
```

The gateway sends a trial request.

If backend is still unavailable:

```
HALF_OPEN → OPEN
```

If backend recovers:

```
HALF_OPEN → CLOSED
```

---

# Current Features

✅ Fastify API Gateway
✅ JWT Authentication
✅ Redis Integration
✅ Sliding Window Rate Limiting
✅ Circuit Breaker Pattern
✅ CLOSED / OPEN / HALF_OPEN States
✅ Docker-based Redis Setup

---

# Known Limitations

This project focuses on learning and implementing core gateway patterns.

Current limitations:

* JWT token revocation is not implemented
* Rate limiting is currently basic
* Circuit breaker state is maintained per backend service
* Redis failure fallback strategy is not implemented

---

# Future Improvements

Possible enhancements:

* Add Swagger API documentation
* Add automated unit and integration tests
* Add Docker container for gateway service
* Add distributed tracing
* Add monitoring using Prometheus and Grafana
* Add per-user and per-IP rate limiting
* Add JWT blacklist using Redis
* Deploy gateway and backend services to cloud infrastructure

---

# Why Sentinel?

Modern microservice systems require a layer that controls traffic, secures APIs, and protects services from failures.

Sentinel demonstrates how API gateways help improve:

* Security
* Reliability
* Fault tolerance
* Traffic management

The project was built to understand real backend engineering concepts used in distributed systems.
