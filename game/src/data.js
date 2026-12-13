// Kindlefall content tables: cards, enemies, relics, potions, events, embers.
// Kindlefall — Burn Your Deck: 84 cards, 50 relics, forecast intents (v3).
// Card fx ops: dmg, all (all enemies), hits [n,per], block, poison, spore,
// draw, energy, str, dex, weak, vuln, thorns, heal, frail, artifact,
// regen, exhaustHand, discardDraw, gold, maxhp, kindleBonus handled by flags.
// flags: exhaust, ethereal, retain, innate, x (X-cost), kindled (fx2 if
// kindled this combat), ashen (fx scales per ember: +ashen dmg/block).

function card(id, cls, name, cost, type, rarity, icon, text, fx, opts = {}) {
  return { id, cls, name, cost, type, rarity, icon, text, fx, ...opts };
}

export const CLASSES = {
  warden: {
    id: "warden", name: "Ash Warden", title: "Keeper of the Ninth Deck",
    hp: 69, color: "#ff9a3c", color2: "#7a2d12", shape: "warden",
    desc: "Block & Strength. Kindle first, hit harder forever.",
    relic: "ember_heart",
    deck: ["strike","strike","strike","strike","defend","defend","defend","defend","cinder_slam","kindle_spark"],
  },
  oracle: {
    id: "oracle", name: "Thorn Oracle", title: "She Who Reads the Rot",
    hp: 76, color: "#7ee787", color2: "#14532d", shape: "oracle",
    desc: "Poison, Spore & Thorns. Enemies kill themselves politely.",
    relic: "thorn_crown",
    deck: ["strike","strike","strike","strike","defend","defend","defend","defend","spore_bloom","kindle_spark"],
  },
  duelist: {
    id: "duelist", name: "Glass Duelist", title: "The Shattered Waltz",
    hp: 72, color: "#7dd3fc", color2: "#1e3a5f", shape: "duelist",
    desc: "Multi-hit & Vulnerable. Fragile, furious, first.",
    relic: "fractured_mirror",
    deck: ["strike","strike","strike","strike","defend","defend","defend","defend","glass_shiv","kindle_spark"],
  },
};

export const CARDS = {};
function add(...cs) { for (const c of cs) CARDS[c.id] = c; }

// ---- shared basics ----
add(
  card("strike","any","Strike",1,"attack","basic","sword","Deal 6 damage.",[["dmg",6]],{up:{text:"Deal 9 damage.",fx:[["dmg",9]]}}),
  card("defend","any","Defend",1,"skill","basic","shield","Gain 5 Block.",[["block",5]],{up:{text:"Gain 8 Block.",fx:[["block",8]]}}),
  card("kindle_spark","any","Kindle Spark",0,"skill","basic","flame","Gain 1 Energy. Draw 1. Exhaust.",[["energy",1],["draw",1]],{exhaust:1,up:{text:"Gain 1 Energy. Draw 2. Exhaust.",fx:[["energy",1],["draw",2]]}}),
);

