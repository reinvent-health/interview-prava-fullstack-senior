import { beforeEach } from "vitest";
import { resetStore } from "../src/store.js";
import { seed } from "../src/seed.js";

beforeEach(() => {
  resetStore();
  seed();
});
