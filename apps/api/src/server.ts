import { createApp } from "./app.js";
import { createDatabase } from "./db/client.js";
import { loadEnv } from "./env.js";

const env = loadEnv();
const database = createDatabase(env.DATABASE_URL);
const server = createApp({ pingDatabase: database.ping }).listen(env.PORT, (error) => {
  if (error) throw error;
  console.log(`API listening on port ${env.PORT}`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    server.close(() => void database.close());
  });
}
