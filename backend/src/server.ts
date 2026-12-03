import { createApp } from "./app";
import { env } from "./config/env";
import { prisma } from "./config/database";

async function bootstrap(): Promise<void> {
  await prisma.$connect();

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`API escuchando en el puerto ${String(env.PORT)}`);
  });

  const shutdown = async (): Promise<void> => {
    server.close(() => {
      void prisma.$disconnect().finally(() => process.exit(0));
    });
  };

  process.on("SIGINT", () => {
    void shutdown();
  });
  process.on("SIGTERM", () => {
    void shutdown();
  });
}

bootstrap().catch((err: unknown) => {
  console.error("Error al iniciar el servidor:", err);
  process.exit(1);
});
