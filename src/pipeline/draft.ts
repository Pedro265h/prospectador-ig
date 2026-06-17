/** PASO 4: Claude redacta el primer DM en frío, personalizado y con tu tono. */
import { CONFIG } from "../config";
import { callClaude } from "./llm";
import type { Qualified } from "./qualify";
import type { Env } from "../index";

export async function draftDM(env: Env, p: Qualified): Promise<string> {
  const system = `Escribes el PRIMER mensaje directo (DM) en frío para iniciar conversación con un posible cliente de una consultoría de publicidad de pago.

Tono: ${CONFIG.toneGuide}

Reglas estrictas:
- 2 a 4 frases, máximo ~280 caracteres.
- Sin emojis. Sin links. Sin "hola, soy X de la agencia". Sin promesas vacías ("triplica tus ventas").
- Personalízalo con algo CONCRETO de su perfil (su tipo de negocio o algo de su bio).
- No vendas ni pitchees: el objetivo es abrir conversación.
- Termina con una pregunta abierta de bajo compromiso.
- Devuelve SOLO el texto del mensaje, sin comillas ni explicación.`;

  const user = `Perfil del prospecto:
- @${p.username} (${p.fullName})
- Tipo de negocio: ${p.tipo}
- Bio: ${p.biography || "(sin bio)"}
- Seguidores: ${p.followersCount}`;

  const msg = await callClaude(env, env.DRAFT_MODEL, system, user, 400);
  return msg.trim().replace(/^["']|["']$/g, "");
}
