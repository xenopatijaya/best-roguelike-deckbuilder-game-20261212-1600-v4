// Heuristic bot: plays full runs through the pure engine. Used by the
// balance tests (and the hidden ?auto=1 demo). Not a perfect player — a
// competent one, so win rate measures the game's difficulty honestly.
import { CARDS, cardDef, newRun, enterNode, reachable, nodeById, playCard,
  kindleCard, chooseEmber, endTurn, usePotion, canPlay, needsTarget,
  addCardToDeck, gainRelic, openTreasure, applyEventOption, advanceAfterBoss,
  heal, hasRelic, kindleAtRest } from "./engine.js";

const playedCards = new Set();
export function botCoverage() { return playedCards; }

function cardScore(run, inst) {
  const def = cardDef(inst);
  let s = 0;
  for (const op of def.fx || []) {
    const [k, a, b] = op;
    if (k === "dmg") s += a;
    else if (k === "all") s += a * 1.8;
    else if (k === "hits") s += a * b;
    else if (k === "allHits") s += a * b * 1.8;
    else if (k === "block") s += a * 0.85;
    else if (k === "poison" || k === "spore") s += a * 1.15;
    else if (k === "poisonAll" || k === "sporeAll") s += a * 1.9;
    else if (k === "draw") s += a * 3.2;
    else if (k === "energy") s += a * 4;
    else if (k === "str" || k === "dex") s += a * 5;
    else if (k === "weak" || k === "vuln" || k === "frail") s += a * 2.6;
    else if (k === "thorns") s += a * 2.2;
    else if (k === "heal") s += a * 0.7;
    else if (k === "dmgPerEmber" || k === "allPerEmber") s += a * Math.max(1, run.embers.length);
    else s += 3;
  }
  if (def.ashen) s += def.ashen * run.embers.length;
  if (def.ashenBlock) s += def.ashenBlock * run.embers.length * 0.85;
  if (def.ashenSpore) s += def.ashenSpore * run.embers.length * 1.15;
  if (def.ashenSporeAll) s += def.ashenSporeAll * run.embers.length * 1.9;
  if (def.ashenAll) s += def.ashenAll * run.embers.length * 1.8;
  if (def.kindled) s += 3;
  if (def.exhaust) s -= 1;
  return s / (def.cost + 0.6);
}
function incoming(run) {
  const c = run.combat;
  let total = 0;
  for (const e of c.enemies) {
    if (e.hp <= 0 || !e.intent) continue;
    if (e.intent.k === "attack") total += (e.intent.a + (e.status.str || 0)) * (e.intent.h || 1);
    if (e.intent.k === "stolen") total += 8;
  }
  if (c.status.vuln) total = Math.floor(total * 1.5);
  return total;
}
function bestTarget(run) {
  const alive = run.combat.enemies.filter(e => e.hp > 0);
  // kill the thief holding our card first, then lowest hp
  alive.sort((x, y) => (y.stolen ? 1 : 0) - (x.stolen ? 1 : 0) || x.hp - y.hp);
  return run.combat.enemies.indexOf(alive[0]);
}

function botCombat(run) {
  const c = run.combat;
  let guard = 0;
  while (!c.over && !run.over && guard++ < 400) {
    if (run.pendingEmber) {
      const pref = ["ember_edge", "ember_strength", "ember_ward", "ember_venom", "ember_dex", "ember_draw"];
      let idx = run.pendingEmber.choices.findIndex(id => pref.includes(id));
      chooseEmber(run, idx < 0 ? 0 : idx);
      continue;
    }
    // potion when desperate
    if (run.hp < run.maxHp * 0.3 && run.potions.length) {
      const i = run.potions.findIndex(p => ["block", "regen", "fire"].includes(p));
      if (i >= 0) { usePotion(run, i, 0); continue; }
    }
    // kindle the weakest card once, early-ish, if hand has a basic
    if (c.kindlesLeft > 0 && c.turn >= 1 && run.deck.length > 8) {
      let worst = -1, worstScore = 1e9;
      c.hand.forEach((inst, i) => {
        const def = cardDef(inst);
        if (def.unplayable || def.rarity === "rare") return;
        const s = cardScore(run, inst);
        if (s < worstScore) { worstScore = s; worst = i; }
      });
      if (worst >= 0 && (CARDS[c.hand[worst].id].rarity === "basic" || c.turn >= 3)) {
        kindleCard(run, worst, 0);
        continue;
      }
    }
    const inc = incoming(run);
    let best = -1, bestScore = -1;
    c.hand.forEach((inst, i) => {
      if (!canPlay(run, inst)) return;
      const def = cardDef(inst);
      let s = cardScore(run, inst);
      const isBlock = (def.fx || []).some(op => op[0] === "block");
      if (inc > c.block + 4 && isBlock) s += 6;
      if (inc <= c.block && isBlock) s -= 4;
      if (def.type === "power" && c.turn > 6) s -= 4;
      if (s > bestScore) { bestScore = s; best = i; }
    });
    if (best < 0) { endTurn(run); continue; }
    const inst = c.hand[best];
    playedCards.add(inst.id);
    const ok = playCard(run, best, needsTarget(inst) ? Math.max(0, run.combat.enemies.filter(e => e.hp > 0).indexOf(run.combat.enemies[bestTarget(run)])) : 0);
    if (!ok) endTurn(run);
  }
  return c.over;
}