// ---- Ash Warden (23) ----
add(
  card("cinder_slam","warden","Cinder Slam",2,"attack","common","hammer","Deal 12 damage. Gain 4 Block.",[["dmg",12],["block",4]],{up:{text:"Deal 16 damage. Gain 6 Block.",fx:[["dmg",16],["block",6]]}}),
  card("ember_guard","warden","Ember Guard",1,"skill","common","shield","Gain 7 Block. Kindled: +4.",[["block",7]],{kindled:[["block",4]],up:{text:"Gain 10 Block. Kindled: +5.",fx:[["block",10]],kindled:[["block",5]]}}),
  card("ash_strike","warden","Ashen Strike",1,"attack","common","sword","Deal 5 damage. +2 per Ember.",[["dmg",5]],{ashen:2,up:{text:"Deal 7 damage. +3 per Ember.",fx:[["dmg",7]],ashen:3}}),
  card("iron_oath","warden","Iron Oath",1,"power","uncommon","banner","Gain 2 Strength.",[["str",2]],{up:{text:"Gain 3 Strength.",fx:[["str",3]]}}),
  card("bulwark","warden","Bulwark",2,"skill","common","wall","Gain 13 Block.",[["block",13]],{up:{text:"Gain 17 Block.",fx:[["block",17]]}}),
  card("flame_wave","warden","Flame Wave",2,"attack","uncommon","wave","Deal 9 damage to ALL enemies.",[["all",9]],{up:{text:"Deal 12 damage to ALL enemies.",fx:[["all",12]]}}),
  card("pyre_rite","warden","Pyre Rite",1,"skill","uncommon","flame","Gain 1 Energy. Draw 2. Exhaust.",[["energy",1],["draw",2]],{exhaust:1,up:{cost:0}}),
  card("searing_edge","warden","Searing Edge",1,"attack","common","sword","Deal 8 damage. Apply 1 Weak.",[["dmg",8],["weak",1]],{up:{text:"Deal 11 damage. Apply 2 Weak.",fx:[["dmg",11],["weak",2]]}}),
  card("stone_skin","warden","Stone Skin",1,"power","uncommon","gem","Gain 2 Dexterity.",[["dex",2]],{up:{text:"Gain 3 Dexterity.",fx:[["dex",3]]}}),
  card("reckoning","warden","Reckoning",3,"attack","rare","hammer","Deal 24 damage. Kindled: deal 12 more.",[["dmg",24]],{kindled:[["dmg",12]],up:{text:"Deal 32 damage. Kindled: deal 14 more.",fx:[["dmg",32]],kindled:[["dmg",14]]}}),
  card("ash_veil","warden","Ash Veil",1,"skill","common","veil","Gain 6 Block. Draw 1.",[["block",6],["draw",1]],{up:{text:"Gain 9 Block. Draw 1.",fx:[["block",9],["draw",1]]}}),
  card("forge_blow","warden","Forge Blow",2,"attack","uncommon","hammer","Deal 10 damage. Gain 1 Strength.",[["dmg",10],["str",1]],{up:{text:"Deal 14 damage. Gain 1 Strength.",fx:[["dmg",14],["str",1]]}}),
  card("ember_wall","warden","Ember Wall",2,"skill","uncommon","wall","Gain 10 Block. +2 per Ember.",[["block",10]],{ashenBlock:2,up:{text:"Gain 13 Block. +3 per Ember.",fx:[["block",13]],ashenBlock:3}}),
  card("second_wind","warden","Second Wind",1,"skill","uncommon","wind","Heal 6. Gain 6 Block. Exhaust.",[["heal",6],["block",6]],{exhaust:1,up:{text:"Heal 9. Gain 8 Block. Exhaust.",fx:[["heal",9],["block",8]]}}),
  card("brand","warden","Brand of Ash",1,"attack","common","flame","Deal 6 damage. Apply 2 Vulnerable.",[["dmg",6],["vuln",2]],{up:{text:"Deal 9 damage. Apply 2 Vulnerable.",fx:[["dmg",9],["vuln",2]]}}),
  card("immolate","warden","Immolate",2,"attack","rare","flame","Deal 14 damage to ALL. Exhaust.",[["all",14]],{exhaust:1,up:{text:"Deal 19 damage to ALL. Exhaust.",fx:[["all",19]]}}),
  card("phoenix_oath","warden","Phoenix Oath",2,"power","rare","phoenix","Kindle twice per combat. +1 Strength.",[["str",1],["kindlePlus",1]],{up:{cost:1}}),
  card("guardian_stance","warden","Guardian Stance",1,"skill","common","shield","Gain 5 Block. Retain.",[["block",5]],{retain:1,up:{text:"Gain 8 Block. Retain.",fx:[["block",8]]}}),
  card("coal_heart","warden","Coal Heart",0,"skill","uncommon","heart","Gain 4 Block. +1 per Ember.",[["block",4]],{ashenBlock:1,up:{text:"Gain 6 Block. +2 per Ember.",fx:[["block",6]],ashenBlock:2}}),
  card("titan_swing","warden","Titan Swing",2,"attack","uncommon","hammer","Deal 15 damage. Ethereal.",[["dmg",15]],{ethereal:1,up:{text:"Deal 20 damage. Ethereal.",fx:[["dmg",20]]}}),
  card("last_ember","warden","The Last Ember",1,"attack","rare","flame","Deal 4 damage per Ember you hold.",[["dmgPerEmber",4]],{up:{text:"Deal 6 damage per Ember you hold.",fx:[["dmgPerEmber",6]]}}),
  card("ashen_bulwark","warden","Ashen Bulwark",1,"skill","uncommon","wall","Gain 5 Block. +1 per Ember. Draw 1.",[["block",5],["draw",1]],{ashenBlock:1,up:{text:"Gain 7 Block. +2 per Ember. Draw 1.",fx:[["block",7],["draw",1]],ashenBlock:2}}),
  card("burnt_offering","warden","Burnt Offering",1,"attack","uncommon","flame","Deal 7 damage. Kindled: gain 1 Energy.",[["dmg",7]],{kindled:[["energy",1]],up:{text:"Deal 10 damage. Kindled: gain 1 Energy.",fx:[["dmg",10]]}}),
);

