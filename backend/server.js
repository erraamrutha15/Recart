import app from "./app.js";

import { env } from "./config/env.js";

import { connectDB } from "./config/db.js";

const startServer = async () => {
  try {
    // Connect MongoDB

    await connectDB();

    console.log(
      "MongoDB connected successfully"
    );

    // Start local Express server

    const server = app.listen(
      env.PORT,

      () => {
        console.log(
          `ReCart API running on http://localhost:${env.PORT}`
        );

        console.log(
          `Environment: ${env.NODE_ENV}`
        );
      }
    );

    server.on("error", (error) => {
      console.error(
        "Server startup failed:",
        error.message
      );

      process.exit(1);
    });
  } catch (error) {
    console.error(
      "Backend startup failed:",
      error.message
    );

    process.exit(1);
  }
};

startServer();