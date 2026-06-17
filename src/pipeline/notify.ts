/** PASO 6: avisar por WhatsApp (CallMeBot) con el resumen del día. */
import type { Env } from "../index";
import type { Qualified } from "./qualify";

export async function notifyWhatsApp(
  env: Env,
  saved: number,
  reviewed: number,
  top: Qualified[],
): Promise<void> {
  const lista = top.slice(0, 10).map((p) => `- @${p.username} (${p.tipo})`).join("\n");
  const cuerpo =
    saved === 0
      ? `Prospectador IG\nHoy no encontré prospectos nuevos que califiquen (revisé ${reviewed} perfiles).`
      : `Prospectador IG\n${saved} prospectos nuevos listos en tu Sheet (de ${reviewed} revisados).\n\n${lista}\n\nLos mensajes ya están redactados. Revísalos en el Sheet y envía tú los DM.`;

  // CallMeBot: GET con el texto codificado. Mantener corto (sin URLs largas).
  const url =
    `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(env.CALLMEBOT_PHONE)}` +
    `&apikey=${encodeURIComponent(env.CALLMEBOT_APIKEY)}` +
    `&text=${encodeURIComponent(cuerpo)}`;

  const resp = await fetch(url);
  if (!resp.ok) {
    throw new Error(`CallMeBot → HTTP ${resp.status}: ${await resp.text()}`);
  }
}
