import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",

  migrations: {
    path: "prisma/migrations",
  },

  datasource: {
    url: env("DATABASE_URL"),
  },
});

//npm packages
// for prisma/config and config its a module no need to install
// │
// ├── prisma
// │   └── config
// │       ├── defineConfig
// │       └── env
// │
// ├── @prisma/client
// │   └── PrismaClient
// │
// └── @prisma/adapter-pg
//     └── PrismaPg

