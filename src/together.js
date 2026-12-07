// Building together: a couple shares one village. One partner starts it and gets a couple code;
// the other joins with that code and their name. Each building step is sent to the partner
// instantly (realtime broadcast) and saved to the couple's village in the database.
const URL = 'https://gbzximehndzlsbojoqgj.supabase.co';
const KEY = 'sb_publishable_2kr1KUhUST6dUy7JdL-5rA_ERVJaCgI';
const SESSION = 'xv-session';
const COLORS = ['#ff8a5c', '#7fd4ff', '#ffd166', '#c792ea', '#7ee0a1', '#ff7eb6'];

let sb = null, ch = null, hooks = null, queue = [], flushing = false, lastCur = 0, wasDown = false, live = false, pollT = 0;
export const T = { session: null, partnerOnline: false, me: { id: Math.random().toString(36).slice(2, 10), color: COLORS[(Math.random() * COLORS.length) | 0] } };

async function client() {
  if (window.__xvFake) return window.__xvFake; // used by the two-browser test
  if (!sb) { const { createClient } = await import('@supabase/supabase-js'); sb = createClient(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false }, realtime: { params: { eventsPerSecond: 20 } } }); }
  return sb;
}
async function rpc(fn, args) {
  const c = await client(); const { data, error } = await c.rpc(fn, args);
  if (error) { const e = new Error(error.message || 'network'); e.code = /signed_out|bad_code|couple_full|bad_name|village_too_large/.exec(error.message || '')?.[0] || 'network'; throw e; }
  return data;
}
const store = (s) => { try { if (s) localStorage.setItem(SESSION, JSON.stringify({ token: s.token, name: s.name, code: s.code, partner: s.partner, room: s.room })); else localStorage.removeItem(SESSION); } catch (e) { /* private mode */ } };
export function savedSession() { try { return JSON.parse(localStorage.getItem(SESSION)); } catch (e) { return null; } }

export const errorText = (e) => ({
  bad_code: "That couple code doesn't match a village. Check it and try again.",
  couple_full: 'That village already has two builders. If one of them is you, use the same name you used before.',
  bad_name: 'Add your name first (up to 24 letters).',
  signed_out: 'This phone was signed out of your shared village.',
  village_too_large: 'The village is too big to share.',
}[e.code] || "Couldn't reach the shared village. Check your connection and try again.");

export function initTogether(h) { hooks = h; }

// start a couple and its village from what's on screen now
export async function createCouple(name, data) { const s = await rpc('xv_couple_create', { p_name: name, p_data: data }); await connect(s, true); return s; }
export async function joinCouple(code, name) { const s = await rpc('xv_couple_join', { p_code: code, p_name: name }); await connect(s, true); return s; }
// on launch: open the cached village straight away, then catch up from the server
export async function resume() {
  const s = savedSession(); if (!s || !s.token) return false;
  T.session = s; hooks.onSession(s, null);
  try { const fresh = await rpc('xv_me', { p_token: s.token }); await connect(fresh, false); }
  catch (e) { if (e.code === 'signed_out') { leave(); hooks.onMessage(errorText(e)); } else hooks.onStatus(); }
  return true;
}
export async function leave() {
  if (ch) { try { await ch.unsubscribe(); } catch (e) { /* already closed */ } ch = null; }
  clearInterval(pollT); live = false; T.session = null; T.partnerOnline = false; queue = []; store(null); hooks.onLeave(); hooks.onStatus();
}

async function connect(s, fresh) {
  const prevRoom = T.session && T.session.room;
  T.session = s; store(s); hooks.onSession(s, s.village, fresh);
  if (ch && prevRoom === s.room) return;
  if (ch) { try { await ch.unsubscribe(); } catch (e) { /* ignore */ } }
  const c = await client();
  ch = c.channel('xv-' + s.room, { config: { broadcast: { self: false }, presence: { key: T.me.id } } });
  ch.on('broadcast', { event: 'ops' }, ({ payload }) => { if (payload && Array.isArray(payload.ops)) hooks.onRemote(payload.ops, payload.name || 'Your partner'); });
  ch.on('broadcast', { event: 'cur' }, ({ payload }) => { if (payload) hooks.onCursor(payload); });
  ch.on('presence', { event: 'sync' }, () => {
    const others = Object.entries(ch.presenceState()).filter(([k]) => k !== T.me.id).map(([, v]) => v[0]);
    T.partnerOnline = others.length > 0;
    if (others[0] && others[0].name && T.session && !T.session.partner) { T.session.partner = others[0].name; store(T.session); }
    hooks.onStatus();
  });
  ch.subscribe(async (status) => {
    if (status === 'SUBSCRIBED') { live = true; await ch.track({ name: s.name, color: T.me.color }); if (wasDown) { wasDown = false; resync(); } }
    else if (status === 'CLOSED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') { live = false; wasDown = true; }
    hooks.onStatus();
  });
  hooks.onStatus();
  // safety net: if the live connection isn't up, check for the partner's changes every few seconds
  clearInterval(pollT); pollT = setInterval(() => { if (!live && document.visibilityState === 'visible') resync(); }, 6000);
}

// tell the partner right away, and save each step in order (retrying if offline)
export function send(ops) {
  if (!T.session || !ops.length) return;
  if (ch) ch.send({ type: 'broadcast', event: 'ops', payload: { name: T.session.name, ops } });
  queue.push(...ops); flush();
}
async function flush() {
  if (flushing || !T.session) return; flushing = true;
  while (queue.length && T.session) {
    try { await rpc('xv_op', { p_token: T.session.token, p_op: queue[0] }); queue.shift(); hooks.onStatus(); }
    catch (e) { if (e.code === 'network') { hooks.onStatus(); flushing = false; setTimeout(flush, 3000); return; } queue.shift(); }
  }
  flushing = false; hooks.onStatus();
}
export const pending = () => queue.length;

// where I'm working, so my partner can see it
export function cursor(x, z) {
  if (!ch || !T.session) return; const now = performance.now(); if (now - lastCur < 150) return; lastCur = now;
  ch.send({ type: 'broadcast', event: 'cur', payload: { id: T.me.id, name: T.session.name, color: T.me.color, x: +x.toFixed(2), z: +z.toFixed(2) } });
}

// after the phone sleeps or the connection drops, catch up on anything missed
export async function resync() {
  if (!T.session || queue.length) return;
  try { const s = await rpc('xv_me', { p_token: T.session.token }); T.session.partner = s.partner; store(T.session); hooks.onCatchUp(s.village); hooks.onStatus(); }
  catch (e) { if (e.code === 'signed_out') { leave(); hooks.onMessage(errorText(e)); } }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { resync(); flush(); } });
addEventListener('online', () => { flush(); resync(); });
