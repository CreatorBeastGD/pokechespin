// Runs next with the public values of pokebattler.env. A value that the shell sets already wins:
//   NEXT_PUBLIC_POKEBATTLER_API=https://fight-beta.pokebattler.com/ npm run dev:pokebattler
process.loadEnvFile(new URL("pokebattler.env", import.meta.url));
await import("../node_modules/next/dist/bin/next");
