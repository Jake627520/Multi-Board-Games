import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { pwaBuildPlugin } from "./src/pwa/vite-plugin";

export default defineConfig({
  plugins: [react(), pwaBuildPlugin()],
  base: "./",
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "jsdom",
    testTimeout: 20000,
  },
});