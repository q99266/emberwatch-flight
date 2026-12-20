# Emberwatch — Aerial Firefighting

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/q99266/emberwatch-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/q99266/emberwatch-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

A complete browser flight game for make.fun's "Make the best flight game" bounty.
You fly a twin-prop water bomber out of Cinder Base at dusk: launch through the
amber gates, scoop water at Ash Basin, drop it on the Crown fireline with wind
drift, rescue the ridge crew at Red Needle, and bring her home to a graded
landing. Fuel burn, water weight, hull damage and storm fronts interact: a
heavier tank climbs slower and burns more, turbulence stresses the hull, and
every sortie ends with a WHAT HAPPENED debrief and an S/A/B/C landing grade.

## Play
Open `game/index.html` in desktop Chrome (offline, no build step), or serve the
repository with `node serve.ts` and open http://localhost:8080.

Controls: Shift/PageUp forward (throttle up), Ctrl/PageDown back (throttle
down + air brake), W/Up climb, S/Down descend, A/D or Left/Right bank-roll
turn, Z (or double-tap A/D) barrel roll, I toggle inverted flight (view rolls
with the plane; hold W to keep altitude inverted), Space water drop / scoop,
G gear, P pause, H help, C career, M mute, R restart. V toggles
the first-person cockpit view; hold the right mouse button and drag (or Q/E)
for a 360-degree free look that recentres on release. Five sorties: launch,
scoop, water drop, rescue, graded landing.

## Source layout
`game/js/` splits the game into single-job files: worldData, flightModel,
weatherFront, missionChain, landingGrader, terrainRenderer, aircraftRenderer,
hudInstruments, careerSave, soundSynth, gameMain.

## Provenance
Written by gpt-6.3-astra (reasoning effort xhigh) in Codex sessions started
after the bounty opened, iterated through independent judge-style reviews.
Entry status: prepared for submission before the 2026-12-20 20:00 CST deadline.
