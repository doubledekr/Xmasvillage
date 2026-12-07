// Building together: a couple shares villages. One partner starts and gets a couple code;
// the other joins with that code and their name. A couple can keep several shared villages.
// Each building step is sent to the partner instantly (realtime broadcast) and saved to that village.
const URL = 'https://gbzximehndzlsbojoqgj.supabase.co';
const KEY = 'sb_publishable_2kr1KUhUST6dUy7JdL-5rA_ERVJaCgI';
const SESSION = 'xv-session';
const COLORS = ['#ff8a5c', '#7fd4ff', '#ffd166', '#c792ea', '#7ee0a1', '#ff7eb6'];

let sb = null, ch = null, chRoom = null, hooks = null, queue = [], flushing = false, lastCur = 0, wasDown = false, live = false, pollT = 0;
// session: the couple (token, name, code, partner, villages) and, while one is open, the shared village (room, title)
export const T = { session: null, partnerOnline: false, me: { id: Math.random().toString(36).slice(2, 10), color: COLORS[(Math.random() * COLORS.length) | 0] } };

async function client() {
  if (window.__xvFake) return window.__xvFake; // used by the two-browser test
  if (!sb) { const { createClient } = await import('@supabase/supabase-js'); sb = createClient(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false }, realtime: { params: { eventsPerSecond: 20 } } }); }
  return sb;
}
async function rpc(fn, args) {
  const c = await client(); const { data, error } = await c.rpc(fn, args);
  if (error) { const e = new Error(error.message || 'network'); e.code = /signed_out|bad_code|couple_full|bad_name|village_too_large|too_many_villages|last_village|bad_village/.exec(error.message || '')?.[0] || 'network'; throw e; }
  return data;
}
const store = (s) => { try { if (s) localStorage.setItem(SESSION, JSON.stringify({ token: s.token, name: s.name, code: s.code, partner: s.partner, room: s.room, title: s.title, villages: s.villages })); else localStorage.removeItem(SESSION); } catch (e) { /* private mode */ } };
export function savedSession() { try { return JSON.parse(localStorage.getItem(SESSION)); } catch (e) { return null; } }

export const errorText = (e) => ({
  bad_code: "That couple code doesn't match a village. Check it and try again.",
  couple_full: 'That village already has two builders. If one of them is you, use the same name you used before.',
  bad_name: 'Add your name first (up to 24 letters).',
  signed_out: 'This phone was signed out of your shared villages.',
  village_too_large: 'The village is too big to share.',
  too_many_villages: 'You already share 30 villages. Delete one to make room.',
  last_village: "That's your only shared village, so it stays.",
  bad_village: "That shared village isn't there any more.",
}[e.code] || "Couldn't reach your shared villages. Check your connection and try again.");

export function initTogether(h) { hooks = h; }
const merge = (s) => { T.session = { ...(T.session || {}), ...s }; store(T.session); };

// start a couple, with its first shared village copied from what's on screen now
export async function createCouple(name, data, title) { const s = await rpc('xv_couple_create', { p_name: name, p_data: data, p_title: title }); merge(s); await openShared(s.room, s); return T.session; }
export async function joinCouple(code, name) { const s = await rpc('xv_couple_join', { p_code: code, p_name: name }); merge(s); await openShared(s.room, s); return T.session; }
// open one of the shared villages (s: an answer already fetched for it)
export async function openShared(room, s) {
  if (!s) s = await rpc('xv_me', { p_token: T.session.token, p_room: room });
  merge(s); hooks.onSession(T.session, s.village, true); await connect(s.room); return T.session;
}
// a new shared village from the given data
export async function newShared(title, data) { const s = await rpc('xv_village_new', { p_token: T.session.token, p_title: title, p_data: data }); return openShared(s.room, s); }
export async function renameShared(room, title) { const s = await rpc('xv_village_rename', { p_token: T.session.token, p_room: room, p_title: title }); T.session.villages = s.villages; if (T.session.room === room) T.session.title = s.title; store(T.session); hooks.onStatus(); }
export async function deleteShared(room) { const s = await rpc('xv_village_delete', { p_token: T.session.token, p_room: room }); T.session.villages = s.villages; store(T.session); hooks.onStatus(); return s; }
// step out of the shared village (to one on this phone) but stay a couple
export async function closeShared() { await disconnect(); if (T.session) { T.session.room = null; T.session.title = null; store(T.session); } hooks.onStatus(); }
// refresh the list of shared villages and who the partner is
export async function refreshList() { if (!T.session) return; try { const s = await rpc('xv_me', { p_token: T.session.token, p_room: T.session.room || null }); T.session.villages = s.villages; T.session.partner = s.partner; store(T.session); hooks.onStatus(); } catch (e) { if (e.code === 'signed_out') { leave(); hooks.onMessage(errorText(e)); } } }

