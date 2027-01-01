// The server part of "Together": who is signed in (Clerk), who belongs together, progress, messages, notes, video calls.
// Without the keys in the settings of the site, only /api/config answers, and the app works without login as before.
import { verifyToken, createClerkClient } from '@clerk/backend';
import pg from 'pg';
import { randomInt } from 'node:crypto';

const env = (...names) => names.map(n => process.env[n]).find(Boolean);
const publicKey = () => env('CLERK_PUBLISHABLE_KEY', 'NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY', 'VITE_CLERK_PUBLISHABLE_KEY', 'PUBLIC_CLERK_PUBLISHABLE_KEY');
const dbUrl = () => env('DATABASE_URL', 'POSTGRES_URL', 'NEON_DATABASE_URL');

class Say extends Error { constructor(status, message) { super(message); this.status = status; } }
const no = (status, message) => { throw new Say(status, message); };

/* ---- database ---- */
const TABLES = `
create sequence if not exists dsa_seq;
create table if not exists dsa_spaces (id uuid primary key default gen_random_uuid(), code text unique not null, room text, created timestamptz not null default now());
create table if not exists dsa_users (id text primary key, name text not null default '', emoji text not null default '🙂', space_id uuid references dsa_spaces(id) on delete set null, seen timestamptz not null default now(), tries int not null default 0, tries_from timestamptz not null default now(), created timestamptz not null default now());
create table if not exists dsa_states (user_id text primary key references dsa_users(id) on delete cascade, data jsonb not null, rev bigint not null default 1, changed timestamptz not null default now());
create table if not exists dsa_items (id bigserial primary key, space_id uuid not null references dsa_spaces(id) on delete cascade, user_id text not null references dsa_users(id) on delete cascade, kind text not null, ref text, body jsonb not null, gone boolean not null default false, at timestamptz not null default now(), seq bigint not null default nextval('dsa_seq'));
create unique index if not exists dsa_items_ref on dsa_items (space_id, user_id, kind, ref) where ref is not null;
create index if not exists dsa_items_seq on dsa_items (space_id, seq);`;
let pool, ready;
async function db() {
  if (!pool) { pool = new pg.Pool({ connectionString: dbUrl(), max: 3, idleTimeoutMillis: 10000, connectionTimeoutMillis: 8000 }); pool.on('error', e => console.error('database', e.message)); }
  // Two first visitors at the same time must not create the tables twice.
  ready ??= (async () => { const c = await pool.connect(); try { await c.query('begin'); await c.query('select pg_advisory_xact_lock(770001)'); await c.query(TABLES); await c.query('commit'); } catch (e) { await c.query('rollback').catch(() => {}); throw e; } finally { c.release(); } })().catch(e => { ready = null; throw e; });
  await ready; return pool;
}
async function together(job) { const c = await (await db()).connect(); try { await c.query('begin'); const r = await job(c); await c.query('commit'); return r; } catch (e) { await c.query('rollback').catch(() => {}); throw e; } finally { c.release(); } }

/* ---- who is it? ---- */
async function who(req) {
  const t = (req.headers.get('authorization') || '').replace(/^Bearer /, ''); if (!t) no(401, 'Please sign in.');
  const url = new URL(req.url), host = req.headers.get('x-forwarded-host') || req.headers.get('host') || url.host, mine = [`https://${host}`]; if (/^(localhost|127\.0\.0\.1)(:|$)/.test(host)) mine.push(`http://${host}`);
  try { const c = await verifyToken(t, { jwtKey: process.env.CLERK_JWT_KEY || undefined, secretKey: process.env.CLERK_SECRET_KEY, authorizedParties: mine, clockSkewInMs: 10000 }); if (!c.sub) throw new Error('no user'); return c.sub; }
  catch (e) { console.warn('token', e.reason || e.message); no(401, 'Your login has ended. Please sign in again.'); }
}

