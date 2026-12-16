import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const arquivoEnv = fileURLToPath(new URL("../.env", import.meta.url));
if (existsSync(arquivoEnv)) process.loadEnvFile(arquivoEnv);

// PORT só vale em produção (hospedagens a definem). Em desenvolvimento ela pode ser a do Vite.
const portaDaHospedagem = process.env.NODE_ENV === "production" ? process.env.PORT : undefined;
export const porta = Number(process.env.API_PORT ?? portaDaHospedagem ?? 3400);
export const host = process.env.HOST ?? "127.0.0.1";