function botReward(run) {
  const r = run.reward;
  if (!r) return;
  if (r.relic) gainRelic(run, r.relic);
  if (r.bossRelics && r.bossRelics.length) {
    const pref = ["ice_cream", "philosopher", "sozu", "pocketwatch", "coffee_dripper", "fusion_hammer"];
    const pickId = pref.find(id => r.bossRelics.includes(id)) || r.bossRelics[0];
    gainRelic(run, pickId);
  }
  if (r.potion && run.potions.length < run.potionSlots) run.potions.push(r.potion);
  let best = null, bestScore = 5.2; // skip threshold: deck thinning matters
  for (const id of r.cards) {
    const s = cardScore(run, { id, up: 0 });
    if (s > bestScore) { bestScore = s; best = id; }
  }
  if (best) addCardToDeck(run, best);
  else if (!hasRelic(run, "ectoplasm")) run.gold += 5;
  run.reward = null;
}
function botShop(run) {
  const s = run.shop;
  for (const item of s.relics) if (!item.sold && run.gold >= item.price + 40) {
    run.gold -= item.price; item.sold = true; gainRelic(run, item.id);
  }
  const sorted = [...s.cards].sort((a, b) => cardScore(run, { id: b.id, up: 0 }) - cardScore(run, { id: a.id, up: 0 }));
  for (const item of sorted) {
    if (!item.sold && run.gold >= item.price && cardScore(run, { id: item.id, up: 0 }) > 7.2) {
      run.gold -= item.price; item.sold = true; addCardToDeck(run, item.id);
    }
  }
  if (!s.potion.sold && run.gold >= s.potion.price && run.potions.length < run.potionSlots) {
    run.gold -= s.potion.price; s.potion.sold = true; run.potions.push(s.potion.id);
  }
  const basicIdx = run.deck.findIndex(d => CARDS[d.id].rarity === "basic");
  if (basicIdx >= 0 && run.gold >= s.removal + 30) {
    run.gold -= s.removal; run.deck.splice(basicIdx, 1); run.removals++;
  }
  run.shop = null;
}
function botRest(run) {
  if (run.hp < run.maxHp * 0.55 && !hasRelic(run, "coffee_dripper")) {
    heal(run, Math.round(run.maxHp * 0.3));
    if (hasRelic(run, "eternal_feather")) heal(run, Math.floor(run.deck.length / 5) * 3);
  } else if (!hasRelic(run, "fusion_hammer")) {
    const cand = run.deck.filter(d => !d.up && CARDS[d.id].up)
      .sort((a, b) => cardScore(run, b) - cardScore(run, a))[0];
    if (cand) cand.up = 1;
    if (hasRelic(run, "dream_catcher")) {
      const c2 = run.deck.find(d => !d.up && CARDS[d.id].up);
      if (c2) c2.up = 1;
    }
  }
}
function chooseNode(run) {
  const opts = reachable(run).map(id => nodeById(run, id));
  const hpFrac = run.hp / run.maxHp;
  const score = (n) => {
    switch (n.type) {
      case "boss": return 0;
      case "rest": return hpFrac < 0.6 ? 10 : 4;
      case "elite": return hpFrac > 0.65 ? 8 : 1;
      case "shop": return run.gold > 120 ? 7 : 3;
      case "treasure": return 9;
      case "event": return 6;
      default: return 5;
    }
  };
  opts.sort((a, b) => score(b) - score(a));
  return opts[0];
}

export function botRun(clsId, seed, asc = 0) {
  const run = newRun(clsId, seed, asc);
  let guard = 0;
  while (!run.over && guard++ < 300) {
    const node = chooseNode(run);
    if (!node) break;
    const kind = enterNode(run, node.id);
    if (kind === "combat") {
      botCombat(run);
      if (run.over) break;
      const wasBoss = node.type === "boss";
      botReward(run);
      run.combat = null;
      if (wasBoss) { if (advanceAfterBoss(run) === "won") break; }
    } else if (kind === "shop") botShop(run);
    else if (kind === "rest") botRest(run);
    else if (kind === "treasure") openTreasure(run);
    else if (kind === "event") {
      // pick first affordable, non-fight option with upside; else leave
      let idx = run.event.opts.length - 1;
      for (let i = 0; i < run.event.opts.length - 1; i++) {
        const fx = run.event.opts[i].fx;
        if (fx.some(op => op[0] === "eliteFight")) continue;
        if (fx.some(op => op[0] === "gold" && op[1] < 0 && run.gold < -op[1])) continue;
        if (fx.some(op => op[0] === "curse") && run.hp < run.maxHp * 0.5) continue;
        idx = i; break;
      }
      applyEventOption(run, idx);
      if (run.pendingEmber) chooseEmber(run, 0);
      if (run.combat) { botCombat(run); if (!run.over) { botReward(run); run.combat = null; } }
      run.event = null;
    }
  }
  return { won: run.over === "won", run };
}