// on launch: open the cached village straight away, then catch up from the server
export async function resume(openRoom) {
  const s = savedSession(); if (!s || !s.token) return false;
  T.session = s;
  if (!openRoom) { T.session.room = null; refreshList(); hooks.onStatus(); return true; }
  T.session.room = openRoom; hooks.onSession(T.session, null);
  try { const fresh = await rpc('xv_me', { p_token: s.token, p_room: openRoom }); merge(fresh); if (fresh.room !== openRoom) hooks.onSession(T.session, fresh.village, true); else hooks.onCatchUp(fresh.village); await connect(fresh.room); }
  catch (e) { if (e.code === 'signed_out') { leave(); hooks.onMessage(errorText(e)); } else hooks.onStatus(); }
  return true;
}
export async function leave() {
  await disconnect(); T.session = null; T.partnerOnline = false; queue = []; store(null); hooks.onLeave(); hooks.onStatus();
}

async function disconnect() { if (ch) { const c = ch; ch = null; chRoom = null; try { await c.unsubscribe(); } catch (e) { /* already closed */ } } clearInterval(pollT); live = false; T.partnerOnline = false; }
async function connect(room) {
  if (ch && chRoom === room) { hooks.onStatus(); return; }
  await disconnect();
  const c = await client(); chRoom = room;
  const me = ch = c.channel('xv-' + room, { config: { broadcast: { self: false }, presence: { key: T.me.id } } });
  ch.on('broadcast', { event: 'ops' }, ({ payload }) => { if (ch === me && payload && Array.isArray(payload.ops)) hooks.onRemote(payload.ops, payload.name || 'Your partner'); });
  ch.on('broadcast', { event: 'cur' }, ({ payload }) => { if (ch === me && payload) hooks.onCursor(payload); });
  ch.on('presence', { event: 'sync' }, () => {
    if (ch !== me) return;
    const others = Object.entries(ch.presenceState()).filter(([k]) => k !== T.me.id).map(([, v]) => v[0]);
    T.partnerOnline = others.length > 0;
    if (others[0] && others[0].name && T.session && !T.session.partner) { T.session.partner = others[0].name; store(T.session); }
    hooks.onStatus();
  });
  ch.subscribe(async (status) => {
    if (ch !== me) return;
    if (status === 'SUBSCRIBED') { live = true; await ch.track({ name: T.session.name, color: T.me.color }); if (wasDown) { wasDown = false; resync(); } }
    else if (status === 'CLOSED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') { live = false; wasDown = true; }
    hooks.onStatus();
  });
  hooks.onStatus();
  // safety net: if the live connection isn't up, check for the partner's changes every few seconds
  pollT = setInterval(() => { if (!live && document.visibilityState === 'visible') resync(); }, 6000);
}

// tell the partner right away, and save each step in order (retrying if offline)
export function send(ops) {
  if (!T.session || !T.session.room || !ops.length) return;
  if (ch) ch.send({ type: 'broadcast', event: 'ops', payload: { name: T.session.name, ops } });
  const room = T.session.room; queue.push(...ops.map((op) => ({ op, room }))); flush();
}
async function flush() {
  if (flushing || !T.session) return; flushing = true;
  while (queue.length && T.session) {
    try { await rpc('xv_op', { p_token: T.session.token, p_op: queue[0].op, p_room: queue[0].room }); queue.shift(); hooks.onStatus(); }
    catch (e) { if (e.code === 'network') { hooks.onStatus(); flushing = false; setTimeout(flush, 3000); return; } queue.shift(); }
  }
  flushing = false; hooks.onStatus();
}
export const pending = () => queue.length;

// where I'm working, so my partner can see it
export function cursor(x, z) {
  if (!ch || !T.session || !T.session.room) return; const now = performance.now(); if (now - lastCur < 150) return; lastCur = now;
  ch.send({ type: 'broadcast', event: 'cur', payload: { id: T.me.id, name: T.session.name, color: T.me.color, x: +x.toFixed(2), z: +z.toFixed(2) } });
}

// after the phone sleeps or the connection drops, catch up on anything missed
export async function resync() {
  if (!T.session || !T.session.room || queue.length) return;
  const room = T.session.room;
  try { const s = await rpc('xv_me', { p_token: T.session.token, p_room: room }); if (!T.session || T.session.room !== room) return; T.session.partner = s.partner; T.session.villages = s.villages; store(T.session); if (s.room === room) hooks.onCatchUp(s.village); hooks.onStatus(); }
  catch (e) { if (e.code === 'signed_out') { leave(); hooks.onMessage(errorText(e)); } }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { resync(); flush(); } });
addEventListener('online', () => { flush(); resync(); });
