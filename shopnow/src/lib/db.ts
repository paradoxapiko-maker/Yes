import { createClient } from "@libsql/client";

function cleanEnv(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const cleaned = value.trim().replace(/^["']|["']$/g, "").trim();
  return cleaned || undefined;
}

export const db = createClient({
  url: cleanEnv(process.env.TURSO_DATABASE_URL)!,
  authToken: cleanEnv(process.env.TURSO_AUTH_TOKEN),
});
