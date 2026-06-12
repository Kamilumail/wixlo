import { db, settings } from "@workspace/db";
import { eq } from "drizzle-orm";

const cache = new Map<string, string>();

export async function getConfig(key: string): Promise<string | null> {
  if (cache.has(key)) return cache.get(key)!;
  try {
    const [row] = await db.select().from(settings).where(eq(settings.key, key));
    if (row?.value) {
      cache.set(key, row.value);
      return row.value;
    }
  } catch {}
  return process.env[key] ?? null;
}

export async function setConfig(key: string, value: string): Promise<void> {
  await db
    .insert(settings)
    .values({ key, value })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: new Date() } });
  cache.set(key, value);
}

export async function deleteConfig(key: string): Promise<void> {
  await db.delete(settings).where(eq(settings.key, key));
  cache.delete(key);
}

export async function getAllConfig(): Promise<Array<{ key: string; isSet: boolean }>> {
  const rows = await db.select({ key: settings.key, value: settings.value }).from(settings);
  return rows.map((r) => ({ key: r.key, isSet: !!r.value }));
}
