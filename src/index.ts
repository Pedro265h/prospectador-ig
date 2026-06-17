/**
 * PROSPECTADOR IG — agente de prospección en frío para Instagram.
 *
 * Cada día: busca por hashtags → scrapea perfiles → Claude filtra el ICP →
 * Claude redacta el primer DM → guarda en Google Sheet → avisa por WhatsApp.
 * Recuerda a quién ya prospectó para no repetir.
 *
 * El cerebro editable (hashtags, ICP, tono, topes) está en src/config.ts.
 */
import { Agent, getAgentByName } from "agents";
import { CONFIG } from "./config";
import { findCandidateUsernames, scrapeProfiles } from "./pipeline/scrape";
import { qualify } from "./pipeline/qualify";
import { draftDM } from "./pipeline/draft";
import { saveToSheet, type ProspectRow } from "./pipeline/save";
import { notifyWhatsApp } from "./pipeline/notify";

export type Env = {
  ProspectadorIG: DurableObjectNamespace<ProspectadorIG>;

  // Config pública (wrangler.jsonc → vars)
  QUALIFY_MODEL: string;
  DRAFT_MODEL: string;

  // Secrets (wrangler secret put)
  APIFY_TOKEN: string;
  ANTHROPIC_API_KEY: string;
  SHEET_WEBHOOK_URL: string;
  CALLMEBOT_PHONE: string;
  CALLMEBOT_APIKEY: string;
  RUN_TOKEN: string; // candado: solo quien tenga ?key=... puede disparar /run
};

type AgentState = {
  lastRunAt: string | null;
  totalRunsCompleted: number;
  prospected: string[]; // usernames ya entregados (para no repetir)
  recentRuns: Array<{
    runAt: string;
    durationMs: number;
    ok: boolean;
    reviewed: number;
    saved: number;
    error?: string;
  }>;
};

const INITIAL_STATE: AgentState = {
  lastRunAt: null,
  totalRunsCompleted: 0,
  prospected: [],
  recentRuns: [],
};

export class ProspectadorIG extends Agent<Env, AgentState> {
  initialState = INITIAL_STATE;

  async onRequest(req: Request): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === "/run" && req.method === "POST") {
      if (url.searchParams.get("key") !== this.env.RUN_TOKEN) {
        return new Response("no autorizado", { status: 401 });
      }
      return Response.json(await this.runPipeline());
    }
    if (url.pathname === "/state") {
      return Response.json(this.state);
    }
    return new Response("ok — prospectador-ig vivo 🤖", { status: 200 });
  }

  async runPipeline() {
    const t0 = Date.now();
    const runAt = new Date().toISOString();
    let reviewed = 0;
    let saved = 0;
    let ok = false;
    let error: string | undefined;
    const newlyProspected: string[] = [];

    try {
      // 1) Candidatos del día (rotando hashtags)
      const dayIndex = Math.floor(Date.now() / 86_400_000);
      const candidates = await findCandidateUsernames(this.env.APIFY_TOKEN, dayIndex);

      // Quitar a quien ya prospectamos antes, y respetar el tope de costo
      const seen = new Set(this.state.prospected);
      const fresh = candidates.filter((u) => !seen.has(u)).slice(0, CONFIG.maxProfilesPerRun);

      // 2) Perfiles (bio + seguidores)
      const profiles = await scrapeProfiles(this.env.APIFY_TOKEN, fresh);
      reviewed = profiles.length;

      // 3) Filtro ICP con Claude
      const qualified = await qualify(this.env, profiles);
      const top = qualified.slice(0, CONFIG.dailyTarget);

      // 4) Redactar DM + armar filas
      const rows: ProspectRow[] = [];
      for (const p of top) {
        const mensaje = await draftDM(this.env, p);
        rows.push({
          fecha: runAt,
          username: p.username,
          url: p.url,
          tipo: p.tipo,
          followers: p.followersCount,
          motivo: p.motivo,
          mensaje,
          estado: "NUEVO",
        });
        newlyProspected.push(p.username);
      }

      // 5) Guardar en el Sheet
      await saveToSheet(this.env, rows);
      saved = rows.length;

      // 6) Avisar por WhatsApp
      await notifyWhatsApp(this.env, saved, reviewed, top);

      ok = true;
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    }

    const durationMs = Date.now() - t0;
    this.setState({
      ...this.state,
      lastRunAt: runAt,
      totalRunsCompleted: this.state.totalRunsCompleted + (ok ? 1 : 0),
      // Recordar a quién ya prospectamos (cap 5000 para no inflar el estado)
      prospected: [...newlyProspected, ...this.state.prospected].slice(0, 5000),
      recentRuns: [{ runAt, durationMs, ok, reviewed, saved, error }, ...this.state.recentRuns].slice(0, 30),
    });

    return { ok, durationMs, reviewed, saved, ...(error && { error }) };
  }
}

export default {
  async fetch(req: Request, e: Env): Promise<Response> {
    const agent = await getAgentByName(e.ProspectadorIG, "default");
    return agent.fetch(req);
  },

  async scheduled(_evt: ScheduledEvent, e: Env, ctx: ExecutionContext): Promise<void> {
    const agent = await getAgentByName(e.ProspectadorIG, "default");
    const req = new Request(`https://agent.internal/run?key=${e.RUN_TOKEN}`, { method: "POST" });
    ctx.waitUntil(agent.fetch(req).then((r) => r.text()));
  },
};
