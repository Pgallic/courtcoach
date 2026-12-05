/* ---------- Game plan tab ---------- */
function newGame(opponent, date, extra) {
  const st = Store.s.team.settings || {};
  const cyo = !!leagueNow().grade;
  const id = CC.uid();
  const g = { id, opponent: opponent || 'Opponent', date: date || todayISO(), status: 'plan', quarters: cyo ? 4 : st.quarters || 4, spq: cyo ? 2 : st.spq || 2, onCourt: cyo ? 5 : st.onCourt || 5,
    offForm: '5out', defForm: '23', present: Store.s.team.roster.map((p) => p.id), shifts: [], tips: {}, events: [], cur: 0, notes: '', updatedAt: Date.now(), ...(extra || {}) };
  for (let i = 0; i < CC.nShifts(g); i++) g.shifts.push({ lineup: [], note: '' });
  Store.change((s) => { s.games[id] = g; }, [id]);
  return id;
}
function recentShiftHistory(excludeId) {
  const out = {};
  sortedGames().filter((g) => g.id !== excludeId && g.status === 'final').slice(0, 3).forEach((g) => {
    const c = CC.shiftCounts(g, g.present || [], true); Object.keys(c).forEach((id) => { out[id] = (out[id] || 0) + c[id]; });
  });
  return out;
}
function onCourtOf(g) { return g.onCourt || (Store.s.team.settings || {}).onCourt || 5; }

/* ---------- league rules (CYO All-Play) ---------- */
function leagueKey() { return (Store.s.team.settings || {}).league || 'cyo34'; }
function leagueNow() { return CC.leagueOf(leagueKey()); }
function presentOf(g) { const byId = rosterById(); return (g.present || []).filter((id) => byId[id]); }
function apCheck(g, opts) { return CC.allPlayCheck(g, presentOf(g), { league: leagueKey(), onCourt: onCourtOf(g), ...(opts || {}) }); }
function namesList(ids) { const n = ids.map(playerName); return n.length <= 1 ? (n[0] || '') : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1]; }
function subMark(lg) { const half = lg.qMin * 30 + 15; return Math.floor(half / 60) + ':' + String(half % 60).padStart(2, '0'); }
const BORROW_FROM = { '34': 'another 3rd/4th grade team', '56': 'another 5th/6th or a 3rd/4th grade team', '78': 'another 7th/8th or a 5th/6th grade team' };
function apIssueText(g, x, min) {
  const ids = x.ids || [], who = namesList(ids), one = ids.length === 1;
  const at = x.s !== null && x.s !== undefined ? CC.shiftLabel(g, x.s, true) + ': ' : '';
  switch (x.kind) {
    case 'h2new': return at + `5 or more players haven't played yet, so all 5 must be new. Swap ${who} for ${one ? 'someone' : 'players'} who sat.`;
    case 'h2must': return at + `${who} ${one ? "hasn't" : "haven't"} played yet and must go in.`;
    case 'h3must': return at + `${who} sat all of Q1 and must start Q3.`;
    case 'h3only': return at + `only players who sat all of Q1 can start Q3. Take out ${who}.`;
    case 'h4must': return at + `${who} still ${one ? 'needs' : 'need'} All-Play time and must go in.`;
    case 'h4only': return at + `too many players are short of the minimum, so only they can play here. Take out ${who}.`;
    case 'short': return `${who} ${one ? 'gets' : 'get'} fewer than ${min} All-Play half-periods.`;
    case 'extraNone': return `${who} ${one ? "doesn't" : "don't"} play at all. Extra players still need some time.`;
    default: return '';
  }
}

function AllPlayRules({ open, onClose }) {
  if (!open) return null;
  const lg = leagueNow().grade ? leagueNow() : CC.LEAGUES.cyo34;
  const mark = subMark(lg);
  return html`<${Dialog} open=${open} onClose=${onClose} title="CYO All-Play rules">
    <p class="small muted">${lg.name} · ${lg.qMin}-minute quarters. From the CYO basketball rules dated 10/07/26.</p>
    <div class="rules-sec"><h3>When</h3><ul>
      <li>Q1 and Q3 are All-Play quarters. Each is split into two halves.</li>
      <li>The sub comes at the first dead ball once ${mark} is left. Coaches get 30 seconds with the players going in, then everyone going in reports to the table.</li>
      <li>Q2 and Q4 have no All-Play rules, so you can sub freely.</li></ul></div>
    <div class="rules-sec"><h3>Minimum half-periods in Q1 and Q3</h3>
      <div class="ap-min"><span><b>3</b>5–6 players</span><span><b>2</b>7–10 players</span><span><b>1</b>11 or more</span></div></div>
    <div class="rules-sec"><h3>Who goes in</h3><ol>
      <li><b>Q1, 1st half:</b> any 5 players.</li>
      <li><b>Q1, 2nd half:</b> if 5 or more haven't played, 5 new players. Otherwise everyone who hasn't played, plus starters to make 5.</li>
      <li><b>Q3, 1st half:</b> anyone who sat all of Q1 starts.</li>
      <li><b>Q3, 2nd half:</b> anyone still short of the minimum goes in.</li></ol></div>
    <div class="rules-sec"><h3>During an All-Play half</h3><ul>
      <li>No subs except for injury or illness. Foul trouble doesn't count.</li>
      <li>The sub can't be stronger than the player coming out. If nobody fits, play with 4.</li>
      <li>Anyone who misses the minimum must start Q4 and play until it's made up.</li>
      <li>There's no maximum, but rest your strongest players at times, especially when the other team has its newer players in.</li></ul></div>
    <div class="rules-sec"><h3>Scorekeeping</h3><ul>
      <li>Both books track half-periods. The other team must point out a problem by the end of Q3 so you can fix it in Q4.</li></ul></div>
    <div class="rules-sec"><h3>Large-roster exception</h3><ul>
      <li>If the other team has fewer players, you only have to follow All-Play for that many. Decide before the game; you don't have to say which players.</li>
      <li>Extra players still need some time. If one goes in during Q1 or Q3, she plays the whole half.</li>
      <li>3rd/4th grade: playoffs only. 5th/6th and 7th/8th: all season.</li></ul></div>
    <div class="rules-sec"><h3>Short-handed</h3><ul>
      <li>You need 5 eligible players to start.</li>
      <li>In the regular season you can borrow players from ${BORROW_FROM[lg.grade]} in your program, but only up to 6 players total. Tell the other coach first. It costs one team foul each quarter the borrowed player is eligible. You can't borrow in the playoffs.</li></ul></div>
  </${Dialog}>`;
}

