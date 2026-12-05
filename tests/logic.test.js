// Run with: node tests/logic.test.js
const assert = require('assert');
global.CC = require('../src/logic.js');
const CCP = require('../src/plays.js');

const state = CCP.decorateExample(CC.exampleState());
const roster = state.team.roster;
const byId = CC.indexRoster(roster);
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('fair rotation: shift counts differ by at most 1 and every shift is full', () => {
  for (const g of Object.values(state.games)) {
    const f = CC.fairness(g, g.present, 5);
    assert.ok(f.fair, g.opponent + ' is not fair');
    assert.ok(f.complete, g.opponent + ' has a short shift');
  }
});

test('rotation works for small and large rosters', () => {
  const four = CC.buildRotation(roster.slice(0, 4), 8, 5, {}, 1);
  assert.ok(four.every((l) => l.length === 4));
  const twelve = roster.concat(roster.slice(0, 3).map((p, i) => ({ ...p, id: 'x' + i })));
  const r = CC.buildRotation(twelve, 8, 5, {}, 2);
  assert.ok(r.every((l) => l.length === 5));
  const counts = twelve.map((p) => r.filter((l) => l.includes(p.id)).length);
  assert.ok(Math.max(...counts) - Math.min(...counts) <= 1);
});

test('formations put five kids on five different spots', () => {
  const g = state.games.exg4;
  for (const off of CC.FORM_ORDER.off) {
    g.offForm = off;
    const pos = CC.positionsFor(g, 0, 'off', roster);
    assert.strictEqual(new Set(Object.values(pos).map((p) => p.spot)).size, 5, off);
  }
});

test('game analysis adds up', () => {
  const A = CC.analyzeGame(state.games.exg1);
  const shiftTotal = A.shiftScore.reduce((t, s) => t + s.us, 0);
  assert.strictEqual(shiftTotal, A.us);
  const playerPts = Object.values(A.players).reduce((t, l) => t + l.pts, 0);
  assert.strictEqual(playerPts + A.teamUnassigned, A.us);
});

test('every starter play is valid and fills five roles', () => {
  const five = CC.lineupOf(state.games.exg4, 0).map((id) => byId[id]);
  for (const p of CCP.STARTER) {
    p.roles.forEach((r) => assert.ok(p.start[r.key], p.id + ' missing start for ' + r.key));
    const cast = CCP.castPlay(p, five);
    assert.strictEqual(new Set(Object.values(cast).filter(Boolean)).size, 5, p.id);
    for (let k = 0; k < p.steps.length; k++) CCP.arrows(p, k).forEach((a) => assert.ok(['cut', 'screen', 'dribble', 'pass'].includes(a.kind)));
  }
});

test('plays from Claude are cleaned up safely', () => {
  const n = CCP.normalizePlay({ name: 'X', roles: [{ key: 'a', type: 'nope' }, { key: 'a' }], start: { a: [500, -9] }, steps: [{ say: 'go', moves: { a: [1, 1], zz: [2, 2] }, ball: 'q' }] });
  assert.strictEqual(n.roles.length, 1);
  assert.strictEqual(n.roles[0].type, 'cut');
  assert.deepStrictEqual(n.start.a, [104, 1]);
  assert.deepStrictEqual(Object.keys(n.steps[0].moves), ['a']);
  assert.strictEqual(n.steps[0].ball, null);
});

test('sub helper lists who comes out and goes in', () => {
  const ch = CCP.changeAt(state.games.exg4, 0);
  assert.strictEqual(ch.out.length, ch.inn.length);
  ch.inn.forEach((id) => assert.ok(!CC.lineupOf(state.games.exg4, 0).includes(id)));
});

test('weeks start on Monday', () => {
  assert.strictEqual(CCP.mondayOf('2026-11-14'), '2026-11-09');
  assert.strictEqual(CCP.mondayOf('2026-11-16'), '2026-11-16');
  assert.strictEqual(CCP.shiftWeek('2026-11-09', 1), '2026-11-16');
});

test('parent recap names every kid who played and skips turnovers', () => {
  const g = state.games.exg3;
  const txt = CCP.parentRecap(state.team, g, CC.analyzeGame(g), null, null, 'pass');
  g.present.forEach((id) => assert.ok(txt.includes(byId[id].name)));
  assert.ok(!/turnover/i.test(txt));
});

