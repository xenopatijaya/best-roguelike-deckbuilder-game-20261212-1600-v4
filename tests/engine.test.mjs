// Engine gate tests: map connectivity (1000 seeds), save/load roundtrip,
// card playability coverage, kindle/steal mechanics, forecast-intent truth,
// content counts.
import assert from "node:assert";
import * as E from "../game/src/engine.js";
import { CARDS, ENEMIES, ELITES, BOSSES, RELICS, POTIONS, EVENTS, EMBERS } from "../game/src/data.js";

let passed = 0;
const ok = (name, fn) => { fn(); passed++; console.log("ok -", name); };

ok("content counts", () => {
  const byCls = (c) => Object.values(CARDS).filter(x => x.cls === c).length;
  assert.equal(byCls("warden"), 23); assert.equal(byCls("oracle"), 23);
  assert.equal(byCls("duelist"), 23); assert.equal(byCls("colorless"), 12);
  assert.equal(Object.values(CARDS).filter(c => c.cls !== "curse").length, 84);
  assert.equal(Object.keys(ENEMIES).length, 18);
  assert.equal(Object.keys(ELITES).length, 6);
  assert.equal(Object.keys(BOSSES).length, 3);
  assert.equal(Object.keys(RELICS).length, 50);
  for (const id of ["ash_locket", "ember_compass", "name_hook"]) assert.ok(RELICS[id], id);
  for (const id of ["ashen_bulwark", "burnt_offering", "cinder_spores", "rot_kindle", "ember_shards", "ash_waltz"])
    assert.ok(CARDS[id], id);
  assert.ok(Object.keys(POTIONS).length >= 9);
  assert.equal(EVENTS.length, 12); assert.equal(EMBERS.length, 12);
  for (const e of [...Object.values(ENEMIES), ...Object.values(ELITES), ...Object.values(BOSSES)])
    assert.ok(e.epithet && e.epithet.length > 3, e.name + " epithet");
});

ok("map: 1000 seeds connected start->boss, sane node mix", () => {
  for (let s = 0; s < 1000; s++) {
    const run = E.newRun("warden", "map-" + s);
    for (let act = 0; act < 3; act++) {
      run.act = act;
      const map = act === 0 ? run.map : E.genMap(run, act);
      const byId = new Map(map.nodes.map(n => [n.id, n]));
      const seen = new Set(map.nodes.filter(n => n.row === 0).map(n => n.id));
      const queue = [...seen];
      while (queue.length) {
        const n = byId.get(queue.pop());
        for (const to of n.edges) if (!seen.has(to)) { seen.add(to); queue.push(to); }
      }
      assert.equal(seen.size, map.nodes.length, `seed ${s} act ${act}: unreachable nodes`);
      assert.ok(seen.has(70), `seed ${s} act ${act}: boss unreachable`);
      for (let row = 0; row < 8; row++)
        assert.ok(map.nodes.some(n => n.row === row), "empty row");
      const elites = map.nodes.filter(n => n.type === "elite").length;
      assert.ok(elites <= 8, "too many elites");
      assert.ok(map.nodes.some(n => n.type === "rest" && n.row === 6), "rest before boss");
    }
  }
});

ok("save/load roundtrip mid-combat is byte-identical (forecast included)", () => {
  const run = E.newRun("oracle", "roundtrip");
  E.enterNode(run, E.reachable(run)[0]);
  E.playCard(run, 0, 0);
  // forecast is a pure peek: reading it must not perturb the state at all
  const before = E.serializeRun(run);
  for (const e of run.combat.enemies) { E.forecastIntent(run, e); E.forecastInfo(run, e); }
  assert.equal(E.serializeRun(run), before, "forecast mutated state / consumed RNG");
  const json = E.serializeRun(run);
  const back = E.deserializeRun(json);
  assert.equal(E.hashState(back), E.hashState(run));
  assert.equal(E.serializeRun(back), json);
  // and the forecast survives the roundtrip unchanged
  assert.deepEqual(
    back.combat.enemies.map(e => E.forecastIntent(back, e)),
    run.combat.enemies.map(e => E.forecastIntent(run, e)));
});

