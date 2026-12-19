import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  timeout: 180000,
  use: { channel: "msedge", baseURL: "http://localhost:4173" },
  webServer: {
    command: "npm start",
    url: "http://localhost:4173",
    timeout: 60000,
  },
});
