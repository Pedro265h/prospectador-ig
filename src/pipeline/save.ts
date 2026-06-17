/** PASO 5: guardar cada prospecto como fila en tu Google Sheet (vía webhook Apps Script). */
import type { Env } from "../index";

export type ProspectRow = {
  fecha: string;
  username: string;
  url: string;
  tipo: string;
  followers: number;
  motivo: string;
  mensaje: string;
  estado: string;
};

export async function saveToSheet(env: Env, rows: ProspectRow[]): Promise<void> {
  if (rows.length === 0) return;
  const resp = await fetch(env.SHEET_WEBHOOK_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ rows }),
  });
  if (!resp.ok) {
    throw new Error(`Sheet webhook → HTTP ${resp.status}: ${await resp.text()}`);
  }
}