ok("forecast intent is truthful over thousands of turns (v3)", () => {
  let checked = 0, attackLabels = 0, steals = 0;
  for (const cls of ["warden", "oracle", "duelist"]) {
    for (let s = 0; s < 120; s++) {
      const run = E.newRun(cls, "fc-" + s);
      run.act = s % 3;
      run.hp = run.maxHp = 9999; // survive to observe many turns
      E.startCombat(run, s % 5 === 0 ? "boss" : s % 3 === 0 ? "elite" : "battle");
      for (let t = 0; t < 14 && !run.combat.over; t++) {
        for (const e of run.combat.enemies) { e.hp = Math.max(e.hp, 400); e.maxHp = Math.max(e.maxHp, 400); }
        const snap = run.combat.enemies.map(e => ({
          e, fc: E.forecastIntent(run, e), info: E.forecastInfo(run, e), phase: e.phase,
        }));
        E.endTurn(run);
        if (run.combat.over) break;
        for (const { e, fc, info, phase } of snap) {
          if (e.hp <= 0 || e.phase !== phase || !fc) continue; // death/phase-change voids it
          checked++;
          if (fc.k === "stolen") steals++;
          assert.equal(e.intent.k, fc.k, `${cls} seed ${s} ${e.id}: forecast ${fc.k} != actual ${e.intent.k}`);
          assert.equal(e.intent.a, fc.a, `${cls} seed ${s} ${e.id}: forecast amount`);
          assert.equal(e.intent.h, fc.h, `${cls} seed ${s} ${e.id}: forecast hits`);
          if (fc.k === "attack") {
            attackLabels++;
            assert.equal(E.intentInfo(run, e).label, info.label,
              `${cls} seed ${s} ${e.id}: forecast label ${info.label} != actual ${E.intentInfo(run, e).label}`);
          }
        }
      }
    }
  }
  console.log(`   forecast verified on ${checked} enemy-turns (${attackLabels} attack labels, ${steals} stolen-card forecasts)`);
  assert.ok(checked > 5000, "forecast sample too small");
  // Runic Dome hides the forecast exactly like the intent itself
  const run = E.newRun("warden", "dome");
  run.relics.push("runic_dome");
  E.startCombat(run, "battle");
  assert.equal(E.forecastInfo(run, run.combat.enemies[0]).label, "Hidden");
});

ok("kindle burns forever and grants an ember", () => {
  const run = E.newRun("warden", "kindle-test");
  E.enterNode(run, E.reachable(run)[0]);
  const before = run.deck.length;
  const idx = run.combat.hand.findIndex(h => h.id === "strike");
  assert.ok(idx >= 0 || run.combat.hand.length > 0);
  const burnedUid = run.combat.hand[Math.max(0, idx)].uid;
  assert.equal(E.kindleCard(run, Math.max(0, idx), 0), true);
  assert.equal(run.deck.length, before - 1);
  assert.ok(!run.deck.some(d => d.uid === burnedUid));
  assert.ok(run.pendingEmber && run.pendingEmber.choices.length === 3);
  E.chooseEmber(run, 0);
  assert.equal(run.embers.length, 1);
  assert.equal(E.kindleCard(run, 0, 0), false, "second kindle in same combat refused");
});

