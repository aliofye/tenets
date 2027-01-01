# Hono

The server's HTTP API is built with Hono. Put the routes together in one module that starts nothing, so a test can call them with `app.request()`, without a port.
