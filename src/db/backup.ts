import { db } from "./db";

const TABLES = [
  "lessonProgress",
  "quizAttempts",
  "labProgress",
  "xpEvents",
  "badgesUnlocked",
  "studySessions",
  "reviewCards",
  "notes",
  "meta",
] as const;

export interface BackupFile {
  app: "personal-network-academy";
  schemaVersion: number;
  exportedAt: string;
  tables: Record<string, unknown[]>;
}

export async function exportBackup(): Promise<void> {
  const tables: Record<string, unknown[]> = {};
  for (const name of TABLES) {
    tables[name] = await db.table(name).toArray();
  }
  const payload: BackupFile = {
    app: "personal-network-academy",
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    tables,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `pna-sauvegarde-${stamp}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

export async function importBackup(file: File): Promise<void> {
  const parsed = JSON.parse(await file.text()) as Partial<BackupFile>;
  if (parsed.app !== "personal-network-academy" || typeof parsed.tables !== "object" || !parsed.tables) {
    throw new Error("Ce fichier n'est pas une sauvegarde Personal Network Academy valide.");
  }
  const tables = parsed.tables;
  await db.transaction("rw", TABLES.map((name) => db.table(name)), async () => {
    for (const name of TABLES) {
      const rows = tables[name];
      await db.table(name).clear();
      if (Array.isArray(rows) && rows.length > 0) {
        await db.table(name).bulkPut(rows);
      }
    }
  });
}
