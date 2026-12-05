# CourtCoach: youth edition

A coaching app for a girls youth basketball team in a CYO league. It plans fair rotations that follow the CYO All-Play rules, shows the girls where to stand and what to run, tracks game stats, and turns them into practice plans. It runs as a single web page published as a Claude artifact, so Claude features use the coach's own Claude account and data saves to that account.

## What it does

- **Team:** roster with avatars that wear each girl's own jersey number, positions (point guard 1, shooting guard 2–3, big 4–5; more than one is fine), and 1–4 skill ratings on 8 things you can see at this age (dribbling, passing, shooting, defense, rebounding, spacing, hustle, confidence). Each kid gets a best spot on offense and defense.
- **Game plan:** the season schedule (time, home or away, gym and a map link for each game), attendance, a rotation grid, and an auto-builder that follows CYO All-Play, keeps everyone's shifts within 1, puts a point guard and a big on the court every shift, and balances strength. Claude rotation suggestions, formations (5-Out, 4-Out 1-In, 2-1-2, 1-3-1, 2-3 zone, 1-2-2 zone, man-to-man), drag-to-adjust spots, editable comments for each player, opponent scouting notes, a one-page coach sheet (each shift's group with a write-in grid for points, steals, jump balls, rebounds and assists, plus a player table), and a full printable game plan with the courts for every shift.
- **CYO All-Play:** league setting for 3rd/4th, 5th/6th or 7th/8th grade (or no league rules). Q1 and Q3 are All-Play quarters; the builder and the grid check the minimum half-periods (3 for 5–6 players, 2 for 7–10, 1 for 11+), the mandatory sub pattern, and the large-roster exception (3rd/4th playoffs only). The grid marks who must go in, and a rules summary is built in.
- **Game day:** live stat taps, subs, a period clock that beeps at the All-Play sub time in Q1 and Q3 (3:45 left in a 7-minute quarter) and at the midpoint of Q2 and Q4 with the next "out / in" change, an All-Play tracker with the Q4 make-up rule, the injury-sub rule during All-Play halves, a timeout card built from live stats, and plays shown full screen in the huddle with results logged.
- **Plays:** 8 starter plays (Box, Stack, sideline V-cut, Diamond press break, Give and go, Pick and roll, free throws for both teams) that fill in automatically with the kids on the court. Animated steps with arrows, a play builder, Claude drawing plays from a description, and printable play cards.
- **Review:** rate each group after a game (Rough, Okay, Good, Great) and mark players a good fit or not in that group, even for games played without live stats. A "Who fits" report turns the ratings into each girl's fit, the pairs that work, and the pairs to split up; Claude rotation suggestions use it too. With live stats: score by shift, which groups and pairs work, player stats, which plays score, a Claude coach's report, and a positive parent recap for the group chat.
- **Grow:** skills heat map, who fits each spot, team focus drills, each kid's mission, weekly home challenges with a Home Hero badge, and Claude practice plans.

## Project layout

```
src/logic.js    coaching model: skills, roles, formations, rotation builder, game math, example team
src/plays.js    playbook engine, sub helper, timeout card, challenges, parent recap
src/app1-8.js   interface (Preact + htm): store and sync, tabs, dialogs, PDF export
src/styles.css  styles (light and dark)
assets/avatars.json  the 10 player avatars as small WebP images
build.py        joins everything into one page
dist/index.html the built page (what is published)
tests/          logic tests
```

## Build and test

```
python3 build.py          # writes dist/index.html
node tests/logic.test.js  # runs the logic tests
```

The page loads Preact, htm and jsPDF from public CDNs and fonts from Google Fonts. Saving, Claude, and file downloads use the Claude artifact runtime (`window.claude.use("db" | "user" | "sample" | "downloads")`). Opened as a plain file, the page still runs on an example team and saves to the browser only.

## Publishing

Publish `dist/index.html` as a Claude artifact and declare these capabilities: `db` (each coach's data is private under `data/users/<id>`), `user`, `sample`, and `downloads`.