// ---------- CYO All-Play ----------
const team = (n) => Array.from({ length: n }, (_, i) => ({ ...roster[i % roster.length], id: 'p' + i }));
const gameOf = (rot, extra) => ({ quarters: 4, spq: 2, shifts: rot.map((l) => ({ lineup: l })), ...(extra || {}) });
const P = (...ns) => ns.map((x) => 'p' + x);

test('All-Play minimum half-periods follow the CYO table', () => {
  assert.deepStrictEqual([5, 6, 7, 10, 11, 15].map(CC.allPlayMin), [3, 3, 2, 2, 1, 1]);
});

test('All-Play builder is legal and fair for 5 to 15 players', () => {
  for (let n = 5; n <= 15; n++) for (let seed = 1; seed <= 6; seed++) {
    const ps = team(n), rot = CC.buildAllPlayRotation(ps, 5, {}, seed);
    assert.ok(rot, 'no rotation for ' + n);
    const c = CC.allPlayCheck(gameOf(rot), ps.map((p) => p.id), { league: 'cyo34' });
    assert.ok(c.ok, n + ' players: ' + JSON.stringify(c.issues.concat(c.size)));
    const counts = ps.map((p) => rot.filter((l) => l.includes(p.id)).length);
    assert.ok(Math.max(...counts) - Math.min(...counts) <= 1, n + ' players uneven');
  }
});

test('Q1 second half must be five new players when five have not played', () => {
  const ids = P(0, 1, 2, 3, 4, 5, 6, 7, 8, 9);
  const rot = [P(0, 1, 2, 3, 4), P(0, 5, 6, 7, 8), P(9, 1, 2, 3, 4), P(9, 5, 6, 7, 8), P(9, 1, 2, 3, 4), P(0, 5, 6, 7, 8), P(0, 1, 2, 3, 4), P(9, 5, 6, 7, 8)];
  const c = CC.allPlayCheck(gameOf(rot), ids, { league: 'cyo34' });
  const h2 = c.issues.find((x) => x.kind === 'h2new');
  assert.ok(h2 && h2.s === 1 && h2.ids.includes('p0'));
  assert.strictEqual(c.cells['1:p0'], 'bad');
});

test('Q1 second half must include everyone who has not played (7 players)', () => {
  const ids = P(0, 1, 2, 3, 4, 5, 6);
  const rot = [P(0, 1, 2, 3, 4), P(0, 1, 2, 3, 5), P(0, 1, 2, 3, 4), P(0, 1, 2, 3, 4), P(6, 4, 5, 0, 1), P(6, 4, 5, 2, 3), P(0, 1, 2, 3, 4), P(0, 1, 2, 3, 4)];
  const c = CC.allPlayCheck(gameOf(rot), ids, { league: 'cyo34' });
  const h2 = c.issues.find((x) => x.kind === 'h2must');
  assert.deepStrictEqual(h2.ids, ['p6']);
  assert.strictEqual(c.cells['1:p6'], 'must');
});

test('Q3 starts with anyone who sat all of Q1, and Q3 second half covers anyone short', () => {
  const ids = P(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11);
  const rot = [P(0, 1, 2, 3, 4), P(5, 6, 7, 8, 9), P(10, 11, 0, 1, 2), P(3, 4, 5, 6, 7), P(10, 0, 1, 2, 3), P(4, 5, 6, 7, 8), P(9, 10, 11, 0, 1), P(2, 3, 4, 5, 6)];
  const c = CC.allPlayCheck(gameOf(rot), ids, { league: 'cyo34' });
  const h3 = c.issues.find((x) => x.kind === 'h3must');
  assert.deepStrictEqual(h3.ids, ['p11']);
  const h4 = c.issues.find((x) => x.kind === 'h4must');
  assert.deepStrictEqual(h4.ids, ['p11']);
  assert.deepStrictEqual(c.short, ['p11']);
});

test('large-roster exception only opens in the 3rd/4th grade playoffs', () => {
  const ids = P(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10); // p0-p6 tracked, p7-p10 extra
  const rot = [P(0, 1, 2, 3, 4), P(5, 6, 0, 1, 2), P(7, 8, 9, 10, 3), P(7, 8, 9, 10, 4), P(3, 4, 5, 6, 7), P(8, 9, 10, 0, 1), P(2, 3, 4, 5, 6), P(0, 1, 2, 5, 6)];
  const reg = CC.allPlayCheck(gameOf(rot, { oppPlayers: 7 }), ids, { league: 'cyo34' });
  assert.ok(!reg.ok && !reg.exception);
  const po = CC.allPlayCheck(gameOf(rot, { oppPlayers: 7, playoff: true }), ids, { league: 'cyo34' });
  assert.ok(!po.ok && po.exception && po.exception.ok, JSON.stringify(po.exception));
  assert.strictEqual(po.exception.min, 2);
  const g56 = CC.allPlayCheck(gameOf(rot, { oppPlayers: 7 }), ids, { league: 'cyo56' });
  assert.ok(g56.exception && g56.exception.ok);
});