// ---- Thorn Oracle (23) ----
add(
  card("spore_bloom","oracle","Spore Bloom",1,"skill","common","spore","Apply 5 Spore.",[["spore",5]],{up:{text:"Apply 8 Spore.",fx:[["spore",8]]}}),
  card("venom_dart","oracle","Venom Dart",1,"attack","common","dart","Deal 4 damage. Apply 4 Poison.",[["dmg",4],["poison",4]],{up:{text:"Deal 6 damage. Apply 6 Poison.",fx:[["dmg",6],["poison",6]]}}),
  card("thorn_skin","oracle","Thorn Skin",1,"power","uncommon","thorn","Gain 3 Thorns.",[["thorns",3]],{up:{text:"Gain 5 Thorns.",fx:[["thorns",5]]}}),
  card("noxious_cloud","oracle","Noxious Cloud",2,"skill","uncommon","cloud","Apply 6 Poison to ALL enemies.",[["poisonAll",6]],{up:{text:"Apply 9 Poison to ALL enemies.",fx:[["poisonAll",9]]}}),
  card("briar_wall","oracle","Briar Wall",1,"skill","common","wall","Gain 7 Block. Gain 2 Thorns.",[["block",7],["thorns",2]],{up:{text:"Gain 10 Block. Gain 3 Thorns.",fx:[["block",10],["thorns",3]]}}),
  card("withering","oracle","Withering Gaze",1,"skill","common","eye","Apply 2 Weak and 2 Frail.",[["weak",2],["frail",2]],{up:{text:"Apply 3 Weak and 3 Frail.",fx:[["weak",3],["frail",3]]}}),
  card("corpse_bloom","oracle","Corpse Bloom",2,"attack","rare","spore","Deal damage equal to target's Poison. Exhaust.",[["dmgPoison",1]],{exhaust:1,up:{cost:1}}),
  card("spore_cloud","oracle","Spore Cloud",1,"skill","common","spore","Apply 3 Spore to ALL enemies.",[["sporeAll",3]],{up:{text:"Apply 5 Spore to ALL enemies.",fx:[["sporeAll",5]]}}),
  card("leech_vine","oracle","Leech Vine",1,"attack","uncommon","vine","Deal 7 damage. Heal 3.",[["dmg",7],["heal",3]],{up:{text:"Deal 10 damage. Heal 4.",fx:[["dmg",10],["heal",4]]}}),
  card("rot_rite","oracle","Rot Rite",1,"skill","uncommon","flame","Draw 2. Kindled: draw 2 more.",[["draw",2]],{kindled:[["draw",2]],up:{text:"Draw 3. Kindled: draw 2 more.",fx:[["draw",3]]}}),
  card("deadly_poison","oracle","Deadly Poison",1,"skill","common","vial","Apply 7 Poison.",[["poison",7]],{up:{text:"Apply 10 Poison.",fx:[["poison",10]]}}),
  card("catalyst","oracle","Catalyst",1,"skill","rare","vial","Double the target's Poison. Exhaust.",[["poisonDouble",1]],{exhaust:1,up:{cost:0}}),
  card("bark_armor","oracle","Bark Armor",2,"skill","common","wall","Gain 12 Block. Gain 1 Regen.",[["block",12],["regen",1]],{up:{text:"Gain 16 Block. Gain 2 Regen.",fx:[["block",16],["regen",2]]}}),
  card("thorn_lash","oracle","Thorn Lash",1,"attack","common","thorn","Deal 6 damage twice.",[["hits",2,6]],{up:{text:"Deal 8 damage twice.",fx:[["hits",2,8]]}}),
  card("fungal_mind","oracle","Fungal Mind",1,"power","rare","spore","Poison ticks +2. Gain 1 Dexterity.",[["poisonTick",2],["dex",1]],{up:{cost:0}}),
  card("ashen_spores","oracle","Ashen Spores",1,"skill","uncommon","spore","Apply 3 Spore. +1 per Ember.",[["spore",3]],{ashenSpore:1,up:{text:"Apply 5 Spore. +1 per Ember.",fx:[["spore",5]]}}),
  card("nightshade","oracle","Nightshade",2,"attack","uncommon","dart","Deal 10 damage. Apply 5 Poison.",[["dmg",10],["poison",5]],{up:{text:"Deal 14 damage. Apply 7 Poison.",fx:[["dmg",14],["poison",7]]}}),
  card("root_snare","oracle","Root Snare",1,"skill","common","vine","Apply 2 Weak. Gain 5 Block.",[["weak",2],["block",5]],{up:{text:"Apply 3 Weak. Gain 7 Block.",fx:[["weak",3],["block",7]]}}),
  card("verdant_pyre","oracle","Verdant Pyre",2,"power","rare","flame","Kindling applies 6 Poison to ALL.",[["kindlePoison",6]],{up:{cost:1}}),
  card("spore_shield","oracle","Spore Shield",0,"skill","common","shield","Gain 4 Block. Retain.",[["block",4]],{retain:1,up:{text:"Gain 7 Block. Retain.",fx:[["block",7]]}}),
  card("plague_wind","oracle","Plague Wind",3,"skill","rare","cloud","Apply 10 Poison to ALL. Exhaust.",[["poisonAll",10]],{exhaust:1,up:{text:"Apply 14 Poison to ALL. Exhaust.",fx:[["poisonAll",14]]}}),
  card("cinder_spores","oracle","Cinder Spores",1,"skill","uncommon","spore","Apply 4 Spore to ALL. +1 per Ember.",[["sporeAll",4]],{ashenSporeAll:1,up:{text:"Apply 6 Spore to ALL. +1 per Ember.",fx:[["sporeAll",6]],ashenSporeAll:1}}),
  card("rot_kindle","oracle","Rot Kindle",1,"skill","uncommon","flame","Apply 5 Poison. Kindled: draw 2.",[["poison",5]],{kindled:[["draw",2]],up:{text:"Apply 8 Poison. Kindled: draw 2.",fx:[["poison",8]]}}),
);

