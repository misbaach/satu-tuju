import { defineConfig, devices } from "@playwright/test";

// Runs against a production build and the local Supabase stack (`pnpm db:start`).
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  // The whole Supabase stack shares the machine with the browsers; parallel logins and
  // registrations starve local password hashing and trip Supabase's request timeout.
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  // Local Supabase auth (password hashing in Docker) can take several seconds.
  expect: { timeout: 20_000 },
  // Server actions on the local stack can take a few seconds; a full flow fits in 60s.
  timeout: 60_000,
  use: {
    baseURL: "http://localhost:3000",
    locale: "id-ID",
    trace: "retain-on-failure",
  },
  projects: [{ name: "mobile", use: { ...devices["Pixel 7"] } }],
  webServer: {
    command: "pnpm build && pnpm start",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
