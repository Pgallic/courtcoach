/* CourtCoach coaching model: skills, roles, formations, rotation builder, game math.
   Pure functions only, so they can be tested outside the page. */
var CC = (function () {
  'use strict';

  var SKILLS = [
    { k: 'drib', name: 'Dribbling', short: 'Dribble', levels: ['Looks down, loses it under pressure', 'Dribbles with strong hand while moving', 'Head up, uses both hands', 'Brings it up against pressure'] },
    { k: 'pass', name: 'Passing & catching', short: 'Pass', levels: ['Passes often get away', 'Short passes to an open teammate', 'Chest and bounce passes on target', 'Sees the open kid and hits them'] },
    { k: 'shoot', name: 'Shooting & layups', short: 'Shoot', levels: ['Still learning the form', 'Makes close shots sometimes', 'Good form, makes layups', 'Scores from several spots'] },
    { k: 'def', name: 'Defense', short: 'Defend', levels: ['Watches the ball, loses their player', 'Stays near their player', 'Stance, hands up, stays between player and basket', 'Stops drives and helps teammates'] },
    { k: 'reb', name: 'Rebounding', short: 'Rebound', levels: ['Waits for the ball to come down', 'Goes after balls close by', 'Jumps and grabs with two hands', 'Boxes out and wins most boards'] },
    { k: 'space', name: 'Spacing & spots', short: 'Spacing', levels: ['Bunches up near the ball', 'Finds a spot when reminded', 'Knows the spots and spreads out', 'Moves to get open, reads the play'] },
    { k: 'hustle', name: 'Hustle', short: 'Hustle', levels: ['Walks back on defense', 'Runs when the coach calls it', 'Sprints back, chases loose balls', 'Never stops, dives for loose balls'] },
    { k: 'conf', name: 'Confidence', short: 'Confidence', levels: ['Avoids the ball', 'Takes it when wide open', 'Wants the ball, shoots when open', 'Leads, calls for it, talks on court'] }
  ];
  var LEVELS = ['Learning', 'Getting it', 'Solid', 'Leader'];

  var SUPERPOWER = { drib: 'Ball wizard', pass: 'Playmaker', shoot: 'Bucket getter', def: 'Lockdown defender', reb: 'Board grabber', space: 'Spot finder', hustle: 'Energy engine', conf: 'Team leader' };
  var MISSION = { drib: 'Dribble with your eyes up', pass: 'Make 3 great passes every game', shoot: 'Practice your 1-2 layup steps', def: 'Stay between your player and the basket', reb: 'Find a body, then go get the ball', space: 'Find an open spot away from the ball', hustle: 'Sprint back every single time', conf: "Call for the ball when you're open" };

  var DRILLS = {
    drib: { name: 'Red light, green light dribble', how: 'Dribble on green, freeze on red. Eyes on the coach the whole time, then switch hands.' },
    pass: { name: 'Partner pass ladder', how: 'Partners take a step back after 3 good chest passes in a row, then bounce passes on the way back in.' },
    shoot: { name: 'Layup lines, both sides', how: 'Right side then left side. Everyone says "1-2-up" out loud for the steps.' },
    def: { name: 'Mirror slides', how: 'Partners face each other. The defender mirrors in a stance without crossing feet. 20 seconds, then switch.' },
    reb: { name: 'Box-out battles', how: 'Coach shoots. Find a body, sit on your heels to hold them off, then go grab the ball.' },
    space: { name: 'Spot ball', how: 'Cones on the 5 spots. Nobody can pass until every player is on a different cone.' },
    hustle: { name: 'Sprint-back race', how: 'After every shot, everyone races past half court. First one back earns a point for their group.' },
    conf: { name: 'Hot spot shooting', how: 'Each player picks a hot spot. The whole team counts and cheers every make.' }
  };

  var ROLES = {
    handler: { side: 'off', name: 'Ball Handler', w: { drib: 0.4, conf: 0.25, pass: 0.25, space: 0.1 }, tip: 'Bring it up with your head up and find the open teammate.' },
    wing: { side: 'off', name: 'Wing', w: { shoot: 0.35, space: 0.25, pass: 0.2, hustle: 0.2 }, tip: 'Stay wide and be ready to catch and shoot.' },
    post: { side: 'off', name: 'Post', w: { reb: 0.4, shoot: 0.2, hustle: 0.2, def: 0.2 }, tip: 'Hands up near the basket and crash for rebounds.' },
    top: { side: 'def', name: 'Top Defender', w: { hustle: 0.4, def: 0.4, conf: 0.2 }, tip: 'Hands up and pressure the ball.' },
    wingd: { side: 'def', name: 'Wing Defender', w: { def: 0.45, hustle: 0.3, reb: 0.25 }, tip: 'Slide with your player and stay between them and the basket.' },
    middle: { side: 'def', name: 'Paint Protector', w: { reb: 0.5, def: 0.3, hustle: 0.2 }, tip: 'Guard the paint, box out, grab the rebound.' }
  };
  var OFF_ROLES = ['handler', 'wing', 'post'];
  var DEF_ROLES = ['top', 'wingd', 'middle'];

  // Court coordinates: x = % of width, y = % of length (0 = half-court line, 100 = baseline).
  var FORMATIONS = {
    off: {
      '5out': { name: '5-Out', desc: 'Everyone spaced around the arc. Best for learning spacing.', spots: [[50, 35, 'handler', 'Point'], [17, 52, 'wing', 'Left wing'], [83, 52, 'wing', 'Right wing'], [9, 88, 'wing', 'Left corner'], [91, 88, 'wing', 'Right corner']] },
      '4out': { name: '4-Out 1-In', desc: 'Four on the outside, one player down low.', spots: [[50, 35, 'handler', 'Point'], [18, 54, 'wing', 'Left wing'], [82, 54, 'wing', 'Right wing'], [10, 88, 'wing', 'Left corner'], [62, 82, 'post', 'Low block']] },
      '212': { name: '2-1-2', desc: 'Two guards, a high post and two low posts. Easy spots to remember.', spots: [[35, 40, 'handler', 'Left guard'], [65, 40, 'wing', 'Right guard'], [50, 60, 'post', 'High post'], [34, 83, 'post', 'Left block'], [66, 83, 'post', 'Right block']] },
      '131': { name: '1-3-1', desc: 'Point up top, wings at the free-throw line, a high post, and one player running the baseline. Great against a 2-3 zone.', spots: [[50, 35, 'handler', 'Point'], [14, 60, 'wing', 'Left wing'], [86, 60, 'wing', 'Right wing'], [50, 62, 'post', 'High post'], [34, 89, 'post', 'Baseline']] }
    },
    def: {
      '23': { name: '2-3 Zone', desc: 'Two up top, three across the paint. Protects the basket.', spots: [[37, 60, 'top', 'Top left'], [63, 60, 'top', 'Top right'], [16, 84, 'wingd', 'Low left'], [84, 84, 'wingd', 'Low right'], [50, 82, 'middle', 'Middle']] },
      '122': { name: '1-2-2 Zone', desc: 'One chaser up top, two at the elbows, two on the blocks.', spots: [[50, 50, 'top', 'Top'], [29, 67, 'wingd', 'Left elbow'], [71, 67, 'wingd', 'Right elbow'], [33, 88, 'middle', 'Left block'], [67, 88, 'middle', 'Right block']] },
      'man': { name: 'Man-to-Man', desc: 'Everyone guards one player. Teaches stance and effort.', spots: [[50, 45, 'top', 'On the ball'], [25, 61, 'wingd', 'Left wing'], [75, 61, 'wingd', 'Right wing'], [15, 86, 'wingd', 'Left corner'], [57, 80, 'middle', 'Post']] }
    }
  };

  var FORM_ORDER = { off: ['5out', '4out', '212', '131'], def: ['23', '122', 'man'] };

  var EVENTS = {
    fg2: { label: 'Made 2', pts: 2, team: 'us', kind: 'score' },
    fg3: { label: 'Made 3', pts: 3, team: 'us', kind: 'score' },
    ft: { label: 'Free throw', pts: 1, team: 'us', kind: 'score' },
    miss: { label: 'Missed shot', pts: 0, team: 'us', kind: 'shot' },
    reb: { label: 'Rebound', pts: 0, team: 'us', kind: 'good' },
    stl: { label: 'Steal', pts: 0, team: 'us', kind: 'good' },
    ast: { label: 'Assist', pts: 0, team: 'us', kind: 'good' },
    hus: { label: 'Hustle play', pts: 0, team: 'us', kind: 'good' },
    to: { label: 'Turnover', pts: 0, team: 'us', kind: 'learn' },
    opp1: { label: 'They scored 1', pts: 1, team: 'them', kind: 'opp' },
    opp2: { label: 'They scored 2', pts: 2, team: 'them', kind: 'opp' },
    opp3: { label: 'They scored 3', pts: 3, team: 'them', kind: 'opp' }
  };

  // ---------- small helpers ----------
  function uid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function hashStr(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

  function latestEval(p) { return p && p.evals && p.evals.length ? p.evals[p.evals.length - 1] : null; }
  function firstEval(p) { return p && p.evals && p.evals.length ? p.evals[0] : null; }
  function rating(p, k) { var e = latestEval(p); var v = e && e.r ? e.r[k] : null; return typeof v === 'number' ? v : 2; }
  function isEvaluated(p) { return !!latestEval(p); }
  function strength(p) { var t = 0; for (var i = 0; i < SKILLS.length; i++) t += rating(p, SKILLS[i].k); return t / SKILLS.length; }
  function fit(p, roleKey) { var w = ROLES[roleKey].w, t = 0; for (var k in w) t += w[k] * rating(p, k); return t; }
  function bestRoles(p) {
    var off = OFF_ROLES.map(function (r) { return { r: r, f: fit(p, r) }; }).sort(function (a, b) { return b.f - a.f; });
    var def = DEF_ROLES.map(function (r) { return { r: r, f: fit(p, r) }; }).sort(function (a, b) { return b.f - a.f; });
    return { off: off, def: def };
  }
  function topSkill(p) {
    var best = null, bv = -1;
    SKILLS.forEach(function (s) { var v = rating(p, s.k); if (v > bv) { bv = v; best = s.k; } });
    return best;
  }

  // ---------- positions (set by the coach) ----------
  var POSITIONS = [
    { k: 'pg', name: 'Point guard', short: 'PG', nums: '1' },
    { k: 'sg', name: 'Shooting guard', short: 'SG', nums: '2–3' },
    { k: 'big', name: 'Big', short: 'Big', nums: '4–5' }
  ];
  var POS_KEYS = { pg: 1, sg: 1, big: 1 };
  function posOf(p) { return (p && Array.isArray(p.pos) ? p.pos : []).filter(function (k) { return POS_KEYS[k]; }); }
  function posLabel(p) { var ks = posOf(p); return POSITIONS.filter(function (q) { return ks.indexOf(q.k) >= 0; }).map(function (q) { return q.short; }).join('/'); }
  // How well a player covers a lineup slot: their own position fully, a neighbouring one partly.
  var SLOT_FIT = { pg: { pg: 1, sg: 0.45, big: 0 }, sg: { pg: 0.6, sg: 1, big: 0.35 }, big: { pg: 0, sg: 0.35, big: 1 } };
  function slotFit(p, slot) { var ks = posOf(p); if (!ks.length) return 0.5; var b = 0; ks.forEach(function (k) { b = Math.max(b, SLOT_FIT[slot][k]); }); return b; }
  var SLOTS = { 5: ['pg', 'sg', 'sg', 'big', 'big'], 4: ['pg', 'sg', 'sg', 'big'], 3: ['pg', 'sg', 'big'], 2: ['pg', 'big'], 1: ['pg'] };
  /* The lineup's shape: best total fit to point guard, two shooting guards and two bigs (0 to k),
     plus whether a real point guard and a real big are on the court. */
  function lineupShape(ps) {
    var k = ps.length, slots = SLOTS[k] || SLOTS[5].concat(Array(Math.max(0, k - 5)).fill('sg')), best = 0, used = [];
    (function rec(i, tot) {
      if (i === slots.length || i === k) { if (tot > best) best = tot; return; }
      for (var j = 0; j < k; j++) if (!used[j]) { used[j] = true; rec(i + 1, tot + slotFit(ps[j], slots[i])); used[j] = false; }
    })(0, 0);
    var hasPG = ps.some(function (p) { return posOf(p).indexOf('pg') >= 0; }), hasBig = ps.some(function (p) { return posOf(p).indexOf('big') >= 0; });
    return { fit: best, hasPG: hasPG, hasBig: hasBig, known: ps.filter(function (p) { return posOf(p).length; }).length };
  }
  function usesPositions(ps) { return ps.some(function (p) { return posOf(p).length; }); }
  /* Who gets the extra shift when shifts don't divide evenly (counts still differ by at most 1).
     Normally whoever played least lately; if point guards or bigs are too few to cover every shift,
     they get the extras first. */
  function extraOrder(order, total, base) {
    if (!usesPositions(order)) return order;
    var front = [], inFront = {};
    ['pg', 'big'].forEach(function (k) {
      var holders = order.filter(function (p) { return posOf(p).indexOf(k) >= 0; });
      var supply = holders.reduce(function (t, p) { return t + base + (inFront[p.id] ? 1 : 0); }, 0);
      holders.forEach(function (p) { if (supply < total && !inFront[p.id]) { inFront[p.id] = true; front.push(p); supply++; } });
    });
    return front.concat(order.filter(function (p) { return !inFront[p.id]; }));
  }
  function shapeScore(sh) { return 1.2 * sh.fit + (sh.hasPG ? 2.5 : 0) + (sh.hasBig ? 1.2 : 0); }
  // Keep enough point guard and big time for the shifts still to come. remAfter: shifts each kid has left.
  function reservePenalty(players, remAfter, after) {
    if (after <= 0) return 0;
    var pg = 0, big = 0;
    players.forEach(function (p) { var r = Math.min(Math.max(0, remAfter(p.id)), after), ks = posOf(p); if (ks.indexOf('pg') >= 0) pg += r; if (ks.indexOf('big') >= 0) big += r; });
    var hasPG = players.some(function (p) { return posOf(p).indexOf('pg') >= 0; }), hasBig = players.some(function (p) { return posOf(p).indexOf('big') >= 0; });
    return (hasPG && pg < after ? 3 * (after - pg) : 0) + (hasBig && big < after ? 1.5 * (after - big) : 0);
  }
  // Positions nudge where a kid stands in each formation spot.
  var ROLE_POS = { handler: { pg: 1, sg: 0.4 }, wing: { sg: 1, pg: 0.5, big: 0.3 }, post: { big: 1, sg: 0.3 }, top: { pg: 1, sg: 0.8 }, wingd: { sg: 1, pg: 0.5, big: 0.5 }, middle: { big: 1, sg: 0.2 } };
  function posBonus(p, role) { var m = ROLE_POS[role] || {}, b = 0; posOf(p).forEach(function (k) { b = Math.max(b, m[k] || 0); }); return b; }

  function nShifts(game) { return (game.quarters || 4) * (game.spq || 2); }
  function shiftLabel(game, i, long) {
    var spq = game.spq || 2, q = Math.floor(i / spq) + 1, part = i % spq;
    var qn = (game.quarters || 4) === 2 ? 'H' + q : 'Q' + q;
    if (spq === 1) return qn;
    var parts = spq === 2 ? (long ? ['1st half', '2nd half'] : ['a', 'b']) : (long ? ['1st third', '2nd third', '3rd third'] : ['a', 'b', 'c']);
    return long ? qn + ' · ' + parts[part] : qn + parts[part];
  }
  function lineupOf(game, i) { var s = game.shifts[i]; if (!s) return []; return (s.actual && s.actual.length ? s.actual : s.lineup) || []; }

  // ---------- positions ----------
  function permutations(arr) {
    if (arr.length <= 1) return [arr.slice()];
    var out = [];
    for (var i = 0; i < arr.length; i++) {
      var rest = arr.slice(0, i).concat(arr.slice(i + 1));
      var ps = permutations(rest);
      for (var j = 0; j < ps.length; j++) out.push([arr[i]].concat(ps[j]));
    }
    return out;
  }
  // Put each kid on the spot whose role suits them best (maximum total fit).
  function assignSpots(lineupPlayers, side, formKey) {
    var form = FORMATIONS[side][formKey] || FORMATIONS[side][FORM_ORDER[side][0]];
    var spots = form.spots.slice(0, Math.max(lineupPlayers.length, 0));
    var result = {};
    if (!lineupPlayers.length) return result;
    var n = Math.min(lineupPlayers.length, form.spots.length);
    var players = lineupPlayers.slice(0, n);
    var idx = []; for (var i = 0; i < n; i++) idx.push(i);
    var best = null, bestScore = -1;
    var perms = permutations(idx);
    for (var pi = 0; pi < perms.length; pi++) {
      var perm = perms[pi], sc = 0;
      for (var s = 0; s < n; s++) sc += fit(players[perm[s]], spots[s][2]) + 3 * posBonus(players[perm[s]], spots[s][2]);
      if (sc > bestScore + 1e-9) { bestScore = sc; best = perm; }
    }
    for (var s2 = 0; s2 < n; s2++) {
      var sp = spots[s2];
      result[players[best[s2]].id] = { x: sp[0], y: sp[1], role: sp[2], spot: sp[3] };
    }
    // Extra players beyond 5 (rare) get stacked near half court.
    for (var e = n; e < lineupPlayers.length; e++) result[lineupPlayers[e].id] = { x: 20 + e * 12, y: 20, role: null, spot: 'Extra' };
    return result;
  }
  function positionsFor(game, i, side, roster) {
    var byId = indexRoster(roster);
    var ids = lineupOf(game, i).filter(function (id) { return byId[id]; });
    var formKey = side === 'off' ? game.offForm : game.defForm;
    var base = assignSpots(ids.map(function (id) { return byId[id]; }), side, formKey);
    var shift = game.shifts[i] || {};
    var ov = (side === 'off' ? shift.offPos : shift.defPos) || {};
    ids.forEach(function (id) { if (ov[id]) { base[id] = Object.assign({}, base[id] || {}, { x: ov[id][0], y: ov[id][1], moved: true }); } });
    return base;
  }
  function indexRoster(roster) { var m = {}; (roster || []).forEach(function (p) { m[p.id] = p; }); return m; }

  // ---------- fairness ----------
  function shiftCounts(game, presentIds, useActual) {
    var c = {}; presentIds.forEach(function (id) { c[id] = 0; });
    for (var i = 0; i < nShifts(game); i++) {
      var l = useActual ? lineupOf(game, i) : ((game.shifts[i] || {}).lineup || []);
      l.forEach(function (id) { if (c[id] !== undefined) c[id]++; });
    }
    return c;
  }
  function fairness(game, presentIds, onCourt) {
    var counts = shiftCounts(game, presentIds, false);
    var vals = presentIds.map(function (id) { return counts[id]; });
    var total = nShifts(game) * Math.min(onCourt, presentIds.length);
    var target = presentIds.length ? total / presentIds.length : 0;
    var min = vals.length ? Math.min.apply(null, vals) : 0, max = vals.length ? Math.max.apply(null, vals) : 0;
    var filled = 0, complete = true;
    for (var i = 0; i < nShifts(game); i++) { var len = ((game.shifts[i] || {}).lineup || []).length; filled += len; if (len !== Math.min(onCourt, presentIds.length)) complete = false; }
    return { counts: counts, min: min, max: max, target: target, fair: max - min <= 1, complete: complete, filled: filled, total: total };
  }

  // ---------- rotation builder ----------
  function combos(arr, k, mustSet, cb) {
    var n = arr.length, pick = [];
    function rec(start) {
      if (pick.length === k) { cb(pick); return; }
      for (var i = start; i <= n - (k - pick.length); i++) { pick.push(arr[i]); rec(i + 1); pick.pop(); }
    }
    // put must-play players first and only choose the rest
    var must = arr.filter(function (p) { return mustSet[p.id]; });
    var rest = arr.filter(function (p) { return !mustSet[p.id]; });
    if (must.length >= k) { cb(must.slice(0, k)); return; }
    pick = must.slice();
    var need = k - must.length, m = rest.length, sel = [];
    function rec2(start) {
      if (sel.length === need) { cb(must.concat(sel)); return; }
      for (var i = start; i <= m - (need - sel.length); i++) { sel.push(rest[i]); rec2(i + 1); sel.pop(); }
    }
    rec2(0);
  }

  /* Build a fair rotation.
     players: present roster players. history: {id: shiftsPlayedRecently} (fewer => gets any extra shift).
     Rules: everyone's shift count differs by at most 1; every shift tries to have a ball handler and a rebounder;
     shift strength stays close to the team average so the strongest kids are not stacked; nobody sits twice in a row if avoidable. */
  function buildRotation(players, total, onCourt, history, seed) {
    var n = players.length, k = Math.min(onCourt, n);
    var shifts = [];
    if (!n) { for (var z = 0; z < total; z++) shifts.push([]); return shifts; }
    if (n <= onCourt) { for (var a = 0; a < total; a++) shifts.push(players.map(function (p) { return p.id; })); return shifts; }
    var rand = rng(seed || 7);
    var slots = total * k, base = Math.floor(slots / n), extra = slots - base * n;
    var order = players.slice().sort(function (p, q) {
      var hp = (history && history[p.id]) || 0, hq = (history && history[q.id]) || 0;
      if (hp !== hq) return hp - hq;
      return hashStr(p.id + seed) - hashStr(q.id + seed);
    });
    order = extraOrder(order, total, base);
    var quota = {}; order.forEach(function (p, i) { quota[p.id] = base + (i < extra ? 1 : 0); });
    var rem = Object.assign({}, quota);
    var teamStr = players.reduce(function (t, p) { return t + strength(p); }, 0) / n;
    var hf = {}, pf = {}; players.forEach(function (p) { hf[p.id] = fit(p, 'handler'); pf[p.id] = Math.max(fit(p, 'post'), fit(p, 'middle')); });
    var hfSorted = players.map(function (p) { return hf[p.id]; }).sort(function (x, y) { return y - x; });
    var handlerBar = hfSorted[Math.min(hfSorted.length - 1, Math.max(1, Math.round(n / 3)))];
    var sat = {}; // id -> sat previous shift
    var usePos = usesPositions(players);
    for (var s = 0; s < total; s++) {
      var left = total - s;
      var cands = players.filter(function (p) { return rem[p.id] > 0; });
      var must = {}; cands.forEach(function (p) { if (rem[p.id] >= left) must[p.id] = true; });
      var best = null, bestScore = -Infinity;
      combos(cands, Math.min(k, cands.length), must, function (pick) {
        var sc = 0, str = 0, maxH = 0, maxP = 0, ids = {}, nH = 0;
        for (var i = 0; i < pick.length; i++) {
          var p = pick[i]; ids[p.id] = true; if (hf[p.id] >= handlerBar) nH++;
          sc += 3 * (rem[p.id] / left);
          str += strength(p); if (hf[p.id] > maxH) maxH = hf[p.id]; if (pf[p.id] > maxP) maxP = pf[p.id];
        }
        str /= pick.length;
        sc -= 4 * Math.abs(str - teamStr);
        if (usePos) sc += shapeScore(lineupShape(pick)) - reservePenalty(players, function (id) { return rem[id] - (ids[id] ? 1 : 0); }, left - 1);
        else {
          sc += maxH >= handlerBar ? 2.5 : 0;
          if (nH > 1) sc -= 0.8 * (nH - 1); // spread the ball handlers out
          sc += 0.6 * maxP;
        }
        cands.forEach(function (p) { if (!ids[p.id] && sat[p.id]) sc -= 2.0; });
        sc += rand() * 0.05;
        if (sc > bestScore) { bestScore = sc; best = pick.slice(); }
      });
      if (!best) best = cands.slice(0, k);
      var chosen = {}; best.forEach(function (p) { chosen[p.id] = true; rem[p.id]--; });
      players.forEach(function (p) { sat[p.id] = !chosen[p.id]; });
      shifts.push(best.map(function (p) { return p.id; }));
    }
    return shifts;
  }

  // ---------- league rules: CYO All-Play ----------
  /* CYO basketball (rules dated 10/07/26). Quarters 1 and 3 are All-Play periods, each split into two
     half-periods with a mandatory sub near the midpoint. In a 4-quarter, 2-shifts-per-quarter game those
     are shifts 0 and 1 (Q1) and 4 and 5 (Q3). */
  var LEAGUES = {
    none: { key: 'none', name: 'No league rules', short: 'Fair play' },
    cyo34: { key: 'cyo34', name: 'CYO 3rd/4th grade', short: 'CYO 3/4', grade: '34', qMin: 7, exception: 'playoffs', lopsided: 20 },
    cyo56: { key: 'cyo56', name: 'CYO 5th/6th grade', short: 'CYO 5/6', grade: '56', qMin: 7, exception: 'always', lopsided: 25 },
    cyo78: { key: 'cyo78', name: 'CYO 7th/8th grade', short: 'CYO 7/8', grade: '78', qMin: 8, exception: 'always', lopsided: 30 }
  };
  var LEAGUE_ORDER = ['cyo34', 'cyo56', 'cyo78', 'none'];
  var AP = [0, 1, 4, 5];
  function leagueOf(key) { return LEAGUES[key] || LEAGUES.none; }
  // Minimum All-Play half-periods per player, by eligible players present.
  function allPlayMin(n) { return n <= 6 ? 3 : n <= 10 ? 2 : 1; }
  function allPlayFits(game) { return (game.quarters || 4) === 4 && (game.spq || 2) === 2; }
  function isAllPlayShift(game, i) { return allPlayFits(game) && AP.indexOf(i) >= 0; }
  // The large-roster exception: always for 5/6 and 7/8, playoffs only for 3/4.
  function exceptionOpen(league, game) { return !!league.grade && (league.exception === 'always' || !!(game && game.playoff)); }

  function countIn(L, shiftIdxs, ids) {
    var c = {}; ids.forEach(function (id) { c[id] = 0; });
    shiftIdxs.forEach(function (s) { (L[s] || []).forEach(function (id) { if (c[id] !== undefined) c[id]++; }); });
    return c;
  }

  /* Check the mandatory substitution pattern and the minimum for one group of tracked players.
     L: 8 lineups. T: tracked ids. Marks are only given once the shifts they depend on are full,
     so a half-built plan isn't covered in warnings. */
  function apEval(L, T, min, k) {
    var issues = [], cells = {}, inT = {};
    T.forEach(function (id) { inT[id] = true; });
    function on(s, id) { return (L[s] || []).indexOf(id) >= 0; }
    function full(s) { return (L[s] || []).length >= k; }
    function must(s, ids, kind) {
      var miss = ids.filter(function (id) { return !on(s, id); });
      miss.forEach(function (id) { cells[s + ':' + id] = 'must'; });
      if (miss.length) issues.push({ s: s, kind: kind, ids: miss });
    }
    function onlyFrom(s, allowed, kind) {
      var ok = {}; allowed.forEach(function (id) { ok[id] = true; });
      var bad = (L[s] || []).filter(function (id) { return !ok[id]; });
      bad.forEach(function (id) { cells[s + ':' + id] = 'bad'; });
      if (bad.length) issues.push({ s: s, kind: kind, ids: bad, from: allowed });
    }
    // Q1 second half: five new players if five haven't played, otherwise everyone who hasn't.
    if (full(0)) {
      var unplayed = T.filter(function (id) { return !on(0, id); });
      if (unplayed.length >= k) onlyFrom(1, (L[1] || []).filter(function (id) { return !on(0, id); }).concat(unplayed.filter(function (id) { return !on(1, id); })), 'h2new');
      else must(1, unplayed, 'h2must');
    }
    // Q3 first half: anyone who sat all of Q1 starts.
    if (full(0) && full(1)) {
      var notQ1 = T.filter(function (id) { return !on(0, id) && !on(1, id); });
      if (notQ1.length <= k) must(4, notQ1, 'h3must');
      else onlyFrom(4, notQ1, 'h3only');
    }
    // Q3 second half: anyone still short of the minimum goes in.
    if (full(0) && full(1) && full(4)) {
      var c3 = countIn(L, [0, 1, 4], T);
      var short3 = T.filter(function (id) { return c3[id] < min; });
      if (short3.length <= k) must(5, short3, 'h4must');
      else onlyFrom(5, short3, 'h4only');
    }
    var counts = countIn(L, AP, T);
    var complete = AP.every(full);
    var short = complete ? T.filter(function (id) { return counts[id] < min; }) : [];
    if (short.length) issues.push({ s: null, kind: 'short', ids: short });
    return { issues: issues, cells: cells, counts: counts, short: short, complete: complete };
  }

  /* Full All-Play check for a game.
     opts: { league, onCourt, useActual, upTo } (upTo: only count shifts up to this index, for live games). */
  function allPlayCheck(game, presentIds, opts) {
    opts = opts || {};
    var league = leagueOf(opts.league);
    if (!league.grade) return { applies: false, league: league };
    if (!allPlayFits(game)) return { applies: false, unfit: true, league: league };
    var pres = {}; presentIds.forEach(function (id) { pres[id] = true; });
    var n = presentIds.length, k = Math.min(opts.onCourt || 5, n);
    var L = [];
    for (var s = 0; s < 8; s++) {
      var l = opts.useActual ? lineupOf(game, s) : ((game.shifts[s] || {}).lineup || []);
      if (opts.upTo !== undefined && s > opts.upTo) l = [];
      L.push(l.filter(function (id) { return pres[id]; }));
    }
    var min = allPlayMin(n);
    var base = apEval(L, presentIds, min, k);
    var size = [];
    if (!opts.useActual) for (var i = 0; i < 8; i++) if (L[i].length !== k) size.push({ s: i, kind: L[i].length > k ? 'over' : 'under', n: L[i].length });
    var res = { applies: true, league: league, n: n, k: k, min: min, counts: base.counts, issues: base.issues, cells: base.cells, short: base.short, complete: base.complete, size: size, few: n < 5, ok: !base.issues.length && !size.length && n >= 5 };
    // Large-roster exception: track All-Play only for as many players as the other team has.
    var m = parseInt(game.oppPlayers, 10);
    if (exceptionOpen(league, game) && m >= 5 && m < n) {
      var ex = { m: m, min: allPlayMin(m), ok: false };
      if (base.issues.length && base.complete) {
        var best = null, tries = 0;
        var idsArr = presentIds.slice(), pick = [];
        var rec = function (start) {
          if (best && !best.issues.length) return;
          if (tries > 20000) return;
          if (pick.length === m) {
            tries++;
            var e = apEval(L, pick.slice(), ex.min, k);
            var tracked = {}; pick.forEach(function (id) { tracked[id] = true; });
            var idle = idsArr.filter(function (id) { return !tracked[id] && !L.some(function (x) { return x.indexOf(id) >= 0; }); });
            if (idle.length) e.issues = e.issues.concat([{ s: null, kind: 'extraNone', ids: idle }]);
            if (!best || e.issues.length < best.issues.length) best = { issues: e.issues, tracked: pick.slice() };
            return;
          }
          for (var j = start; j <= idsArr.length - (m - pick.length); j++) { pick.push(idsArr[j]); rec(j + 1); pick.pop(); }
        };
        rec(0);
        if (best) { ex.ok = !best.issues.length; ex.tracked = best.tracked; ex.issues = best.issues; }
      }
      res.exception = ex;
    }
    return res;
  }

  /* Build a rotation that follows CYO All-Play and keeps everyone's total shifts within 1.
     Searches shift by shift: only lineups that satisfy the sub pattern and can still reach every
     minimum are considered, ranked with the same balance goals as buildRotation. */
  function buildAllPlayRotation(players, onCourt, history, seed) {
    var total = 8, n = players.length, k = Math.min(onCourt, n);
    if (!n) return [[], [], [], [], [], [], [], []];
    if (n <= k) { var all = players.map(function (p) { return p.id; }), out = []; for (var a = 0; a < total; a++) out.push(all.slice()); return out; }
    var rand = rng(seed || 7), min = allPlayMin(n);
    var slots = total * k, base = Math.floor(slots / n), extra = slots - base * n;
    var order = players.slice().sort(function (p, q) {
      var hp = (history && history[p.id]) || 0, hq = (history && history[q.id]) || 0;
      if (hp !== hq) return hp - hq;
      return hashStr(p.id + seed) - hashStr(q.id + seed);
    });
    order = extraOrder(order, total, base);
    var quota = {}; order.forEach(function (p, i) { quota[p.id] = base + (i < extra ? 1 : 0); });
    var str = {}, hf = {}, pf = {};
    players.forEach(function (p) { str[p.id] = strength(p); hf[p.id] = fit(p, 'handler'); pf[p.id] = Math.max(fit(p, 'post'), fit(p, 'middle')); });
    var teamStr = players.reduce(function (t, p) { return t + str[p.id]; }, 0) / n;
    var hfSorted = players.map(function (p) { return hf[p.id]; }).sort(function (x, y) { return y - x; });
    var handlerBar = hfSorted[Math.min(hfSorted.length - 1, Math.max(1, Math.round(n / 3)))];
    var ids = players.map(function (p) { return p.id; });
    var lineups = [];
    (function gen(start, pick) {
      if (pick.length === k) { lineups.push(pick.slice()); return; }
      for (var i = start; i <= n - (k - pick.length); i++) { pick.push(ids[i]); gen(i + 1, pick); pick.pop(); }
    })(0, []);
    var usePos = usesPositions(players), byPid = indexRoster(players), shapeOf = {};
    if (usePos) lineups.forEach(function (lu) { shapeOf[lu.join('|')] = shapeScore(lineupShape(lu.map(function (id) { return byPid[id]; }))); });
    var isPos = function (id, k2) { return posOf(byPid[id]).indexOf(k2) >= 0; };
    var teamHas = { pg: ids.some(function (id) { return isPos(id, 'pg'); }), big: ids.some(function (id) { return isPos(id, 'big'); }) };
    // How short a forced group (plus `free` open spots) is of a point guard and a big.
    function forcedGap(group, free) {
      var need = [];
      if (teamHas.pg && !group.some(function (id) { return isPos(id, 'pg'); })) need.push(3);
      if (teamHas.big && !group.some(function (id) { return isPos(id, 'big'); })) need.push(1.5);
      need.sort(function (a, b) { return b - a; });
      return need.slice(free).reduce(function (t, v) { return t + v; }, 0);
    }
    var apLeftAfter = [3, 2, 2, 2, 1, 0, 0, 0];
    var L = [], nodes = 0;

    function rem(id) { var used = 0; for (var s = 0; s < L.length; s++) if (L[s].indexOf(id) >= 0) used++; return quota[id] - used; }
    function apc(id) { var c = 0; AP.forEach(function (s) { if (L[s] && L[s].indexOf(id) >= 0) c++; }); return c; }
    function onS(s, id) { return L[s].indexOf(id) >= 0; }

    function candidates(s) {
      var left = total - s, R = apLeftAfter[s], isAP = AP.indexOf(s) >= 0;
      var R0 = function (id) { return R + (isAP ? 1 : 0); };
      var r = {}, c = {}, mustIn = {}, only = null, need = 0;
      ids.forEach(function (id) { r[id] = rem(id); c[id] = apc(id); if (r[id] >= left) mustIn[id] = true; });
      if (s === 1) {
        var un = ids.filter(function (id) { return !onS(0, id); });
        if (un.length >= k) { only = {}; un.forEach(function (id) { only[id] = true; }); } else un.forEach(function (id) { mustIn[id] = true; });
      }
      if (s === 4) {
        var nq = ids.filter(function (id) { return !onS(0, id) && !onS(1, id); });
        if (nq.length <= k) nq.forEach(function (id) { mustIn[id] = true; }); else { only = {}; nq.forEach(function (id) { only[id] = true; }); }
      }
      if (s === 5) ids.forEach(function (id) { if (c[id] < min) mustIn[id] = true; });
      var out = [];
      for (var li = 0; li < lineups.length; li++) {
        var lu = lineups[li], inL = {}, ok = true;
        for (var a = 0; a < lu.length; a++) { var id = lu[a]; inL[id] = true; if (r[id] <= 0 || (only && !only[id])) { ok = false; break; } }
        if (!ok) continue;
        for (var mid in mustIn) if (!inL[mid]) { ok = false; break; }
        if (!ok) continue;
        // Can every player still reach the All-Play minimum and stay within their shift quota?
        var sumNeed = 0;
        for (var b = 0; b < ids.length; b++) {
          var pid = ids[b], cc = c[pid] + (isAP && inL[pid] ? 1 : 0), rr = r[pid] - (inL[pid] ? 1 : 0);
          var nd = Math.max(0, min - cc);
          if (nd > R || nd > rr) { ok = false; break; }
          sumNeed += nd;
        }
        if (!ok || sumNeed > k * R) continue;
        // Score with the same balance goals as the plain builder.
        var sc = 0, st = 0, maxH = 0, maxP = 0, nH = 0;
        for (var d = 0; d < lu.length; d++) {
          var q = lu[d];
          if (hf[q] >= handlerBar) nH++;
          sc += 3 * (r[q] / left);
          if (isAP) sc += 2 * (Math.max(0, min - c[q]) / R0(q));
          st += str[q]; if (hf[q] > maxH) maxH = hf[q]; if (pf[q] > maxP) maxP = pf[q];
        }
        st /= lu.length;
        sc -= 4 * Math.abs(st - teamStr);
        if (usePos) {
          sc += shapeOf[lu.join('|')] - reservePenalty(players, function (id) { return r[id] - (inL[id] ? 1 : 0); }, left - 1);
          // All-Play forces some lineups: with 10+ players Q1's second half is five new kids, and whoever
          // sits all of Q1 starts Q3. Leave a point guard and a big for those forced groups.
          if (s === 0 && n - k >= k) sc -= forcedGap(ids.filter(function (id) { return !inL[id]; }), 0);
          if (s === 1) { var sitters = ids.filter(function (id) { return !inL[id] && !onS(0, id); }); if (sitters.length && sitters.length <= k) sc -= forcedGap(sitters, k - sitters.length); }
        } else {
          sc += maxH >= handlerBar ? 2.5 : 0;
          if (nH > 1) sc -= 0.8 * (nH - 1);
          sc += 0.6 * maxP;
        }
        if (s > 0) ids.forEach(function (x) { if (!inL[x] && !onS(s - 1, x) && r[x] > 0) sc -= 2.0; });
        sc += rand() * 0.05;
        out.push({ lu: lu, sc: sc });
      }
      out.sort(function (x, y) { return y.sc - x.sc; });
      return out;
    }
    function dfs(s) {
      if (s === total) return true;
      if (++nodes > 600) return false;
      var cands = candidates(s);
      for (var i = 0; i < cands.length && i < 5; i++) {
        L.push(cands[i].lu);
        if (dfs(s + 1)) return true;
        L.pop();
      }
      return false;
    }
    if (dfs(0)) return L.map(function (l) { return l.slice(); });
    return null;
  }

  // ---------- coach's group ratings: who fits with whom ----------
  var GROUP_RATINGS = [{ v: 1, k: 'rough', label: 'Rough' }, { v: 2, k: 'okay', label: 'Okay' }, { v: 3, k: 'good', label: 'Good' }, { v: 4, k: 'great', label: 'Great' }];
  function ratingLabel(avg) { var r = GROUP_RATINGS[Math.max(0, Math.min(3, Math.round(avg) - 1))]; return r ? r.label : ''; }
  function pairKey(a, b) { return a < b ? a + '|' + b : b + '|' + a; }
  /* Pull every rated shift out of the games (rating 1-4 on the shift, optional fit marks per kid:
     +1 good fit, -1 not a fit). Scores are shrunk toward zero so one shift doesn't decide anything. */
  function fitReport(games) {
    var obs = [];
    (games || []).forEach(function (g) {
      (g.shifts || []).forEach(function (t, i) {
        if (!t || !t.rating) return;
        var lu = lineupOf(g, i); if (!lu.length) return;
        obs.push({ g: g, i: i, r: t.rating, lu: lu, fit: t.fit || {}, note: t.rnote || '' });
      });
    });
    var mean = obs.length ? obs.reduce(function (t, o) { return t + o.r; }, 0) / obs.length : 2.5;
    var players = {}, pairs = {}, groups = {};
    obs.forEach(function (o) {
      var d = o.r - mean;
      o.lu.forEach(function (id, a) {
        var P = players[id] || (players[id] = { id: id, n: 0, sum: 0, dev: 0, good: 0, bad: 0 });
        P.n++; P.sum += o.r; P.dev += d;
        if (o.fit[id] > 0) P.good++; else if (o.fit[id] < 0) P.bad++;
        for (var b = a + 1; b < o.lu.length; b++) {
          var k = pairKey(id, o.lu[b]);
          var Q = pairs[k] || (pairs[k] = { ids: k.split('|'), n: 0, sum: 0, dev: 0 });
          Q.n++; Q.sum += o.r; Q.dev += d;
        }
      });
      var gk = o.lu.slice().sort().join('|');
      var G = groups[gk] || (groups[gk] = { ids: o.lu.slice(), n: 0, sum: 0, notes: [], at: [] });
      G.n++; G.sum += o.r; G.at.push({ g: o.g, i: o.i }); if (o.note) G.notes.push(o.note);
    });
    Object.keys(players).forEach(function (k) { var P = players[k]; P.avg = P.sum / P.n; P.score = (P.dev + 0.8 * (P.good - P.bad)) / (P.n + 1); });
    Object.keys(pairs).forEach(function (k) { var Q = pairs[k]; Q.avg = Q.sum / Q.n; Q.score = Q.dev / (Q.n + 1); });
    Object.keys(groups).forEach(function (k) { groups[k].avg = groups[k].sum / groups[k].n; });
    return { n: obs.length, mean: mean, players: players, pairs: pairs, groups: groups };
  }

  // ---------- game math ----------
  function emptyLine() { return { pts: 0, fgm: 0, fga: 0, ftm: 0, fta: 0, reb: 0, stl: 0, ast: 0, hus: 0, to: 0, shifts: 0, pm: 0, onUs: 0, onThem: 0 }; }
  function analyzeGame(game) {
    var N = nShifts(game);
    var shiftScore = []; for (var i = 0; i < N; i++) shiftScore.push({ us: 0, them: 0 });
    var players = {}, teamUnassigned = 0;
    function P(id) { if (!players[id]) players[id] = emptyLine(); return players[id]; }
    (game.events || []).forEach(function (e) {
      var def = EVENTS[e.t]; if (!def) return;
      var ss = shiftScore[e.s] || (shiftScore[e.s] = { us: 0, them: 0 });
      if (def.team === 'them') { ss.them += def.pts; return; }
      ss.us += def.pts;
      if (!e.p) { if (def.pts) teamUnassigned += def.pts; return; }
      var l = P(e.p);
      if (e.t === 'fg2' || e.t === 'fg3') { l.fgm++; l.fga++; l.pts += def.pts; }
      else if (e.t === 'ft') { l.ftm++; l.fta++; l.pts += 1; }
      else if (e.t === 'miss') { l.fga++; }
      else if (l[e.t] !== undefined) l[e.t]++;
    });
    var lineups = {}, pairs = {};
    var played = 0;
    for (var s = 0; s < N; s++) {
      var ids = lineupOf(game, s);
      var sc = shiftScore[s];
      var hasPlay = game.status === 'final' || (game.status === 'live' && s <= (game.cur || 0));
      if (!ids.length || !hasPlay) continue;
      played++;
      var diff = sc.us - sc.them;
      ids.forEach(function (id) { var l = P(id); l.shifts++; l.pm += diff; l.onUs += sc.us; l.onThem += sc.them; });
      var key = ids.slice().sort().join('|');
      var L = lineups[key] || (lineups[key] = { ids: ids.slice().sort(), shifts: [], us: 0, them: 0, pm: 0 });
      L.shifts.push(s); L.us += sc.us; L.them += sc.them; L.pm += diff;
      for (var a = 0; a < ids.length; a++) for (var b = a + 1; b < ids.length; b++) {
        var pk = [ids[a], ids[b]].sort().join('|');
        var PR = pairs[pk] || (pairs[pk] = { ids: [ids[a], ids[b]].sort(), shifts: 0, us: 0, them: 0, pm: 0 });
        PR.shifts++; PR.us += sc.us; PR.them += sc.them; PR.pm += diff;
      }
    }
    var us = 0, them = 0; shiftScore.forEach(function (x) { us += x.us; them += x.them; });
    var byQuarter = []; var spq = game.spq || 2;
    for (var q = 0; q < (game.quarters || 4); q++) { var u = 0, t = 0; for (var j = 0; j < spq; j++) { var x = shiftScore[q * spq + j]; if (x) { u += x.us; t += x.them; } } byQuarter.push({ us: u, them: t }); }
    return { shiftScore: shiftScore, players: players, lineups: Object.keys(lineups).map(function (k) { return lineups[k]; }), pairs: Object.keys(pairs).map(function (k) { return pairs[k]; }), us: us, them: them, byQuarter: byQuarter, teamUnassigned: teamUnassigned, shiftsPlayed: played };
  }

  function analyzeSeason(games) {
    var finals = games.filter(function (g) { return g.status === 'final'; }).sort(function (a, b) { return (a.date || '').localeCompare(b.date || ''); });
    var players = {}, pairs = {}, lineups = {}, record = { w: 0, l: 0, t: 0 }, pf = 0, pa = 0;
    var perGame = [];
    finals.forEach(function (g) {
      var A = analyzeGame(g); perGame.push({ game: g, a: A });
      pf += A.us; pa += A.them;
      if (A.us > A.them) record.w++; else if (A.us < A.them) record.l++; else record.t++;
      Object.keys(A.players).forEach(function (id) {
        var src = A.players[id], dst = players[id] || (players[id] = Object.assign(emptyLine(), { games: 0, gameLines: [] }));
        for (var k in src) if (typeof src[k] === 'number') dst[k] += src[k];
        dst.games++; dst.gameLines.push({ gameId: g.id, date: g.date, opp: g.opponent, line: src });
      });
      (g.present || []).forEach(function (id) { var d = players[id] || (players[id] = Object.assign(emptyLine(), { games: 0, gameLines: [] })); d.attended = (d.attended || 0) + 1; });
      A.pairs.forEach(function (p) { var k = p.ids.join('|'); var d = pairs[k] || (pairs[k] = { ids: p.ids, shifts: 0, us: 0, them: 0, pm: 0 }); d.shifts += p.shifts; d.us += p.us; d.them += p.them; d.pm += p.pm; });
      A.lineups.forEach(function (p) { var k = p.ids.join('|'); var d = lineups[k] || (lineups[k] = { ids: p.ids, shifts: 0, us: 0, them: 0, pm: 0 }); d.shifts += p.shifts.length; d.us += p.us; d.them += p.them; d.pm += p.pm; });
    });
    return { games: finals, perGame: perGame, players: players, pairs: Object.keys(pairs).map(function (k) { return pairs[k]; }), lineups: Object.keys(lineups).map(function (k) { return lineups[k]; }), record: record, pf: pf, pa: pa };
  }

  // Badges kids can earn in a single game (positive only).
  var BADGES = [
    { k: 'glass', name: 'Glass Cleaner', test: function (l) { return l.reb >= 3; }, desc: '3+ rebounds in a game' },
    { k: 'pick', name: 'Pickpocket', test: function (l) { return l.stl >= 2; }, desc: '2+ steals in a game' },
    { k: 'mate', name: 'Great Teammate', test: function (l) { return l.ast >= 2; }, desc: '2+ assists in a game' },
    { k: 'hustle', name: 'Hustle Hero', test: function (l) { return l.hus >= 2; }, desc: '2+ hustle plays in a game' },
    { k: 'bucket', name: 'Bucket Getter', test: function (l) { return l.fgm >= 2; }, desc: '2+ baskets in a game' },
    { k: 'shooter', name: 'Brave Shooter', test: function (l) { return l.fga >= 3; }, desc: 'Took 3+ shots in a game' }
  ];
  function badgesFor(seasonLine) {
    var out = {};
    if (!seasonLine) return [];
    (seasonLine.gameLines || []).forEach(function (gl) { BADGES.forEach(function (b) { if (b.test(gl.line)) out[b.k] = (out[b.k] || 0) + 1; }); });
    if (seasonLine.gameLines && seasonLine.gameLines.some(function (gl) { return gl.line.fgm > 0; })) out.first = out.first || 1;
    return BADGES.filter(function (b) { return out[b.k]; }).map(function (b) { return { k: b.k, name: b.name, desc: b.desc, n: out[b.k] }; });
  }

  // Practice focus: lowest skill, nudged by what the stats show.
  function practiceFocus(p, seasonLine) {
    var scores = {};
    SKILLS.forEach(function (s) { scores[s.k] = rating(p, s.k); });
    if (seasonLine && seasonLine.games) {
      var g = seasonLine.games;
      if (seasonLine.to / g >= 2) scores.drib -= 0.6, scores.pass -= 0.3;
      if (seasonLine.fga / g < 1) scores.conf -= 0.4;
      if (seasonLine.fga >= 4 && seasonLine.fgm / Math.max(1, seasonLine.fga) < 0.2) scores.shoot -= 0.4;
      if (seasonLine.reb / g < 0.5) scores.reb -= 0.2;
    }
    var ks = SKILLS.map(function (s) { return s.k; }).sort(function (a, b) { return scores[a] - scores[b]; });
    return ks[0];
  }
  function teamFocus(roster, season) {
    var avg = {};
    SKILLS.forEach(function (s) { var t = 0; roster.forEach(function (p) { t += rating(p, s.k); }); avg[s.k] = roster.length ? t / roster.length : 2; });
    var adj = Object.assign({}, avg);
    if (season && season.games.length) {
      var G = season.games.length, tot = emptyLine();
      Object.keys(season.players).forEach(function (id) { var l = season.players[id]; for (var k in tot) if (typeof l[k] === 'number') tot[k] += l[k]; });
      if (tot.to / G >= 8) { adj.drib -= 0.4; adj.pass -= 0.3; }
      if (tot.ast / G < 3) { adj.pass -= 0.2; adj.space -= 0.2; }
      if (tot.reb / G < 10) adj.reb -= 0.3;
      if (tot.fga && tot.fgm / tot.fga < 0.25) adj.shoot -= 0.2;
    }
    var order = SKILLS.map(function (s) { return s.k; }).sort(function (a, b) { return adj[a] - adj[b]; });
    return { avg: avg, order: order };
  }

  // Example data generator so the app opens in a realistic working state.
  function exampleState() {
    var r = rng(20261114);
    var names = [['Harper', '1', 'girl-1'], ['Nora', '4', 'girl-5'], ['Quinn', '7', 'girl-2'], ['Gemma', '10', 'girl-3'], ['Rose', '12', 'girl-4'], ['Lila', '15', 'girl-2'], ['Maya', '22', 'girl-3'], ['Ava', '24', 'girl-1'], ['Zoe', '30', 'girl-5']];
    var profiles = [
      { drib: 4, pass: 3, shoot: 3, def: 2, reb: 2, space: 3, hustle: 3, conf: 4 },
      { drib: 3, pass: 3, shoot: 2, def: 3, reb: 2, space: 3, hustle: 4, conf: 3 },
      { drib: 2, pass: 2, shoot: 3, def: 2, reb: 3, space: 2, hustle: 2, conf: 2 },
      { drib: 2, pass: 2, shoot: 2, def: 3, reb: 4, space: 2, hustle: 3, conf: 2 },
      { drib: 1, pass: 2, shoot: 2, def: 2, reb: 3, space: 1, hustle: 3, conf: 1 },
      { drib: 2, pass: 3, shoot: 2, def: 3, reb: 2, space: 3, hustle: 2, conf: 2 },
      { drib: 1, pass: 1, shoot: 1, def: 2, reb: 2, space: 2, hustle: 4, conf: 2 },
      { drib: 3, pass: 2, shoot: 3, def: 2, reb: 2, space: 2, hustle: 2, conf: 3 },
      { drib: 2, pass: 2, shoot: 1, def: 4, reb: 3, space: 2, hustle: 3, conf: 2 }
    ];
    var early = '2026-10-04', recent = '2026-11-08';
    var roster = names.map(function (n, i) {
      var later = profiles[i], before = {};
      Object.keys(later).forEach(function (k) { before[k] = Math.max(1, later[k] - (r() < 0.35 ? 1 : 0)); });
      return { id: 'ex' + i, name: n[0], number: n[1], avatarId: n[2], evals: [{ date: early, r: before }, { date: recent, r: later }] };
    });
    var team = { name: 'Wildcats', season: 'Winter 2026', settings: { onCourt: 5, quarters: 4, spq: 2 }, roster: roster, updatedAt: 1 };
    function mkGame(id, opp, date, seed, present) {
      var g = { id: id, opponent: opp, date: date, status: 'plan', quarters: 4, spq: 2, offForm: '5out', defForm: '23', present: present, shifts: [], tips: {}, events: [], cur: 0, notes: '', updatedAt: 1 };
      var ps = roster.filter(function (p) { return present.indexOf(p.id) >= 0; });
      var rot = buildAllPlayRotation(ps, 5, {}, seed) || buildRotation(ps, 8, 5, {}, seed);
      g.shifts = rot.map(function (l) { return { lineup: l, note: '' }; });
      return g;
    }
    function simulate(g, seed, oppStrength) {
      var rr = rng(seed), t = 0;
      var byId = indexRoster(roster);
      for (var s = 0; s < 8; s++) {
        var ids = g.shifts[s].lineup, ps = ids.map(function (id) { return byId[id]; });
        var str = ps.reduce(function (a, p) { return a + strength(p); }, 0) / ps.length;
        var poss = 4;
        for (var k = 0; k < poss; k++) {
          // our possession
          var hander = ps[Math.floor(rr() * ps.length)];
          if (rr() < 0.32 - 0.05 * (rating(hander, 'drib') - 2)) { g.events.push({ id: 'e' + (t++), s: s, p: hander.id, t: 'to', at: t }); }
          else {
            var shooter = ps.slice().sort(function (a, b) { return (rating(b, 'conf') + rr() * 2.2) - (rating(a, 'conf') + rr() * 2.2); })[0];
            var makeP = 0.24 + 0.08 * (rating(shooter, 'shoot') - 1) + 0.04 * (str - 2.2);
            if (rr() < makeP) {
              g.events.push({ id: 'e' + (t++), s: s, p: shooter.id, t: 'fg2', at: t });
              if (rr() < 0.4) { var passer = ps[Math.floor(rr() * ps.length)]; if (passer.id !== shooter.id) g.events.push({ id: 'e' + (t++), s: s, p: passer.id, t: 'ast', at: t }); }
            } else {
              g.events.push({ id: 'e' + (t++), s: s, p: shooter.id, t: 'miss', at: t });
              var reb = ps.slice().sort(function (a, b) { return (rating(b, 'reb') + rr() * 2) - (rating(a, 'reb') + rr() * 2); })[0];
              if (rr() < 0.45) g.events.push({ id: 'e' + (t++), s: s, p: reb.id, t: 'reb', at: t });
            }
          }
          // their possession
          var stopP = 0.64 + 0.07 * (str - 2.2) - oppStrength;
          if (rr() > stopP) g.events.push({ id: 'e' + (t++), s: s, p: null, t: rr() < 0.15 ? 'opp1' : 'opp2', at: t });
          else {
            var d = ps.slice().sort(function (a, b) { return (rating(b, 'def') + rating(b, 'hustle') + rr() * 3) - (rating(a, 'def') + rating(a, 'hustle') + rr() * 3); })[0];
            var roll = rr();
            if (roll < 0.25) g.events.push({ id: 'e' + (t++), s: s, p: d.id, t: 'stl', at: t });
            else if (roll < 0.6) g.events.push({ id: 'e' + (t++), s: s, p: d.id, t: 'reb', at: t });
            else if (roll < 0.72) g.events.push({ id: 'e' + (t++), s: s, p: d.id, t: 'hus', at: t });
          }
        }
      }
      g.status = 'final'; g.cur = 7;
      return g;
    }
    var all = roster.map(function (p) { return p.id; });
    var g1 = simulate(mkGame('exg1', 'Eagles', '2026-10-25', 11, all.filter(function (id) { return id !== 'ex8'; })), 101, -0.15);
    var g2 = simulate(mkGame('exg2', 'Tigers', '2026-11-01', 23, all), 202, 0.0);
    var g3 = simulate(mkGame('exg3', 'Comets', '2026-11-08', 37, all.filter(function (id) { return id !== 'ex5'; })), 303, -0.1);
    var g4 = mkGame('exg4', 'Falcons', '2026-11-15', 41, all);
    g4.tips = { ex4: 'Hands up on defense!', ex6: 'Sprint back after every shot' };
    g4.shifts[0].note = 'Start in the 2-3 zone. Talk on defense.';
    var games = {}; [g1, g2, g3, g4].forEach(function (g) { games[g.id] = g; });
    return { team: team, games: games };
  }

  return {
    SKILLS: SKILLS, LEVELS: LEVELS, SUPERPOWER: SUPERPOWER, MISSION: MISSION, DRILLS: DRILLS, ROLES: ROLES, OFF_ROLES: OFF_ROLES, DEF_ROLES: DEF_ROLES,
    FORMATIONS: FORMATIONS, FORM_ORDER: FORM_ORDER, EVENTS: EVENTS, BADGES: BADGES,
    uid: uid, clamp: clamp, hashStr: hashStr, rng: rng,
    latestEval: latestEval, firstEval: firstEval, rating: rating, isEvaluated: isEvaluated, strength: strength, fit: fit, bestRoles: bestRoles, topSkill: topSkill,
    nShifts: nShifts, shiftLabel: shiftLabel, lineupOf: lineupOf, assignSpots: assignSpots, positionsFor: positionsFor, indexRoster: indexRoster,
    shiftCounts: shiftCounts, fairness: fairness, buildRotation: buildRotation,
    LEAGUES: LEAGUES, LEAGUE_ORDER: LEAGUE_ORDER, AP_SHIFTS: AP, leagueOf: leagueOf, allPlayMin: allPlayMin, allPlayFits: allPlayFits, isAllPlayShift: isAllPlayShift,
    exceptionOpen: exceptionOpen, allPlayCheck: allPlayCheck, buildAllPlayRotation: buildAllPlayRotation,
    GROUP_RATINGS: GROUP_RATINGS, ratingLabel: ratingLabel, pairKey: pairKey, fitReport: fitReport,
    POSITIONS: POSITIONS, posOf: posOf, posLabel: posLabel, lineupShape: lineupShape, usesPositions: usesPositions, posBonus: posBonus,
    analyzeGame: analyzeGame, analyzeSeason: analyzeSeason, badgesFor: badgesFor, practiceFocus: practiceFocus, teamFocus: teamFocus,
    exampleState: exampleState, emptyLine: emptyLine
  };
})();
if (typeof module !== 'undefined') module.exports = CC;