test('no league rules means no All-Play check', () => {
  const c = CC.allPlayCheck(state.games.exg4, state.games.exg4.present, { league: 'none' });
  assert.strictEqual(c.applies, false);
});

test('example games follow All-Play', () => {
  for (const g of Object.values(state.games)) {
    const c = CC.allPlayCheck(g, g.present, { league: 'cyo34' });
    assert.ok(c.ok, g.opponent + ' ' + JSON.stringify(c.issues));
  }
});

// ---------- positions ----------
test('positions: lineup shape rewards a point guard, two guards and two bigs', () => {
  const mk = (pos) => pos.map((x, i) => ({ id: 'q' + i, pos: x }));
  const ideal = CC.lineupShape(mk([['pg'], ['sg'], ['sg'], ['big'], ['big']]));
  const noPG = CC.lineupShape(mk([['sg'], ['sg'], ['sg'], ['big'], ['big']]));
  const allPG = CC.lineupShape(mk([['pg'], ['pg'], ['pg'], ['pg'], ['pg']]));
  assert.strictEqual(ideal.fit, 5);
  assert.ok(ideal.hasPG && ideal.hasBig && !noPG.hasPG);
  assert.ok(ideal.fit > noPG.fit && ideal.fit > allPG.fit);
  assert.strictEqual(CC.posLabel({ pos: ['big', 'pg', 'nope'] }), 'PG/Big');
});

test('positions: builders put a point guard and a big out every shift when they can', () => {
  const pos = [['pg'], ['pg', 'sg'], ['sg'], ['sg'], ['sg', 'big'], ['big'], ['big'], ['sg'], ['big'], [], ['sg'], ['big'], ['pg'], ['sg']];
  for (const n of [7, 9, 10, 14]) {
    const ps = pos.slice(0, n).map((x, i) => ({ ...roster[i % roster.length], id: 'p' + i, pos: x }));
    for (let seed = 1; seed <= 4; seed++) {
      const rot = CC.buildAllPlayRotation(ps, 5, {}, seed);
      assert.ok(CC.allPlayCheck(gameOf(rot), ps.map((p) => p.id), { league: 'cyo34' }).ok, 'legal ' + n);
      rot.forEach((l, i) => {
        const sh = CC.lineupShape(l.map((id) => ps.find((p) => p.id === id)));
        assert.ok(sh.hasPG && sh.hasBig, n + ' players, seed ' + seed + ', shift ' + i + ' is missing a PG or big');
      });
    }
  }
});

test('positions: the point guard takes the point in the formation', () => {
  const five = roster.slice(0, 5).map((p, i) => ({ ...p, pos: i === 4 ? ['pg'] : ['big'] }));
  const spots = CC.assignSpots(five, 'off', '5out');
  assert.strictEqual(spots[five[4].id].role, 'handler');
});

// ---------- group ratings ----------
test('fit report: ratings and fit marks find good and bad fits and pairs', () => {
  const ids = P(0, 1, 2, 3, 4, 5, 6, 7, 8, 9);
  const rot = [P(0, 1, 2, 3, 4), P(5, 6, 7, 8, 9), P(0, 1, 5, 6, 7), P(2, 3, 4, 8, 9), P(0, 1, 2, 8, 9), P(3, 4, 5, 6, 7), P(0, 1, 3, 5, 9), P(2, 4, 6, 7, 8)];
  const ratings = [4, 2, 4, 1, 4, 2, 3, 1];
  const g = gameOf(rot);
  g.shifts.forEach((t, i) => { t.rating = ratings[i]; });
  g.shifts[3].fit = { p2: -1 }; g.shifts[0].fit = { p0: 1 };
  const R = CC.fitReport([g]);
  assert.strictEqual(R.n, 8);
  assert.ok(R.players.p0.score > 0.3, 'p0 should be a good fit');
  assert.ok(R.players.p8.score < 0, 'p8 should be below average');
  assert.ok(R.pairs[CC.pairKey('p0', 'p1')].score > R.pairs[CC.pairKey('p8', 'p9')].score);
  assert.strictEqual(CC.ratingLabel(3.6), 'Great');
});

console.log(`\n${passed} tests passed`);