// ---- Glass Duelist (23) ----
add(
  card("glass_shiv","duelist","Glass Shiv",0,"attack","common","shiv","Deal 4 damage.",[["dmg",4]],{up:{text:"Deal 6 damage.",fx:[["dmg",6]]}}),
  card("shatter","duelist","Shatter",1,"attack","common","shatter","Deal 7 damage. Apply 1 Vulnerable.",[["dmg",7],["vuln",1]],{up:{text:"Deal 10 damage. Apply 2 Vulnerable.",fx:[["dmg",10],["vuln",2]]}}),
  card("flurry","duelist","Flurry",1,"attack","common","shiv","Deal 3 damage 3 times.",[["hits",3,3]],{up:{text:"Deal 4 damage 3 times.",fx:[["hits",3,4]]}}),
  card("mirror_step","duelist","Mirror Step",1,"skill","common","mirror","Gain 6 Block. Draw 1.",[["block",6],["draw",1]],{up:{text:"Gain 9 Block. Draw 1.",fx:[["block",9],["draw",1]]}}),
  card("expose","duelist","Expose",1,"skill","common","eye","Apply 3 Vulnerable. Exhaust.",[["vuln",3]],{exhaust:1,up:{text:"Apply 4 Vulnerable.",fx:[["vuln",4]],exhaust:0}}),
  card("razor_waltz","duelist","Razor Waltz",2,"attack","uncommon","shiv","Deal 4 damage to ALL, twice.",[["allHits",2,4]],{up:{text:"Deal 5 damage to ALL, twice.",fx:[["allHits",2,5]]}}),
  card("prism_guard","duelist","Prism Guard",1,"skill","uncommon","mirror","Gain 8 Block. Kindled: +5.",[["block",8]],{kindled:[["block",5]],up:{text:"Gain 11 Block. Kindled: +6.",fx:[["block",11]],kindled:[["block",6]]}}),
  card("quick_draw","duelist","Quick Draw",0,"skill","common","wind","Draw 2. Discard 1.",[["draw",2],["discardRandom",1]],{up:{text:"Draw 3. Discard 1.",fx:[["draw",3],["discardRandom",1]]}}),
  card("duelist_oath","duelist","Duelist's Oath",1,"power","uncommon","banner","Gain 1 Strength and 1 Dexterity.",[["str",1],["dex",1]],{up:{text:"Gain 2 Strength and 1 Dexterity.",fx:[["str",2],["dex",1]]}}),
  card("thousand_cuts","duelist","Thousand Cuts",2,"power","rare","shiv","Whenever you play a card, deal 1 damage to ALL.",[["cuts",1]],{up:{text:"Whenever you play a card, deal 2 damage to ALL.",fx:[["cuts",2]]}}),
  card("glass_cannon","duelist","Glass Cannon",2,"attack","rare","shatter","Deal 22 damage. Take 4 damage.",[["dmg",22],["self",4]],{up:{text:"Deal 30 damage. Take 4 damage.",fx:[["dmg",30],["self",4]]}}),
  card("feint","duelist","Feint",0,"skill","common","wind","Gain 4 Block.",[["block",4]],{up:{text:"Gain 6 Block.",fx:[["block",6]]}}),
  card("shard_storm","duelist","Shard Storm",1,"attack","uncommon","shatter","Deal 2 damage per Ember to ALL.",[["allPerEmber",2]],{up:{text:"Deal 3 damage per Ember to ALL.",fx:[["allPerEmber",3]]}}),
  card("riposte","duelist","Riposte",1,"attack","uncommon","sword","Deal 8 damage. Gain 5 Block.",[["dmg",8],["block",5]],{up:{text:"Deal 11 damage. Gain 7 Block.",fx:[["dmg",11],["block",7]]}}),
  card("fracture","duelist","Fracture",1,"attack","common","shatter","Deal 5 damage. Draw 1 if Vulnerable.",[["dmg",5],["drawIfVuln",1]],{up:{text:"Deal 8 damage. Draw 1 if Vulnerable.",fx:[["dmg",8],["drawIfVuln",1]]}}),
  card("vanish","duelist","Vanish",1,"skill","uncommon","veil","Gain 10 Block. Ethereal.",[["block",10]],{ethereal:1,up:{text:"Gain 14 Block. Ethereal.",fx:[["block",14]]}}),
  card("kaleidoscope","duelist","Kaleidoscope",1,"power","rare","mirror","0-cost cards deal +2 damage. Gain 1 Energy.",[["zeroPlus",2],["energy",1]],{up:{cost:0}}),
  card("held_breath","duelist","Held Breath",1,"attack","common","sword","Deal 9 damage. Retain.",[["dmg",9]],{retain:1,up:{text:"Deal 13 damage. Retain.",fx:[["dmg",13]]}}),
  card("mirror_blade","duelist","Mirror Blade",2,"attack","uncommon","mirror","Deal 7 damage twice. Kindled: once more.",[["hits",2,7]],{kindled:[["dmg",7]],up:{text:"Deal 9 damage twice. Kindled: once more.",fx:[["hits",2,9]],kindled:[["dmg",9]]}}),
  card("splinter","duelist","Splinter",0,"attack","uncommon","shiv","Deal 3 damage. Apply 1 Vulnerable. Exhaust.",[["dmg",3],["vuln",1]],{exhaust:1,up:{text:"Deal 5 damage. Apply 1 Vulnerable. Exhaust.",fx:[["dmg",5],["vuln",1]]}}),
  card("final_waltz","duelist","Final Waltz",3,"attack","rare","shiv","Deal 5 damage 4 times.",[["hits",4,5]],{up:{text:"Deal 6 damage 4 times.",fx:[["hits",4,6]]}}),
  card("ember_shards","duelist","Ember Shards",1,"attack","uncommon","shiv","Deal 4 damage twice. Kindled: draw 1.",[["hits",2,4]],{kindled:[["draw",1]],up:{text:"Deal 5 damage twice. Kindled: draw 1.",fx:[["hits",2,5]]}}),
  card("ash_waltz","duelist","Ash Waltz",1,"attack","uncommon","flame","Deal 3 damage to ALL. +1 per Ember.",[["all",3]],{ashenAll:1,up:{text:"Deal 5 damage to ALL. +1 per Ember.",fx:[["all",5]],ashenAll:1}}),
);

// ---- colorless (12) + curses (2) ----
add(
  card("bandage","colorless","Bandage",0,"skill","uncommon","heart","Heal 4. Exhaust.",[["heal",4]],{exhaust:1,up:{text:"Heal 7. Exhaust.",fx:[["heal",7]]}}),
  card("flash","colorless","Flash of Insight",0,"skill","uncommon","eye","Draw 2. Exhaust.",[["draw",2]],{exhaust:1,up:{text:"Draw 3. Exhaust.",fx:[["draw",3]]}}),
  card("master_technique","colorless","Master Technique",0,"skill","rare","banner","Gain 1 Energy. Draw 1. Exhaust.",[["energy",1],["draw",1]],{exhaust:1,up:{text:"Gain 2 Energy. Draw 1. Exhaust.",fx:[["energy",2],["draw",1]]}}),
  card("panic_button","colorless","Panic Button",0,"skill","uncommon","shield","Gain 12 Block. Exhaust.",[["block",12]],{exhaust:1,up:{text:"Gain 16 Block. Exhaust.",fx:[["block",16]]}}),
  card("swift_strike","colorless","Swift Strike",0,"attack","uncommon","sword","Deal 7 damage. Exhaust.",[["dmg",7]],{exhaust:1,up:{text:"Deal 10 damage. Exhaust.",fx:[["dmg",10]]}}),
  card("deep_breath","colorless","Deep Breath",1,"skill","uncommon","wind","Shuffle discard into draw. Draw 2.",[["reshuffle",1],["draw",2]],{up:{cost:0}}),
  card("dark_shackles","colorless","Dark Shackles",0,"skill","uncommon","chain","Enemy loses 6 Strength this turn. Exhaust.",[["shackle",6]],{exhaust:1,up:{text:"Enemy loses 9 Strength this turn. Exhaust.",fx:[["shackle",9]]}}),
  card("hand_of_greed","colorless","Hand of Greed",2,"attack","rare","coin","Deal 20 damage. Gain 20 Gold on kill.",[["dmg",20],["greed",20]],{up:{text:"Deal 25 damage. Gain 25 Gold on kill.",fx:[["dmg",25],["greed",25]]}}),
  card("apotheosis","colorless","Apotheosis",2,"skill","rare","phoenix","Upgrade ALL cards this combat. Exhaust.",[["upgradeAll",1]],{exhaust:1,up:{cost:1}}),
  card("secret_weapon","colorless","Secret Weapon",0,"skill","uncommon","shiv","Draw 2 Attacks. Exhaust.",[["drawAttacks",2]],{exhaust:1,up:{text:"Draw 3 Attacks. Exhaust.",fx:[["drawAttacks",3]]}}),
  card("thinking_ahead","colorless","Thinking Ahead",0,"skill","uncommon","eye","Draw 2. Put 1 card on top of draw. Exhaust.",[["draw",2],["topdeck",1]],{exhaust:1,up:{text:"Draw 3. Put 1 card on top of draw. Exhaust.",fx:[["draw",3],["topdeck",1]]}}),
  card("phoenix_card","colorless","Phoenix",1,"attack","rare","phoenix","Deal 10 damage. If Kindled, returns from ash.",[["dmg",10],["phoenix",1]],{up:{text:"Deal 14 damage. If Kindled, returns from ash.",fx:[["dmg",14],["phoenix",1]]}}),
  card("curse_doubt","curse","Doubt",0,"curse","curse","chain","Unplayable. Ethereal.",[],{ethereal:1,unplayable:1}),
  card("curse_decay","curse","Decay",0,"curse","curse","chain","Unplayable. Take 2 damage at end of turn.",[],{unplayable:1,decay:2}),
);

