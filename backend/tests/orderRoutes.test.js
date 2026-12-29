import assert from "node:assert/strict";
import { once } from "node:events";
import { after, before, test } from "node:test";
import express from "express";
import { createServer } from "node:http";

process.env.JWT_SECRET ??= "order-route-test-secret";
const { default: orderRoutes } = await import("../routes/orderRoutes.js");

const app = express();
app.use(express.json());
app.use("/api/orders", orderRoutes);

const server = createServer(app);
let baseUrl;

before(async () => {
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    server.close();
    await once(server, "close");
});

test("registered order endpoints reject requests without authentication", async () => {
    const endpoints = [
        ["POST", "/api/orders/place"],
        ["GET", "/api/orders/my-orders"],
        ["GET", "/api/orders/507f1f77bcf86cd799439011"],
        ["GET", "/api/orders/"],
        ["PUT", "/api/orders/507f1f77bcf86cd799439011/status"]
    ];

    for (const [method, path] of endpoints) {
        const response = await fetch(`${baseUrl}${path}`, { method });
        assert.equal(response.status, 401, `${method} ${path}`);
        assert.equal(
            (await response.json()).message,
            "not authorized. no token provided."
        );
    }
});

test("order endpoints reject invalid bearer tokens", async () => {
    const response = await fetch(`${baseUrl}/api/orders/my-orders`, {
        headers: { authorization: "Bearer invalid-token" }
    });

    assert.equal(response.status, 401);
    assert.equal((await response.json()).message, "invalid or expired token");
});