function RulesCheck({ g, ap, f, k, present }) {
  const lg = ap.league;
  const empty = g.shifts.every((t) => !(t.lineup || []).length);
  const items = [];
  ap.size.forEach((x) => items.push(`${CC.shiftLabel(g, x.s, true)} has ${x.n} of ${k} players.`));
  ap.issues.forEach((x) => items.push(apIssueText(g, x, ap.min)));
  const ex = ap.exception, exOk = !ap.ok && ex && ex.ok && !ap.size.length;
  const borrow = present.length >= 4 && present.length <= 5 ? html`<p class="small">Short-handed? In the regular season you can borrow from ${BORROW_FROM[lg.grade]} in your program to get up to 6. Tell the other coach first; it costs a team foul each quarter.</p>` : null;
  if (!present.length) return html`<div class="rules-check warn">Mark who is here first.</div>`;
  if (ap.few) return html`<div class="rules-check bad"><b>CYO needs 5 eligible players to start.</b>${borrow}</div>`;
  if (empty) return html`<div class="rules-check info">Tap <b>Build fair rotation</b> for one that follows All-Play, or tap dots to build your own. A red <b>!</b> shows who must go in.${borrow}</div>`;
  if (ap.ok) return html`<div class="rules-check good"><div><${Icon} name="check" /> <b>Follows CYO All-Play.</b> Everyone plays at least ${ap.min} of the 4 All-Play half-periods${f.fair ? html`, and ${f.min === f.max ? f.min : f.min + ' or ' + f.max} shifts in all` : ''}.</div>
    ${!f.fair ? html`<p class="small muted">Total shifts range from ${f.min} to ${f.max}. That's allowed outside Q1 and Q3, but CYO encourages equal time.</p>` : null}${borrow}</div>`;
  return html`<div class=${'rules-check ' + (exOk ? 'warn' : 'bad')}>
    ${exOk ? html`<div><b>Legal only with the large-roster exception.</b> Tell the other coach before the game that you're following All-Play for ${ex.m} players.</div>` : html`<div><b>${items.length} All-Play ${items.length === 1 ? 'problem' : 'problems'}</b></div>`}
    <ul>${items.slice(0, 6).map((t) => html`<li>${t}</li>`)}</ul>
    ${items.length > 6 ? html`<p class="small">…and ${items.length - 6} more. Fix the earliest shift first; later ones often clear up.</p>` : null}
    ${borrow}
  </div>`;
}

function GameDetails({ g, onClose }) {
  const [d, setD] = useState({ opponent: g.opponent || '', date: g.date || todayISO(), time: g.time || '', end: g.end || '', home: g.home !== false, venue: g.venue || '', address: g.address || '' });
  const set = (k) => (e) => setD({ ...d, [k]: e.target.value });
  function save() {
    Store.change((st) => { Object.assign(st.games[g.id], { ...d, opponent: d.opponent.trim() || g.opponent, venue: d.venue.trim(), address: d.address.trim() }); }, [g.id]);
    toast('Game details saved.'); onClose();
  }
  return html`<${Dialog} open=${true} onClose=${onClose} title="Game details"
    footer=${html`<button class="btn" onClick=${onClose}>Cancel</button><button class="btn primary" onClick=${save}>Save</button>`}>
    <div class="form-grid">
      <label class="field"><span>Opponent</span><input id="gd-opp" value=${d.opponent} onInput=${set('opponent')} /></label>
      <label class="field"><span>Home or away</span><select id="gd-home" value=${d.home ? 'home' : 'away'} onChange=${(e) => setD({ ...d, home: e.target.value === 'home' })}><option value="home">Home</option><option value="away">Away</option></select></label>
      <label class="field"><span>Date</span><input id="gd-date" type="date" value=${d.date} onInput=${set('date')} /></label>
      <label class="field"><span>Start time</span><input id="gd-time" type="time" value=${d.time} onInput=${set('time')} /></label>
      <label class="field"><span>End time</span><input id="gd-end" type="time" value=${d.end} onInput=${set('end')} /></label>
      <label class="field"><span>Gym</span><input id="gd-venue" value=${d.venue} onInput=${set('venue')} /></label>
      <label class="field"><span>Address</span><input id="gd-addr" value=${d.address} onInput=${set('address')} /></label>
    </div>
  </${Dialog}>`;
}

function GamePicker({ gameId, setGameId, filter, allowNew }) {
  const s = useStore();
  const [showNew, setShowNew] = useState(false);
  const [opp, setOpp] = useState('');
  const [date, setDate] = useState(todayISO());
  const [det, setDet] = useState({ time: '', home: true, venue: '', address: '' });
  const games = Object.values(s.games).filter(filter || (() => true)).sort((a, b) => gameKey(a).localeCompare(gameKey(b)));
  return html`<div class="gamepicker">
    <label class="field compact"><span class="sr">Game</span>
      <select id=${'gp-' + (allowNew ? 'plan' : 'other')} value=${gameId || ''} onChange=${(e) => setGameId(e.target.value)}>
        ${games.length ? null : html`<option value="">No games yet</option>`}
        ${games.map((g) => html`<option value=${g.id}>${fmtDate(g.date)}${g.time ? ' ' + fmtTime(g.time) : ''} · ${vsAt(g)} ${g.opponent}${g.status === 'final' ? ' · final' : g.status === 'live' ? ' · in progress' : ''}</option>`)}
      </select></label>
    ${allowNew ? html`<button class="btn primary" onClick=${() => setShowNew(true)}><${Icon} name="plus" /> New game</button>` : null}
    <${Dialog} open=${showNew} onClose=${() => setShowNew(false)} title="New game"
      footer=${html`<button class="btn" onClick=${() => setShowNew(false)}>Cancel</button><button class="btn primary" disabled=${!opp.trim()} onClick=${() => { const id = newGame(opp.trim(), date, { time: det.time, home: det.home, venue: det.venue.trim(), address: det.address.trim() }); setGameId(id); setShowNew(false); setOpp(''); setDet({ time: '', home: true, venue: '', address: '' }); }}>Create game</button>`}>
      <div class="form-grid"><label class="field"><span>Opponent</span><input id="ng-opp" value=${opp} onInput=${(e) => setOpp(e.target.value)} placeholder="e.g. Tigers" /></label>
      <label class="field"><span>Date</span><input id="ng-date" type="date" value=${date} onInput=${(e) => setDate(e.target.value)} /></label>
      <label class="field"><span>Start time</span><input id="ng-time" type="time" value=${det.time} onInput=${(e) => setDet({ ...det, time: e.target.value })} /></label>
      <label class="field"><span>Home or away</span><select id="ng-home" value=${det.home ? 'home' : 'away'} onChange=${(e) => setDet({ ...det, home: e.target.value === 'home' })}><option value="home">Home</option><option value="away">Away</option></select></label>
      <label class="field"><span>Gym (optional)</span><input id="ng-venue" value=${det.venue} onInput=${(e) => setDet({ ...det, venue: e.target.value })} /></label>
      <label class="field"><span>Address (optional)</span><input id="ng-addr" value=${det.address} onInput=${(e) => setDet({ ...det, address: e.target.value })} /></label></div>
      <p class="small muted">Everyone starts as present. Tap kids off if they can't make it.</p>
    </${Dialog}>
  </div>`;
}

function Attendance({ g }) {
  const s = useStore();
  const pres = new Set(g.present || []);
  function toggle(id) {
    Store.change((st) => {
      const gg = st.games[g.id];
      const set = new Set(gg.present || []);
      if (set.has(id)) { set.delete(id); gg.shifts.forEach((sh) => { sh.lineup = sh.lineup.filter((x) => x !== id); }); } else set.add(id);
      gg.present = s.team.roster.map((p) => p.id).filter((x) => set.has(x));
    }, [g.id]);
  }
  return html`<div class="attend">
    <span class="eyebrow">Who's here · ${pres.size} of ${s.team.roster.length}</span>
    <div class="attend-row">${s.team.roster.map((p) => html`<button class=${'attend-btn' + (pres.has(p.id) ? ' on' : '')} aria-pressed=${pres.has(p.id)} onClick=${() => toggle(p.id)}><${Avatar} p=${p} size=${30} /><span>${p.name}</span></button>`)}</div>
  </div>`;
}

function RotationBoard({ g, onPick, picked }) {
  const s = useStore();
  const byId = rosterById();
  const present = (g.present || []).filter((id) => byId[id]);
  const k = Math.min(onCourtOf(g), present.length);
  const N = CC.nShifts(g);
  const f = CC.fairness(g, present, onCourtOf(g));
  const ap = apCheck(g), apOn = ap.applies;
  const isAP = (i) => apOn && CC.isAllPlayShift(g, i);
  const posOn = CC.usesPositions(present.map((id) => byId[id]));
  const shapeAt = (i) => { const l = (g.shifts[i].lineup || []).filter((id) => byId[id]); return l.length ? CC.lineupShape(l.map((id) => byId[id])) : null; };
  function toggle(id, i) {
    Store.change((st) => {
      const sh = st.games[g.id].shifts[i];
      if (sh.lineup.includes(id)) sh.lineup = sh.lineup.filter((x) => x !== id);
      else sh.lineup = sh.lineup.concat(id);
    }, [g.id]);
  }
  const spq = g.spq || 2;
  return html`<div class="rotation">
    <div class="rot-scroll">
      <table class="rot-table">
        <thead>
          <tr><th class="rot-name"></th>${Array.from({ length: g.quarters || 4 }, (_, q) => html`<th colspan=${spq} class=${'rot-q' + (isAP(q * spq) ? ' ap' : '')}>${(g.quarters || 4) === 2 ? 'Half ' : 'Q'}${q + 1}${isAP(q * spq) ? html`<span class="ap-tag">All-Play</span>` : null}</th>`)}<th class="rot-tot">Shifts</th>${apOn ? html`<th class="rot-tot rot-apcol" title="All-Play half-periods in Q1 and Q3">All-<br />Play</th>` : null}</tr>
          <tr><th></th>${Array.from({ length: N }, (_, i) => html`<th class=${'rot-shift' + (picked === i ? ' picked' : '') + (isAP(i) ? ' ap' : '')}><button class="link-btn" onClick=${() => onPick(i)} title="Show this shift on the court">${spq === 1 ? '' : CC.shiftLabel(g, i).slice(-1).toUpperCase()}</button></th>`)}<th></th>${apOn ? html`<th></th>` : null}</tr>
        </thead>
        <tbody>
          ${present.map((id) => {
            const p = byId[id]; const c = f.counts[id];
            const low = present.length > k && c < Math.floor(f.target), high = c > Math.ceil(f.target);
            return html`<tr key=${id}>
              <th class="rot-name"><${Avatar} p=${p} size=${26} /><span>${p.name}${posOn && CC.posLabel(p) ? html`<i class="rot-pos">${CC.posLabel(p)}</i>` : null}</span></th>
              ${Array.from({ length: N }, (_, i) => {
                const on = (g.shifts[i].lineup || []).includes(id);
                const mark = apOn ? ap.cells[i + ':' + id] : null;
                const why = mark === 'must' ? ' · must play' : mark === 'bad' ? ' · not allowed here' : '';
                return html`<td class=${(i % spq === 0 ? 'qstart ' : '') + (picked === i ? 'picked ' : '') + (isAP(i) ? 'ap' : '')}><button class=${'cell' + (on ? ' on' : '') + (mark ? ' ' + mark : '')} aria-pressed=${on} aria-label=${p.name + ' ' + CC.shiftLabel(g, i, true) + why} title=${why ? why.slice(3) : ''} onClick=${() => toggle(id, i)}>${on ? '●' : mark === 'must' ? '!' : ''}</button></td>`;
              })}
              <td class=${'rot-tot ' + (low ? 'low' : high ? 'high' : '')}>${c}</td>
              ${apOn ? html`<td class=${'rot-tot rot-apcol ' + (ap.counts[id] >= ap.min ? 'met' : ap.complete ? 'short' : '')}>${ap.counts[id]}/${ap.min}</td>` : null}
            </tr>`;
          })}
        </tbody>
        <tfoot>${posOn ? html`<tr><th class="rot-name small muted">PG + Big</th>${Array.from({ length: N }, (_, i) => { const sh = shapeAt(i); const t = !sh ? '' : sh.hasPG && sh.hasBig ? '✓' : !sh.hasPG && !sh.hasBig ? 'none' : !sh.hasPG ? 'no PG' : 'no Big'; return html`<td class=${'rot-shape ' + (t === '✓' ? 'ok' : t ? 'miss' : '')} title=${sh ? 'Point guard ' + (sh.hasPG ? 'on' : 'missing') + ', big ' + (sh.hasBig ? 'on' : 'missing') : ''}>${t}</td>`; })}<td></td>${apOn ? html`<td></td>` : null}</tr>` : null}
          <tr><th class="rot-name small muted">On court</th>${Array.from({ length: N }, (_, i) => { const n = (g.shifts[i].lineup || []).length; return html`<td class=${'rot-count ' + (n === k ? 'ok' : n > k ? 'over' : 'under')}>${n}/${k}</td>`; })}<td></td>${apOn ? html`<td></td>` : null}</tr></tfoot>
      </table>
    </div>
    ${apOn ? html`<${RulesCheck} g=${g} ap=${ap} f=${f} k=${k} present=${present} />` : html`
    ${ap.unfit ? html`<p class="small muted">All-Play needs 4 quarters split at the midpoint. This game was set up differently, so it isn't checked.</p>` : null}
    <div class=${'fair-meter ' + (f.fair && f.complete ? 'good' : 'warn')}>
      ${!present.length ? 'Mark who is here first.' : f.fair && f.complete ? html`<${Icon} name="check" /> Fair play: everyone plays ${f.min === f.max ? f.min : f.min + ' or ' + f.max} shifts.`
        : !f.complete ? html`Some shifts don't have ${k} players yet.` : html`Uneven: shifts range from ${f.min} to ${f.max}. Youth leagues usually want this within 1.`}
    </div>`}
  </div>`;
}

function aiRotationPrompt(g, notes) {
  const byId = rosterById();
  const present = (g.present || []).filter((id) => byId[id]);
  const season = CC.analyzeSeason(Object.values(Store.s.games).filter((x) => x.id !== g.id));
  const k = Math.min(onCourtOf(g), present.length), N = CC.nShifts(g);
  const base = Math.floor((N * k) / present.length);
  const ap = apCheck(g), lg = leagueNow();
  const apRules = ap.applies ? `
- ${lg.name} All-Play (must follow): Q1 and Q3 are All-Play quarters, so shifts 1, 2, 5 and 6 in the list above. With ${present.length} players, every player must play at least ${ap.min} of those 4 shifts.
- Q1 2nd half: if 5 or more players sat out Q1 1st half, all 5 players must be new. Otherwise every player who hasn't played yet must go in.
- Q3 1st half: every player who sat out all of Q1 must start.
- Q3 2nd half: every player still below ${ap.min} All-Play shifts must play.
- Q2 and Q4 have no All-Play rules, but keep total shifts within 1.` : '';
  const rows = present.map((id) => {
    const p = byId[id], l = season.players[id], br = CC.bestRoles(p);
    const r = CC.SKILLS.map((s) => CC.rating(p, s.k)).join(',');
    const per = l && l.games ? `pts ${(l.pts / l.games).toFixed(1)}, reb ${(l.reb / l.games).toFixed(1)}, stl ${(l.stl / l.games).toFixed(1)}, ast ${(l.ast / l.games).toFixed(1)}, to ${(l.to / l.games).toFixed(1)}, on-court +/- per shift ${(l.pm / Math.max(1, l.shifts)).toFixed(1)} over ${l.shifts} shifts` : 'no tracked games';
    const pl = CC.POSITIONS.filter((q) => CC.posOf(p).includes(q.k)).map((q) => q.name).join(' or ');
    return `${id} | ${p.name} #${p.number} | ${pl || 'no position set'} | ${CC.isEvaluated(p) ? r : 'not rated (assume 2s)'} | best: ${CC.ROLES[br.off[0].r].name} / ${CC.ROLES[br.def[0].r].name} | ${per}`;
  });
  const pairs = season.pairs.filter((x) => x.shifts >= 3 && x.ids.every((i) => present.includes(i))).sort((a, b) => b.pm / b.shifts - a.pm / a.shifts);
  const pairTxt = pairs.length ? pairs.slice(0, 4).map((x) => `${playerName(x.ids[0])} + ${playerName(x.ids[1])}: ${signed(x.pm)} over ${x.shifts} shifts`).concat(pairs.slice(-2).map((x) => `${playerName(x.ids[0])} + ${playerName(x.ids[1])}: ${signed(x.pm)} over ${x.shifts} shifts (struggled)`)).join('\n') : 'Not enough shared shifts yet.';
  const AGES = { '34': '3rd-4th grade, ages 8-10', '56': '5th-6th grade, ages 10-12', '78': '7th-8th grade, ages 12-14' };
  // The coach's own group ratings from other games.
  const FR = CC.fitReport(Object.values(Store.s.games).filter((x) => x.id !== g.id));
  const inGame = (q) => present.includes(q.ids[0]) && present.includes(q.ids[1]);
  const pairNames = (list) => list.map((q) => byId[q.ids[0]].name + ' + ' + byId[q.ids[1]].name + ' (' + CC.ratingLabel(q.avg) + ', ' + q.n + ' shift' + (q.n === 1 ? '' : 's') + ')').join('; ');
  const goodPairs = Object.values(FR.pairs).filter((q) => q.score > 0.3 && inGame(q)).sort((a, b) => b.score - a.score).slice(0, 6);
  const roughPairs = Object.values(FR.pairs).filter((q) => q.score < -0.3 && inGame(q)).sort((a, b) => a.score - b.score).slice(0, 6);
  const notFit = Object.values(FR.players).filter((p) => p.bad > p.good && byId[p.id] && present.includes(p.id)).map((p) => byId[p.id].name);
  const fitLine = FR.n ? `
6. The coach rated ${FR.n} groups in past games (soft goal, never break a rule for it). Pairs that worked: ${pairNames(goodPairs) || 'none clear yet'}. Pairs that struggled: ${pairNames(roughPairs) || 'none clear yet'}.${notFit.length ? ' Marked "not a fit" in a group more than "good fit": ' + notFit.join(', ') + ', so try them with different teammates.' : ''} Pair the ones that worked where you can and avoid repeating the ones that struggled.` : '';
  return `You are an assistant coach for a youth basketball team (${AGES[leagueNow().grade] || 'youth league'}). Plan the playing rotation for the next game.

RULES (must follow):
- ${N} shifts in order: ${Array.from({ length: N }, (_, i) => CC.shiftLabel(g, i, true)).join(', ')}.
- Exactly ${k} players on court in every shift. Use only the player ids listed below.
- Fair play: every player's shift count must be ${base} or ${base + 1} (counts differ by at most 1).${apRules}

GOALS, in order:
1. Development and fun. Every kid gets real minutes and a chance to grow.
2. ${CC.usesPositions(present.map((id) => byId[id])) ? "Positions set by the coach: every shift needs a Point guard and at least one Big, ideally 1 Point guard, 2 Shooting guards and 2 Bigs. Players listed with more than one position can fill either." : 'At least one capable ball handler (Dribbling 3+) on the court every shift whenever possible.'}
3. Mix stronger and newer players so no shift is all beginners or all stars.
4. Avoid anyone sitting two shifts in a row.
5. Use what the data shows about groups that played well together, but treat 1-2 shifts as weak evidence.${fitLine}

Coach's notes for this game: ${notes ? '"' + notes + '"' : 'none'}
Opponent: ${g.opponent}

PLAYERS. Ratings are 1-4 (1 Learning, 2 Getting it, 3 Solid, 4 Leader) in this order: dribbling, passing, shooting, defense, rebounding, spacing, hustle, confidence.
id | name | positions | ratings | best offense / defense role | season averages
${rows.join('\n')}

PAIRS ON COURT TOGETHER THIS SEASON:
${pairTxt}

Reply with only JSON, no other text:
{"shifts":[["id","id",...], ...exactly ${N} arrays], "why":["one short sentence per shift, in order"], "summary":"2-3 plain sentences for the coach", "watch":["up to 3 short things to watch for during the game"], "cues":{"player id":"one short, positive coaching cue for this kid in this game"}}`;
}

function normalizeAIRotation(g, res) {
  const byId = rosterById();
  const present = new Set((g.present || []).filter((id) => byId[id]));
  const k = Math.min(onCourtOf(g), present.size), N = CC.nShifts(g);
  if (!res || !Array.isArray(res.shifts)) throw { code: 'invalid_json' };
  const shifts = [];
  for (let i = 0; i < N; i++) {
    const raw = Array.isArray(res.shifts[i]) ? res.shifts[i] : [];
    const seen = new Set(); const l = [];
    raw.forEach((id) => { id = String(id); if (present.has(id) && !seen.has(id) && l.length < k) { seen.add(id); l.push(id); } });
    shifts.push(l);
  }
  const counts = {}; present.forEach((id) => { counts[id] = 0; }); shifts.forEach((l) => l.forEach((id) => counts[id]++));
  const vals = Object.values(counts);
  const issues = [];
  shifts.forEach((l, i) => { if (l.length !== k) issues.push(CC.shiftLabel(g, i, true) + ' has ' + l.length + ' players'); });
  if (vals.length && Math.max(...vals) - Math.min(...vals) > 1) issues.push('shift counts range from ' + Math.min(...vals) + ' to ' + Math.max(...vals));
  const ap = apCheck({ ...g, shifts: shifts.map((l) => ({ lineup: l })) });
  if (ap.applies && !issues.length) ap.issues.forEach((x) => issues.push(apIssueText(g, x, ap.min)));
  const cues = {}; if (res.cues && typeof res.cues === 'object') Object.keys(res.cues).forEach((id) => { if (present.has(id)) cues[id] = String(res.cues[id]).slice(0, 120); });
  return { shifts, why: Array.isArray(res.why) ? res.why.map(String) : [], summary: String(res.summary || ''), watch: Array.isArray(res.watch) ? res.watch.map(String).slice(0, 3) : [], cues, issues };
}

function AIRotationPanel({ g, onClose }) {
  const aiOk = useAIAvailable();
  const [notes, setNotes] = useState('');
  const [state, setState] = useState({ phase: 'idle' });
  const ctl = useRef(null);
  async function run() {
    const sample = await AI.get();
    if (!sample) { setState({ phase: 'error', msg: AI.message({ code: 'not_granted' }) }); return; }
    ctl.current = new AbortController();
    setState({ phase: 'thinking' });
    try {
      const res = await sample.json(aiRotationPrompt(g, notes.trim()), { signal: ctl.current.signal, modelTier: 'default', cache: false });
      setState({ phase: 'done', plan: normalizeAIRotation(g, res) });
    } catch (e) { setState({ phase: 'error', msg: AI.message(e) }); }
  }
  function apply() {
    const plan = state.plan;
    Store.change((st) => {
      const gg = st.games[g.id];
      plan.shifts.forEach((l, i) => { gg.shifts[i].lineup = l; gg.shifts[i].offPos = {}; gg.shifts[i].defPos = {}; });
      gg.tips = { ...(gg.tips || {}), ...plan.cues };
      gg.ai = { ...(gg.ai || {}), plan: { summary: plan.summary, why: plan.why, watch: plan.watch, at: Date.now() } };
    }, [g.id]);
    toast('Claude’s rotation applied. Positions were set from each kid’s strengths.');
    onClose();
  }
  const byId = rosterById();
  return html`<div class="ai-panel">
    <div class="ai-head"><span class="ai-badge"><${Icon} name="spark" /> Claude</span><h3>Build the rotation with Claude</h3><button class="icon-btn" onClick=${onClose} aria-label="Close"><${Icon} name="x" /></button></div>
    ${aiOk === false ? html`<p class="muted">Claude isn't available on this page right now. Use <b>Build fair rotation</b> instead. It follows the same rules${leagueNow().grade ? ', including All-Play' : ''}.</p>` : null}
    ${state.phase === 'idle' || state.phase === 'error' ? html`
      <p class="small muted">Claude reads each kid's skill ratings, season stats and which groups played well together, then follows ${leagueNow().grade ? 'the CYO All-Play rules' : "your league's fair-play rule"}.</p>
      <label class="field"><span>Anything Claude should know? (optional)</span><textarea id="ai-notes" rows="2" value=${notes} onInput=${(e) => setNotes(e.target.value)} placeholder="e.g. Strong team today. Give Nora reps bringing the ball up. Keep Rose and Maya apart."></textarea></label>
      ${state.phase === 'error' ? html`<p class="error">${state.msg}</p>` : null}
      <div class="row gap end"><button class="btn primary" onClick=${run} disabled=${aiOk === false}><${Icon} name="spark" /> Suggest a rotation</button></div>` : null}
    ${state.phase === 'thinking' ? html`<div class="thinking"><span class="dots"><i></i><i></i><i></i></span> Claude is weighing skills, stats and fair play. This takes up to a minute.<button class="btn" onClick=${() => ctl.current && ctl.current.abort()}>Stop</button></div>` : null}
    ${state.phase === 'done' ? html`<div class="ai-result">
      <p>${state.plan.summary}</p>
      ${state.plan.issues.length ? html`<p class="warn-text small">Heads up: ${state.plan.issues.join('; ')}. You can fix these in the grid after applying.</p>` : null}
      <ol class="ai-shifts">${state.plan.shifts.map((l, i) => html`<li><b>${CC.shiftLabel(g, i, true)}</b><span class="mini-faces">${l.map((id) => html`<${Avatar} p=${byId[id]} size=${24} />`)}</span><span class="small">${state.plan.why[i] || ''}</span></li>`)}</ol>
      ${state.plan.watch.length ? html`<div class="small"><b>Watch for:</b><ul>${state.plan.watch.map((w) => html`<li>${w}</li>`)}</ul></div>` : null}
      <div class="row gap end"><button class="btn" onClick=${() => setState({ phase: 'idle' })}>Try again</button><button class="btn primary" onClick=${apply}><${Icon} name="check" /> Use this rotation</button></div>
    </div>` : null}
  </div>`;
}

function CourtEditor({ g, shift, setShift }) {
  const s = useStore();
  const [side, setSide] = useState('off');
  const [tipFor, setTipFor] = useState(null);
  const [tipTxt, setTipTxt] = useState('');
  const roster = s.team.roster;
  const N = CC.nShifts(g);
  const positions = CC.positionsFor(g, shift, side, roster);
  const sh = g.shifts[shift] || {};
  const formKey = side === 'off' ? g.offForm : g.defForm;
  function moveTo(id, x, y) {
    Store.change((st) => { const t = st.games[g.id].shifts[shift]; const k = side === 'off' ? 'offPos' : 'defPos'; t[k] = { ...(t[k] || {}), [id]: [x, y] }; }, [g.id]);
  }
  function setForm(v) { Store.change((st) => { st.games[g.id][side === 'off' ? 'offForm' : 'defForm'] = v; st.games[g.id].shifts.forEach((t) => { t[side === 'off' ? 'offPos' : 'defPos'] = {}; }); }, [g.id]); }
  function resetSpots() { Store.change((st) => { st.games[g.id].shifts[shift][side === 'off' ? 'offPos' : 'defPos'] = {}; }, [g.id]); }
  function setTip(id, txt) { Store.change((st) => { const t = { ...(st.games[g.id].tips || {}) }; const v = String(txt || '').trim().slice(0, 140); if (v) t[id] = v; else delete t[id]; st.games[g.id].tips = t; }, [g.id]); }
  function saveTip() { setTip(tipFor, tipTxt); setTipFor(null); }
  const byId = rosterById();
  return html`<div class="court-editor">
    <div class="ce-bar">
      <div class="shift-step"><button class="icon-btn" disabled=${shift === 0} onClick=${() => setShift(shift - 1)} aria-label="Previous shift"><${Icon} name="back" /></button><b>${CC.shiftLabel(g, shift, true)}</b><button class="icon-btn" disabled=${shift >= N - 1} onClick=${() => setShift(shift + 1)} aria-label="Next shift"><${Icon} name="next" /></button></div>
      <div class="seg two" role="tablist"><button role="tab" aria-selected=${side === 'off'} class=${'seg-btn' + (side === 'off' ? ' on off' : '')} onClick=${() => setSide('off')}>Offense</button><button role="tab" aria-selected=${side === 'def'} class=${'seg-btn' + (side === 'def' ? ' on def' : '')} onClick=${() => setSide('def')}>Defense</button></div>
      <label class="field compact"><span class="sr">Formation</span><select id=${'form-' + side} value=${formKey} onChange=${(e) => setForm(e.target.value)}>${CC.FORM_ORDER[side].map((k) => html`<option value=${k}>${CC.FORMATIONS[side][k].name}</option>`)}</select></label>
    </div>
    <div class="ce-body">
      <${Court} positions=${positions} roster=${roster} side=${side} editable=${true} onMove=${moveTo} tips=${g.tips} showSpots=${true}
        onTap=${(id) => { setTipFor(id); setTipTxt((g.tips || {})[id] || ''); }} />
      <div class="ce-side">
        <p class="small muted">${CC.FORMATIONS[side][formKey].desc} Kids start on the spot that fits their skills. Drag to adjust.</p>
        <p class="small"><b>Comments</b> <span class="muted">· type one for each player. They print on the game plan and stay for the whole game.</span></p>
        <ul class="spot-list">${Object.entries(positions).map(([id, pos]) => html`<li key=${id} class="spot-row"><${Avatar} p=${byId[id]} size=${28} /><span class="grow"><b>${byId[id].name}</b><span class="small muted"> ${pos.spot || ''}${pos.role ? ' · ' + CC.ROLES[pos.role].name : ''}</span>
          <input class="tip-input" key=${id + ':' + ((g.tips || {})[id] || '')} value=${(g.tips || {})[id] || ''} maxlength="140" placeholder=${pos.role ? 'e.g. ' + CC.ROLES[pos.role].tip : 'Add a comment'} aria-label=${'Comment for ' + byId[id].name}
            onChange=${(e) => setTip(id, e.target.value)} onKeyDown=${(e) => { if (e.key === 'Enter') e.target.blur(); }} /></span></li>`)}</ul>
        ${!Object.keys(positions).length ? html`<p class="muted">No one is on the court for this shift yet. Tap dots in the rotation grid.</p>` : null}
        <label class="field"><span>Note for ${CC.shiftLabel(g, shift, true)}</span><textarea id="shift-note" rows="2" value=${sh.note || ''} onChange=${(e) => Store.change((st) => { st.games[g.id].shifts[shift].note = e.target.value; }, [g.id])} placeholder="e.g. Hands up in the zone. Run the 5-out." ></textarea></label>
        <button class="btn small" onClick=${resetSpots}>Reset spots for this shift</button>
      </div>
    </div>
    <${Dialog} open=${!!tipFor} onClose=${() => setTipFor(null)} title=${'Tip for ' + (tipFor ? byId[tipFor] && byId[tipFor].name : '')}
      footer=${html`<button class="btn" onClick=${() => setTipFor(null)}>Cancel</button><button class="btn primary" onClick=${saveTip}>Save tip</button>`}>
      <label class="field"><span>One short cue for this game</span><input id="tip-txt" value=${tipTxt} onInput=${(e) => setTipTxt(e.target.value)} placeholder="e.g. Box out! Stay wide!" maxlength="140" /></label>
      ${tipFor && positions[tipFor] && positions[tipFor].role ? html`<p class="small muted">Spot idea: ${CC.ROLES[positions[tipFor].role].tip}</p>` : null}
    </${Dialog}>
  </div>`;
}

function PlanTab({ gameId, setGameId, openHuddle, openPlay }) {
  const s = useStore();
  const g = s.games[gameId];
  const [shift, setShift] = useState(0);
  const [aiOpen, setAiOpen] = useState(false);
  const [ask, confirmEl] = useConfirm();
  const [pdfBusy, setPdfBusy] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  useEffect(() => { setShift(0); setAiOpen(false); }, [gameId]);
  if (!g) return html`<section class="tab-page"><div class="page-head"><h1 class="display">Game plan</h1><${GamePicker} gameId=${gameId} setGameId=${setGameId} allowNew=${true} /></div><div class="empty">Create a game to plan the rotation.</div></section>`;
  const byId = rosterById();
  const present = (g.present || []).filter((id) => byId[id]);
  const lg = leagueNow(), apOn = !!lg.grade && CC.allPlayFits(g);
  function autoBuild() {
    const players = present.map((id) => byId[id]);
    const seed = CC.hashStr(g.id + Date.now()), hist = recentShiftHistory(g.id);
    const apRot = apOn && present.length >= 5 ? CC.buildAllPlayRotation(players, onCourtOf(g), hist, seed) : null;
    const rot = apRot || CC.buildRotation(players, CC.nShifts(g), onCourtOf(g), hist, seed);
    Store.change((st) => { st.games[g.id].shifts.forEach((t, i) => { t.lineup = rot[i]; t.offPos = {}; t.defPos = {}; }); }, [g.id]);
    toast(apRot ? `All-Play rotation built. Everyone plays at least ${CC.allPlayMin(present.length)} of the 4 All-Play half-periods.` : 'Fair rotation built. Every shift has a ball handler where possible.');
  }
  function setG(k, v) { Store.change((st) => { st.games[g.id][k] = v; }, [g.id]); }
  async function pdf(mode) {
    setPdfBusy(mode);
    try { await exportPlanPDF(g, mode); } catch (e) { toast(e && e.message ? e.message : "Couldn't make the PDF here."); }
    setPdfBusy(false);
  }
  const planInfo = g.ai && g.ai.plan;
  return html`<section class="tab-page">
    <div class="page-head">
      <div><h1 class="display">${vsAt(g)} ${g.opponent}</h1>
        <p class="game-when"><b>${fmtDate(g.date)}${g.time ? ' · ' + fmtTime(g.time) + (g.end ? '–' + fmtTime(g.end) : '') : ''}</b> · ${g.home === false ? 'Away' : 'Home'}${g.venue ? ' · ' + g.venue : ''} <button class="link-btn small" onClick=${() => setEditOpen(true)}>Edit game</button></p>
        ${g.address ? html`<p class="small"><a href=${mapsUrl(g)} target="_blank" rel="noopener">${g.address}</a></p>` : null}
        <p class="muted small">${CC.FORMATIONS.off[g.offForm].name} offense · ${CC.FORMATIONS.def[g.defForm].name}</p></div>
      <${GamePicker} gameId=${gameId} setGameId=${setGameId} allowNew=${true} />
    </div>
    <${Attendance} g=${g} />
    <${OpponentPanel} g=${g} openPlay=${openPlay} />
    <div class="panel">
      <div class="panel-head"><h2>Rotation</h2>
        <div class="row gap wrap">
          <button class="btn" onClick=${autoBuild} disabled=${!present.length}><${Icon} name="users" /> Build fair rotation</button>
          <button class="btn ai" onClick=${() => setAiOpen(true)} disabled=${!present.length}><${Icon} name="spark" /> Ask Claude</button>
          <button class="btn ghost" onClick=${() => ask('Clear the rotation?', 'Every shift will be emptied.', 'Clear', () => Store.change((st) => { st.games[g.id].shifts.forEach((t) => { t.lineup = []; t.offPos = {}; t.defPos = {}; }); }, [g.id]))}>Clear</button>
        </div>
      </div>
      ${apOn ? html`<div class="ap-line">
        <p class="small"><span class="chip off">${lg.short} All-Play</span> ${present.length >= 5 ? html`${present.length} players here, so everyone needs at least <b>${CC.allPlayMin(present.length)}</b> of the 4 All-Play half-periods (Q1 and Q3).` : 'You need 5 players to start.'} <button class="link-btn small" onClick=${() => setRulesOpen(true)}>See the rules</button></p>
        <div class="ap-opts">
          ${lg.exception === 'playoffs' ? html`<label class="check-row"><input type="checkbox" id="ap-playoff" checked=${!!g.playoff} onChange=${(e) => setG('playoff', e.target.checked)} /> Playoff game</label>` : null}
          ${CC.exceptionOpen(lg, g) ? html`<label class="check-row">Other team's players <input type="number" id="ap-opp" inputmode="numeric" min="5" max="15" value=${g.oppPlayers || ''} placeholder="–" onChange=${(e) => setG('oppPlayers', e.target.value ? Math.max(0, parseInt(e.target.value, 10) || 0) : null)} /></label>` : null}
        </div>
      </div>` : null}
      ${aiOpen ? html`<${AIRotationPanel} g=${g} onClose=${() => setAiOpen(false)} />` : null}
      ${planInfo && !aiOpen ? html`<div class="ai-note"><span class="ai-badge"><${Icon} name="spark" /> Claude's plan</span> ${planInfo.summary}${planInfo.watch && planInfo.watch.length ? html` <b>Watch for:</b> ${planInfo.watch.join(' · ')}` : null}</div>` : null}
      <${RotationBoard} g=${g} onPick=${setShift} picked=${shift} />
    </div>
    <div class="panel">
      <div class="panel-head"><h2>Where everyone stands</h2>
        <div class="row gap wrap"><button class="btn" onClick=${() => openHuddle(g.id, shift)}><${Icon} name="full" /> Show the team</button>
        <button class="btn primary" onClick=${() => pdf('coach')} disabled=${!!pdfBusy}><${Icon} name="download" /> ${pdfBusy === 'coach' ? 'Making PDF…' : 'Coach sheet (1 page)'}</button>
        <button class="btn" onClick=${() => pdf('full')} disabled=${!!pdfBusy}><${Icon} name="download" /> ${pdfBusy === 'full' ? 'Making PDF…' : 'Full game plan'}</button></div>
      </div>
      <${CourtEditor} g=${g} shift=${shift} setShift=${setShift} />
    </div>
    <div class="row gap between">
      <button class="btn danger-ghost" onClick=${() => ask('Delete this game?', 'The plan and any stats for this game will be removed.', 'Delete game', () => { const next = sortedGames().find((x) => x.id !== g.id); Store.deleteGame(g.id); setGameId(next ? next.id : ''); }, true)}><${Icon} name="trash" /> Delete game</button>
      <a class="btn primary" href="#live">Go to game day <${Icon} name="next" /></a>
    </div>
    <${AllPlayRules} open=${rulesOpen} onClose=${() => setRulesOpen(false)} />
    ${editOpen ? html`<${GameDetails} g=${g} onClose=${() => setEditOpen(false)} />` : null}
    ${confirmEl}
  </section>`;
}