export const EMBERS = [
  { id:"ember_edge", name:"Ember Edge", icon:"sword", text:"Your Attacks deal +1 damage." },
  { id:"ember_ward", name:"Ember Ward", icon:"shield", text:"First Block each turn +3." },
  { id:"ember_venom", name:"Ember Venom", icon:"vial", text:"Poison ticks +1." },
  { id:"ember_spark", name:"Ember Spark", icon:"flame", text:"First 0-cost card each combat: +1 Energy." },
  { id:"ember_thiefbane", name:"Thiefbane", icon:"eye", text:"A Name-Thief who steals takes 8 damage." },
  { id:"ember_heart2", name:"Ember Heart", icon:"heart", text:"Heal 2 after each combat." },
  { id:"ember_draw", name:"Ember Sight", icon:"eye", text:"Draw +1 card on turn 1 of each combat." },
  { id:"ember_gold", name:"Gilded Ember", icon:"coin", text:"Gain +8 Gold after each combat." },
  { id:"ember_strength", name:"Ember Might", icon:"hammer", text:"Start each combat with 1 Strength." },
  { id:"ember_dex", name:"Ember Grace", icon:"wind", text:"Start each combat with 1 Dexterity." },
  { id:"ember_thorns", name:"Ember Thorns", icon:"thorn", text:"Start each combat with 2 Thorns." },
  { id:"ember_vuln", name:"Ember Brand", icon:"flame", text:"First Attack each combat applies 1 Vulnerable." },
];

export const RELICS = {
  ember_heart:{name:"Ember Heart",icon:"heart",text:"First Kindle each combat: draw 1."},
  thorn_crown:{name:"Thorn Crown",icon:"thorn",text:"Start combat with 3 Thorns."},
  fractured_mirror:{name:"Fractured Mirror",icon:"mirror",text:"First 0-cost card each turn deals +2 damage."},
  ash_locket:{name:"Ash Locket",icon:"heart",text:"Kindling heals 3 HP."},
  ember_compass:{name:"Ember Compass",icon:"eye",text:"First Kindle each combat: gain 1 Energy."},
  name_hook:{name:"Name-Hook",icon:"chain",text:"When a thief steals, it takes 6 damage and you draw 1."},
  burning_blood:{name:"Burning Blood",icon:"heart",text:"Heal 6 after each combat."},
  lantern:{name:"Kindle Lantern",icon:"flame",text:"Gain 1 Energy on turn 1."},
  anchor:{name:"Anchor of Ash",icon:"anchor",text:"Start combat with 10 Block."},
  bag_of_marbles:{name:"Bag of Marbles",icon:"gem",text:"Enemies start with 1 Vulnerable."},
  vajra:{name:"Vajra Ember",icon:"hammer",text:"Start combat with 1 Strength."},
  oddly_smooth:{name:"Smooth Stone",icon:"gem",text:"Start combat with 1 Dexterity."},
  blood_vial:{name:"Blood Vial",icon:"vial",text:"Heal 2 at start of each combat."},
  bronze_scales:{name:"Bronze Scales",icon:"thorn",text:"Start combat with 3 Thorns."},
  dream_catcher:{name:"Dream Catcher",icon:"eye",text:"Resting also upgrades a random card."},
  eternal_feather:{name:"Eternal Feather",icon:"wind",text:"Heal 3 per 5 cards in deck at Rest."},
  juzu_bracelet:{name:"Juzu Bracelet",icon:"chain",text:"Events never ambush you."},
  maw_bank:{name:"Maw Bank",icon:"coin",text:"Gain 12 Gold per floor climbed."},
  meal_ticket:{name:"Meal Ticket",icon:"heart",text:"Shops heal 5 when entered."},
  membership_card:{name:"Membership Card",icon:"coin",text:"Shop prices halved."},
  orichalcum:{name:"Orichalcum",icon:"shield",text:"If you end turn with no Block, gain 6."},
  pen_nib:{name:"Pen Nib",icon:"sword",text:"Every 10th Attack deals double damage."},
  potion_belt:{name:"Potion Belt",icon:"vial",text:"+2 potion slots."},
  prayer_wheel:{name:"Prayer Wheel",icon:"eye",text:"Normal combats drop 2 card choices extra."},
  shuriken:{name:"Shuriken",icon:"shiv",text:"Playing 3 Attacks in a turn: +1 Strength."},
  kunai:{name:"Kunai",icon:"shiv",text:"Playing 3 Attacks in a turn: +1 Dexterity."},
  sundial:{name:"Sundial",icon:"sun",text:"Every 3rd shuffle: gain 2 Energy."},
  tiny_chest:{name:"Tiny Chest",icon:"coin",text:"Every 4th room is a Treasure."},
  toolbox:{name:"Toolbox",icon:"hammer",text:"Start combat with a random 0-cost card."},
  war_paint:{name:"War Paint",icon:"banner",text:"On pickup, upgrade 2 random cards."},
  whetstone:{name:"Whetstone",icon:"sword",text:"On pickup, upgrade 2 random Attacks."},
  frozen_egg:{name:"Frozen Egg",icon:"gem",text:"Powers you add are Upgraded."},
  molten_egg:{name:"Molten Egg",icon:"flame",text:"Attacks you add are Upgraded."},
  toxic_egg:{name:"Toxic Egg",icon:"vial",text:"Skills you add are Upgraded."},
  ice_cream:{name:"Ice Cream",icon:"gem",text:"Energy carries over between turns."},
  pocketwatch:{name:"Pocketwatch",icon:"eye",text:"Play ≤3 cards: draw 3 next turn."},
  turnip:{name:"Turnip",icon:"heart",text:"Frail no longer affects you."},
  ginger:{name:"Ginger",icon:"heart",text:"Weak no longer affects you."},
  pear:{name:"Pear",icon:"heart",text:"+10 Max HP on pickup."},
  mango:{name:"Mango",icon:"heart",text:"+14 Max HP on pickup."},
  strawberry:{name:"Strawberry",icon:"heart",text:"+7 Max HP on pickup."},
  waffle:{name:"Waffle",icon:"heart",text:"+7 Max HP and heal to full."},
  philosopher:{name:"Philosopher's Stone",icon:"gem",text:"+1 Energy each turn. Enemies +1 Strength."},
  sozu:{name:"Sozu",icon:"vial",text:"+1 Energy each turn. No more potions."},
  ectoplasm:{name:"Ectoplasm",icon:"chain",text:"+1 Energy each turn. No more Gold."},
  cursed_key:{name:"Cursed Key",icon:"chain",text:"+1 Energy each turn. Chests curse you."},
  fusion_hammer:{name:"Fusion Hammer",icon:"hammer",text:"+1 Energy each turn. Cannot Smith."},
  velvet_choker:{name:"Velvet Choker",icon:"chain",text:"+1 Energy each turn. Max 6 cards/turn."},
  runic_dome:{name:"Runic Dome",icon:"eye",text:"+1 Energy each turn. Intents hidden."},
  coffee_dripper:{name:"Coffee Dripper",icon:"vial",text:"+1 Energy each turn. Cannot Rest-heal."},
};
export const RELIC_POOL = Object.keys(RELICS).filter(id =>
  !["ember_heart","thorn_crown","fractured_mirror"].includes(id));
