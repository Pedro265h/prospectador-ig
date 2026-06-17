/** PASO 1 y 2: buscar candidatos por hashtag y scrapear sus perfiles (vía Apify). */
import { CONFIG } from "../config";

const APIFY = "https://api.apify.com/v2/acts";

/** Corre un actor de Apify de forma síncrona y devuelve sus resultados. */
async function runActor(actor: string, input: unknown, token: string): Promise<any[]> {
  const url = `${APIFY}/${actor}/run-sync-get-dataset-items?token=${token}`;
  const resp = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!resp.ok) {
    throw new Error(`Apify ${actor} → HTTP ${resp.status}: ${await resp.text()}`);
  }
  return (await resp.json()) as any[];
}

/** Rota los hashtags por día para cubrirlos todos sin gastar de más. */
export function pickHashtags(dayIndex: number): string[] {
  const { hashtags, hashtagsPerRun } = CONFIG;
  const start = (dayIndex * hashtagsPerRun) % hashtags.length;
  const picked: string[] = [];
  for (let i = 0; i < hashtagsPerRun; i++) {
    picked.push(hashtags[(start + i) % hashtags.length]);
  }
  return [...new Set(picked)];
}

/** PASO 1: usernames de quienes publican en los hashtags del día. */
export async function findCandidateUsernames(token: string, dayIndex: number): Promise<string[]> {
  const tags = pickHashtags(dayIndex).map((t) => t.replace(/^#/, ""));
  const posts = await runActor(
    "apify~instagram-hashtag-scraper",
    { hashtags: tags, resultsType: "posts", resultsLimit: CONFIG.postsPerHashtag },
    token,
  );
  const users = posts.map((p) => p.ownerUsername).filter(Boolean) as string[];
  return [...new Set(users)];
}

export type Profile = {
  username: string;
  fullName: string;
  biography: string;
  followersCount: number;
  url: string;
};

/** PASO 2: bio + seguidores de cada candidato. */
export async function scrapeProfiles(token: string, usernames: string[]): Promise<Profile[]> {
  if (usernames.length === 0) return [];
  const items = await runActor("apify~instagram-profile-scraper", { usernames }, token);
  return items.map((p) => ({
    username: p.username,
    fullName: p.fullName ?? "",
    biography: p.biography ?? "",
    followersCount: p.followersCount ?? 0,
    url: p.url ?? `https://instagram.com/${p.username}`,
  }));
}
