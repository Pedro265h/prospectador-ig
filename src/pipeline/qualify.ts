/** PASO 3: Claude descarta a quien no es tu cliente ideal. */
import { CONFIG } from "../config";
import { callClaude, parseJsonArray } from "./llm";
import type { Profile } from "./scrape";
import type { Env } from "../index";

export type Qualified = Profile & { tipo: string; motivo: string };

export async function qualify(env: Env, profiles: Profile[]): Promise<Qualified[]> {
  if (profiles.length === 0) return [];

  const system = `Eres un filtro de prospección B2B para una consultoría de publicidad de pago (Meta Ads).

${CONFIG.icp}

Regla dura: una cuenta solo es válida si tiene >= ${CONFIG.followerMin} seguidores Y encaja con uno de los tipos del ICP.
Devuelve SOLO un array JSON, un objeto por cada cuenta de entrada, con esta forma exacta:
[{"username":"...","valid":true,"tipo":"infoproductor|negocio fisico|clinica|coach|terapeuta","motivo":"<=12 palabras"}]
Nada de texto fuera del array.`;

  const user = JSON.stringify(
    profiles.map((p) => ({
      username: p.username,
      fullName: p.fullName,
      bio: p.biography,
      followers: p.followersCount,
    })),
  );

  const raw = await callClaude(env, env.QUALIFY_MODEL, system, user, 2000);
  const verdicts = parseJsonArray(raw);
  const byUser = new Map(profiles.map((p) => [p.username, p]));

  const out: Qualified[] = [];
  for (const v of verdicts) {
    const p = byUser.get(v.username);
    if (v.valid && p && p.followersCount >= CONFIG.followerMin) {
      out.push({ ...p, tipo: v.tipo ?? "", motivo: v.motivo ?? "" });
    }
  }
  return out;
}
