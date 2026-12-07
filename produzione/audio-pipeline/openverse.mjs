import { readFile, writeFile } from 'node:fs/promises';

const [configPath, output] = process.argv.slice(2);
const config = JSON.parse(await readFile(configPath, 'utf8'));
// Direct REST adapter avoids unresolved imports in the published JS package.
let token;
if (process.env.OPENVERSE_CLIENT_ID && process.env.OPENVERSE_CLIENT_SECRET) {
  const response = await fetch('https://api.openverse.org/v1/auth_tokens/token/', {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: process.env.OPENVERSE_CLIENT_ID,
      client_secret: process.env.OPENVERSE_CLIENT_SECRET,
    }),
  });
  if (!response.ok) throw new Error('Autenticazione Openverse fallita: ' + response.status);
  token = (await response.json()).access_token;
}
const client = {
  async GET(path, { params }) {
    const url = new URL(path, 'https://api.openverse.org');
    url.search = new URLSearchParams(params.query).toString();
    const response = await fetch(url, {
      headers: token ? { Authorization: 'Bearer ' + token } : {},
      signal: AbortSignal.timeout(60000),
    });
    const body = await response.text();
    let data;
    try { data = JSON.parse(body); } catch { data = {}; }
    return { response, data, error: !response.ok };
  },
};
const searches = [];
for (const query of config.queries ?? []) {
  let result;
  for (let attempt = 0; attempt < 4; attempt++) {
    result = await client.GET('/v1/audio/', {
      params: { query: { q: query, license: config.licenses ?? 'cc0,by', page_size: 10 } },
    });
    if (result.response.status !== 429 && result.response.status < 500) break;
    if (attempt === 3) break;
    const header = result.response.headers.get('retry-after');
    const seconds = Number(header);
    const delay = header && Number.isFinite(seconds) ? seconds * 1000
      : header && Number.isFinite(Date.parse(header)) ? Math.max(0, Date.parse(header) - Date.now())
      : 1000 * 2 ** attempt;
    await new Promise(resolve => setTimeout(resolve, Math.min(delay, 60000)));
  }
  if (result.error || !result.response.ok) throw new Error(`Openverse HTTP ${result.response.status} per ${query}`);
  searches.push({ query, results: result.data.results });
}
await writeFile(output, JSON.stringify({ searches, retrieved_at: new Date().toISOString() }, null, 2));
