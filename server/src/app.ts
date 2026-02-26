import express from "express";
import { seed } from "./seed.js";

export function createApp() {
  const app = express();

  app.use(express.json());
  return app;
}

const app = createApp();
seed();

export default app;
