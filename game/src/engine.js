// Kindlefall engine: pure, serializable run state. No DOM. Imported by the
// browser UI, the balance bot and the Node tests alike.
// Kindlefall — Burn Your Deck: 84 cards, 50 relics, forecast intents (v3).
import { CARDS, CLASSES, EMBERS, RELICS, RELIC_POOL, BOSS_RELICS, POTIONS,
  ENEMIES, ELITES, BOSSES, ACTS, EVENTS } from "./data.js";

export function hashSeed(str) {
  let h = 2166136261 >>> 0;
  const s = String(str);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function rng(run) { // mulberry32, state lives in run.rng
  run.rng = (run.rng + 0x6D2B79F5) >>> 0;
  let t = run.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const ri = (run, n) => Math.floor(rng(run) * n);
export const pick = (run, arr) => arr[ri(run, arr.length)];
export function shuffle(run, arr) {
  for (let i = arr.length - 1; i > 0; i--) { const j = ri(run, i + 1); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
}

let UID = 1;
export function cardInst(id, up = 0) { return { uid: UID++, id, up }; }
export function cardDef(inst) {
  const base = CARDS[inst.id];
  if (!inst.up || !base.up) return base;
  return { ...base, ...base.up, id: base.id, name: base.name + "+", up: 1 };
}
export const emberCount = (run, id) => run.embers.filter(e => e.id === id).length;
export const hasRelic = (run, id) => run.relics.includes(id);

// Kindle preview: exactly what burning this hand card would give, shown on
// the card before the player commits. Pure read, no state change.
export function kindlePreview(run, inst) {
  const def = cardDef(inst);
  if (def.unplayable) return "Cannot Kindle a Curse";
  const bits = [];
  if (inst.id === "phoenix_card") bits.push("returns Upgraded");
  else bits.push("gone forever");
  bits.push("gain its effect now");
  if (def.type === "power") bits.push("+1 Energy");
  bits.push("+ choose a permanent Ember");
  if (hasRelic(run, "ash_locket")) bits.push("heal 3");
  if (hasRelic(run, "ember_compass") && run.combat && !run.combat.compassUsed) bits.push("+1 Energy (Compass)");
  return "🔥 Burn: " + bits.join(" · ");
}

export function newRun(clsId, seedStr, asc = 0) {
  const cls = CLASSES[clsId];
  const run = {
    v: 3, cls: clsId, seed: String(seedStr), asc,
    rng: hashSeed(seedStr + ":" + clsId),
    hp: cls.hp, maxHp: cls.hp, gold: 99,
    deck: cls.deck.map(id => cardInst(id)),
    relics: [cls.relic], potions: ["fire"], potionSlots: 3,
    embers: [], act: 0, row: -1, nodeId: null, visited: [],
    map: null, combat: null, reward: null, shop: null, event: null,
    pendingEmber: null, removals: 0, rooms: 0, over: null,
    stats: { combats: 0, kills: 0, kindles: 0, cardsPlayed: 0, dmgDealt: 0, dmgTaken: 0, goldEarned: 0, elites: 0, bosses: 0 },
    log: [],
  };
  run.map = genMap(run, 0);
  return run;
}

// ---- map: 8 rows x 4 cols, row 7 is the boss ----
export function genMap(run, actIdx) {
  const rows = 8, cols = 4, nodes = [];
  const typeFor = (row) => {
    if (row === 0) return "battle";
    if (row === 7) return "boss";
    const r = rng(run);
    const eliteBoost = run.asc * 0.012;
    if (row >= 2 && r < 0.13 + eliteBoost) return "elite";
    if (r < 0.30) return "event";
    if (r < 0.40) return "rest";
    if (r < 0.48) return "shop";
    if (r < 0.53) return "treasure";
    return "battle";
  };
  for (let row = 0; row < rows; row++) {
    const n = row === 7 ? 1 : cols;
    for (let col = 0; col < n; col++) {
      nodes.push({ id: row * 10 + col, row, col: row === 7 ? 1.5 : col,
        type: typeFor(row), edges: [] });
    }
  }
  const at = (row, col) => nodes.find(n => n.row === row && n.col === col);
  for (let row = 0; row < 7; row++) {
    for (const node of nodes.filter(n => n.row === row)) {
      if (row === 6) { node.edges = [70]; continue; }
      const targets = [node.col - 1, node.col, node.col + 1].filter(c => c >= 0 && c < cols);
      const chosen = new Set([pick(run, targets)]);
      if (rng(run) < 0.55) chosen.add(pick(run, targets));
      node.edges = [...chosen].map(c => (row + 1) * 10 + c).sort();
    }
    // guarantee every next-row node has an incoming edge (boss row excluded)
    if (row === 6) continue;
    for (let col = 0; col < cols; col++) {
      const id = (row + 1) * 10 + col;
      if (!nodes.some(n => n.row === row && n.edges.includes(id))) {
        const from = at(row, Math.min(cols - 1, Math.max(0, col + (rng(run) < 0.5 ? 0 : (col ? -1 : 1)))));
        if (!from.edges.includes(id)) from.edges.push(id);
        from.edges.sort();
      }
    }
  }
  // guarantee a rest before the boss and a shop somewhere mid-act
  const row6 = nodes.filter(n => n.row === 6);
  if (!row6.some(n => n.type === "rest")) pick(run, row6).type = "rest";
  const mid = nodes.filter(n => n.row >= 2 && n.row <= 5);
  if (!mid.some(n => n.type === "shop")) pick(run, mid).type = "shop";
  return { act: actIdx, nodes };
}
export function reachable(run) {
  if (run.row < 0) return run.map.nodes.filter(n => n.row === 0).map(n => n.id);
  const cur = run.map.nodes.find(n => n.id === run.nodeId);
  return cur ? cur.edges : [];
}
export const nodeById = (run, id) => run.map.nodes.find(n => n.id === id);

// ---- encounters ----
function enemyInst(run, id, kind) {
  const src = ENEMIES[id] || ELITES[id] || BOSSES[id];
  const actScale = [1.12, 1.34, 1.56][run.act];
  const ascScale = 1 + run.asc * 0.08;
  const hp = Math.round(src.hp * (kind === "boss" ? [1, 1.08, 1.16][run.act] : kind === "elite" ? actScale * 0.95 : actScale) * ascScale * (0.92 + rng(run) * 0.16));
  return { id, name: src.name, epithet: src.epithet || "", shape: src.shape, color: src.color, hp, maxHp: hp,
    block: 0, status: {}, moveIdx: ri(run, src.moves.length), intent: null,
    stolen: null, phase: 1, kind };
}
function encounterFor(run, type) {
  const act = ACTS[run.act];
  if (type === "boss") return [act.boss];
  if (type === "elite") return [pick(run, act.elites)];
  const r = rng(run);
  const two = run.act === 0 ? 0.38 : run.act === 1 ? 0.5 : 0.58;
  if (r < two) return [pick(run, act.pool), pick(run, act.pool)];
  return [pick(run, act.pool)];
}

export function startCombat(run, type) {
  const ids = encounterFor(run, type);
  const c = {
    type, turn: 0, energy: 3, maxEnergy: 3 + run.relics.filter(id =>
      ["philosopher","sozu","ectoplasm","cursed_key","fusion_hammer","velvet_choker","runic_dome","coffee_dripper"].includes(id)).length,
    hand: [], draw: shuffle(run, run.deck.map(d => ({ ...d }))), discard: [], exhaustPile: [],
    enemies: ids.map(id => enemyInst(run, id, type)),
    block: 0, status: {}, kindlesLeft: 1, kindled: false, cardsThisTurn: 0,
    attacksThisTurn: 0, attacksPlayed: 0, firstZeroUsed: false, firstAttackUsed: false,
    blockGainedThisTurn: false, shuffles: 0, over: null, fx: [], log: [],
  };
  run.combat = c;
  run.stats.combats++;
  if (type === "elite") run.stats.elites++;
  if (type === "boss") run.stats.bosses++;
  // relic / ember openers
  if (hasRelic(run, "anchor")) c.block += 10;
  if (hasRelic(run, "vajra") || emberCount(run, "ember_strength")) c.status.str = (c.status.str || 0) + 1;
  if (hasRelic(run, "oddly_smooth") || emberCount(run, "ember_dex")) c.status.dex = (c.status.dex || 0) + 1;
  if (hasRelic(run, "thorn_crown") || hasRelic(run, "bronze_scales")) c.status.thorns = (c.status.thorns || 0) + 3;
  if (emberCount(run, "ember_thorns")) c.status.thorns = (c.status.thorns || 0) + 2 * emberCount(run, "ember_thorns");
  if (hasRelic(run, "blood_vial")) heal(run, 2);
  if (hasRelic(run, "bag_of_marbles")) for (const e of c.enemies) e.status.vuln = (e.status.vuln || 0) + 1;
  if (hasRelic(run, "philosopher")) for (const e of c.enemies) e.status.str = (e.status.str || 0) + 1;
  if (hasRelic(run, "toolbox")) c.hand.push(cardInst(pick(run, ["glass_shiv","feint","flash","swift_strike"])));
  for (const e of c.enemies) rollIntent(run, e);
  startPlayerTurn(run, true);
  return c;
}

function srcOf(e) {
  const src = ENEMIES[e.id] || ELITES[e.id] || BOSSES[e.id];
  if (e.phase === 2 && src.phase2) return { ...src, moves: src.phase2.moves, name: src.phase2.name };
  return src;
}
export function rollIntent(run, e) {
  if (e.hp <= 0) { e.intent = null; return; }
  if (e.stolen) { e.intent = { k: "stolen" }; return; }
  const moves = srcOf(e).moves;
  e.intent = { ...moves[e.moveIdx % moves.length] };
  e.moveIdx++;
}
// Forecast (v3): the enemy's exact NEXT intent, shown as a "next:" chip.
// Moves cycle deterministically and rollIntent leaves moveIdx pointing at
// the following move, so this is a pure peek: it consumes no RNG and
// mutates nothing (save/load stays byte-identical, balance untouched).
// Two cases need care to stay truthful:
//  - intent "steal": if a card can actually be stolen (draw/discard pile,
//    counting hand cards that will be discarded at end of turn), the next
//    intent is "stolen" (plays your card); otherwise the thief attacks
//    instead and the cycle simply advances.
//  - intent "stolen": moveIdx was not advanced while holding the card, so
//    the next intent is moves[moveIdx] once the card is played back.
export function forecastIntent(run, e) {
  if (!e || e.hp <= 0 || !e.intent) return null;
  const moves = srcOf(e).moves;
  if (e.intent.k === "steal") {
    const c = run.combat;
    const pile = c ? (c.draw.length || c.discard.length) : 0;
    const incoming = c ? c.hand.filter(h => {
      const d = cardDef(h); return !d.retain && !d.ethereal;
    }).length : 0;
    if (pile || incoming) return { k: "stolen" };
  }
  return { ...moves[e.moveIdx % moves.length] };
}
function intentLabel(run, e, it, strDelta = 0) {
  const str = (e.status.str || 0) + strDelta;
  switch (it.k) {
    // +run.act matches enemyTurn's damage exactly (v2 label under-reported
    // Acts II/III by 1-2; the damage itself is unchanged).
    case "attack": return { icon: "⚔", label: `${it.a + str + Math.floor(run.asc / 2) + run.act}${it.h ? "×" + it.h : ""}` };
    case "block": return { icon: "🛡", label: `${it.a}` };
    case "buff": return { icon: "⬆", label: "Buff" };
    case "debuff": return { icon: "⬇", label: "Debuff" };
    case "steal": return { icon: "✋", label: "STEAL" };
    case "stolen": return { icon: "🃏", label: "Plays your card!" };
    case "summon": return { icon: "✚", label: "Summon" };
    case "charge": return { icon: "⚡", label: "Charging…" };
    case "poison": return { icon: "☠", label: `Poison ${it.a}` };
    default: return { icon: "?", label: it.k };
  }
}
export function intentInfo(run, e) {
  const it = e.intent;
  if (!it) return { icon: "…", label: "" };
  if (hasRelic(run, "runic_dome")) return { icon: "?", label: "Hidden" };
  return intentLabel(run, e, it);
}
export function forecastInfo(run, e) {
  const it = forecastIntent(run, e);
  if (!it) return null;
  if (hasRelic(run, "runic_dome")) return { icon: "?", label: "Hidden" };
  // Strength the enemy will have gained by next turn: this turn's
  // buff/charge lands first, and a Dark Shackles penalty expires.
  let strDelta = e.shackled || 0;
  if (e.intent.k === "buff") strDelta += e.intent.str || 1;
  if (e.intent.k === "charge") strDelta += 1;
  return intentLabel(run, e, it, strDelta);
}

export function heal(run, amt) { run.hp = Math.min(run.maxHp, run.hp + amt); }
function gainBlock(run, amt) {
  const c = run.combat;
  let v = amt + (c.status.dex || 0);
  if (c.status.frail && !hasRelic(run, "turnip")) v = Math.floor(v * 0.75);
  if (!c.blockGainedThisTurn && emberCount(run, "ember_ward")) v += 3 * emberCount(run, "ember_ward");
  c.blockGainedThisTurn = true;
  c.block += Math.max(0, v);
  return v;
}
function damagePlayer(run, raw, source) {
  const c = run.combat;
  let dmg = raw;
  if (source && source.status.weak) dmg = Math.floor(dmg * 0.75);
  if (c.status.vuln) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(c.block, dmg);
  c.block -= blocked;
  const lost = dmg - blocked;
  run.hp -= lost;
  run.stats.dmgTaken += lost;
  c.fx.push({ t: "phit", amt: lost, blocked });
  if (source && c.status.thorns && lost >= 0) damageEnemy(run, source, c.status.thorns, true);
  if (run.hp <= 0) { run.hp = 0; run.over = "dead"; c.over = "dead"; }
  return lost;
}
function damageEnemy(run, e, raw, pierce = false) {
  if (e.hp <= 0) return 0;
  let dmg = raw;
  if (!pierce && e.status.vuln) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked;
  const lost = dmg - blocked;
  e.hp -= lost;
  run.stats.dmgDealt += lost;
  run.combat.fx.push({ t: "ehit", id: e.id, amt: lost, blocked });
  if (e.hp <= 0) {
    e.hp = 0; e.intent = null; run.stats.kills++;
    if (e.stolen) { run.combat.discard.push(e.stolen); e.stolen = null;
      run.combat.log.push(`You recover your stolen ${cardDef(run.combat.discard[run.combat.discard.length-1]).name}!`); }
  } else if (e.kind === "boss" && e.phase === 1) {
    const src = BOSSES[e.id];
    if (src.phase2 && e.hp <= e.maxHp * src.phase2.hpFrac) {
      e.phase = 2; e.name = src.phase2.name; e.moveIdx = 0;
      e.status.str = (e.status.str || 0) + 2;
      run.combat.log.push(`${e.name} — phase two!`);
      rollIntent(run, e);
    }
  }
  return lost;
}
const alive = (run) => run.combat.enemies.filter(e => e.hp > 0);

export function drawCards(run, n) {
  const c = run.combat;
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) break;
    if (!c.draw.length) {
      if (!c.discard.length) break;
      c.draw = shuffle(run, c.discard); c.discard = []; c.shuffles++;
      if (hasRelic(run, "sundial") && c.shuffles % 3 === 0) c.energy += 2;
    }
    c.hand.push(c.draw.pop());
  }
}

function startPlayerTurn(run, first = false) {
  const c = run.combat;
  c.turn++;
  c.block = first ? c.block : 0;
  c.blockGainedThisTurn = false;
  c.cardsThisTurn = 0; c.attacksThisTurn = 0; c.firstZeroUsed = false;
  if (!(hasRelic(run, "ice_cream") && !first)) c.energy = c.maxEnergy;
  else c.energy += c.maxEnergy;
  if (first && hasRelic(run, "lantern")) c.energy += 1;
  if (c.status.regen) { heal(run, c.status.regen); c.status.regen--; }
  // innate first
  if (first) {
    const innate = c.draw.filter(d => cardDef(d).innate);
    for (const d of innate) { c.draw.splice(c.draw.indexOf(d), 1); c.hand.push(d); }
  }
  let draw = 5;
  if (first && emberCount(run, "ember_draw")) draw += emberCount(run, "ember_draw");
  if (c.drawNext) { draw += c.drawNext; c.drawNext = 0; }
  drawCards(run, draw);
}

function applyFx(run, fx, target, inst) {
  const c = run.combat;
  const def = inst ? cardDef(inst) : null;
  for (const op of fx || []) {
    const [k, a, b] = op;
    const tgt = target && target.hp > 0 ? target : alive(run)[0];
    switch (k) {
      case "dmg": {
        let v = a + (c.status.str || 0) + emberCount(run, "ember_edge");
        if (def && def.cost === 0) {
          if (hasRelic(run, "fractured_mirror") && c.firstZeroCard) v += 2;
          v += c.status.zeroPlus || 0;
        }
        if (c.doubleNextAttack) { v *= 2; c.doubleNextAttack = false; }
        if (tgt) damageEnemy(run, tgt, v);
        break;
      }
      case "dmgPerEmber": if (tgt) damageEnemy(run, tgt, a * Math.max(1, run.embers.length) + (c.status.str || 0)); break;
      case "dmgPoison": if (tgt) damageEnemy(run, tgt, (tgt.status.poison || 0) * a); break;
      case "all": for (const e of [...alive(run)]) damageEnemy(run, e, a + (c.status.str || 0) + emberCount(run, "ember_edge")); break;
      case "allPerEmber": for (const e of [...alive(run)]) damageEnemy(run, e, a * Math.max(1, run.embers.length)); break;
      case "hits": for (let i = 0; i < a; i++) if (tgt && tgt.hp > 0) damageEnemy(run, tgt, b + (c.status.str || 0) + emberCount(run, "ember_edge")); break;
      case "allHits": for (let i = 0; i < a; i++) for (const e of [...alive(run)]) damageEnemy(run, e, b + (c.status.str || 0)); break;
      case "block": gainBlock(run, a); break;
      case "poison": if (tgt) addStatus(run, tgt, "poison", a); break;
      case "poisonAll": for (const e of alive(run)) addStatus(run, e, "poison", a); break;
      case "poisonDouble": if (tgt) tgt.status.poison = (tgt.status.poison || 0) * 2; break;
      case "spore": if (tgt) addStatus(run, tgt, "spore", a); break;
      case "sporeAll": for (const e of alive(run)) addStatus(run, e, "spore", a); break;
      case "draw": drawCards(run, a); break;
      case "drawAttacks": {
        let got = 0;
        for (let i = c.draw.length - 1; i >= 0 && got < a && c.hand.length < 10; i--) {
          if (cardDef(c.draw[i]).type === "attack") { c.hand.push(c.draw.splice(i, 1)[0]); got++; }
        }
        if (got < a) drawCards(run, a - got);
        break;
      }
      case "drawIfVuln": if (tgt && tgt.status.vuln) drawCards(run, a); break;
      case "energy": c.energy += a; break;
      case "str": c.status.str = (c.status.str || 0) + a; break;
      case "dex": c.status.dex = (c.status.dex || 0) + a; break;
      case "thorns": c.status.thorns = (c.status.thorns || 0) + a; break;
      case "regen": c.status.regen = (c.status.regen || 0) + a; break;
      case "weak": if (tgt) addStatus(run, tgt, "weak", a); break;
      case "vuln": if (tgt) addStatus(run, tgt, "vuln", a); break;
      case "frail": if (tgt) addStatus(run, tgt, "frail", a); break;
      case "heal": heal(run, a); break;
      case "self": run.hp -= a; run.stats.dmgTaken += a; if (run.hp <= 0) { run.hp = 0; run.over = "dead"; c.over = "dead"; } break;
      case "discardRandom": if (c.hand.length) c.discard.push(c.hand.splice(ri(run, c.hand.length), 1)[0]); break;
      case "reshuffle": c.draw = shuffle(run, [...c.draw, ...c.discard]); c.discard = []; break;
      case "shackle": if (tgt) { tgt.status.str = (tgt.status.str || 0) - a; tgt.shackled = (tgt.shackled || 0) + a; } break;
      case "greed": c.greed = (c.greed || 0) + a; break;
      case "upgradeAll": for (const pile of [c.hand, c.draw, c.discard]) for (const d of pile) d.up = 1; break;
      case "topdeck": if (c.hand.length) c.draw.push(c.hand.splice(ri(run, c.hand.length), 1)[0]); break;
      case "kindlePlus": c.kindlesLeft += a; break;
      case "kindlePoison": c.kindlePoison = (c.kindlePoison || 0) + a; break;
      case "poisonTick": c.status.poisonTick = (c.status.poisonTick || 0) + a; break;
      case "cuts": c.status.cuts = (c.status.cuts || 0) + a; break;
      case "zeroPlus": c.status.zeroPlus = (c.status.zeroPlus || 0) + a; break;
      case "phoenix": break;
    }
  }
}
function addStatus(run, e, k, a) {
  if (["weak","vuln","frail","poison","spore"].includes(k) && e.status.artifact > 0) {
    e.status.artifact--; return;
  }
  e.status[k] = (e.status[k] || 0) + a;
}
function addPlayerDebuff(run, k, a) {
  const c = run.combat;
  if (k === "weak" && hasRelic(run, "ginger")) return;
  if (k === "frail" && hasRelic(run, "turnip")) return;
  if (c.status.artifact > 0) { c.status.artifact--; return; }
  c.status[k] = (c.status[k] || 0) + a;
}

export function canPlay(run, inst) {
  const c = run.combat; if (!c || c.over || run.pendingEmber) return false;
  const def = cardDef(inst);
  if (def.unplayable) return false;
  if (hasRelic(run, "velvet_choker") && c.cardsThisTurn >= 6) return false;
  return def.x ? true : c.energy >= def.cost;
}
export function needsTarget(inst) {
  const def = cardDef(inst);
  return (def.fx || []).some(op => ["dmg","hits","poison","spore","weak","vuln","frail","dmgPoison","poisonDouble","shackle","dmgPerEmber"].includes(op[0]));
}

export function playCard(run, handIdx, targetIdx = 0) {
  const c = run.combat;
  const inst = c.hand[handIdx];
  if (!inst || !canPlay(run, inst)) return false;
  const def = cardDef(inst);
  const target = alive(run)[targetIdx] || alive(run)[0];
  c.hand.splice(handIdx, 1);
  const cost = def.x ? c.energy : def.cost;
  c.energy -= cost;
  c.cardsThisTurn++; run.stats.cardsPlayed++;
  c.firstZeroCard = def.cost === 0 && !c.firstZeroUsed;
  if (def.cost === 0) {
    if (!c.firstZeroUsed && emberCount(run, "ember_spark") && c.turn >= 1 && !c.sparkUsed) {
      c.energy += emberCount(run, "ember_spark"); c.sparkUsed = true;
    }
    c.firstZeroUsed = true;
  }
  if (def.type === "attack") {
    c.attacksThisTurn++; c.attacksPlayed++;
    if (hasRelic(run, "pen_nib") && c.attacksPlayed % 10 === 0) c.doubleNextAttack = true;
    if (!c.firstAttackUsed && emberCount(run, "ember_vuln") && target) {
      addStatus(run, target, "vuln", emberCount(run, "ember_vuln")); c.firstAttackUsed = true;
    }
    if (c.attacksThisTurn === 3) {
      if (hasRelic(run, "shuriken")) c.status.str = (c.status.str || 0) + 1;
      if (hasRelic(run, "kunai")) c.status.dex = (c.status.dex || 0) + 1;
    }
  }
  let fx = def.fx;
  if (def.x) fx = fx.map(op => op[0] === "dmg" ? ["dmg", op[1] * Math.max(1, cost)] : op);
  applyFx(run, fx, target, inst);
  if (def.ashen && target && target.hp > 0) damageEnemy(run, target, def.ashen * run.embers.length);
  if (def.ashenBlock) gainBlock(run, def.ashenBlock * run.embers.length);
  if (def.ashenSpore && target) addStatus(run, target, "spore", def.ashenSpore * run.embers.length);
  if (def.ashenSporeAll) for (const e of alive(run)) addStatus(run, e, "spore", def.ashenSporeAll * run.embers.length);
  if (def.ashenAll) for (const e of [...alive(run)]) damageEnemy(run, e, def.ashenAll * run.embers.length);
  if (def.kindled && c.kindled) applyFx(run, def.kindled, target, inst);
  if (c.status.cuts) for (const e of [...alive(run)]) damageEnemy(run, e, c.status.cuts, true);
  if (def.type === "power" || def.exhaust) c.exhaustPile.push(inst);
  else c.discard.push(inst);
  c.log.push(`Played ${def.name}.`);
  checkCombatEnd(run);
  return true;
}

// ---- Kindle: burn a hand card forever, gain its effect + choose an Ember ----
export function kindleCard(run, handIdx, targetIdx = 0) {
  const c = run.combat;
  if (!c || c.kindlesLeft <= 0 || run.pendingEmber) return false;
  const inst = c.hand[handIdx];
  if (!inst) return false;
  const def = cardDef(inst);
  if (def.unplayable) return false;
  c.hand.splice(handIdx, 1);
  const target = alive(run)[targetIdx] || alive(run)[0];
  // immediate effect of the burned card
  if (def.type === "power") { c.energy += 1; applyFx(run, def.fx, target, inst); }
  else applyFx(run, def.fx, target, inst);
  // permanent removal from the run deck (Phoenix returns)
  if (inst.id === "phoenix_card") {
    c.hand.push({ ...inst, up: 1 });
    c.log.push("The Phoenix returns from ash, Upgraded!");
  } else {
    run.deck = run.deck.filter(d => d.uid !== inst.uid);
    c.exhaustPile.push(inst);
  }
  c.kindlesLeft--; c.kindled = true; run.stats.kindles++;
  if (hasRelic(run, "ember_heart") && run.stats.kindles >= 1 && !c.heartUsed) { drawCards(run, 1); c.heartUsed = true; }
  if (hasRelic(run, "ash_locket")) heal(run, 3);
  if (hasRelic(run, "ember_compass") && !c.compassUsed) { c.energy += 1; c.compassUsed = true; }
  if (c.kindlePoison) for (const e of alive(run)) addStatus(run, e, "poison", c.kindlePoison);
  c.fx.push({ t: "kindle", name: def.name });
  c.log.push(`🔥 KINDLED ${def.name} — burned forever. Choose an Ember.`);
  run.pendingEmber = { burned: def.name, choices: emberChoices(run) };
  checkCombatEnd(run);
  return true;
}
export function emberChoices(run) {
  const pool = shuffle(run, [...EMBERS]);
  return pool.slice(0, 3).map(e => e.id);
}
export function chooseEmber(run, idx) {
  if (!run.pendingEmber) return false;
  const id = run.pendingEmber.choices[idx];
  run.embers.push({ id, burned: run.pendingEmber.burned });
  run.pendingEmber = null;
  if (run.combat) run.combat.log.push(`Ember inscribed: ${EMBERS.find(e => e.id === id).name}.`);
  return true;
}
export function kindleAtRest(run, deckIdx) {
  const inst = run.deck[deckIdx];
  if (!inst || run.pendingEmber) return false;
  const def = cardDef(inst);
  run.deck.splice(deckIdx, 1);
  run.stats.kindles++;
  if (hasRelic(run, "ash_locket")) heal(run, 3);
  run.pendingEmber = { burned: def.name, choices: emberChoices(run) };
  return true;
}
export function usePotion(run, idx, targetIdx = 0) {
  const c = run.combat;
  const id = run.potions[idx];
  if (!id || !c || c.over) return false;
  run.potions.splice(idx, 1);
  const target = alive(run)[targetIdx] || alive(run)[0];
  const fx = { fire:[["dmg",20]], block:[["block",12]], strength:[["str",2]],
    dexterity:[["dex",2]], energy:[["energy",2]], swift:[["draw",3]],
    poison:[["poison",8]], fear:[["vuln",3]], weak:[["weak",3]],
    regen:[["regen",5]], liquid_bronze:[["thorns",3]] }[id];
  if (id === "artifact") c.status.artifact = (c.status.artifact || 0) + 1;
  else applyFx(run, fx, target, null);
  c.log.push(`Used ${POTIONS[id].name}.`);
  checkCombatEnd(run);
  return true;
}
export function endTurn(run) {
  const c = run.combat;
  if (!c || c.over || run.pendingEmber) return;
  // decay curse
  for (const inst of c.hand) if (cardDef(inst).decay) { run.hp -= cardDef(inst).decay; }
  if (run.hp <= 0) { run.hp = 0; run.over = "dead"; c.over = "dead"; return; }
  const keep = [];
  for (const inst of c.hand) {
    const def = cardDef(inst);
    if (def.retain) keep.push(inst);
    else if (def.ethereal) c.exhaustPile.push(inst);
    else c.discard.push(inst);
  }
  c.hand = keep;
  if (hasRelic(run, "orichalcum") && c.block === 0) c.block += 6;
  if (hasRelic(run, "pocketwatch") && c.cardsThisTurn <= 3) c.drawNext = 3;
  for (const k of ["weak","vuln","frail"]) if (c.status[k]) c.status[k]--;
  enemyTurn(run);
  if (!c.over && !run.over) startPlayerTurn(run);
}

function enemyTurn(run) {
  const c = run.combat;
  for (const e of c.enemies) {
    if (e.hp <= 0 || c.over || run.over) continue;
    e.block = 0;
    if (e.status.regen) { e.hp = Math.min(e.maxHp, e.hp + e.status.regen); e.status.regen--; }
    if (e.status.poison > 0) {
      const tick = e.status.poison + (c.status.poisonTick || 0) + emberCount(run, "ember_venom");
      e.hp -= tick; c.fx.push({ t: "ehit", id: e.id, amt: tick, blocked: 0, poison: true });
      e.status.poison--;
      if (e.hp <= 0) { e.hp = 0; e.intent = null; run.stats.kills++;
        if (e.stolen) { c.discard.push(e.stolen); e.stolen = null; }
        continue; }
    }
    const it = e.intent || { k: "attack", a: 6 };
    const str = (e.status.str || 0) + Math.floor(run.asc / 2) + run.act;
    switch (it.k) {
      case "attack": {
        if (e.status.spore > 0) {
          const burst = e.status.spore;
          e.status.spore = Math.floor(e.status.spore / 2);
          damageEnemy(run, e, burst, true);
          c.log.push(`Spore bursts on ${e.name} for ${burst}!`);
          if (e.hp <= 0) break;
        }
        const hits = it.h || 1;
        for (let i = 0; i < hits; i++) damagePlayer(run, it.a + str, e);
        break;
      }
      case "block": e.block += it.a; break;
      case "buff": e.status.str = (e.status.str || 0) + (it.str || 1); break;
      case "debuff":
        if (it.weak) addPlayerDebuff(run, "weak", it.weak);
        if (it.vuln) addPlayerDebuff(run, "vuln", it.vuln);
        if (it.frail) addPlayerDebuff(run, "frail", it.frail);
        break;
      case "steal": {
        const pile = c.draw.length ? c.draw : c.discard;
        if (pile.length && !e.stolen) {
          e.stolen = pile.splice(ri(run, pile.length), 1)[0];
          c.log.push(`✋ ${e.name} steals your ${cardDef(e.stolen).name}! Kill it to recover the card.`);
          if (emberCount(run, "ember_thiefbane")) damageEnemy(run, e, 8 * emberCount(run, "ember_thiefbane"), true);
          if (hasRelic(run, "name_hook") && e.hp > 0) { damageEnemy(run, e, 6, true); drawCards(run, 1); }
        } else damagePlayer(run, 6 + str, e);
        break;
      }
      case "stolen": {
        const def = cardDef(e.stolen);
        const dmgOp = (def.fx || []).find(op => op[0] === "dmg" || op[0] === "hits");
        const amt = dmgOp ? (dmgOp[0] === "hits" ? dmgOp[1] * dmgOp[2] : dmgOp[1]) : 7;
        c.log.push(`🃏 ${e.name} plays your ${def.name} against you for ${amt}!`);
        damagePlayer(run, amt + str, e);
        if (e.stolen) { c.discard.push(e.stolen); e.stolen = null; }
        break;
      }
      case "summon": {
        if (alive(run).length < 3) {
          const m = enemyInst(run, it.id, "battle");
          rollIntent(run, m); c.enemies.push(m);
          c.log.push(`${e.name} summons ${m.name}!`);
        }
        break;
      }
      case "charge": e.status.str = (e.status.str || 0) + 1; c.log.push(`${e.name} charges up…`); break;
      case "poison": addPlayerDebuff(run, "poison", it.a); break;
    }
    if (e.shackled) { e.status.str = (e.status.str || 0) + e.shackled; e.shackled = 0; }
    for (const k of ["weak","vuln","frail"]) if (e.status[k]) e.status[k]--;
    if (e.hp > 0) rollIntent(run, e);
  }
  checkCombatEnd(run);
}

export function checkCombatEnd(run) {
  const c = run.combat;
  if (!c || c.over) return;
  if (run.hp <= 0) { c.over = "dead"; run.over = "dead"; return; }
  if (alive(run).length === 0) {
    c.over = "won";
    // return stolen cards, sync deck upgrades made in combat
    run.deck = run.deck.map(d => {
      const inPiles = [...c.hand, ...c.draw, ...c.discard, ...c.exhaustPile].find(p => p.uid === d.uid);
      return inPiles ? { ...d, up: inPiles.up } : d;
    });
    let gold = c.type === "boss" ? 90 + ri(run, 40) : c.type === "elite" ? 35 + ri(run, 25) : 13 + ri(run, 12) + run.act * 4;
    if (hasRelic(run, "ectoplasm")) gold = 0;
    gold += emberCount(run, "ember_gold") * 8 + (c.greed || 0);
    run.gold += gold; run.stats.goldEarned += gold;
    if (hasRelic(run, "burning_blood")) heal(run, 6);
    if (emberCount(run, "ember_heart2")) heal(run, 2 * emberCount(run, "ember_heart2"));
    const reward = { gold, cards: cardChoices(run, c.type), potion: null, relic: null, bossRelics: null, taken: false };
    if (rng(run) < 0.42 && !hasRelic(run, "sozu")) reward.potion = pick(run, Object.keys(POTIONS));
    if (c.type === "elite") reward.relic = randomRelic(run);
    if (c.type === "boss") {
      heal(run, Math.round(run.maxHp * 0.3));
      reward.bossRelics = shuffle(run, BOSS_RELICS.filter(id => !hasRelic(run, id))).slice(0, 3);
    }
    run.reward = reward;
  }
}
export function cardChoices(run, type) {
  const n = 3 + (hasRelic(run, "prayer_wheel") && type === "battle" ? 2 : 0);
  const out = [];
  for (let i = 0; i < n; i++) out.push(randomCardId(run, type === "boss" ? 0.3 : type === "elite" ? 0.16 : 0.06));
  return out;
}
export function randomCardId(run, rareChance = 0.06) {
  const pool = Object.values(CARDS).filter(c =>
    (c.cls === run.cls || c.cls === "colorless") && c.rarity !== "basic");
  const r = rng(run);
  const want = r < rareChance ? "rare" : r < 0.42 ? "uncommon" : "common";
  const sub = pool.filter(c => c.rarity === want);
  return pick(run, sub.length ? sub : pool).id;
}
export function randomRelic(run) {
  const pool = RELIC_POOL.filter(id => !hasRelic(run, id) && !BOSS_RELICS.includes(id));
  return pool.length ? pick(run, pool) : null;
}
export function gainRelic(run, id) {
  if (!id || hasRelic(run, id)) return;
  run.relics.push(id);
  if (id === "potion_belt") run.potionSlots += 2;
  if (id === "pear") { run.maxHp += 10; heal(run, 10); }
  if (id === "mango") { run.maxHp += 14; heal(run, 14); }
  if (id === "strawberry") { run.maxHp += 7; heal(run, 7); }
  if (id === "waffle") { run.maxHp += 7; run.hp = run.maxHp; }
  if (id === "war_paint") upgradeRandom(run, 2);
  if (id === "whetstone") upgradeRandom(run, 2, "attack");
}
export function addCardToDeck(run, id) {
  const def = CARDS[id];
  let up = 0;
  if (def.type === "attack" && hasRelic(run, "molten_egg")) up = 1;
  if (def.type === "skill" && hasRelic(run, "toxic_egg")) up = 1;
  if (def.type === "power" && hasRelic(run, "frozen_egg")) up = 1;
  run.deck.push(cardInst(id, up));
}
export function upgradeRandom(run, n, type = null) {
  const cand = run.deck.filter(d => !d.up && CARDS[d.id].up && (!type || CARDS[d.id].type === type));
  shuffle(run, cand);
  for (const d of cand.slice(0, n)) d.up = 1;
}

// ---- rooms ----
export function enterNode(run, nodeId) {
  const node = nodeById(run, nodeId);
  run.nodeId = nodeId; run.row = node.row; run.visited.push(nodeId); run.rooms++;
  if (hasRelic(run, "maw_bank") && !hasRelic(run, "ectoplasm")) run.gold += 12;
  if (hasRelic(run, "tiny_chest") && run.rooms % 4 === 0 && node.type === "battle") node.type = "treasure";
  switch (node.type) {
    case "battle": case "elite": case "boss": startCombat(run, node.type); return "combat";
    case "shop": run.shop = genShop(run); if (hasRelic(run, "meal_ticket")) heal(run, 5); return "shop";
    case "rest": return "rest";
    case "event": run.event = pick(run, EVENTS); return "event";
    case "treasure": return "treasure";
    default: return "map";
  }
}
export function genShop(run) {
  const price = (base) => Math.round(base * (hasRelic(run, "membership_card") ? 0.5 : 1) * (0.9 + rng(run) * 0.25));
  return {
    cards: Array.from({ length: 5 }, () => {
      const id = randomCardId(run, 0.12);
      const rar = CARDS[id].rarity;
      return { id, price: price(rar === "rare" ? 150 : rar === "uncommon" ? 75 : 50), sold: false };
    }),
    relics: [randomRelic(run), randomRelic(run)].filter(Boolean)
      .map(id => ({ id, price: price(160), sold: false })),
    potion: { id: pick(run, Object.keys(POTIONS)), price: price(50), sold: false },
    removal: price(75 + run.removals * 25),
  };
}
export function openTreasure(run) {
  if (hasRelic(run, "cursed_key")) addCardToDeck(run, pick(run, ["curse_doubt", "curse_decay"]));
  const relic = randomRelic(run);
  if (relic) { gainRelic(run, relic); return { relic }; }
  run.gold += 80; return { gold: 80 };
}
export function applyEventOption(run, optIdx) {
  const ev = run.event;
  const opt = ev.opts[optIdx];
  const notes = [];
  for (const op of opt.fx) {
    const [k, a, b] = op;
    switch (k) {
      case "hp": if (a > 0) heal(run, a); else { run.hp += a; if (run.hp <= 0) { run.hp = 1; } } notes.push(a > 0 ? `Healed ${a}` : `Lost ${-a} HP`); break;
      case "gold": if (a < 0 && run.gold < -a) { notes.push("Not enough gold!"); return notes; }
        run.gold += a; notes.push(`${a > 0 ? "+" : ""}${a} Gold`); break;
      case "maxhp": run.maxHp += a; heal(run, a); notes.push(`+${a} Max HP`); break;
      case "ember": run.pendingEmber = { burned: ev.title, choices: emberChoices(run) }; notes.push("Choose an Ember!"); break;
      case "relic": { const r = randomRelic(run); if (r) { gainRelic(run, r); notes.push(`Relic: ${RELICS[r].name}`); } break; }
      case "curse": addCardToDeck(run, pick(run, ["curse_doubt", "curse_decay"])); notes.push("Gained a Curse…"); break;
      case "upgradeRandom": upgradeRandom(run, a); notes.push(`Upgraded ${a} card(s)`); break;
      case "rareCard": { const id = randomCardId(run, 1); addCardToDeck(run, id); notes.push(`Added ${CARDS[id].name}`); break; }
      case "card": { const id = randomCardId(run); addCardToDeck(run, id); notes.push(`Added ${CARDS[id].name}`); break; }
      case "potion": if (run.potions.length < run.potionSlots && !hasRelic(run, "sozu")) { const p = pick(run, Object.keys(POTIONS)); run.potions.push(p); notes.push(`Potion: ${POTIONS[p].name}`); } break;
      case "removeBasic": { const i = run.deck.findIndex(d => CARDS[d.id].rarity === "basic"); if (i >= 0) { notes.push(`Removed ${cardDef(run.deck[i]).name}`); run.deck.splice(i, 1); } break; }
      case "removeRandom": { const i = ri(run, run.deck.length); notes.push(`Lost ${cardDef(run.deck[i]).name}`); run.deck.splice(i, 1); break; }
      case "burnRandom": { const cand = run.deck.filter(d => CARDS[d.id].rarity !== "basic"); const d = cand.length ? pick(run, cand) : pick(run, run.deck); run.deck = run.deck.filter(x => x.uid !== d.uid); notes.push(`Burned ${cardDef(d).name}`); break; }
      case "duplicate": { const d = pick(run, run.deck); run.deck.push(cardInst(d.id, d.up)); notes.push(`Duplicated ${cardDef(d).name}`); break; }
      case "gamble": if (run.gold < a) { notes.push("Not enough gold!"); return notes; }
        run.gold -= a; if (rng(run) < 0.5) { run.gold += b; notes.push(`Won ${b} Gold!`); } else notes.push("Lost the bet."); break;
      case "gambleHp": run.hp -= a; if (rng(run) < 0.5) { heal(run, b); notes.push(`Won! Healed ${b}`); } else notes.push("Lost…"); if (run.hp <= 0) run.hp = 1; break;
      case "trap": if (rng(run) < 0.5) { run.hp -= a; if (run.hp <= 0) run.hp = 1; notes.push(`Hit! Lost ${a} HP`); } else notes.push("Dodged!"); break;
      case "eliteFight": startCombat(run, "elite"); notes.push("An Elite appears!"); break;
    }
  }
  return notes;
}

// after a boss reward: next act or victory
export function advanceAfterBoss(run) {
  if (run.act >= 2) { run.over = "won"; return "won"; }
  run.act++; run.row = -1; run.nodeId = null; run.visited = [];
  run.map = genMap(run, run.act);
  return "map";
}

export function serializeRun(run) { return JSON.stringify(run); }
export function deserializeRun(json) {
  const run = JSON.parse(json);
  // keep UID ahead of every restored card
  let max = 0;
  const scan = (arr) => { for (const d of arr || []) max = Math.max(max, d.uid || 0); };
  scan(run.deck);
  if (run.combat) { scan(run.combat.hand); scan(run.combat.draw); scan(run.combat.discard); }
  UID = Math.max(UID, max + 1);
  return run;
}
export function hashState(run) {
  const s = JSON.stringify(run);
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(16);
}
export { CARDS, CLASSES, EMBERS, RELICS, POTIONS, ACTS, EVENTS };
