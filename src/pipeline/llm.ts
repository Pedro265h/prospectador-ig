/** Llamada directa a la API de Claude (Anthropic) por HTTP. */
import type { Env } from "../index";

export async function callClaude(
  env: Env,
  model: string,
  system: string,
  user: string,
  maxTokens: number,
): Promise<string> {
  const resp = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      system,
      messages: [{ role: "user", content: user }],
    }),
  });
  if (!resp.ok) {
    throw new Error(`Anthropic HTTP ${resp.status}: ${await resp.text()}`);
  }
  const data = (await resp.json()) as any;
  return data?.content?.[0]?.text ?? "";
}

/** Extrae un array JSON de una respuesta del modelo (tolera ```json y texto extra). */
export function parseJsonArray(raw: string): any[] {
  const start = raw.indexOf("[");
  const end = raw.lastIndexOf("]");
  if (start === -1 || end === -1) return [];
  try {
    return JSON.parse(raw.slice(start, end + 1));
  } catch {
    return [];
  }
}