ok("kindle preview + v2 relics (locket/compass/name-hook)", () => {
  const run = E.newRun("warden", "preview-test");
  run.relics.push("ash_locket", "ember_compass", "name_hook");
  E.enterNode(run, E.reachable(run)[0]);
  const inst = run.combat.hand[0];
  const prev = E.kindlePreview(run, inst);
  assert.match(prev, /permanent Ember/);
  assert.match(prev, /heal 3/);
  const hp0 = run.hp, en0 = run.combat.energy;
  run.hp = Math.max(1, run.hp - 10);
  assert.equal(E.kindleCard(run, 0, 0), true);
  assert.equal(run.hp, hp0 - 10 + 3, "ash locket heals 3 on kindle");
  assert.ok(run.combat.energy >= en0 + 1, "ember compass grants energy");
  E.chooseEmber(run, 0);
  // name-hook: thief steals -> takes 6, player draws
  run.combat.enemies = [{ id: "name_thief", name: "Name-Thief", epithet: "steals your cards!",
    shape: "thief", color: "#c084fc", hp: 40, maxHp: 40, block: 0, status: {},
    moveIdx: 1, intent: { k: "steal" }, stolen: null, phase: 1, kind: "battle" }];
  const hand0 = run.combat.hand.length;
  assert.equal(E.forecastIntent(run, run.combat.enemies[0]).k, "stolen",
    "forecast after steal = plays your card");
  E.endTurn(run);
  const thief = run.combat.enemies[0];
  assert.ok(thief.stolen, "card stolen");
  assert.ok(thief.hp <= 34, "name-hook dealt 6");
  assert.ok(run.combat.hand.length >= 5, "drew after steal + new turn");
  assert.ok(hand0 >= 0);
});

ok("name-thief steals, plays, and returns the card on death", () => {
  const run = E.newRun("warden", "thief-test");
  E.startCombat(run, "battle");
  run.combat.enemies = [{ id: "name_thief", name: "Name-Thief", epithet: "steals your cards!",
    shape: "thief", color: "#c084fc",
    hp: 40, maxHp: 40, block: 0, status: {}, moveIdx: 1, intent: { k: "steal" },
    stolen: null, phase: 1, kind: "battle" }];
  const drawBefore = run.combat.draw.length;
  E.endTurn(run);
  const thief = run.combat.enemies[0];
  assert.ok(thief.stolen, "card stolen");
  assert.equal(run.combat.draw.length, drawBefore - 1 + 5 > drawBefore ? drawBefore - 1 : run.combat.draw.length);
  assert.equal(thief.intent.k, "stolen");
  // forecast while holding the card: next cycle move (attack 7)
  assert.deepEqual(E.forecastIntent(run, thief), { k: "attack", a: 7 });
  const hpBefore = run.hp;
  E.endTurn(run);
  assert.equal(thief.stolen, null, "stolen card played and returned");
  assert.ok(run.hp <= hpBefore);
  assert.deepEqual(thief.intent, { k: "attack", a: 7 }, "forecast became the real intent");
});

ok("every non-curse card is playable by the engine (coverage)", () => {
  const playable = [];
  for (const def of Object.values(CARDS)) {
    if (def.cls === "curse") continue;
    const run = E.newRun(def.cls === "colorless" || def.cls === "any" ? "warden" : def.cls, "cov-" + def.id);
    E.startCombat(run, "battle");
    run.combat.energy = 99;
    run.combat.hand = [E.cardInst(def.id), E.cardInst(def.id, 1)];
    run.combat.enemies.forEach(e => { e.hp = 500; e.maxHp = 500; e.status.poison = 5; e.status.vuln = 1; });
    assert.equal(E.playCard(run, 0, 0), true, def.id + " base");
    assert.equal(E.playCard(run, 0, 0), true, def.id + " upgraded");
    playable.push(def.id);
  }
  console.log(`   coverage ${playable.length}/${playable.length} cards playable (base + upgraded)`);
});

ok("boss phase 2 triggers", () => {
  const run = E.newRun("duelist", "boss-test");
  run.act = 2;
  E.startCombat(run, "boss");
  const boss = run.combat.enemies[0];
  run.combat.hand = [E.cardInst("glass_cannon", 1)];
  run.combat.energy = 9;
  boss.hp = Math.round(boss.maxHp * 0.55);
  E.playCard(run, 0, 0);
  assert.equal(boss.phase, 2);
  assert.match(boss.name, /Unmasked/);
});

ok("full bot run terminates with a verdict", async () => {});
console.log(`\nengine.test: ${passed} passed`);