export const BOSS_RELICS = ["philosopher","sozu","ectoplasm","cursed_key","fusion_hammer","velvet_choker","runic_dome","coffee_dripper","ice_cream","pocketwatch"];

export const POTIONS = {
  fire:{name:"Fire Potion",icon:"flame",text:"Deal 20 damage."},
  block:{name:"Block Potion",icon:"shield",text:"Gain 12 Block."},
  strength:{name:"Strength Potion",icon:"hammer",text:"Gain 2 Strength."},
  dexterity:{name:"Dexterity Potion",icon:"wind",text:"Gain 2 Dexterity."},
  energy:{name:"Energy Potion",icon:"flame",text:"Gain 2 Energy."},
  swift:{name:"Swift Potion",icon:"wind",text:"Draw 3 cards."},
  poison:{name:"Poison Potion",icon:"vial",text:"Apply 8 Poison."},
  fear:{name:"Fear Potion",icon:"eye",text:"Apply 3 Vulnerable."},
  weak:{name:"Weak Potion",icon:"chain",text:"Apply 3 Weak."},
  regen:{name:"Regen Potion",icon:"heart",text:"Gain 5 Regen."},
  liquid_bronze:{name:"Liquid Bronze",icon:"thorn",text:"Gain 3 Thorns."},
  artifact:{name:"Artifact Potion",icon:"gem",text:"Gain 1 Artifact."},
};

