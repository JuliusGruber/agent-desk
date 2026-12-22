#!/usr/bin/env node
// Local decision desk: one server for the page, and commands for the agent.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.AGENT_DESK_PORT || 4747);
const DIR = process.env.AGENT_DESK_DIR || path.join(os.homedir(), '.agent-desk');
const URL_ = `http://127.0.0.1:${PORT}`;
const SELF = fileURLToPath(import.meta.url);
const PAGE = path.join(path.dirname(SELF), 'index.html');
const ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
const MAX_BODY = 4 * 1024 * 1024;

const USAGE = `Usage: node desk.mjs <command>
  ask <id> <question.json>   show the question, wait for the click, print the answer
  wait <id>                  wait again, or print an answer that is already saved
  done <id> <outcome>        move the question to the settled decisions
  list                       print all questions and answers
  serve                      run the server in the foreground
  stop                       stop the server`;

// ---------- server ----------

const file = (kind, id) => path.join(DIR, kind, id + '.json');
function read(kind, id) {
  try { return JSON.parse(fs.readFileSync(file(kind, id), 'utf8')); }
  catch (e) { if (e.code === 'ENOENT') return null; throw e; }
}
function write(kind, id, data) {
  // Rename, so that a crash cannot leave half a file.
  const tmp = file(kind, id) + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, file(kind, id));
}
const ids = kind => fs.readdirSync(path.join(DIR, kind)).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5));
const state = () => ({
  decisions: ids('decisions').map(id => ({ ...read('decisions', id), id })),
  answers: Object.fromEntries(ids('answers').map(id => [id, read('answers', id)])),
});

class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }

async function body(req) {
  const parts = [];
  let size = 0;
  for await (const part of req) {
    if ((size += part.length) > MAX_BODY) throw new HttpError(413, 'Too large');
    parts.push(part);
  }
  let data;
  try { data = JSON.parse(Buffer.concat(parts).toString('utf8')); } catch { throw new HttpError(400, 'Not valid JSON'); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new HttpError(400, 'Expected a JSON object');
  return data;
}

function serve() {
  for (const kind of ['decisions', 'answers']) fs.mkdirSync(path.join(DIR, kind), { recursive: true });
  const pages = new Set();
  const waiting = new Map(); // id -> responses of agents that wait for an answer
  const hosts = [`127.0.0.1:${PORT}`, `localhost:${PORT}`];
  const push = () => { const msg = `data: ${JSON.stringify(state())}\n\n`; for (const p of pages) p.write(msg); };
  const json = (res, data, status = 200) => {
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    res.end(JSON.stringify(data));
  };

  // Ends the commands that wait for this question. Returns how many there were.
  function release(id, result) {
    const agents = [...(waiting.get(id) || [])];
    waiting.delete(id);
    agents.forEach(a => json(a, result));
    return agents.length;
  }

  async function handle(req, res) {
    // Keeps other web sites open in the same browser away from the desk.
    const origin = req.headers.origin;
    if (!hosts.includes(req.headers.host) || (origin && !hosts.some(h => origin === 'http://' + h))) throw new HttpError(403, 'Forbidden');
    const [, kind = '', id, extra] = new URL(req.url, URL_).pathname.split('/');
    const route = `${req.method} /${kind}`;
    if (extra !== undefined || (id !== undefined && !ID.test(id))) throw new HttpError(404, 'Not found');

    if (id === undefined) {
      if (route === 'GET /') {
        const html = fs.readFileSync(PAGE);
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-frame-options': 'DENY' });
        return res.end(html);
      }
      if (route === 'GET /state') return json(res, state());
      if (route === 'GET /events') {
        res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
        res.write(`data: ${JSON.stringify(state())}\n\n`);
        pages.add(res);
        return res.on('close', () => pages.delete(res));
      }
      if (route === 'POST /stop') { json(res, {}); return setTimeout(() => process.exit(0), 100); }
      throw new HttpError(404, 'Not found');
    }

    if (route === 'POST /decisions') {
      const data = await body(req), old = read('decisions', id);
      if (old && (old.status === 'done' || old.project !== data.project)) throw new HttpError(409, `The id "${id}" is already used. Pick another one.`);
      write('decisions', id, { ...data, status: 'open', createdAt: old?.createdAt || new Date().toISOString() });
      fs.rmSync(file('answers', id), { force: true }); // an answer to the old wording no longer counts
      push();
      return json(res, {});
    }
    const decision = read('decisions', id);
    if (!decision) throw new HttpError(404, `There is no question "${id}".`);
    if (route === 'POST /done') {
      const { outcome } = await body(req);
      write('decisions', id, { ...decision, status: 'done', settledAt: new Date().toISOString(), outcome });
      release(id, { kind: 'settled', outcome });
      push();
      return json(res, {});
    }
    if (route === 'GET /wait') {
      if (decision.status === 'done') return json(res, { kind: 'settled', outcome: decision.outcome });
      const answer = read('answers', id);
      if (answer) return json(res, answer);
      if (!waiting.has(id)) waiting.set(id, new Set());
      waiting.get(id).add(res);
      return res.on('close', () => waiting.get(id)?.delete(res));
    }
    if (route === 'POST /answers') {
      if (decision.status === 'done') throw new HttpError(409, 'This question is already settled.');
      const { kind: k, picks, note } = await body(req);
      const known = (decision.options || []).map(o => o.key);
      if (!['answer', 'explain'].includes(k) || !Array.isArray(picks) || !picks.every(p => known.includes(p)) || typeof note !== 'string') throw new HttpError(400, 'Not a valid answer');
      const answer = { kind: k, picks, note, at: new Date().toISOString() };
      write('answers', id, answer);
      json(res, { delivered: release(id, answer) > 0 });
      return push();
    }
    throw new HttpError(404, 'Not found');
  }

  const server = http.createServer((req, res) => handle(req, res).catch(e => {
    if (!e.status) console.error(e);
    if (res.headersSent) res.end(); else json(res, { error: e.message }, e.status || 500);
  }));
  server.on('error', e => { console.error(e.message); process.exit(1); });
  server.listen(PORT, '127.0.0.1', () => console.log(`Decision desk: ${URL_}`));
}

// ---------- commands ----------

// node:http and not fetch: fetch gives up after five minutes without an answer.
function call(method, route, data) {
  return new Promise((resolve, reject) => {
    const req = http.request(URL_ + route, { method, agent: false }, res => {
      let text = '';
      res.setEncoding('utf8');
      res.on('data', t => text += t);
      res.on('error', reject);
      res.on('end', () => {
        let out;
        try { out = JSON.parse(text); } catch { return reject(new Error(`Port ${PORT} is used by another program.`)); }
        res.statusCode === 200 ? resolve(out) : reject(new Error(out.error));
      });
    });
    req.on('error', reject);
    req.end(data && JSON.stringify(data));
  });
}

async function ensureServer() {
  const up = () => call('GET', '/state').then(() => true, e => { if (e.code === 'ECONNREFUSED') return false; throw e; });
  if (await up()) return;
  // Detached, so that the page stays up when the agent's session ends.
  spawn(process.execPath, [SELF, 'serve'], { detached: true, stdio: 'ignore', windowsHide: true, cwd: os.homedir() }).unref();
  for (let i = 0; i < 50; i++) {
    await new Promise(r => setTimeout(r, 100));
    if (await up()) return;
  }
  throw new Error('The server did not start. Run "node desk.mjs serve" to see why.');
}

async function main([command, id, value]) {
  const need = { ask: 3, wait: 2, done: 3, list: 1, serve: 1, stop: 1 }[command];
  if (!need || process.argv.length - 2 !== need) throw new Error(USAGE);
  if (need > 1 && !ID.test(id)) throw new Error('The id may hold only a-z, 0-9 and "-".');
  if (command === 'serve') return serve();
  if (command === 'stop') return call('POST', '/stop');
  const question = command === 'ask' ? JSON.parse(fs.readFileSync(value, 'utf8')) : null;
  await ensureServer();
  if (command === 'list') return console.log(JSON.stringify(await call('GET', '/state'), null, 2));
  if (command === 'done') return call('POST', '/done/' + id, { outcome: value });
  if (question) await call('POST', '/decisions/' + id, question);
  console.log(`Waiting for an answer to "${id}" on ${URL_}`);
  console.log(JSON.stringify(await call('GET', '/wait/' + id), null, 2));
}

main(process.argv.slice(2)).catch(e => { console.error(e.message); process.exitCode = 1; });
