'use strict';
const test = require('node:test'), assert = require('node:assert');
const http = require('http');
const { Room } = require('../game/engine');
const { resolveNight, checkWin, DEFAULT_RULES } = require('../game/rules');
const T = { buffer: 0, close: 0, fakeMin: 0, fakeMax: 0 };
const until = async (f, ms = 3000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('逾時'); await new Promise(r => setTimeout(r, 5)); } };
function mk(counts, rules = {}) {
  const r = new Room('1234', T); const n = Object.values(counts).reduce((a, b) => a + b, 0);
  for (let i = 1; i <= n; i++) r.add('P' + i, i);
  Object.assign(r.counts, { werewolf: 0, seer: 0, witch: 0, hunter: 0, guard: 0, villager: 0 }, counts); Object.assign(r.rules, rules);
  r.dealMode = 'random'; r.act(r.players[0], { type: 'start' }); return r;
}
const go = async r => { r.players.forEach(p => r.act(p, { type: 'confirm' })); };
const of = (r, role) => r.players.filter(p => p.role === role);
const step = (r, s) => until(() => r.phase === 'night' && r.step === s && r.stage === 'open');

test('resolveNight：守、救、同守同救、毒', () => {
  const R = { ...DEFAULT_RULES };
  assert.deepEqual(resolveNight({ wolf: 3, guard: 3, save: 0, poison: 0 }, R), []);
  assert.deepEqual(resolveNight({ wolf: 3, guard: 0, save: 3, poison: 0 }, R), []);
  assert.deepEqual(resolveNight({ wolf: 3, guard: 3, save: 3, poison: 0 }, R), [{ seat: 3, cause: 'wolf' }]);
  assert.deepEqual(resolveNight({ wolf: 3, guard: 3, save: 3, poison: 0 }, { ...R, guardAndSaveDies: false }), []);
  assert.deepEqual(resolveNight({ wolf: 1, guard: 0, save: 0, poison: 2 }, R).length, 2);
});
test('屠邊／屠城勝負', () => {
  const P = a => a.map(([role, alive]) => ({ role, alive }));
  const cfg = { werewolf: 1, seer: 1, villager: 1 };
  assert.equal(checkWin(P([['werewolf', 1], ['seer', 0], ['villager', 1]]), cfg, DEFAULT_RULES), 'wolf');
  assert.equal(checkWin(P([['werewolf', 1], ['seer', 0], ['villager', 1]]), cfg, { winMode: 'all' }), null);
  assert.equal(checkWin(P([['werewolf', 0], ['seer', 1], ['villager', 1]]), cfg, DEFAULT_RULES), 'good');
});
test('開始條件與隨機發牌', () => {
  const r = new Room('1', T); for (let i = 1; i <= 3; i++) r.add('x', i);
  assert.throws(() => r.act(r.players[0], { type: 'start' }), /4 人/);
  const g = mk({ werewolf: 2, seer: 1, villager: 3 });
  assert.equal(of(g, 'werewolf').length, 2); assert.equal(of(g, 'villager').length, 3);
});
test('實體牌：人數已滿不能再選', () => {
  const r = mk({ werewolf: 1, villager: 3 }); r.dealMode = 'physical'; r.phase = 'lobby'; r.act(r.players[0], { type: 'start' });
  r.act(r.players[0], { type: 'pick', role: 'werewolf' });
  assert.throws(() => r.act(r.players[1], { type: 'pick', role: 'werewolf' }), /人數已滿/);
});
test('view 防偷看：看不到別人身分，狼人看得到隊友', async () => {
  const r = mk({ werewolf: 2, seer: 1, villager: 3 }); await go(r);
  const v = r.view(of(r, 'villager')[0]);
  assert.ok(v.players.filter(p => p.role).length === 1);
  const w = of(r, 'werewolf'); assert.equal(r.view(w[0]).players.filter(p => p.role).length, 2);
  assert.ok(!JSON.stringify(v).includes(w[0].token)); assert.equal(r.view(of(r, 'villager')[0]).you.seerLog, undefined);
});
test('完整流程：守衛守住 → 平安夜 → 預言家驗狼 → 投票放逐', async () => {
  const r = mk({ werewolf: 2, seer: 1, guard: 1, villager: 3 }); await go(r);
  const [w1, w2] = of(r, 'werewolf'), g = of(r, 'guard')[0], s = of(r, 'seer')[0], v = of(r, 'villager')[0];
  await step(r, 'guard'); r.act(g, { type: 'night', target: v.seat });
  await step(r, 'werewolf'); r.act(w1, { type: 'night', target: v.seat });
  assert.equal(r.stage, 'open'); r.act(w2, { type: 'night', target: v.seat });
  await step(r, 'seer'); r.act(s, { type: 'night', target: w1.seat });
  assert.equal(s.seerLog[0].res, 'wolf');
  await until(() => r.phase === 'day' && r.stage === 'discuss');
  assert.ok(r.players.every(p => p.alive));
  r.act(r.players[0], { type: 'startVote' }); r.players.forEach(p => r.act(p, { type: 'vote', target: w1.seat }));
  r.pending.forEach(e => r.act(r.bySeat(e.seat), { type: 'confirm' }));
  assert.equal(w1.alive, false); await step(r, 'guard');
  assert.throws(() => r.act(g, { type: 'night', target: v.seat }), /連續/);
});
test('女巫首夜可自救；獵人被毒不能開槍', async () => {
  const r = mk({ werewolf: 1, witch: 1, hunter: 1, villager: 3 }, { witchBothSameNight: true }); await go(r);
  const w = of(r, 'werewolf')[0], wi = of(r, 'witch')[0], h = of(r, 'hunter')[0];
  await step(r, 'werewolf'); r.act(w, { type: 'night', target: wi.seat });
  await step(r, 'witch'); r.act(wi, { type: 'night', save: true, poison: h.seat });
  await until(() => r.phase === 'day'); assert.ok(wi.alive && !h.alive);
  assert.equal(r.view(h).mustConfirm.canShoot, false);
});
test('HTTP：healthz、/r/1234、建立與加入、SSE 不含別人 token', async () => {
  const { server } = require('../server'); await new Promise(r => server.listen(0, r)); const port = server.address().port;
  const get = p => new Promise(ok => http.get({ port, path: p }, res => { let b = ''; res.on('data', d => b += d); res.on('end', () => ok({ s: res.statusCode, b })); }));
  const post = (p, o) => new Promise(ok => { const q = http.request({ port, path: p, method: 'POST' }, res => { let b = ''; res.on('data', d => b += d); res.on('end', () => ok({ s: res.statusCode, j: JSON.parse(b) })); }); q.end(JSON.stringify(o)); });
  assert.equal((await get('/healthz')).b, '{"ok":true}'); assert.match((await get('/r/1234')).b, /<html/);
  const c = await post('/api/create', { name: 'A', seat: 1 }); assert.equal(c.s, 200);
  const j = await post('/api/join', { code: c.j.code, name: 'B', seat: 2 }); assert.equal(j.s, 200);
  assert.equal((await post('/api/join', { code: c.j.code, name: 'C', seat: 2 })).s, 400);
  const body = await new Promise(ok => { http.get({ port, path: `/api/events?code=${c.j.code}&token=${c.j.token}` }, res => res.once('data', d => { ok(String(d)); res.destroy(); })); });
  assert.ok(!body.includes(j.j.token)); server.closeAllConnections(); server.close();
});