// Enemy moves: {k:'attack',a,h} {k:'block',a} {k:'buff',str/dex} {k:'debuff',weak/vuln/frail}
// {k:'steal'} {k:'summon',id} {k:'charge'} {k:'poison',a}
// Moves cycle deterministically, which is what makes the v3 forecast
// intent ("next: ...") provably truthful — see engine.forecastIntent.
export const ENEMIES = {
  ash_imp:{name:"Ash Imp",epithet:"horned cinder pest",hp:26,shape:"imp",color:"#ff7a45",moves:[{k:"attack",a:6},{k:"attack",a:8},{k:"buff",str:1}]},
  name_thief:{name:"Name-Thief",epithet:"steals your cards!",hp:34,shape:"thief",color:"#c084fc",moves:[{k:"steal"},{k:"attack",a:7},{k:"attack",a:9},{k:"block",a:8}]},
  book_wraith:{name:"Book Wraith",epithet:"the margin that bites",hp:30,shape:"wraith",color:"#93c5fd",moves:[{k:"debuff",weak:1},{k:"attack",a:9},{k:"attack",a:5,h:2}]},
  cinder_hound:{name:"Cinder Hound",epithet:"good boy, bad fire",hp:28,shape:"hound",color:"#f87171",moves:[{k:"attack",a:7},{k:"attack",a:4,h:2},{k:"buff",str:1}]},
  shelf_golem:{name:"Shelf Golem",epithet:"overdue and angry",hp:44,shape:"golem",color:"#a8a29e",moves:[{k:"block",a:10},{k:"attack",a:11},{k:"attack",a:13}]},
  ink_specter:{name:"Ink Specter",epithet:"a stain with intent",hp:32,shape:"wraith",color:"#64748b",moves:[{k:"attack",a:8},{k:"debuff",frail:1},{k:"attack",a:10}]},
  forge_sentinel:{name:"Forge Sentinel",epithet:"rusted, still on duty",hp:52,shape:"golem",color:"#fb923c",moves:[{k:"attack",a:12},{k:"block",a:12},{k:"attack",a:7,h:2}]},
  drowned_choir:{name:"Drowned Choir",epithet:"they sing underwater",hp:40,shape:"choir",color:"#38bdf8",moves:[{k:"debuff",weak:2},{k:"attack",a:10},{k:"summon",id:"ash_imp"}]},
  rust_knight:{name:"Rust Knight",epithet:"honour, oxidised",hp:56,shape:"knight",color:"#d97706",moves:[{k:"attack",a:13},{k:"block",a:14},{k:"buff",str:2},{k:"attack",a:16}]},
  slag_serpent:{name:"Slag Serpent",epithet:"venom in the runoff",hp:46,shape:"serpent",color:"#84cc16",moves:[{k:"poison",a:3},{k:"attack",a:11},{k:"attack",a:6,h:2}]},
  bell_ringer:{name:"Bell Ringer",epithet:"tolls, then swings",hp:42,shape:"choir",color:"#facc15",moves:[{k:"charge"},{k:"attack",a:18},{k:"attack",a:9}]},
  mirror_wraith:{name:"Mirror Wraith",epithet:"your reflection, thieving",hp:48,shape:"wraith",color:"#e2e8f0",moves:[{k:"steal"},{k:"attack",a:12},{k:"debuff",vuln:1}]},
  deck_revenant:{name:"Deck Revenant",epithet:"a hand that won't fold",hp:62,shape:"knight",color:"#a78bfa",moves:[{k:"attack",a:14},{k:"steal"},{k:"attack",a:8,h:2},{k:"buff",str:2}]},
  ninth_acolyte:{name:"Ninth Acolyte",epithet:"dealt in, devoted",hp:54,shape:"thief",color:"#f472b6",moves:[{k:"debuff",vuln:2},{k:"attack",a:13},{k:"block",a:16}]},
  void_librarian:{name:"Void Librarian",epithet:"shhh. forever.",hp:66,shape:"wraith",color:"#818cf8",moves:[{k:"attack",a:9,h:2},{k:"debuff",weak:2},{k:"attack",a:17}]},
  ember_titan:{name:"Ember Titan",epithet:"a furnace that walks",hp:78,shape:"golem",color:"#ef4444",moves:[{k:"attack",a:16},{k:"charge"},{k:"attack",a:24},{k:"block",a:18}]},
  glass_horror:{name:"Glass Horror",epithet:"shards with a grudge",hp:58,shape:"horror",color:"#67e8f9",moves:[{k:"attack",a:6,h:3},{k:"attack",a:14},{k:"buff",str:2}]},
  ash_phoenix:{name:"Ash Phoenix",epithet:"burned, unbothered",hp:64,shape:"phoenix",color:"#fdba74",moves:[{k:"attack",a:13},{k:"buff",str:2},{k:"attack",a:8,h:2}]},
};
export const ELITES = {
  elite_thief:{name:"Master Name-Thief",epithet:"he knows your name",hp:72,shape:"thief",color:"#e879f9",moves:[{k:"steal"},{k:"attack",a:13},{k:"attack",a:9,h:2},{k:"block",a:14}]},
  elite_golem:{name:"Grand Shelf Golem",epithet:"the whole archive",hp:96,shape:"golem",color:"#d6d3d1",moves:[{k:"block",a:16},{k:"attack",a:16},{k:"buff",str:2},{k:"attack",a:20}]},
  elite_knight:{name:"Drowned Forge-Knight",epithet:"sworn to the deep forge",hp:104,shape:"knight",color:"#38bdf8",moves:[{k:"attack",a:16},{k:"attack",a:10,h:2},{k:"block",a:18},{k:"buff",str:2}]},
  elite_choir:{name:"Choir of the Deep",epithet:"a hymn with teeth",hp:88,shape:"choir",color:"#22d3ee",moves:[{k:"summon",id:"drowned_choir"},{k:"debuff",weak:2},{k:"attack",a:15}]},
  elite_horror:{name:"Ninth Glass Horror",epithet:"the mirror, cracked open",hp:110,shape:"horror",color:"#a5f3fc",moves:[{k:"attack",a:7,h:3},{k:"debuff",vuln:2},{k:"attack",a:19}]},
  elite_phoenix:{name:"Pyre Phoenix",epithet:"kindled by a god",hp:118,shape:"phoenix",color:"#fb7185",moves:[{k:"attack",a:17},{k:"buff",str:3},{k:"attack",a:11,h:2},{k:"block",a:16}]},
};
export const BOSSES = {
  boss_librarian:{name:"The Ashen Librarian",epithet:"keeper of burned books",hp:150,shape:"boss1",color:"#fbbf24",moves:[{k:"steal"},{k:"attack",a:15},{k:"summon",id:"book_wraith"},{k:"attack",a:10,h:2},{k:"debuff",weak:2}]},
  boss_forge:{name:"Mother of the Drowned Forge",epithet:"she forged the flood",hp:190,shape:"boss2",color:"#fb923c",moves:[{k:"attack",a:18},{k:"block",a:20},{k:"charge"},{k:"attack",a:28},{k:"buff",str:2}]},
  boss_ninth:{name:"The Ninth Dealer",epithet:"he deals from your deck",hp:240,shape:"boss3",color:"#c084fc",phase2:{hpFrac:0.5,name:"The Ninth Dealer, Unmasked",moves:[{k:"attack",a:12,h:3},{k:"steal"},{k:"attack",a:24},{k:"debuff",vuln:2},{k:"buff",str:3}]},moves:[{k:"steal"},{k:"attack",a:17},{k:"debuff",weak:2},{k:"attack",a:11,h:2},{k:"block",a:22}]},
};
export const ACTS = [
  { name:"Act I — The Ashen Library", pal:["#2a1408","#57260e","#ff9a3c"], pool:["ash_imp","name_thief","book_wraith","cinder_hound","shelf_golem","ink_specter"], elites:["elite_thief","elite_golem"], boss:"boss_librarian" },
  { name:"Act II — The Drowned Forge", pal:["#04121f","#0b2f47","#38bdf8"], pool:["forge_sentinel","drowned_choir","rust_knight","slag_serpent","bell_ringer","mirror_wraith"], elites:["elite_knight","elite_choir"], boss:"boss_forge" },
  { name:"Act III — The Ninth Deck", pal:["#160a2a","#341259","#c084fc"], pool:["deck_revenant","ninth_acolyte","void_librarian","ember_titan","glass_horror","ash_phoenix"], elites:["elite_horror","elite_phoenix"], boss:"boss_ninth" },
];

