# Kindlefall — Burn Your Deck to Grow Stronger

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/xenopatijaya/best-roguelike-deckbuilder-game-20261212-1600-v4/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/xenopatijaya/best-roguelike-deckbuilder-game-20261212-1600-v4/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Kindlefall** is a complete roguelike deckbuilder that runs offline in a desktop browser from its own files — no build step, no network, no external assets. Its signature mechanic: **Kindle** — once per combat, burn a card from your own hand *forever* to gain its effect plus a permanent **Ember** inscription for the run. Every run, the deck that thins becomes the deck that sharpens. And beware the **Name-Thief**: he steals a card from your draw pile, holds it labelled at his side, and plays it against you next turn — kill him first to recover it.

## The game

- **KINDLE: burn a card → permanent Ember.** The hook is the game: Kindle mode previews exactly what burning each hand card gives you — its effect now, plus a permanent Ember — before you commit. Burned card names ring your hero for the rest of the run.
- **Forecast intents.** Every enemy bubble shows this turn's intent *and* a compact `next:` chip with its exact following move — including "next: plays your card!" after a steal. The forecast is a pure peek at the enemy's deterministic move cycle: it consumes no RNG, mutates no state, and is verified against the real next intent over thousands of simulated turns in the test suite. Block and Kindle decisions become two-turn plans.
- **3 classes, really different.** Ash Warden (Block/Strength), Thorn Oracle (Poison/Spore/Thorns), Glass Duelist (multi-hit/Vulnerable) — each with its own card pool, starter relic and layered SVG art.
- **A deep card pool with upgrades**, colorless cards, keywords Exhaust/Ethereal/Retain/Innate/X-cost/Kindled/Ashen, statuses Block/Strength/Dexterity/Weak/Vulnerable/Poison/Spore/Frail/Thorns/Regen/Artifact. Kindle/Ashen synergy cards and relics (Ash Locket, Ember Compass, Name-Hook) reward burning early and often.
- **Bold procedural card art.** Every card carries one oversized silhouette glyph — hammer, sword, shield, flame, brick wall — over a class-tinted sky, with rarity frames (bronze common, teal-silver uncommon, gold rare) and keyword accents (flame badge for Kindled, ember dots for Ashen, smoke for Exhaust). Readable at a glance, no emoji placeholders.
- **3 acts × branching maps** (Ashen Library → Drowned Forge → Ninth Deck) with a burning orange visited trail, glowing reachable rooms and a legend; varied enemies with epithets, elites, bosses (the Ninth Dealer has a second phase), relics including cursed boss relics, potions, risk/reward events, shops with card removal, rest sites that heal, smith, or Kindle for free.
- **Readable combat.** Intent + forecast bubbles that never cover the fighters, stolen cards labelled clear of the thief's face, Ember runes ring your hero with the names of the cards you burned beneath them, and a reward screen that counts each choice's synergy against your actual deck and Embers.
- **Meta progression.** Continue via localStorage, daily + custom seeds, Ascension 0–5, run statistics and a full codex.
- **Presentation.** DOM/CSS stage at 16:9, layered procedural SVG fighters (hooded Warden with shield and sword, masked Name-Thief with his sack, horned winged Imp, oversized bosses, never cropped) over act-themed layered backgrounds, animated cards and damage floaters, WebAudio synth SFX and generative music, keyboard play (1–9, E, K, Esc), reduced-motion and high-contrast toggles, 30-second scripted tutorial.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
node tests/engine.test.mjs && node tests/balance.mjs   # engine + forecast-truth + 300-run bot balance gate
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts    # hand-in: copies game/ + screenshots/, writes dossier.json
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
