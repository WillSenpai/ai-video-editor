// uso: node mcp.mjs calls.json   (calls.json = [{"name":"tool","arguments":{...}}] oppure "list")
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const arg = process.argv[2]; const out = process.env.OUT || process.cwd();
const calls = arg === 'list' ? 'list' : JSON.parse(fs.readFileSync(arg, 'utf8'));
const p = spawn('npx', ['-y', 'dinoctor-mcp'], { env: { ...process.env, DINOCTOR_PORT: process.env.DINOCTOR_PORT || '47323' }, shell: true, stdio: ['pipe', 'pipe', 'inherit'] });
let buf = '', id = 0; const wait = {};
p.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); if (!l.trim()) continue; try { const m = JSON.parse(l); if (m.id && wait[m.id]) { wait[m.id](m); delete wait[m.id]; } } catch {} } });
const rq = (method, params) => new Promise(r => { const k = ++id; wait[k] = r; p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: k, method, params }) + '\n'); });
await rq('initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'cli', version: '1' } });
p.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
if (calls === 'list' && process.env.SCHEMA) { const r = await rq('tools/list', {}); for (const t of r.result.tools.filter(t => process.env.SCHEMA.split(',').includes(t.name))) console.log(t.name, t.description, JSON.stringify(t.inputSchema)); } else if (calls === 'list') { const r = await rq('tools/list', {}); for (const t of r.result.tools) console.log('-', t.name, ':', (t.description || '').slice(0, 160).replace(/\n/g, ' ')); }
else { let n = 0; for (const c of calls) {
  const r = await rq('tools/call', c); console.log('### ' + c.name);
  if (r.error) { console.log('ERRORE', JSON.stringify(r.error)); continue; }
  if (process.env.DEBUG) console.log(JSON.stringify(r).slice(0,800));
  for (const x of r.result.content || []) {
    if (x.type === 'text' && x.text) console.log(x.text.slice(0, +(process.env.MAX || 4000)));
    else if (x.type === 'image') { const f = path.join(out, `img-${Date.now()}-${n++}.${x.mimeType.split('/')[1]}`); fs.writeFileSync(f, Buffer.from(x.data, 'base64')); console.log('IMMAGINE', f); }
  } } }
p.kill(); process.exit(0);