export const EVENTS = [
  { id:"shrine", title:"Shrine of Ashes", text:"A shrine smoulders. Offer a memory, gain an Ember — but the fire takes skin too.", opts:[
    {label:"Offer blood: lose 8 HP, gain a random Ember", fx:[["hp",-8],["ember",1]]},
    {label:"Pray: heal 12", fx:[["hp",12]]},
    {label:"Leave", fx:[]}]},
  { id:"thief_market", title:"The Name-Thief's Market", text:"Stolen names hang in jars. One looks like yours.", opts:[
    {label:"Buy your name back: 75 Gold, upgrade 2 cards", fx:[["gold",-75],["upgradeRandom",2]]},
    {label:"Steal a jar: gain a relic, gain a Curse", fx:[["relic",1],["curse",1]]},
    {label:"Leave", fx:[]}]},
  { id:"forge", title:"Drowned Forge", text:"The bellows still breathe under black water.", opts:[
    {label:"Forge: upgrade a random card, lose 6 HP", fx:[["upgradeRandom",1],["hp",-6]]},
    {label:"Quench: gain 10 Max HP", fx:[["maxhp",10]]},
    {label:"Leave", fx:[]}]},
  { id:"library", title:"Forbidden Shelf", text:"A book whispers your deck's true name.", opts:[
    {label:"Read: add a rare card, gain a Curse", fx:[["rareCard",1],["curse",1]]},
    {label:"Burn it: gain an Ember", fx:[["ember",1]]},
    {label:"Leave", fx:[]}]},
  { id:"gambler", title:"The Ember Gambler", text:"\"Double or ash, friend.\"", opts:[
    {label:"Bet 50 Gold: 50% win 120", fx:[["gamble",50,120]]},
    {label:"Bet HP: lose 10, 50% heal 25", fx:[["gambleHp",10,25]]},
    {label:"Leave", fx:[]}]},
  { id:"fountain", title:"Fountain of Ink", text:"Drink, and your cards rewrite themselves.", opts:[
    {label:"Drink: remove a random basic card", fx:[["removeBasic",1]]},
    {label:"Bottle it: gain a potion", fx:[["potion",1]]},
    {label:"Leave", fx:[]}]},
  { id:"statue", title:"Statue of the First Dealer", text:"Its hand is open. Its other hand holds a knife.", opts:[
    {label:"Take the coin: gain 90 Gold, lose 7 HP", fx:[["gold",90],["hp",-7]]},
    {label:"Kneel: gain 1 Artifact next combat... heal 8", fx:[["hp",8]]},
    {label:"Leave", fx:[]}]},
  { id:"mirror_pool", title:"Mirror Pool", text:"Your reflection offers to carry half your burden.", opts:[
    {label:"Duplicate a random card in your deck", fx:[["duplicate",1]]},
    {label:"Shatter it: gain 60 Gold", fx:[["gold",60]]},
    {label:"Leave", fx:[]}]},
  { id:"wandering_ember", title:"Wandering Ember", text:"A lone ember drifts, looking for a deck to haunt.", opts:[
    {label:"Kindle here: burn a random card, gain an Ember", fx:[["burnRandom",1],["ember",1]]},
    {label:"Warm hands: heal 10", fx:[["hp",10]]},
    {label:"Leave", fx:[]}]},
  { id:"trap", title:"Collapsing Shelf", text:"Books rain like bricks!", opts:[
    {label:"Dodge (50%): nothing, or lose 12 HP", fx:[["trap",12]]},
    {label:"Shield with a card: lose a random card", fx:[["removeRandom",1]]},
    {label:"Catch a book: gain a card, lose 6 HP", fx:[["card",1],["hp",-6]]}]},
  { id:"merchant_ghost", title:"Ghost Merchant", text:"\"Prices are final. So am I.\"", opts:[
    {label:"Buy a relic: 130 Gold", fx:[["gold",-130],["relic",1]]},
    {label:"Buy a potion: 35 Gold", fx:[["gold",-35],["potion",1]]},
    {label:"Leave", fx:[]}]},
  { id:"ninth_door", title:"The Ninth Door", text:"Eight doors were decoration. This one breathes.", opts:[
    {label:"Open: fight an Elite for a relic", fx:[["eliteFight",1]]},
    {label:"Knock: gain 40 Gold", fx:[["gold",40]]},
    {label:"Leave", fx:[]}]},
];

export const KEYWORDS = {
  Block:"Absorbs damage. Removed at start of your turn.",
  Strength:"Attacks deal +1 damage per Strength.",
  Dexterity:"Block cards give +1 Block per Dexterity.",
  Weak:"Attacks deal 25% less damage.",
  Vulnerable:"Takes 50% more damage from Attacks.",
  Poison:"At start of its turn, loses HP equal to Poison, then Poison -1.",
  Spore:"When it attacks, Spore bursts: takes that much damage, then Spore halves.",
  Frail:"Gains 25% less Block.",
  Thorns:"Attackers take this much damage.",
  Exhaust:"Removed for the rest of combat.",
  Ethereal:"Exhausted if still in hand at end of turn.",
  Retain:"Stays in hand at end of turn.",
  Innate:"Starts in your opening hand.",
  Kindle:"Once per combat: burn a hand card FOREVER, gain its effect + choose an Ember.",
  Ember:"A permanent inscription for this run, earned by Kindling.",
  Forecast:"The small 'next:' chip under an enemy intent is its exact next move — plan Block and Kindle around it.",
  Artifact:"Negates the next debuff.",
  Regen:"Heals this much at start of turn, then -1.",
};