/* ---- checks for everything that comes in ---- */
const text = (v, max, name) => { if (typeof v !== 'string') no(400, `${name} is missing.`); const s = v.replace(/\u0000/g, '').trim(); if (s.length > max) no(400, `${name} is too long (at most ${max} letters).`); return s; };
const need = (v, max, name) => text(v, max, name) || no(400, `${name} is empty.`);
const inApp = v => { const s = text(v, 160, 'The link'); if (!/^#\/[\w./%-]*$/.test(s)) no(400, 'This link does not belong to the app.'); return s; };
const refOf = v => { if (typeof v !== 'string' || !/^[\w-]{1,60}$/.test(v)) no(400, 'This page cannot be marked.'); return v; };
const num = v => { if (!/^\d{1,15}$/.test(String(v))) no(400, 'This message does not exist.'); return String(v); };
const MEET = /^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/;
const meetUrl = v => { const s = text(v, 200, 'The link').split(/[?#]/)[0].replace(/\/$/, '').toLowerCase().replace(/^(meet\.google)/, 'https://$1'); if (!MEET.test(s)) no(400, 'This is not a Google Meet link. It looks like https://meet.google.com/abc-defg-hij'); return s; };
const video = v => { if (!v) return ''; const s = text(v, 300, 'The video link'); let u; try { u = new URL(s); } catch { no(400, 'This is not a link.'); } if (u.protocol !== 'https:' || !/^(www\.|m\.)?youtube\.com$|^youtu\.be$/.test(u.hostname)) no(400, 'Only YouTube links work here.'); return u.href; };
const EMOJI = ['🙂', '😎', '🤓', '🦊', '🐼', '🦁', '🐸', '🦉', '🌻', '🌙', '⭐', '🚀'], CHEER = ['❤️', '🔥', '👏', '💪', '🎉'];

/* ---- read ---- */
const row = r => ({ id: String(r.id), by: r.user_id, kind: r.kind, ref: r.ref, body: r.body, at: r.at, seq: Number(r.seq), ...(r.gone ? { gone: true } : {}) });
const SUM = `s.data->'days' as days, s.data->'topics' as topics, s.data->'solved' as solved, s.data->'quiz' as quiz, s.data->'seen' as watched, s.data->'use' as used, s.changed`;
async function all(id, q) {
  const d = await db(), since = Number(q.since) || 0, rev = Number(q.rev) || 0;
  const me = (await d.query(`insert into dsa_users (id) values ($1) on conflict (id) do update set seen = now() returning id, name, emoji, space_id`, [id])).rows[0], out = { me: { id, name: me.name, emoji: me.emoji }, space: null, partner: null, items: [], seq: since, rev: 0 };
  const st = (await d.query(`select rev, case when rev > $2 then data end as data from dsa_states where user_id = $1`, [id, rev])).rows[0]; if (st) { out.rev = Number(st.rev); if (st.data) out.state = st.data; }
  if (!me.space_id) return out;
  const [sp, pa, it] = await Promise.all([
    d.query('select code, room, created from dsa_spaces where id = $1', [me.space_id]),
    d.query(`select u.id, u.name, u.emoji, u.seen, ${SUM} from dsa_users u left join dsa_states s on s.user_id = u.id where u.space_id = $1 and u.id <> $2 limit 1`, [me.space_id, id]),
    since ? d.query('select * from dsa_items where space_id = $1 and seq > $2 order by seq limit 500', [me.space_id, since])
      : d.query(`select * from (select *, row_number() over (partition by kind order by seq desc) as place from dsa_items where space_id = $1 and not gone) x where place <= 300 order by seq`, [me.space_id]),
  ]);
  out.space = sp.rows[0]; if (pa.rows[0]) { const { id, name, emoji, seen, changed, ...p } = pa.rows[0]; out.partner = { id, name, emoji, seen, changed, progress: p }; }
  out.items = it.rows.map(row); out.seq = Math.max(since, ...out.items.map(x => x.seq)); return out;
}
const spaceOf = async (d, id) => (await d.query('select space_id from dsa_users where id = $1', [id])).rows[0]?.space_id || no(409, 'You have no partner yet.');

/* ---- write ---- */
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', code = () => Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
const put = async (d, space, id, kind, ref, body) => row((await d.query(ref
  ? `insert into dsa_items (space_id, user_id, kind, ref, body) values ($1, $2, $3, $4, $5) on conflict (space_id, user_id, kind, ref) where ref is not null do update set body = excluded.body, gone = false, seq = nextval('dsa_seq'), at = case when dsa_items.gone or dsa_items.kind = 'watch' then now() else dsa_items.at end returning *`
  : 'insert into dsa_items (space_id, user_id, kind, ref, body) values ($1, $2, $3, $4, $5) returning *', [space, id, kind, ref || null, body])).rows[0]);

const DO = {
  async save(id, b) {
    if (!b.state || typeof b.state !== 'object' || Array.isArray(b.state) || b.state.v !== 1) no(400, 'This is not the progress of this app.'); const s = JSON.stringify(b.state).replace(/\\u0000/g, ''); if (s.length > 1500000) no(413, 'Your progress is too big to save online.');
    const d = await db(); await d.query('insert into dsa_users (id) values ($1) on conflict (id) do nothing', [id]);
    // "base" is the version that this device knows. If another device saved in between, this device has to join both first.
    const r = await d.query(`insert into dsa_states as s (user_id, data, rev) values ($1, $2, 1) on conflict (user_id) do update set data = excluded.data, rev = s.rev + 1, changed = now() where s.rev = $3 returning rev`, [id, s, Number(b.base) || 0]);
    if (r.rows[0]) return { rev: Number(r.rows[0].rev) };
    const now = (await d.query('select rev, data from dsa_states where user_id = $1', [id])).rows[0]; return { conflict: true, rev: Number(now.rev), state: now.data };
  },
  async profile(id, b) { const name = need(b.name, 24, 'Your name'), emoji = EMOJI.includes(b.emoji) ? b.emoji : EMOJI[0]; await (await db()).query('insert into dsa_users (id, name, emoji) values ($1, $2, $3) on conflict (id) do update set name = excluded.name, emoji = excluded.emoji', [id, name, emoji]); return { ok: true }; },
  create: id => together(async c => {
    await c.query('insert into dsa_users (id) values ($1) on conflict (id) do nothing', [id]); const u = (await c.query('select space_id from dsa_users where id = $1 for update', [id])).rows[0]; if (u.space_id) no(409, 'You already have a place for two.');
    const s = (await c.query('insert into dsa_spaces (code) values ($1) returning id, code', [code()])).rows[0]; await c.query('update dsa_users set space_id = $2 where id = $1', [id, s.id]); return { code: s.code };
  }),
  async join(id, b) {
    const want = text(b.code, 40, 'The code').toUpperCase().replace(/[^A-Z0-9]/g, '');
    // Count the tries outside of the transaction, so that a wrong code is counted too.
    const d = await db(), t = (await d.query(`insert into dsa_users (id, tries) values ($1, 1) on conflict (id) do update set tries = case when dsa_users.tries_from < now() - interval '1 hour' then 1 else dsa_users.tries + 1 end, tries_from = case when dsa_users.tries_from < now() - interval '1 hour' then now() else dsa_users.tries_from end returning tries`, [id])).rows[0]; if (t.tries > 10) no(429, 'Too many tries. Please wait one hour.');
    return together(async c => {
      const s = (await c.query('select id from dsa_spaces where code = $1 for update', [want])).rows[0]; if (!s) no(404, 'This code does not exist. Look at it again: 8 letters and numbers.');
      const u = (await c.query('select space_id from dsa_users where id = $1 for update', [id])).rows[0]; if (u.space_id === s.id) no(409, 'This is your own code. Send it to your partner.');
      if (u.space_id) { const n = (await c.query('select count(*)::int as n from dsa_users where space_id = $1', [u.space_id])).rows[0].n; if (n > 1) no(409, 'You already have a partner. Leave first.'); }
      if ((await c.query('select count(*)::int as n from dsa_users where space_id = $1', [s.id])).rows[0].n >= 2) no(409, 'Two people already use this code.');
      await c.query('update dsa_users set space_id = $2, tries = 0 where id = $1', [id, s.id]); if (u.space_id) await c.query('delete from dsa_spaces where id = $1', [u.space_id]); return { ok: true };
    });
  },
  // A new code makes the old one useless, for example when it was sent to the wrong person.
  async newcode(id) { const d = await db(), s = await spaceOf(d, id), c = code(); await d.query('update dsa_spaces set code = $2 where id = $1', [s, c]); return { code: c }; },
  leave: id => together(async c => {
    const s = (await c.query('select space_id from dsa_users where id = $1 for update', [id])).rows[0]?.space_id; if (!s) return { ok: true };
    await c.query('select 1 from dsa_spaces where id = $1 for update', [s]); await c.query('update dsa_users set space_id = null where id = $1', [id]); 
    // The next partner must not see what these two wrote. Only the open questions and shared notes of the person who stays are kept.
    await c.query(`delete from dsa_items where space_id = $1 and (user_id = $2 or kind not in ('help', 'note'))`, [s, id]);
    if (!(await c.query('select 1 from dsa_users where space_id = $1', [s])).rowCount) await c.query('delete from dsa_spaces where id = $1', [s]); else await c.query('update dsa_spaces set code = $2, room = null where id = $1', [s, code()]); return { ok: true };
  }),
  async erase(id) { await DO.leave(id); await (await db()).query('delete from dsa_users where id = $1', [id]); return { ok: true }; },
  async put(id, b) {
    const d = await db(), s = await spaceOf(d, id), k = b.kind; let ref = null, body;
    if (k === 'help' || k === 'note') { ref = refOf(b.ref); body = { title: need(b.title, 160, 'The title'), url: inApp(b.url), text: text(b.text ?? '', 4000, 'The text') }; }
    else if (k === 'msg') body = { text: need(b.text, 2000, 'The message') };
    else if (k === 'reply') { body = { to: num(b.to), text: need(b.text, 2000, 'The answer') }; if (!(await d.query(`select 1 from dsa_items where id = $1 and space_id = $2 and kind = 'help' and not gone`, [body.to, s])).rowCount) no(404, 'This question is closed now.'); }
    else if (k === 'react') { if (!CHEER.includes(b.emoji)) no(400, 'This sign does not exist.'); const to = num(b.to); ref = 'r' + to; body = { to, emoji: b.emoji }; if (!(await d.query('select 1 from dsa_items where id = $1 and space_id = $2 and not gone', [to, s])).rowCount) no(404, 'This message is gone.'); }
    else if (k === 'watch') { ref = 'now'; body = { title: text(b.title ?? '', 160, 'The title'), video: video(b.video), url: b.url ? inApp(b.url) : '', meet: meetUrl(b.meet) }; }
    else no(400, 'Unknown kind.');
    if ((await d.query('select count(*)::int as n from dsa_items where space_id = $1', [s])).rows[0].n >= 20000) no(429, 'There is no more space. Please delete some messages.');
    return { item: await put(d, s, id, k, ref, body) };
  },
  async drop(id, b) { const d = await db(), s = await spaceOf(d, id); const r = b.id ? await d.query(`update dsa_items set gone = true, body = '{}', seq = nextval('dsa_seq') where id = $1 and user_id = $2 and space_id = $3`, [num(b.id), id, s]) : await d.query(`update dsa_items set gone = true, seq = nextval('dsa_seq') where kind = $1 and ref = $2 and user_id = $3 and space_id = $4`, [String(b.kind), refOf(b.ref), id, s]); return { ok: r.rowCount > 0 }; },
  async room(id, b) { const d = await db(), s = await spaceOf(d, id), u = b.room ? meetUrl(b.room) : null; await d.query('update dsa_spaces set room = $2 where id = $1', [s, u]); return { room: u }; },
  // A new Google Meet with the Google account of the person who is signed in. Needs own Google keys in Clerk; see README.
  async meet(id) {
    const d = await db(), s = await spaceOf(d, id), old = (await d.query('select room from dsa_spaces where id = $1', [s])).rows[0]?.room; let why = 'no-google';
    if (process.env.CLERK_SECRET_KEY) try {
      const t = (await createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY }).users.getUserOauthAccessToken(id, 'google')).data[0];
      if (t && (t.scopes || []).some(x => /meetings\.space\.created/.test(x))) {
        const r = await fetch('https://meet.googleapis.com/v2/spaces', { method: 'POST', headers: { Authorization: `Bearer ${t.token}`, 'Content-Type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(8000) }), j = await r.json().catch(() => ({}));
        if (r.ok && MEET.test(j.meetingUri || '')) return { meet: j.meetingUri, fresh: true }; why = 'google-' + r.status; console.warn('meet', r.status, j.error?.status);
      } else why = t ? 'no-permission' : 'no-google';
    } catch (e) { why = e.errors?.[0]?.code || 'clerk'; console.warn('meet', why); }
    return { meet: old || null, why };
  },
};

/* ---- the door ---- */
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
export async function handle(req) {
  const u = new URL(req.url, 'http://x'), action = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || '');
  try {
    const on = !!(publicKey() && dbUrl() && (process.env.CLERK_SECRET_KEY || process.env.CLERK_JWT_KEY));
    if (action === 'config') return json(200, on ? { on, key: publicKey() } : { on, missing: [!publicKey() && 'login', !dbUrl() && 'database'].filter(Boolean) });
    const get = action === 'all'; if (!get && !Object.hasOwn(DO, action)) no(404, 'This address does not exist.'); if (req.method !== (get ? 'GET' : 'POST')) no(405, 'Wrong method.'); if (!on) no(503, 'The login is not switched on yet.');
    const id = await who(req); if (get) return json(200, await all(id, Object.fromEntries(u.searchParams)));
    let b; try { b = JSON.parse(await req.text() || '{}'); } catch { no(400, 'I cannot read this.'); } if (!b || typeof b !== 'object' || Array.isArray(b)) no(400, 'I cannot read this.');
    return json(200, await DO[action](id, b));
  } catch (e) { if (e instanceof Say) return json(e.status, { error: e.message }); console.error(action, e); return json(500, { error: 'Something went wrong on the server. Please try again.' }); }
}
export const close = async () => { await pool?.end(); pool = ready = null; };
