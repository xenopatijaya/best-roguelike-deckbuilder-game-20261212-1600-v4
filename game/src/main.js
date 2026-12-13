// Kindlefall UI: screens, rendering, input, save/meta, staging shots.
// Kindlefall — Burn Your Deck to Grow Stronger (v4).
// All rules live in engine.js; this file only presents state and forwards
// player intent. Keyboard: 1-9 play card, E end turn, K kindle mode, Esc pause.
// v4 is a presentation pass over v3 (R3 diagnosis): the KINDLE hook is back
// on the cover banner, fighters no longer collide with banner/log/bubbles,
// forecast chips are compact, the STOLEN tag clears the thief's face, card
// glyphs are big bold silhouettes, and map nodes rely on the legend instead
// of overlapping per-node labels. Engine/balance/data are untouched.
import { CARDS, CLASSES, EMBERS, RELICS, POTIONS, ACTS, KEYWORDS } from "./data.js";
import * as E from "./engine.js";
import { initAudio, sfx, startMusic, stopMusic, setMuted, isMuted, setBossMode } from "./audio.js";

const $app = document.getElementById("app");
const $float = document.getElementById("floaters");
const $tip = document.getElementById("tooltip");
const params = new URLSearchParams(location.search);

const ICONS = { sword:"⚔️", shield:"🛡️", flame:"🔥", hammer:"🔨", banner:"🚩", wall:"🧱",
  wave:"🌊", veil:"🌫️", gem:"💎", phoenix:"🦅", heart:"❤️", wind:"💨", spore:"🍄",
  dart:"🎯", thorn:"🌵", cloud:"☁️", eye:"👁️", vine:"🌿", vial:"🧪", shiv:"🗡️",
  shatter:"💥", mirror:"🪞", chain:"⛓️", coin:"🪙", anchor:"⚓", sun:"☀️" };
const icon = (k) => ICONS[k] || "✦";
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]));

// ---------- persistent meta / settings ----------
const loadJSON = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
let meta = loadJSON("kindlefall-meta", { runs: 0, wins: 0, bossKills: 0, ascUnlocked: 0, bestAct: 0, unlocks: [] });
let settings = loadJSON("kindlefall-settings", { muted: false, reduced: false, contrast: false, volume: 0.7 });
const saveMeta = () => localStorage.setItem("kindlefall-meta", JSON.stringify(meta));
const saveSettings = () => localStorage.setItem("kindlefall-settings", JSON.stringify(settings));
function saveRun() {
  if (run && !run.over) localStorage.setItem("kindlefall-save", E.serializeRun(run));
  else localStorage.removeItem("kindlefall-save");
}
const hasSave = () => !!localStorage.getItem("kindlefall-save");

// ---------- UI state ----------
let run = null;
let screen = "menu";           // menu|class|map|combat|reward|shop|rest|event|treasure|end
let modal = null;              // pause|deck|codex|settings|ember|pick
let pickCtx = null;            // {title, filter, onPick}
let selected = -1;             // selected hand index awaiting target
let kindleMode = false;
let banner = "";
let bannerCls = "";
let eventNotes = null;
let treasureResult = null;
let seedInput = "", ascInput = 0;
let tutorial = 0;

// ---------- layered procedural SVG fighters ----------
// Every silhouette is built from distinct parts — hood + shield + sword for
// the Warden, mask + cloak + loot-sack for the thief, horns + wings + tail
// for the imp, oversized crowns/halos for bosses — with a vertical gradient,
// a pale rim-light edge and a soft ground shadow. The viewBox is padded so
// no fighter (boss included) is ever cropped by its own frame; v4 renders
// them a touch smaller so heads clear the banner, log panel and bubbles.
function artSVG(shape, color, dark = "#140a03") {
  const g = "g" + shape;
  const eye = (x, y, r = 5) => `<circle cx="${x}" cy="${y}" r="${r * 2.2}" fill="#ff9a3c" opacity=".35"/><circle cx="${x}" cy="${y}" r="${r}" fill="#ffe9b0"/>`;
  const rim = `stroke="rgba(255,233,176,.85)" stroke-width="2.5"`;
  const body = {
    warden: `<path d="M52 92 Q18 176 30 248 L82 248 Q72 164 80 104Z" fill="#7c2d12"/>
      <path d="M148 92 Q182 176 170 248 L118 248 Q128 164 120 104Z" fill="#5b2410"/>
      <path d="M68 76 L132 76 L146 170 L134 248 L66 248 L54 170Z" fill="url(#${g})" ${rim}/>
      <path d="M68 76 L100 112 L132 76 L128 154 L72 154Z" fill="#9a3412"/>
      <path d="M58 170 h84 l-4 24 H62Z" fill="#3a1c08"/><rect x="88" y="174" width="24" height="17" rx="3" fill="#ffc857"/>
      <path d="M58 54 Q58 6 100 2 Q142 6 142 54 L132 94 Q100 76 68 94Z" fill="#7c2d12" ${rim}/>
      <ellipse cx="100" cy="56" rx="28" ry="34" fill="${dark}"/>
      <path d="M70 38 Q100 16 130 38" stroke="#ffc857" stroke-width="7" fill="none" stroke-linecap="round"/>
      <path d="M6 92 L50 76 L58 162 Q58 206 32 226 Q6 206 6 162Z" fill="#431407" stroke="#ffc857" stroke-width="6"/>
      <path d="M32 88 v118 M10 146 h44" stroke="${color}" stroke-width="5"/>
      <circle cx="32" cy="146" r="12" fill="#ff9a3c"/><circle cx="32" cy="146" r="6" fill="#ffe9b0"/>
      <path d="M136 98 L194 14 L208 24 L154 116Z" fill="#f5f5f4" ${rim}/>
      <path d="M142 112 l18 13 M150 98 l15 11" stroke="#92400e" stroke-width="8" stroke-linecap="round"/>
      <circle cx="100" cy="132" r="20" fill="#ff9a3c"/><circle cx="100" cy="132" r="10" fill="#ffe9b0"/>
      <path d="M68 248 l6-32 h18 l2 32 M106 248 l2-32 h18 l6 32" fill="#241105"/>`,
    oracle: `<path d="M100 30 Q142 62 136 138 L156 244 L44 244 L64 138 Q58 62 100 30Z" fill="url(#${g})" ${rim}/>
      <path d="M64 138 Q100 160 136 138 L144 244 L56 244Z" fill="#14532d" opacity=".65"/>
      <ellipse cx="100" cy="66" rx="27" ry="34" fill="${dark}"/>
      <path d="M70 44 Q100 16 130 44 L122 30 Q100 12 78 30Z" fill="#365314"/>
      <path d="M58 150 Q16 128 24 74 M142 150 Q184 128 176 74" stroke="${color}" stroke-width="10" fill="none" stroke-linecap="round"/>
      <path d="M34 104 l-14-8 M42 126 l-16-2 M166 104 l14-8 M158 126 l16-2" stroke="#d9f99d" stroke-width="5" stroke-linecap="round"/>
      <circle cx="28" cy="62" r="15" fill="#a3e635"/><circle cx="28" cy="62" r="7" fill="#ecfccb"/>
      <circle cx="174" cy="62" r="15" fill="#a3e635"/><circle cx="174" cy="62" r="7" fill="#ecfccb"/>
      <path d="M84 120 q16 14 32 0 l-4 44 q-12 10-24 0Z" fill="#365314"/>
      <circle cx="100" cy="184" r="13" fill="#d9f99d"/><circle cx="100" cy="184" r="6" fill="#65a30d"/>`,
    duelist: `<path d="M76 84 L124 84 L118 158 L136 244 L64 244 L82 158Z" fill="url(#${g})" ${rim}/>
      <path d="M76 84 L100 116 L124 84 L118 158 L82 158Z" fill="#164e63"/>
      <path d="M84 158 h32 l6 52 H78Z" fill="${dark}" opacity=".5"/>
      <ellipse cx="100" cy="54" rx="24" ry="30" fill="#e0f2fe"/>
      <path d="M74 48 Q78 14 100 10 Q122 14 126 48 L114 34 Q100 26 86 34Z" fill="#0e7490"/>
      <path d="M80 58 h40" stroke="#0e7490" stroke-width="5" stroke-linecap="round"/>
      <path d="M122 100 L194 40 L203 53 L138 122Z" fill="#f0f9ff" ${rim}/>
      <path d="M78 100 L10 58 L17 44 L86 80Z" fill="#bae6fd" ${rim}/>
      <path d="M64 244 q36-16 72 0 l-6-34 H70Z" fill="#082f3f"/>
      <path d="M100 126 l12 20-12 20-12-20Z" fill="#7dd3fc"/><circle cx="100" cy="146" r="5" fill="#f0f9ff"/>`,
    imp: `<path d="M52 118 Q6 96 8 40 Q40 58 62 88Z" fill="#7c2d12" ${rim}/>
      <path d="M148 118 Q194 96 192 40 Q160 58 138 88Z" fill="#7c2d12" ${rim}/>
      <path d="M128 208 Q176 224 184 182 Q196 226 150 238 Q128 242 122 224Z" fill="${color}"/>
      <path d="M184 182 l14-18 2 24Z" fill="#fbbf24"/>
      <ellipse cx="100" cy="158" rx="52" ry="70" fill="url(#${g})" ${rim}/>
      <ellipse cx="100" cy="182" rx="30" ry="40" fill="#ffedd5" opacity=".85"/>
      <path d="M64 92 Q44 44 22 34 Q52 30 76 62Z" fill="#431407"/>
      <path d="M136 92 Q156 44 178 34 Q148 30 124 62Z" fill="#431407"/>
      <circle cx="100" cy="96" r="40" fill="url(#${g})" ${rim}/>
      <path d="M62 84 Q100 62 138 84" stroke="#431407" stroke-width="6" fill="none"/>
      <path d="M72 124 Q100 142 128 124" stroke="${dark}" stroke-width="7" fill="none" stroke-linecap="round"/>
      <path d="M80 132 l7 16 7-15 M106 133 l7 15 7-16" fill="#fff"/>
      <path d="M52 160 Q24 176 30 204 M148 160 Q176 176 170 204" stroke="${color}" stroke-width="13" fill="none" stroke-linecap="round"/>
      <path d="M70 228 l-8 16 M130 228 l8 16" stroke="#431407" stroke-width="9" stroke-linecap="round"/>`,
    thief: `<path d="M62 96 Q34 176 44 244 L82 244 Q74 164 82 108Z" fill="#2e1065"/>
      <path d="M72 80 L128 80 L140 166 L130 244 L70 244 L60 166Z" fill="url(#${g})" ${rim}/>
      <path d="M72 80 L100 112 L128 80 L124 152 L76 152Z" fill="#4c1d95"/>
      <path d="M64 48 Q66 10 100 6 Q134 10 136 48 L128 86 Q100 70 72 86Z" fill="#3b1454" ${rim}/>
      <ellipse cx="100" cy="54" rx="25" ry="30" fill="${dark}"/>
      <path d="M74 50 h52 l-4 20 Q100 82 78 70Z" fill="#e9d5ff"/>
      <path d="M82 58 h12 M106 58 h12" stroke="#3b0764" stroke-width="6" stroke-linecap="round"/>
      <path d="M60 132 Q14 118 18 76" stroke="${color}" stroke-width="11" fill="none" stroke-linecap="round"/>
      <path d="M140 124 Q182 132 186 176 Q188 216 152 222 Q120 224 124 184 Q126 146 140 124Z" fill="#713f12" ${rim}/>
      <path d="M138 128 q18-14 34-2" stroke="#a16207" stroke-width="8" fill="none"/>
      <rect x="140" y="158" width="30" height="42" rx="5" fill="#f5d0fe" transform="rotate(10 155 179)"/>
      <path d="M148 170 h16 M148 182 h16" stroke="#a21caf" stroke-width="4"/>
      <circle cx="100" cy="168" r="12" fill="#e879f9"/><circle cx="100" cy="168" r="5" fill="#fae8ff"/>
      <path d="M70 244 l6-28 h16 l2 28 M106 244 l2-28 h16 l6 28" fill="#1e0a33"/>`,
    wraith: `<path d="M100 22 Q152 56 146 138 L134 214 L114 180 L98 226 L80 182 L60 216 L52 136 Q48 54 100 22Z" fill="url(#${g})" opacity=".95" ${rim}/>
      <path d="M70 110 Q100 132 130 110 L124 190 L108 162 L94 196 L80 164 L72 192Z" fill="${dark}" opacity=".35"/>
      <ellipse cx="100" cy="78" rx="29" ry="37" fill="${dark}"/>
      <ellipse cx="100" cy="98" rx="10" ry="16" fill="#000"/>
      <path d="M56 148 Q18 140 12 100 M144 148 Q182 140 188 100" stroke="${color}" stroke-width="10" fill="none" stroke-linecap="round"/>
      <path d="M14 100 l-8-18 M24 108 l-2-20 M186 100 l8-18 M176 108 l2-20" stroke="${color}" stroke-width="5" stroke-linecap="round"/>`,
    hound: `<path d="M36 146 Q0 124 8 78 Q26 108 48 122Z" fill="${color}"/>
      <ellipse cx="96" cy="162" rx="72" ry="48" fill="url(#${g})" ${rim}/>
      <path d="M48 138 Q96 116 144 138 L138 178 Q96 196 54 178Z" fill="#7f1d1d" opacity=".55"/>
      <circle cx="160" cy="116" r="37" fill="url(#${g})" ${rim}/>
      <path d="M138 92 L124 44 L160 74 M180 92 L196 46 L168 78" fill="#7f1d1d"/>
      <ellipse cx="182" cy="132" rx="20" ry="14" fill="#450a0a"/>
      <path d="M168 142 l7 15 7-14 M186 142 l6 13 6-13" fill="#fff"/>
      <rect x="54" y="196" width="18" height="48" rx="7" fill="${color}"/>
      <rect x="120" y="196" width="18" height="48" rx="7" fill="${color}"/>
      <path d="M70 128 q10-18 26-12 M104 122 q12-16 26-8" stroke="#fbbf24" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    golem: `<rect x="46" y="72" width="108" height="126" rx="18" fill="url(#${g})" ${rim}/>
      <path d="M46 118 h108 M46 156 h108 M78 72 v126 M122 72 v126" stroke="${dark}" stroke-width="5" opacity=".45"/>
      <rect x="68" y="22" width="64" height="58" rx="12" fill="url(#${g})" ${rim}/>
      <path d="M68 48 h64" stroke="${dark}" stroke-width="5" opacity=".5"/>
      <rect x="8" y="84" width="36" height="110" rx="16" fill="url(#${g})" ${rim}/>
      <rect x="156" y="84" width="36" height="110" rx="16" fill="url(#${g})" ${rim}/>
      <rect x="58" y="196" width="34" height="48" rx="8" fill="${color}"/>
      <rect x="108" y="196" width="34" height="48" rx="8" fill="${color}"/>
      <rect x="58" y="88" width="22" height="30" rx="3" fill="#b91c1c" transform="rotate(-6 69 103)"/>
      <rect x="120" y="126" width="22" height="30" rx="3" fill="#1d4ed8" transform="rotate(5 131 141)"/>
      <circle cx="100" cy="138" r="14" fill="#ff9a3c"/><circle cx="100" cy="138" r="6" fill="#ffe9b0"/>`,
    choir: `<path d="M100 18 Q140 44 136 110 L148 244 L52 244 L64 110 Q60 44 100 18Z" fill="url(#${g})" ${rim}/>
      <path d="M64 150 Q100 172 136 150 L142 244 L58 244Z" fill="${dark}" opacity=".35"/>
      <ellipse cx="100" cy="86" rx="26" ry="46" fill="${dark}"/>
      <ellipse cx="100" cy="112" rx="13" ry="23" fill="#000"/>
      <circle cx="42" cy="68" r="19" fill="url(#${g})" opacity=".85" ${rim}/>
      <circle cx="160" cy="68" r="19" fill="url(#${g})" opacity=".85" ${rim}/>
      <ellipse cx="42" cy="76" rx="7" ry="11" fill="#000"/><ellipse cx="160" cy="76" rx="7" ry="11" fill="#000"/>
      <path d="M78 176 h44 M84 198 h32" stroke="rgba(255,233,176,.8)" stroke-width="5" stroke-linecap="round"/>`,
    knight: `<path d="M60 96 Q34 176 44 244 L78 244 Q70 164 78 108Z" fill="#451a03"/>
      <path d="M72 80 L128 80 L140 166 L128 244 L72 244 L60 166Z" fill="url(#${g})" ${rim}/>
      <path d="M72 80 L100 112 L128 80 L124 154 L76 154Z" fill="#78350f"/>
      <path d="M100 8 L132 34 L128 84 L72 84 L68 34Z" fill="url(#${g})" ${rim}/>
      <path d="M100 8 Q118-8 142 2 Q120 12 112 30Z" fill="#dc2626"/>
      <rect x="78" y="42" width="44" height="34" rx="8" fill="${dark}"/>
      <path d="M84 54 h32 M84 66 h32" stroke="${color}" stroke-width="5"/>
      <path d="M12 94 L52 80 L58 158 Q58 198 35 216 Q12 198 12 158Z" fill="#292524" stroke="${color}" stroke-width="5"/>
      <path d="M35 92 v106 M16 142 h38" stroke="${color}" stroke-width="4"/>
      <path d="M134 94 L190 18 L202 27 L152 110Z" fill="#f5f5f4" ${rim}/>
      <circle cx="100" cy="132" r="13" fill="#fbbf24"/>`,
    serpent: `<path d="M36 244 Q24 152 82 128 Q152 100 128 50 Q114 18 152 10 L172 42 Q142 52 152 90 Q164 144 102 164 Q54 180 64 244Z" fill="url(#${g})" ${rim}/>
      <path d="M52 196 Q88 176 118 150 M66 150 Q104 128 132 104" stroke="${dark}" stroke-width="6" fill="none" opacity=".4"/>
      <path d="M152 10 l28-8-12 26 M152 10 l2-28 16 24" fill="${color}"/>
      <path d="M172 32 q24 4 32-10 M186 28 q10 10 22 8" stroke="#ff5a5a" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M84 118 l-16-22 M104 104 l-8-26 M124 84 l2-28" stroke="#bef264" stroke-width="7" stroke-linecap="round"/>`,
    horror: `<path d="M100 8 L140 68 L190 54 L154 114 L192 164 L134 168 L142 244 L58 244 L66 168 L8 164 L46 114 L10 54 L60 68Z" fill="url(#${g})" opacity=".96" ${rim}/>
      <path d="M100 44 L124 96 L176 92 L132 130 L150 188 L100 150 L50 188 L68 130 L24 92 L76 96Z" fill="#164e63" opacity=".55"/>
      <circle cx="100" cy="124" r="32" fill="${dark}"/>
      <path d="M76 168 Q100 186 124 168" stroke="#a5f3fc" stroke-width="6" fill="none"/>
      <path d="M84 176 l6 14 6-13 M106 177 l6 13 6-14" fill="#ecfeff"/>`,
    phoenix: `<path d="M64 122 Q-2 92 10 14 Q54 42 80 86Z" fill="url(#${g})" ${rim}/>
      <path d="M136 122 Q202 92 190 14 Q146 42 120 86Z" fill="url(#${g})" ${rim}/>
      <path d="M58 104 Q24 84 28 44 M142 104 Q176 84 172 44" stroke="#fbbf24" stroke-width="6" fill="none"/>
      <ellipse cx="100" cy="154" rx="42" ry="68" fill="url(#${g})" ${rim}/>
      <ellipse cx="100" cy="172" rx="24" ry="42" fill="#ffedd5" opacity=".8"/>
      <circle cx="100" cy="66" r="28" fill="url(#${g})" ${rim}/>
      <path d="M84 44 Q78 14 58 4 Q84 8 96 30 M100 40 Q104 10 124 0 Q112 26 110 42" fill="#f59e0b"/>
      <path d="M100 78 L128 94 L100 108Z" fill="#f59e0b"/>
      <path d="M76 214 Q64 246 44 256 M100 220 Q100 250 86 260 M124 214 Q136 246 156 256" stroke="${color}" stroke-width="10" fill="none" stroke-linecap="round"/>`,
    boss1: `<circle cx="100" cy="58" r="56" fill="none" stroke="#fbbf24" stroke-width="5" opacity=".8"/>
      <path d="M100 8 Q158 42 152 140 L168 248 L32 248 L48 140 Q42 42 100 8Z" fill="url(#${g})" ${rim}/>
      <path d="M52 150 Q100 176 148 150 L158 248 L42 248Z" fill="#78350f" opacity=".6"/>
      <ellipse cx="100" cy="72" rx="38" ry="47" fill="${dark}"/>
      <path d="M60 44 Q100 18 140 44" stroke="#fbbf24" stroke-width="7" fill="none"/>
      <path d="M40 132 Q-8 104 6 46 M160 132 Q208 104 194 46" stroke="${color}" stroke-width="13" fill="none" stroke-linecap="round"/>
      <rect x="160" y="12" width="42" height="58" rx="6" fill="#f5d0fe" transform="rotate(12 181 41)"/>
      <path d="M168 30 h26 M168 44 h26" stroke="#a21caf" stroke-width="4"/>
      <circle cx="100" cy="172" r="21" fill="#ff9a3c"/><circle cx="100" cy="172" r="9" fill="#ffe9b0"/>`,
    boss2: `<path d="M28 84 Q-6 150 16 220 L52 220 Q40 150 52 100Z" fill="#431407"/>
      <path d="M172 84 Q206 150 184 220 L148 220 Q160 150 148 100Z" fill="#431407"/>
      <rect x="34" y="66" width="132" height="146" rx="24" fill="url(#${g})" ${rim}/>
      <path d="M34 122 h132 M34 168 h132" stroke="${dark}" stroke-width="6" opacity=".45"/>
      <rect x="62" y="10" width="76" height="66" rx="15" fill="url(#${g})" ${rim}/>
      <path d="M62 34 h76" stroke="${dark}" stroke-width="6" opacity=".5"/>
      <path d="M74 10 l-8-10 M126 10 l8-10" stroke="#fbbf24" stroke-width="7" stroke-linecap="round"/>
      <rect x="0" y="82" width="40" height="122" rx="18" fill="url(#${g})" ${rim}/>
      <rect x="160" y="82" width="40" height="122" rx="18" fill="url(#${g})" ${rim}/>
      <circle cx="100" cy="142" r="32" fill="#431407"/><circle cx="100" cy="142" r="18" fill="#ff9a3c"/>
      <circle cx="100" cy="142" r="8" fill="#ffe9b0"/>
      <path d="M52 200 h96" stroke="${dark}" stroke-width="8" opacity=".5"/>`,
    boss3: `<circle cx="100" cy="54" r="58" fill="none" stroke="#e879f9" stroke-width="5" opacity=".85"/>
      <path d="M100 4 L148 50 L140 150 L160 250 L40 250 L60 150 L52 50Z" fill="url(#${g})" ${rim}/>
      <path d="M60 150 Q100 174 140 150 L150 250 L50 250Z" fill="#3b0764" opacity=".65"/>
      <ellipse cx="100" cy="64" rx="37" ry="45" fill="${dark}"/>
      <path d="M62 40 Q100 14 138 40 L130 26 Q100 8 70 26Z" fill="#e879f9"/>
      <path d="M58 118 Q4 92 16 30 M142 118 Q196 92 184 30" stroke="${color}" stroke-width="12" fill="none" stroke-linecap="round"/>
      <rect x="0" y="0" width="38" height="52" rx="5" fill="#e9d5ff" transform="rotate(-16 19 26)"/>
      <rect x="162" y="0" width="38" height="52" rx="5" fill="#f5d0fe" transform="rotate(16 181 26)"/>
      <path d="M8 18 h20 M172 18 h20" stroke="#a21caf" stroke-width="4"/>
      <circle cx="100" cy="174" r="19" fill="#e879f9"/><circle cx="100" cy="174" r="8" fill="#fae8ff"/>`,
  };
  const eyes = { imp: eye(82, 94, 5) + eye(118, 94, 5), hound: eye(150, 108, 4) + eye(176, 108, 4),
    golem: eye(84, 50, 6) + eye(116, 50, 6), serpent: eye(148, 32, 4),
    horror: eye(100, 124, 11), phoenix: eye(90, 62, 4) + eye(112, 62, 4),
    boss2: eye(84, 48, 6) + eye(116, 48, 6), thief: "", choir: eye(88, 70, 4) + eye(112, 70, 4) };
  const defEyes = eye(85, 58, 5) + eye(115, 58, 5);
  return `<svg viewBox="-18 -16 236 292" aria-hidden="true"><defs>
    <linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${color}"/><stop offset=".78" stop-color="${color}"/>
      <stop offset="1" stop-color="${dark}"/></linearGradient></defs>
    <ellipse cx="100" cy="254" rx="76" ry="11" fill="rgba(0,0,0,.55)"/>
    <g>${body[shape] || body.wraith}${eyes[shape] !== undefined ? eyes[shape] : defEyes}</g></svg>`;
}

// ---------- procedural card art (v4: one big bold silhouette) ----------
// v3's layered glyphs read as orange blobs at 300px (the Reckoning hammer
// above all). v4 draws ONE oversized, high-contrast silhouette per card —
// hammer head + handle, sword blade + guard, shield, flame, brick wall —
// scaled up over a plain class-tinted sky with a rarity halo and a dark
// drop shadow. No background clutter competing with the icon. Rarity frames
// and keyword accents (Kindled flame badge, Ashen ember dots, Exhaust
// smoke) are kept.
const CLASS_ART = {
  warden:   { sky: ["#57260e", "#1d0d04"], main: "#ff9a3c", hi: "#ffe9b0" },
  oracle:   { sky: ["#14532d", "#04160a"], main: "#7ee787", hi: "#ecfccb" },
  duelist:  { sky: ["#0b3a54", "#04121f"], main: "#7dd3fc", hi: "#f0f9ff" },
  colorless:{ sky: ["#44403c", "#141210"], main: "#e7e5e4", hi: "#ffffff" },
  curse:    { sky: ["#292524", "#0c0a09"], main: "#a8a29e", hi: "#d6d3d1" },
};
function glyphSVG(k, p) {
  const m = p.main, h = p.hi, d = "rgba(0,0,0,.5)";
  const G = {
    sword: `<path d="M34 64 L88 6 L100 18 L50 70Z" fill="${h}"/><path d="M42 58 L88 12" stroke="${m}" stroke-width="5"/><path d="M28 48 l20 20" stroke="${m}" stroke-width="9" stroke-linecap="round"/><path d="M38 68 L26 80" stroke="${h}" stroke-width="8" stroke-linecap="round"/><circle cx="24" cy="82" r="6" fill="${m}"/>`,
    shield: `<path d="M60 2 L94 14 L92 46 Q90 66 60 76 Q30 66 28 46 L26 14Z" fill="${m}"/><path d="M60 10 L84 19 L83 45 Q81 58 60 67 Q39 58 37 45 L36 19Z" fill="${d}"/><path d="M60 14 v46 M40 32 h40" stroke="${h}" stroke-width="6"/><circle cx="60" cy="36" r="9" fill="${h}"/>`,
    flame: `<path d="M60 0 Q80 24 75 44 Q94 34 89 56 Q84 76 60 76 Q36 76 31 56 Q26 34 46 22 Q43 38 53 44 Q47 20 60 0Z" fill="${m}"/><path d="M60 34 Q72 48 67 62 Q62 72 53 67 Q43 62 48 47 Q52 38 60 34Z" fill="${h}"/>`,
    hammer: `<g transform="rotate(24 60 38)"><rect x="22" y="4" width="76" height="30" rx="7" fill="${m}"/><rect x="22" y="4" width="16" height="30" rx="7" fill="${h}"/><rect x="82" y="4" width="16" height="30" rx="7" fill="${h}"/><path d="M60 34 v44" stroke="${h}" stroke-width="11" stroke-linecap="round"/></g><path d="M94 52 l8 8 M102 38 l10 2 M86 64 l5 10" stroke="${h}" stroke-width="5" stroke-linecap="round"/>`,
    banner: `<path d="M36 2 v72" stroke="${h}" stroke-width="7" stroke-linecap="round"/><path d="M36 6 L96 16 L80 32 L96 48 L36 42Z" fill="${m}"/><circle cx="58" cy="27" r="9" fill="${h}"/>`,
    wall: `<rect x="16" y="18" width="88" height="50" rx="4" fill="${m}"/><path d="M16 35 h88 M16 52 h88 M44 18 v17 M76 18 v17 M60 35 v17 M32 52 v16 M88 52 v16" stroke="${d}" stroke-width="6"/><path d="M24 18 v-10 h16 v10 M52 18 v-10 h16 v10 M80 18 v-10 h16 v10" fill="${m}"/>`,
    wave: `<path d="M4 50 Q26 24 48 42 Q66 58 86 32 Q100 14 116 28 L116 72 L4 72Z" fill="${m}"/><path d="M12 54 Q32 38 52 50 Q70 60 90 42" stroke="${h}" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="92" cy="20" r="6" fill="${h}"/><circle cx="106" cy="30" r="5" fill="${h}"/>`,
    veil: `<path d="M26 72 Q18 28 60 4 Q102 28 94 72 Q78 58 60 72 Q42 58 26 72Z" fill="${m}"/><ellipse cx="60" cy="36" rx="16" ry="21" fill="${d}"/><circle cx="53" cy="34" r="4" fill="${h}"/><circle cx="67" cy="34" r="4" fill="${h}"/>`,
    gem: `<path d="M60 2 L94 28 L60 76 L26 28Z" fill="${m}"/><path d="M26 28 h68 M60 2 L44 28 L60 76 M60 2 L76 28 L60 76" stroke="${h}" stroke-width="4" fill="none"/><path d="M44 14 l7 9" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
    phoenix: `<path d="M52 46 Q10 38 8 4 Q40 14 56 32Z" fill="${m}"/><path d="M68 46 Q110 38 112 4 Q80 14 64 32Z" fill="${m}"/><ellipse cx="60" cy="50" rx="15" ry="23" fill="${h}"/><circle cx="60" cy="22" r="11" fill="${m}"/><path d="M60 26 L78 34 L60 42Z" fill="${h}"/><path d="M50 68 q-5 9-14 9 M60 70 q0 9-7 11 M70 68 q5 9 14 9" stroke="${m}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    heart: `<path d="M60 74 Q16 48 22 24 Q27 4 46 9 Q58 12 60 24 Q62 12 74 9 Q93 4 98 24 Q104 48 60 74Z" fill="${m}"/><path d="M38 24 q5-10 14-7" stroke="${h}" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    wind: `<path d="M12 26 h56 q16 0 13-13 q-2-11-16-9 M6 44 h72 q18 0 15 13 q-2 12-17 10 M18 62 h40" stroke="${m}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M12 26 h56 M6 44 h72" stroke="${h}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    spore: `<path d="M22 42 Q26 8 60 6 Q94 8 98 42 Q60 54 22 42Z" fill="${m}"/><circle cx="44" cy="26" r="7" fill="${h}"/><circle cx="72" cy="20" r="6" fill="${h}"/><circle cx="62" cy="36" r="5" fill="${h}"/><path d="M48 48 h24 l5 24 H43Z" fill="${h}"/><circle cx="20" cy="60" r="5" fill="${m}"/><circle cx="100" cy="62" r="6" fill="${m}"/>`,
    dart: `<circle cx="50" cy="42" r="30" fill="${m}"/><circle cx="50" cy="42" r="20" fill="${h}"/><circle cx="50" cy="42" r="9" fill="${m}"/><path d="M50 42 L100 8" stroke="${h}" stroke-width="6" stroke-linecap="round"/><path d="M100 8 l-19 2 9 15Z" fill="${m}"/>`,
    thorn: `<path d="M60 76 Q50 42 60 8 Q70 42 60 76Z" fill="${m}"/><path d="M57 46 Q32 42 22 20 Q46 22 55 36 M63 34 Q88 30 98 8 Q74 10 65 24" fill="${m}"/><path d="M36 68 q24-9 48 0" stroke="${h}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    cloud: `<ellipse cx="44" cy="48" rx="29" ry="19" fill="${m}"/><ellipse cx="76" cy="40" rx="27" ry="22" fill="${m}"/><ellipse cx="60" cy="56" rx="34" ry="16" fill="${m}"/><circle cx="48" cy="38" r="5" fill="${h}"/><circle cx="74" cy="30" r="4" fill="${h}"/><path d="M36 68 l-3 7 M58 70 l-3 7 M80 68 l-3 7" stroke="${h}" stroke-width="5" stroke-linecap="round"/>`,
    eye: `<path d="M4 38 Q60 0 116 38 Q60 76 4 38Z" fill="${h}"/><circle cx="60" cy="38" r="19" fill="${m}"/><circle cx="60" cy="38" r="9" fill="#140a03"/><circle cx="67" cy="31" r="4" fill="#fff"/><path d="M28 14 l-7-9 M60 8 V-2 M92 14 l7-9" stroke="${m}" stroke-width="5" stroke-linecap="round"/>`,
    vine: `<path d="M60 76 Q38 52 58 36 Q78 20 62 2" stroke="${m}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M50 46 Q24 46 14 26 Q38 24 48 38 M68 28 Q94 26 104 8 Q80 8 70 20" fill="${m}"/><circle cx="60" cy="62" r="6" fill="${h}"/>`,
    vial: `<path d="M48 4 h24 M53 4 v18 L34 60 Q32 74 46 74 h28 Q88 74 86 60 L67 22 V4" fill="none" stroke="${h}" stroke-width="6"/><path d="M40 50 h40 l7 12 Q89 72 76 72 H44 Q31 72 33 62Z" fill="${m}"/><circle cx="52" cy="60" r="5" fill="${h}"/><circle cx="67" cy="64" r="4" fill="${h}"/>`,
    shiv: `<path d="M40 66 L90 8 L100 18 L54 70Z" fill="${h}"/><path d="M40 66 L90 8" stroke="${m}" stroke-width="4"/><path d="M34 56 l14 14" stroke="${m}" stroke-width="8" stroke-linecap="round"/><path d="M26 32 l-10-7 M36 18 l-5-12" stroke="${m}" stroke-width="5" stroke-linecap="round"/>`,
    shatter: `<path d="M60 36 L26 6 L42 40 L8 32 L40 52 L20 74 L54 57 L60 76 L68 55 L102 72 L82 50 L112 38 L78 37 L94 8Z" fill="${m}"/><circle cx="60" cy="41" r="10" fill="${h}"/>`,
    mirror: `<ellipse cx="60" cy="33" rx="29" ry="31" fill="${m}"/><ellipse cx="60" cy="33" rx="21" ry="23" fill="${h}"/><path d="M47 20 l16 20 M58 13 l13 16" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/><path d="M60 64 v9 M46 73 h28" stroke="${m}" stroke-width="7" stroke-linecap="round"/>`,
    chain: `<circle cx="40" cy="28" r="19" fill="none" stroke="${m}" stroke-width="10"/><circle cx="80" cy="50" r="19" fill="none" stroke="${h}" stroke-width="10"/><path d="M53 41 l14 7" stroke="${m}" stroke-width="8"/>`,
    coin: `<circle cx="58" cy="40" r="31" fill="${m}"/><circle cx="58" cy="40" r="23" fill="none" stroke="${d}" stroke-width="4"/><path d="M58 24 q12 5 7 13 q-4 7-14 6 M48 56 q12 5 19-2" stroke="${d}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M96 8 l4 9 9 4-9 4-4 9-4-9-9-4 9-4Z" fill="${h}"/>`,
    anchor: `<circle cx="60" cy="12" r="9" fill="none" stroke="${h}" stroke-width="6"/><path d="M60 21 v44 M34 34 h52" stroke="${m}" stroke-width="9" stroke-linecap="round"/><path d="M22 48 Q27 74 60 74 Q93 74 98 48 M22 48 l-5 16 M22 48 l16 5 M98 48 l5 16 M98 48 l-16 5" stroke="${m}" stroke-width="7" fill="none" stroke-linecap="round"/>`,
    sun: `<circle cx="60" cy="38" r="21" fill="${m}"/><circle cx="60" cy="38" r="13" fill="${h}"/>${[0,45,90,135,180,225,270,315].map(a => { const r1 = 27, r2 = 38, x = Math.cos(a * Math.PI / 180), y = Math.sin(a * Math.PI / 180); return `<path d="M${60 + x * r1} ${38 + y * r1} L${60 + x * r2} ${38 + y * r2}" stroke="${m}" stroke-width="6" stroke-linecap="round"/>`; }).join("")}`,
  };
  return G[k] || G.flame;
}
function cardArtSVG(def, cls) {
  const p = CLASS_ART[cls] || CLASS_ART.colorless;
  const gid = "ca" + def.id.replace(/[^a-z0-9]/g, "");
  const rare = def.rarity === "rare", unc = def.rarity === "uncommon";
  let accents = "";
  if (def.kindled) accents += `<g transform="translate(96,0) scale(.3)"><circle cx="30" cy="38" r="34" fill="rgba(67,20,7,.9)" stroke="#ff9a3c" stroke-width="6"/>${glyphSVG("flame", CLASS_ART.warden)}</g>`;
  if (def.ashen || def.ashenBlock || def.ashenSpore || def.ashenSporeAll || def.ashenAll)
    accents += [14, 28, 42].map((x, i) => `<circle cx="${x}" cy="${66 - i * 3}" r="${4.5 - i * 0.7}" fill="#ff9a3c"/><circle cx="${x}" cy="${66 - i * 3}" r="2" fill="#ffe9b0"/>`).join("");
  if (def.exhaust) accents += `<path d="M104 68 q8-8 2-14 q-6-6 2-12" stroke="rgba(245,234,217,.8)" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  if (def.retain) accents += `<path d="M10 10 h18 M10 10 v18" stroke="${p.hi}" stroke-width="5" stroke-linecap="round"/>`;
  return `<svg viewBox="0 0 120 74" aria-hidden="true"><defs>
    <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${p.sky[0]}"/><stop offset="1" stop-color="${p.sky[1]}"/></linearGradient></defs>
    <rect width="120" height="74" fill="url(#${gid})"/>
    ${rare ? `<circle cx="60" cy="38" r="36" fill="rgba(255,200,87,.32)"/><circle cx="60" cy="38" r="25" fill="rgba(255,200,87,.24)"/>`
      : unc ? `<circle cx="60" cy="38" r="32" fill="rgba(125,211,252,.18)"/>` : ""}
    <ellipse cx="60" cy="70" rx="44" ry="6" fill="rgba(0,0,0,.55)"/>
    <g transform="translate(60 38) scale(.92) translate(-60 -38)" style="filter:drop-shadow(0 3px 3px rgba(0,0,0,.85))">${glyphSVG(def.icon, p)}</g>${accents}</svg>`;
}

// ---------- shared fragments ----------
// Act-themed layered backdrop: library arches + book spines, forge chimneys
// + hanging chains, or the Ninth Deck's card pillars — plus ember particles,
// a floor line and a vignette (in CSS). Pure inline SVG, no assets.
function bgHTML(act = run ? run.act : 0) {
  let embers = "";
  for (let i = 0; i < 22; i++) {
    const s = 3 + (i * 7) % 6;
    embers += `<i style="left:${(i * 61) % 100}%;bottom:${(i * 13) % 30}%;width:${s}px;height:${s}px;animation-duration:${5 + (i % 5)}s;animation-delay:${(i % 7) * 0.7}s"></i>`;
  }
  let scene = "";
  if (act === 0) {
    let books = "";
    const cols = ["#7c2d12", "#92400e", "#365314", "#713f12", "#581c87", "#7f1d1d"];
    for (let shelf = 0; shelf < 3; shelf++)
      for (let i = 0; i < 26; i++)
        books += `<rect x="${18 + i * 49 + (shelf % 2) * 12}" y="${128 + shelf * 118}" width="${22 + (i * 13) % 16}" height="${74 + (i * 7) % 22}" rx="3" fill="${cols[(i + shelf * 2) % cols.length]}" opacity=".55"/>`;
    scene = `<svg class="bg-scene" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice">
      ${[140, 420, 700, 980].map(x => `<path d="M${x} 620 L${x} 180 Q${x + 110} 60 ${x + 220} 180 L${x + 220} 620" fill="none" stroke="rgba(255,200,87,.28)" stroke-width="16"/>`).join("")}
      ${books}
      ${[0, 1, 2].map(s => `<rect x="0" y="${222 + s * 118}" width="1280" height="14" fill="rgba(20,10,3,.8)"/>`).join("")}
      <circle cx="640" cy="150" r="86" fill="rgba(255,154,60,.16)"/><circle cx="640" cy="150" r="46" fill="rgba(255,200,87,.2)"/>
    </svg>`;
  } else if (act === 1) {
    scene = `<svg class="bg-scene" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice">
      ${[120, 460, 800, 1080].map(x => `<path d="M${x} 620 L${x + 26} 150 L${x + 94} 150 L${x + 120} 620Z" fill="rgba(4,24,40,.75)" stroke="rgba(56,189,248,.35)" stroke-width="6"/>
        <ellipse cx="${x + 60}" cy="140" rx="52" ry="18" fill="rgba(251,146,60,.5)"/>`).join("")}
      ${[260, 620, 960].map(x => `<path d="M${x} 0 v210" stroke="rgba(186,230,253,.5)" stroke-width="5" stroke-dasharray="12 9"/>
        <path d="M${x - 26} 238 q26 34 52 0 l-8 44 h-36Z" fill="rgba(12,52,84,.9)" stroke="rgba(56,189,248,.6)" stroke-width="4"/>`).join("")}
      <path d="M0 560 Q320 520 640 556 T1280 548 L1280 720 L0 720Z" fill="rgba(2,32,54,.72)"/>
      <path d="M0 566 Q320 528 640 562 T1280 554" fill="none" stroke="rgba(125,211,252,.55)" stroke-width="5"/>
    </svg>`;
  } else {
    let cards = "";
    for (let i = 0; i < 9; i++) {
      const x = 40 + i * 140, r = (i % 3 - 1) * 9;
      cards += `<g transform="rotate(${r} ${x + 52} 330)"><rect x="${x}" y="150" width="104" height="360" rx="16" fill="rgba(46,16,88,.72)" stroke="rgba(192,132,252,.5)" stroke-width="5"/>
        <circle cx="${x + 52}" cy="250" r="30" fill="rgba(232,121,249,.28)"/>
        <path d="M${x + 22} 330 h60 M${x + 22} 366 h60 M${x + 22} 402 h42" stroke="rgba(233,213,255,.4)" stroke-width="7"/></g>`;
    }
    scene = `<svg class="bg-scene" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice">
      ${cards}<circle cx="640" cy="128" r="92" fill="rgba(192,132,252,.16)"/>
      <path d="M180 620 Q640 500 1100 620" fill="none" stroke="rgba(232,121,249,.4)" stroke-width="8"/></svg>`;
  }
  return `<div class="bg act${act}">${scene}<div class="embers-bg">${embers}</div><div class="floor"></div></div>`;
}
function topbarHTML() {
  if (!run) return "";
  const cls = CLASSES[run.cls];
  const relics = run.relics.map(id =>
    `<span class="relic" data-tip="${esc(RELICS[id].name)}|${esc(RELICS[id].text)}">${icon(RELICS[id].icon)}</span>`).join("");
  const potions = run.potions.map((id, i) =>
    `<button class="potion" data-action="potion" data-i="${i}" data-tip="${esc(POTIONS[id].name)}|${esc(POTIONS[id].text)}">${icon(POTIONS[id].icon)}</button>`).join("");
  return `<div class="topbar">
    <span class="pill">${icon(cls.shape === "warden" ? "flame" : cls.shape === "oracle" ? "thorn" : "shiv")} ${esc(cls.name)}</span>
    <span class="pill hp">❤️ ${run.hp}/${run.maxHp}<span class="hpbar"><i style="width:${Math.max(0, run.hp / run.maxHp * 100)}%"></i></span></span>
    <span class="pill gold">🪙 ${run.gold}</span>
    <span class="pill">🔥 ${run.embers.length} Ember${run.embers.length === 1 ? "" : "s"}</span>
    <span class="pill">${esc(ACTS[run.act].name)}</span>
    <span class="sp"></span>
    <span class="relicrow">${relics}</span>${potions}
    <button class="iconbtn" data-action="deck">🂠 Deck ${run.deck.length}</button>
    <button class="iconbtn" data-action="mute">${settings.muted ? "🔇" : "🔊"}</button>
    <button class="iconbtn" data-action="pause">☰</button>
  </div>`;
}
function kwText(text) {
  let out = esc(text);
  for (const kw of Object.keys(KEYWORDS))
    out = out.replace(new RegExp(`\\b${kw}\\b`, "g"), `<span class="kw">${kw}</span>`);
  return out;
}
function cardHTML(inst, opts = {}) {
  const def = E.cardDef(inst);
  const cls = def.cls === "any" ? (run ? run.cls : "warden") : def.cls;
  return `<div class="card ${cls} ${def.rarity} ${opts.cls || ""}" ${opts.attrs || ""}
    data-tip="${esc(def.name)}|${esc(def.text)}">
    <div class="cost">${def.x ? "X" : def.cost}</div>
    <div class="cname">${esc(def.name)}</div>
    <div class="art">${cardArtSVG(def, cls)}</div>
    <div class="ctype">${def.type}</div>
    <div class="ctext"><span>${kwText(def.text)}</span></div>
    ${opts.preview ? `<div class="kindle-preview">${esc(opts.preview)}</div>` : ""}
    ${opts.synergy ? `<div class="synergy">${esc(opts.synergy)}</div>` : ""}
    <div class="rarity">${def.rarity}</div>
  </div>`;
}
// Why this reward fits the deck you actually have: counted from the live
// deck/embers, so the choice reads as deckbuilding, not a lottery.
function synergyText(id) {
  const def = CARDS[id];
  const n = run.embers.length;
  const count = (pred) => run.deck.filter(d => pred(CARDS[d.id])).length;
  if (def.kindled) return n ? `🔥 Kindled — pairs with your ${n} Ember${n === 1 ? "" : "s"}` : "🔥 Kindled — burn first, then this sings";
  if (def.ashen || def.ashenBlock || def.ashenSpore || def.ashenSporeAll || def.ashenAll || /per Ember/.test(def.text))
    return n ? `✦ Ashen — scales with your ${n} Ember${n === 1 ? "" : "s"}` : "✦ Ashen — grows as you Kindle";
  const poison = count(c => (c.fx || []).some(op => op[0].startsWith("poison") || op[0].startsWith("spore")));
  if ((def.fx || []).some(op => op[0].startsWith("poison") || op[0].startsWith("spore")) && poison)
    return `☠ joins ${poison} Poison/Spore card${poison === 1 ? "" : "s"} in your deck`;
  const vuln = count(c => (c.fx || []).some(op => op[0] === "vuln"));
  if (def.type === "attack" && vuln) return `🎯 hits harder after your ${vuln} Vulnerable card${vuln === 1 ? "" : "s"}`;
  if (def.cost === 0) return "⚡ 0-cost — free tempo every draw";
  if (def.type === "power") return "⬆ Power — stays for the whole combat";
  const same = count(c => c.id === id);
  if (same) return `🂠 you already run ${same} — doubles down`;
  return def.rarity === "rare" ? "★ Rare — build-around potential" : "✦ solid addition to a thin deck";
}
function statusHTML(status, isPlayer = false) {
  const meta2 = { str:["💪","good","Strength"], dex:["🌀","good","Dexterity"], thorns:["🌵","good","Thorns"],
    regen:["💚","good","Regen"], artifact:["💎","good","Artifact"], weak:["⬇","bad","Weak"],
    vuln:["🎯","bad","Vulnerable"], frail:["⬇","bad","Frail"], poison:["☠","poison","Poison"],
    spore:["🍄","poison","Spore"], cuts:["🗡️","good","Thousand Cuts"], zeroPlus:["✦","good","0-cost +dmg"],
    poisonTick:["🧪","good","Poison tick +"] };
  return Object.entries(status || {}).filter(([k, v]) => v > 0 && meta2[k])
    .map(([k, v]) => `<span class="status ${meta2[k][1]}" data-tip="${meta2[k][2]}|${esc(KEYWORDS[meta2[k][2]] || "")}">${meta2[k][0]} ${v}</span>`).join("");
}
function emberRingHTML() {
  if (!run.embers.length) return "";
  const n = run.embers.length;
  return `<div class="ember-ring">${run.embers.map((e, i) => {
    const def = EMBERS.find(x => x.id === e.id);
    const ang = Math.PI * (0.14 + 0.72 * (n === 1 ? 0.5 : i / (n - 1)));
    const x = 50 - Math.cos(ang) * 47, y = 68 - Math.sin(ang) * 48;
    return `<span class="ember-rune" style="left:${x}%;top:${y}%" data-tip="${esc(def.name)}|${esc(def.text)} Burned: ${esc(e.burned)}">${icon(def.icon)}</span>`;
  }).join("")}</div>`;
}

// ---------- screens ----------
function menuHTML() {
  const daily = new Date().toISOString().slice(0, 10);
  return `<div class="scene">${bgHTML(0)}<div class="layer menu">
    <div class="logo">KINDLEFALL</div>
    <div class="hookline">🔥 Burn Your Deck to Grow Stronger 🔥</div>
    <div class="tagline">Ashes of the Ninth Deck — <b>Kindle</b> a card from your own hand <b>forever</b>
      to gain its effect plus a permanent <b>Ember</b>. Enemy <b>forecast intents</b> show this turn
      <i>and</i> next. Beware the <b>Name-Thief</b>: he steals your best card and plays it against you.</div>
    <div class="menu-btns">
      ${hasSave() ? `<button class="bigbtn primary" data-action="continue">▶ Continue Run</button>` : ""}
      <button class="bigbtn ${hasSave() ? "" : "primary"}" data-action="new">🔥 New Run</button>
      <button class="bigbtn" data-action="daily">📅 Daily Seed · ${daily}</button>
      <button class="bigbtn" data-action="codex">📖 Codex &amp; How to Play</button>
      <button class="bigbtn" data-action="settings">⚙️ Settings</button>
    </div>
    <div class="seedrow"><label>Seed <input id="seed-in" placeholder="random" value="${esc(seedInput)}" size="14"></label>
      <label>Ascension <select id="asc-in">${[0,1,2,3,4,5].map(a =>
        `<option value="${a}" ${a === ascInput ? "selected" : ""} ${a > meta.ascUnlocked ? "disabled" : ""}>${a}${a > meta.ascUnlocked ? " 🔒" : ""}</option>`).join("")}</select></label></div>
    <div class="menu-foot"><span>🏃 ${meta.runs} runs</span><span>🏆 ${meta.wins} victories</span>
      <span>👑 ${meta.bossKills} bosses felled</span><span>3 classes · forecast intents · Kindle &amp; Ember</span></div>
  </div></div>`;
}
function classHTML() {
  return `<div class="scene">${bgHTML(0)}<div class="layer">
    <h1 class="screen-title">Choose Your Dealer</h1>
    <div class="sub">Seed <b>${esc(seedInput || "random")}</b> · Ascension ${ascInput} · Every class can Kindle from turn 1 — burn your deck to grow stronger.</div>
    <div class="classes">${Object.values(CLASSES).map(cls => `
      <button class="class-card" data-action="pick-class" data-id="${cls.id}">
        <h2 style="color:${cls.color}">${esc(cls.name)}</h2>
        <div class="title">${esc(cls.title)}</div>
        <div class="hero-art">${artSVG(cls.shape, cls.color)}</div>
        <div class="desc">${esc(cls.desc)}</div>
        <div>❤️ ${cls.hp} HP · Relic: ${icon(RELICS[cls.relic].icon)} <b>${esc(RELICS[cls.relic].name)}</b></div>
        <div class="decklist">${cls.deck.map(id => esc(CARDS[id].name)).join(" · ")}</div>
      </button>`).join("")}
    </div></div></div>`;
}
const NODE_ICON = { battle:"⚔️", elite:"💀", event:"❓", shop:"🛒", rest:"🔥", treasure:"🎁", boss:"👑" };
const NODE_TIP = { battle:"Fight for cards & gold", elite:"Hard fight, guaranteed relic",
  event:"A strange choice awaits", shop:"Buy cards, relics, removal",
  rest:"Heal, upgrade, or Kindle free", treasure:"A relic, probably",
  boss:"The act boss. No way back." };
function mapHTML() {
  const reach = new Set(E.reachable(run));
  // The visited trail is a solid orange path and reachable rooms glow.
  // v4: no per-node text labels (they overlapped the row below at 300px) —
  // the legend under the map names every icon, tooltips name each room.
  const pos = (n) => ({ x: 11 + n.col * 26, y: 90.5 - n.row * 11.6 });
  const trail = new Set();
  for (let i = 0; i + 1 < run.visited.length; i++)
    trail.add(run.visited[i] + ">" + run.visited[i + 1]);
  let edges = "";
  for (const n of run.map.nodes) for (const to of n.edges) {
    const a = pos(n), b = pos(E.nodeById(run, to));
    const hot = reach.has(to) && (run.nodeId === n.id || run.row < 0);
    const walked = trail.has(n.id + ">" + to);
    edges += `<line x1="${a.x}%" y1="${a.y}%" x2="${b.x}%" y2="${b.y}%" stroke="${walked ? "#ff9a3c" : hot ? "#ffc857" : "rgba(245,234,217,.38)"}" stroke-width="${walked ? 6 : hot ? 5 : 3}" stroke-dasharray="${walked || hot ? "" : "7 7"}" stroke-linecap="round"/>`;
  }
  const nodes = run.map.nodes.map(n => {
    const p = pos(n);
    const cls = ["node", n.type, reach.has(n.id) ? "reachable" : "", run.visited.includes(n.id) ? "visited" : "",
      run.nodeId === n.id ? "current" : ""].join(" ");
    return `<button class="${cls}" style="left:${p.x}%;top:${p.y}%"
      ${reach.has(n.id) ? `data-action="node" data-id="${n.id}"` : "disabled"}
      data-tip="${n.type}|${NODE_TIP[n.type]}">${NODE_ICON[n.type]}</button>`;
  }).join("");
  const legend = Object.keys(NODE_ICON).map(t =>
    `<span class="legend-item">${NODE_ICON[t]} ${t}</span>`).join("");
  return `<div class="scene">${bgHTML()}<div class="layer">${topbarHTML()}
    <h1 class="screen-title" style="font-size:33px;padding-top:6px">${esc(ACTS[run.act].name)}</h1>
    <div class="sub">Glowing rooms are reachable — your trail burns orange behind you. The 👑 boss ends the act.</div>
    <div class="mapwrap"><svg class="edges">${edges}</svg>${nodes}</div>
    <div class="map-legend">${legend}</div>
  </div></div>`;
}

function fighterHTML(e, i) {
  const c = run.combat;
  const intent = E.intentInfo(run, e);
  const forecast = e.hp > 0 ? E.forecastInfo(run, e) : null;
  const targetable = selected >= 0 && e.hp > 0;
  const boss = e.kind === "boss" || e.kind === "elite";
  return `<div class="fighter enemy ${boss ? "boss-fighter" : ""} ${targetable ? "targetable" : ""}" data-enemy="${i}"
    ${targetable ? `data-action="target" data-i="${i}"` : ""}>
    ${e.hp > 0 ? `<div class="intent ${e.intent && (e.intent.k === "steal" || e.intent.k === "stolen") ? "steal" : ""}"
      data-tip="Intent + Forecast|Big bubble: this turn. Small 'next:' chip: its exact following move — plan Block and Kindle around both.">${intent.icon} ${esc(intent.label)}${forecast ? `<span class="forecast">next: ${forecast.icon} ${esc(forecast.label)}</span>` : ""}</div>` : ""}
    ${e.stolen ? `<div class="stolen-card">🃏 STOLEN: ${esc(E.cardDef(e.stolen).name)}<small>kill him to recover it!</small></div>` : ""}
    <div class="art-wrap" style="opacity:${e.hp > 0 ? 1 : 0.18}">${artSVG(e.shape, e.color)}</div>
    <div class="fname">${esc(e.name)}${e.block ? `<span class="blockbadge">🛡️ ${e.block}</span>` : ""}</div>
    ${e.epithet ? `<div class="epithet">${esc(e.epithet)}</div>` : ""}
    <div class="fhp"><div class="hpbar"><i style="width:${Math.max(0, e.hp / e.maxHp * 100)}%"></i></div>
    <div class="hpnum">❤️ ${e.hp}/${e.maxHp}</div></div>
    <div class="statusrow">${statusHTML(e.status)}</div>
  </div>`;
}
function combatHTML() {
  const c = run.combat;
  const cls = CLASSES[run.cls];
  const n = c.hand.length;
  const hand = c.hand.map((inst, i) => {
    const rot = n > 1 ? (i - (n - 1) / 2) * 2 : 0;
    const lift = n > 1 ? Math.abs(i - (n - 1) / 2) * 3 : 0;
    const playable = E.canPlay(run, inst);
    return cardHTML(inst, { cls: `${playable ? "" : "unplayable"} ${selected === i ? "selected" : ""}`,
      preview: kindleMode ? E.kindlePreview(run, inst) : "",
      attrs: `data-action="card" data-i="${i}" style="transform:rotate(${rot}deg) translateY(${lift}px)"` });
  }).join("");
  const tut = tutorialText();
  return `<div class="scene">${bgHTML()}<div class="layer">${topbarHTML()}
    ${banner ? `<div class="banner ${bannerCls}">${esc(banner)}</div>` : ""}
    <div class="log">${c.log.slice(-3).map(l => `<div>${esc(l)}</div>`).join("")}</div>
    <div class="arena">
      <div class="fighter" data-player="1">${emberRingHTML()}
        <div class="art-wrap">${artSVG(cls.shape, cls.color)}</div>
        <div class="fname">${esc(cls.name)}${c.block ? `<span class="blockbadge">🛡️ ${c.block}</span>` : ""}</div>
        <div class="epithet">${esc(cls.title)}</div>
        <div class="fhp"><div class="hpbar"><i style="width:${Math.max(0, run.hp / run.maxHp * 100)}%"></i></div>
        <div class="hpnum">❤️ ${run.hp}/${run.maxHp}</div></div>
        <div class="statusrow">${statusHTML(c.status, true)}</div>
        <div class="burned-names">${run.embers.length ? "🔥 Burned: " + run.embers.map(e => esc(e.burned)).join(" · ") : "No Embers yet — Kindle a card!"}</div>
      </div>
      <div class="enemies">${c.enemies.map(fighterHTML).join("")}</div>
    </div>
    ${kindleMode ? `<div class="kindle-hint">🔥 KINDLE: pick a card to burn FOREVER — you gain its effect + a permanent Ember. Preview on each card.</div>` : ""}
    ${tut ? `<div class="tutorial">${tut}<button data-action="tutorial-skip">Skip</button></div>` : ""}
    <div class="combat-bottom">
      <div class="energy-orb"><span class="n">${c.energy}/${c.maxEnergy}</span><span class="l">ENERGY</span></div>
      <div class="pile"><div class="stack">🂠</div>Draw <b>${c.draw.length}</b></div>
      <div class="hand ${kindleMode ? "kindle-mode" : ""}" style="flex:1">${hand || `<div class="sub">Hand empty</div>`}</div>
      <div class="pile"><div class="stack">♻️</div>Discard <b>${c.discard.length}</b><br>Exhaust ${c.exhaustPile.length}</div>
      <div style="display:flex;flex-direction:column;gap:10px">
        <button class="kindle-btn ${kindleMode ? "on" : ""}" data-action="kindle-mode" ${c.kindlesLeft <= 0 ? "disabled" : ""}
          data-tip="Kindle|Burn a hand card FOREVER: gain its effect + choose a permanent Ember. ${c.kindlesLeft} left this combat.">
          🔥 KINDLE (${c.kindlesLeft})</button>
        <button class="endturn" data-action="end-turn">End Turn ⏭</button>
      </div>
    </div>
  </div></div>`;
}
function tutorialText() {
  if (!tutorial || !run.combat || run.combat.turn > 3) return "";
  const c = run.combat;
  if (c.turn === 1 && run.stats.cardsPlayed === 0)
    return "👋 <b>Turn 1:</b> click a <b>Strike</b> card, then click the enemy. Its bubble shows <b>intent</b> now and <b>next:</b> forecast — plan two turns ahead.";
  if (c.turn === 2 && !run.embers.length)
    return "🛡️ <b>Turn 2:</b> big intent or forecast incoming? Play <b>Defend</b> for Block. Block absorbs damage, then fades.";
  if (c.turn >= 2 && !run.embers.length)
    return "🔥 <b>Kindle:</b> press KINDLE, then burn your weakest card forever — you gain its effect plus a permanent <b>Ember</b>. A thinner deck is a sharper deck.";
  return "";
}

function rewardHTML() {
  const r = run.reward;
  const boss = r.bossRelics && r.bossRelics.length;
  const deckCounts = {};
  for (const d of run.deck) deckCounts[E.cardDef(d).name] = (deckCounts[E.cardDef(d).name] || 0) + 1;
  const deckList = Object.entries(deckCounts).sort((a, b) => b[1] - a[1]).slice(0, 9)
    .map(([name, n]) => `<div>${esc(name)}${n > 1 ? ` ×${n}` : ""}</div>`).join("");
  return `<div class="scene">${bgHTML()}<div class="layer">${topbarHTML()}
    <div class="reward-layout">
      <aside class="reward-side">
        <h3>🂠 Your Deck · ${run.deck.length}</h3>
        <div class="side-list">${deckList}</div>
        <h3>🔥 Embers · ${run.embers.length}</h3>
        <div class="side-list">${run.embers.length
          ? run.embers.map(e => `<div>${icon(EMBERS.find(x => x.id === e.id).icon)} ${esc(EMBERS.find(x => x.id === e.id).name)}<br><small>burned ${esc(e.burned)}</small></div>`).join("")
          : "<div>No Embers yet — Kindle in combat!</div>"}</div>
        <h3>✦ Relics · ${run.relics.length}</h3>
        <div class="side-list">${run.relics.map(id => `<div>${icon(RELICS[id].icon)} ${esc(RELICS[id].name)}</div>`).join("")}</div>
      </aside>
      <div class="center-panel reward-main">
        <h1 class="screen-title">${boss ? "👑 Boss Felled!" : "⚔️ Victory!"}</h1>
        <div class="sub">+🪙 ${r.gold} gold${r.potion ? ` · Potion: ${icon(POTIONS[r.potion].icon)} ${esc(POTIONS[r.potion].name)} (auto-taken if room)` : ""}${r.relic ? ` · Relic: ${icon(RELICS[r.relic].icon)} <b>${esc(RELICS[r.relic].name)}</b>` : ""}</div>
        ${boss ? `<div class="sub">Choose a boss relic — power, at a price:</div>
        <div class="choices">${r.bossRelics.map(id => `
          <button class="choice-card ember-choice" data-action="boss-relic" data-id="${id}">
            <div class="big-icon">${icon(RELICS[id].icon)}</div><h3>${esc(RELICS[id].name)}</h3>
            <p>${esc(RELICS[id].text)}</p></button>`).join("")}</div>` : ""}
        <div class="sub">Add a card to your deck — synergy counted from your actual deck &amp; Embers. Or skip for +5 gold: thin decks win.</div>
        <div class="choices reward-cards">${r.cards.map((id, i) => cardHTML({ id, up: 0 },
          { cls: "reward-card", synergy: synergyText(id),
            attrs: `data-action="reward-card" data-i="${i}" style="cursor:pointer"` })).join("")}</div>
        <button class="bigbtn" data-action="reward-skip">Skip (+5 🪙)</button>
      </div>
    </div></div></div>`;
}
function shopHTML() {
  const s = run.shop;
  return `<div class="scene">${bgHTML()}<div class="layer">${topbarHTML()}
    <h1 class="screen-title" style="font-size:40px">🛒 The Ember Merchant</h1>
    <div class="sub">"Cards, relics, and forgetting — all for sale."</div>
    <div class="center-panel" style="justify-content:flex-start">
      <div class="shop-grid">
        ${s.cards.map((it, i) => `<div class="shop-item ${it.sold ? "sold" : ""}">
          ${cardHTML({ id: it.id, up: 0 }, { cls: "small", synergy: synergyText(it.id) })}
          <br><button class="price" data-action="buy-card" data-i="${i}" ${it.sold || run.gold < it.price ? "disabled" : ""}>🪙 ${it.price}</button></div>`).join("")}
        ${s.relics.map((it, i) => `<div class="shop-item ${it.sold ? "sold" : ""}">
          <div class="choice-card" style="width:190px;padding:16px" data-tip="${esc(RELICS[it.id].name)}|${esc(RELICS[it.id].text)}">
            <div class="big-icon">${icon(RELICS[it.id].icon)}</div><h3 style="font-size:20px">${esc(RELICS[it.id].name)}</h3>
            <p>${esc(RELICS[it.id].text)}</p></div>
          <button class="price" data-action="buy-relic" data-i="${i}" ${it.sold || run.gold < it.price ? "disabled" : ""}>🪙 ${it.price}</button></div>`).join("")}
        <div class="shop-item ${s.potion.sold ? "sold" : ""}">
          <div class="choice-card" style="width:170px;padding:16px">
            <div class="big-icon">${icon(POTIONS[s.potion.id].icon)}</div><h3 style="font-size:20px">${esc(POTIONS[s.potion.id].name)}</h3>
            <p>${esc(POTIONS[s.potion.id].text)}</p></div>
          <button class="price" data-action="buy-potion" ${s.potion.sold || run.gold < s.potion.price ? "disabled" : ""}>🪙 ${s.potion.price}</button></div>
      </div>
      <div style="display:flex;gap:16px">
        <button class="bigbtn" data-action="buy-removal" ${run.gold < s.removal ? "disabled" : ""}>✂️ Remove a card · 🪙 ${s.removal}</button>
        <button class="bigbtn primary" data-action="leave">Leave Shop →</button>
      </div>
    </div></div></div>`;
}
function restHTML() {
  return `<div class="scene">${bgHTML()}<div class="layer">${topbarHTML()}
    <div class="center-panel">
      <h1 class="screen-title">🔥 Rest Site</h1>
      <div class="sub">The fire is warm. Your deck hums. Choose one:</div>
      <div class="choices">
        <button class="choice-card" data-action="rest-heal" ${E.hasRelic(run, "coffee_dripper") ? "disabled" : ""}>
          <div class="big-icon">🛏️</div><h3>Rest</h3><p>Heal 30% of Max HP (${Math.round(run.maxHp * 0.3)} HP).${E.hasRelic(run, "coffee_dripper") ? " Coffee Dripper forbids it." : ""}</p></button>
        <button class="choice-card" data-action="rest-upgrade" ${E.hasRelic(run, "fusion_hammer") ? "disabled" : ""}>
          <div class="big-icon">🔨</div><h3>Smith</h3><p>Upgrade a card permanently.${E.hasRelic(run, "fusion_hammer") ? " Fusion Hammer forbids it." : ""}</p></button>
        <button class="choice-card ember-choice" data-action="rest-kindle">
          <div class="big-icon">🔥</div><h3>Kindle</h3><p>Burn a deck card forever here, gain an Ember. No combat needed.</p></button>
      </div>
    </div></div></div>`;
}
function eventHTML() {
  const ev = run.event;
  return `<div class="scene">${bgHTML()}<div class="layer">${topbarHTML()}
    <div class="center-panel">
      <div class="panel"><div style="font-size:64px">❓</div>
        <h2>${esc(ev.title)}</h2><p>${esc(ev.text)}</p>
        ${eventNotes ? `<p style="color:var(--gold);margin-top:12px">${eventNotes.map(esc).join("<br>")}</p>` : ""}
      </div>
      ${eventNotes
        ? `<button class="bigbtn primary" data-action="leave">Continue →</button>`
        : `<div class="choices">${ev.opts.map((o, i) => `
            <button class="choice-card" data-action="event-opt" data-i="${i}"><h3 style="font-size:21px">${esc(o.label)}</h3></button>`).join("")}</div>`}
    </div></div></div>`;
}
function treasureHTML() {
  return `<div class="scene">${bgHTML()}<div class="layer">${topbarHTML()}
    <div class="center-panel">
      <div style="font-size:110px">🎁</div>
      <h1 class="screen-title">Treasure!</h1>
      <div class="sub">${treasureResult && treasureResult.relic
        ? `${icon(RELICS[treasureResult.relic].icon)} <b>${esc(RELICS[treasureResult.relic].name)}</b> — ${esc(RELICS[treasureResult.relic].text)}`
        : `🪙 +${treasureResult ? treasureResult.gold : 0} gold`}</div>
      <button class="bigbtn primary" data-action="leave">Continue →</button>
    </div></div></div>`;
}
function endHTML() {
  const won = run.over === "won";
  const s = run.stats;
  return `<div class="scene">${bgHTML(won ? 2 : 0)}<div class="layer">
    <div class="center-panel">
      <div class="logo" style="font-size:min(9vw,92px)">${won ? "🏆 VICTORY" : "💀 KINDLEFALL"}</div>
      <div class="hookline">Burn Your Deck to Grow Stronger</div>
      <div class="tagline">${won
        ? "The Ninth Dealer folds. Your Embers burn on in the dark between decks."
        : `The ${esc(ACTS[run.act].name)} claims another dealer. The ash remembers.`}</div>
      <div class="sub">Seed <b>${esc(run.seed)}</b> · ${esc(CLASSES[run.cls].name)} · Ascension ${run.asc}</div>
      <div class="stats-grid" style="width:min(760px,92vw)">
        ${[["Combats", s.combats], ["Kindles 🔥", s.kindles], ["Embers", run.embers.length],
           ["Cards played", s.cardsPlayed], ["Damage dealt", s.dmgDealt], ["Gold earned", s.goldEarned],
           ["Elites", s.elites], ["Bosses", s.bosses], ["Deck size", run.deck.length]]
          .map(([k, v]) => `<div class="stat"><div class="v">${v}</div><div class="k">${k}</div></div>`).join("")}
      </div>
      <div class="sub">Final deck: ${run.deck.map(d => esc(E.cardDef(d).name)).join(" · ") || "—"}</div>
      <div class="sub">Embers: ${run.embers.map(e => esc(EMBERS.find(x => x.id === e.id).name)).join(" · ") || "none"}</div>
      <div style="display:flex;gap:16px">
        <button class="bigbtn primary" data-action="new">🔥 New Run</button>
        <button class="bigbtn" data-action="menu">Menu</button>
      </div>
    </div></div></div>`;
}

// ---------- modals ----------
function modalHTML() {
  if (run && run.pendingEmber && screen !== "end") {
    const p = run.pendingEmber;
    return `<div class="modal-bg"><div class="modal">
      <div style="font-size:70px">🔥</div>
      <h2>Choose an Ember</h2>
      <p style="color:var(--dim);font-size:20px"><b>${esc(p.burned)}</b> burns away forever.
      Its name joins your ring. Inscribe one Ember for the rest of the run:</p>
      <div class="choices" style="margin-top:20px">${p.choices.map((id, i) => {
        const e = EMBERS.find(x => x.id === id);
        return `<button class="choice-card ember-choice" data-action="ember" data-i="${i}">
          <div class="big-icon">${icon(e.icon)}</div><h3>${esc(e.name)}</h3><p>${esc(e.text)}</p></button>`;
      }).join("")}</div></div></div>`;
  }
  if (!modal) return "";
  if (modal === "deck") {
    const sorted = [...run.deck].sort((a, b) => CARDS[a.id].name.localeCompare(CARDS[b.id].name));
    return `<div class="modal-bg"><div class="modal" style="max-width:1100px">
      <h2>🂠 Your Deck (${run.deck.length})</h2>
      <div class="deck-grid">${sorted.map(d => cardHTML(d, { cls: "mini" })).join("")}</div>
      <div class="row"><button class="bigbtn" data-action="close-modal">Close</button></div></div></div>`;
  }
  if (modal === "pick" && pickCtx) {
    const items = run.deck.map((d, i) => ({ d, i })).filter(({ d }) => pickCtx.filter(d));
    return `<div class="modal-bg"><div class="modal" style="max-width:1100px">
      <h2>${esc(pickCtx.title)}</h2>
      <div class="deck-grid">${items.map(({ d, i }) =>
        cardHTML(d, { cls: "mini", attrs: `data-action="pick" data-i="${i}"` })).join("") || "<p>No eligible cards.</p>"}</div>
      <div class="row"><button class="bigbtn" data-action="close-modal">Cancel</button></div></div></div>`;
  }
  if (modal === "pause") {
    return `<div class="modal-bg"><div class="modal">
      <h2>☰ Paused</h2>
      <p style="color:var(--dim);font-size:19px">Seed ${esc(run.seed)} · ${esc(CLASSES[run.cls].name)} · Ascension ${run.asc}<br>
      Keys: 1–9 play card · E end turn · K kindle · Esc pause</p>
      <div class="row">
        <button class="bigbtn primary" data-action="close-modal">Resume</button>
        <button class="bigbtn" data-action="deck">Deck</button>
        <button class="bigbtn" data-action="codex">Codex</button>
        <button class="bigbtn" data-action="settings">Settings</button>
        <button class="bigbtn" data-action="abandon">Abandon Run</button>
      </div></div></div>`;
  }
  if (modal === "codex") {
    const cards = Object.values(CARDS).filter(c => c.cls !== "curse");
    return `<div class="modal-bg"><div class="modal" style="max-width:1020px">
      <h2>📖 Codex</h2>
      <p style="color:var(--dim);font-size:19px;line-height:1.55;text-align:left">
      <b>Kindlefall — Burn Your Deck to Grow Stronger.</b>
      Climb 3 acts of branching rooms. In combat you have <b>3 Energy</b>, draw 5, and enemies telegraph
      their <b>intent</b> plus a <b>forecast</b> chip with their exact next move — plan Block and Kindle
      two turns ahead. Once per combat you may <b>🔥 Kindle</b>: burn a hand card <b>forever</b> for its
      effect plus a permanent <b>Ember</b> — Kindle mode previews exactly what each burn gives before you commit.
      Beware the <b>Name-Thief</b> — he steals a card from your draw
      pile and plays it against you next turn; kill him first to recover it. Elites drop relics, bosses
      drop cursed power. Rest to heal, smith, or Kindle. Beat the Ninth Dealer to win.</p>
      <h3 style="margin:16px 0 8px;color:var(--gold)">Keywords</h3>
      <div class="codex-list">${Object.entries(KEYWORDS).map(([k, v]) => `<div><b>${k}</b> — ${esc(v)}</div>`).join("")}</div>
      <h3 style="margin:16px 0 8px;color:var(--gold)">Cards (${cards.length}) · Relics (${Object.keys(RELICS).length}) · Embers (${EMBERS.length})</h3>
      <div class="codex-list">${cards.map(c => `<div><b>${esc(c.name)}</b> (${c.cost}) — ${esc(c.text)}</div>`).join("")}</div>
      <div class="row"><button class="bigbtn primary" data-action="close-modal">Close</button></div></div></div>`;
  }
  if (modal === "settings") {
    return `<div class="modal-bg"><div class="modal">
      <h2>⚙️ Settings</h2>
      <div class="settings-row"><span>🔊 Sound</span><button class="iconbtn" data-action="mute">${settings.muted ? "Muted" : "On"}</button></div>
      <div class="settings-row"><span>🎚️ Volume</span><input type="range" id="vol" min="0" max="100" value="${Math.round(settings.volume * 100)}"></div>
      <div class="settings-row"><span>🐢 Reduced motion</span><button class="iconbtn" data-action="toggle-reduced">${settings.reduced ? "On" : "Off"}</button></div>
      <div class="settings-row"><span>◐ High contrast</span><button class="iconbtn" data-action="toggle-contrast">${settings.contrast ? "On" : "Off"}</button></div>
      <div class="row"><button class="bigbtn primary" data-action="close-modal">Close</button></div></div></div>`;
  }
  return "";
}

// ---------- render + floaters ----------
function render() {
  document.body.classList.toggle("reduced", settings.reduced);
  document.body.classList.toggle("contrast", settings.contrast);
  const html = { menu: menuHTML, class: classHTML, map: mapHTML, combat: combatHTML,
    reward: rewardHTML, shop: shopHTML, rest: restHTML, event: eventHTML,
    treasure: treasureHTML, end: endHTML }[screen]();
  $app.innerHTML = html + modalHTML();
  const vol = document.getElementById("vol");
  if (vol) vol.addEventListener("input", () => {
    settings.volume = vol.value / 100; saveSettings();
    import("./audio.js").then(a => a.setVolume(settings.volume));
  });
  setBossMode(!!(run && run.combat && run.combat.type === "boss"));
}
function showFloaters() {
  if (!run || !run.combat) return;
  const fx = run.combat.fx.splice(0);
  const appRect = $app.getBoundingClientRect();
  for (const f of fx) {
    let el = null;
    if (f.t === "ehit") {
      const idx = run.combat.enemies.findIndex(e => e.id === f.id && e.hp >= 0);
      el = $app.querySelectorAll(".enemy")[Math.max(0, idx)];
    } else if (f.t === "phit") el = $app.querySelector("[data-player]");
    if (!el || (f.amt === 0 && !f.blocked)) continue;
    const r = el.getBoundingClientRect();
    const d = document.createElement("div");
    d.className = "floater" + (f.poison ? " poison" : f.amt === 0 ? " block" : "");
    d.textContent = f.amt > 0 ? `-${f.amt}` : `🛡️ ${f.blocked}`;
    d.style.left = (r.left - appRect.left + r.width / 2 - 30 + Math.random() * 40) + "px";
    d.style.top = (r.top - appRect.top + 60) + "px";
    $float.appendChild(d);
    setTimeout(() => d.remove(), 1100);
    if (f.t === "ehit") { el.classList.add("hitflash", "shake"); }
  }
}
function showBanner(text, ms = 1400) {
  banner = text; render();
  setTimeout(() => { if (banner === text) { banner = ""; render(); } }, ms);
}
function afterAction(sound) {
  if (sound) sfx[sound] && sfx[sound]();
  render(); showFloaters(); saveRun();
  if (run && run.combat && run.combat.over === "won" && screen === "combat") {
    sfx.victory();
    setTimeout(() => { screen = "reward"; render(); saveRun(); }, 900);
  }
  if (run && run.over === "dead" && screen !== "end") {
    sfx.death(); finishRun(false);
    setTimeout(() => { screen = "end"; modal = null; render(); }, 900);
  }
}
function finishRun(won) {
  meta.runs++; if (won) { meta.wins++; meta.ascUnlocked = Math.min(5, Math.max(meta.ascUnlocked, run.asc + 1)); }
  meta.bossKills += run.stats.bosses;
  meta.bestAct = Math.max(meta.bestAct, run.act + 1);
  saveMeta(); saveRun();
}
function toMap() {
  selected = -1; kindleMode = false; eventNotes = null; treasureResult = null;
  screen = "map"; render(); saveRun();
}

// ---------- actions ----------
const actions = {
  "new": () => { seedInput = document.getElementById("seed-in")?.value.trim() || seedInput;
    ascInput = +(document.getElementById("asc-in")?.value ?? ascInput); screen = "class"; render(); },
  "daily": () => { seedInput = "daily-" + new Date().toISOString().slice(0, 10); screen = "class"; render(); },
  "continue": () => {
    try { run = E.deserializeRun(localStorage.getItem("kindlefall-save")); } catch { run = null; }
    if (!run) { screen = "menu"; render(); return; }
    screen = run.combat ? "combat" : run.reward ? "reward" : run.shop ? "shop" : run.event ? "event" : "map";
    render();
  },
  "pick-class": (el) => {
    const seed = seedInput || Math.random().toString(36).slice(2, 9);
    run = E.newRun(el.dataset.id, seed, ascInput);
    tutorial = meta.runs === 0 ? 1 : 0;
    screen = "map"; sfx.ember(); render(); saveRun();
  },
  "menu": () => { screen = "menu"; modal = null; render(); },
  "codex": () => { modal = "codex"; render(); },
  "settings": () => { modal = "settings"; render(); },
  "pause": () => { modal = "pause"; render(); },
  "deck": () => { modal = "deck"; render(); },
  "close-modal": () => { modal = null; pickCtx = null; render(); },
  "abandon": () => { localStorage.removeItem("kindlefall-save"); run = null; modal = null; screen = "menu"; render(); },
  "mute": () => { settings.muted = !settings.muted; saveSettings(); setMuted(settings.muted); render(); },
  "toggle-reduced": () => { settings.reduced = !settings.reduced; saveSettings(); render(); },
  "toggle-contrast": () => { settings.contrast = !settings.contrast; saveSettings(); render(); },
  "tutorial-skip": () => { tutorial = 0; render(); },
  "node": (el) => {
    const node = E.nodeById(run, +el.dataset.id);
    const kind = E.enterNode(run, node.id);
    selected = -1; kindleMode = false;
    if (kind === "combat") {
      screen = "combat";
      showBanner(node.type === "boss" ? `👑 ${run.combat.enemies[0].name}` :
        node.type === "elite" ? "💀 ELITE" : `⚔️ ${run.combat.enemies.map(e => e.name).join(" + ")}`);
      sfx.attack();
    } else if (kind === "treasure") { treasureResult = E.openTreasure(run); screen = "treasure"; sfx.relic(); }
    else screen = kind;
    render(); saveRun();
  },
  "card": (el) => {
    const i = +el.dataset.i;
    const c = run.combat; if (!c || c.over) return;
    if (kindleMode) {
      if (E.kindleCard(run, i, 0)) { kindleMode = false; selected = -1; afterAction("kindle"); }
      return;
    }
    const inst = c.hand[i];
    if (!E.canPlay(run, inst)) { sfx.click(); return; }
    if (E.needsTarget(inst) && c.enemies.filter(e => e.hp > 0).length > 1) {
      selected = selected === i ? -1 : i; render(); return;
    }
    selected = -1;
    if (E.playCard(run, i, 0)) afterAction(E.cardDef(inst).type === "attack" ? "attack" : "card");
  },
  "target": (el) => {
    if (selected < 0) return;
    const aliveIdx = +el.dataset.i;
    const inst = run.combat.hand[selected];
    const i = selected; selected = -1;
    // engine target index counts living enemies
    const livingBefore = run.combat.enemies.slice(0, aliveIdx).filter(e => e.hp > 0).length;
    if (E.playCard(run, i, livingBefore)) afterAction("attack");
  },
  "kindle-mode": () => { kindleMode = !kindleMode; selected = -1; sfx.click(); render(); },
  "ember": (el) => { E.chooseEmber(run, +el.dataset.i); afterAction("ember"); },
  "end-turn": () => { selected = -1; kindleMode = false; E.endTurn(run); afterAction("turn"); },
  "potion": (el) => {
    if (!run.combat || screen !== "combat") return;
    if (E.usePotion(run, +el.dataset.i, 0)) afterAction("potion");
  },
  "reward-card": (el) => {
    const r = run.reward;
    E.addCardToDeck(run, r.cards[+el.dataset.i]);
    finishReward();
  },
  "reward-skip": () => { if (!E.hasRelic(run, "ectoplasm")) run.gold += 5; finishReward(); },
  "boss-relic": (el) => {
    E.gainRelic(run, el.dataset.id);
    run.reward.bossRelics = [];
    sfx.relic(); render(); saveRun();
  },
  "buy-card": (el) => { const it = run.shop.cards[+el.dataset.i];
    if (!it.sold && run.gold >= it.price) { run.gold -= it.price; it.sold = true; E.addCardToDeck(run, it.id); sfx.coin(); render(); saveRun(); } },
  "buy-relic": (el) => { const it = run.shop.relics[+el.dataset.i];
    if (!it.sold && run.gold >= it.price) { run.gold -= it.price; it.sold = true; E.gainRelic(run, it.id); sfx.relic(); render(); saveRun(); } },
  "buy-potion": () => { const it = run.shop.potion;
    if (!it.sold && run.gold >= it.price && run.potions.length < run.potionSlots) {
      run.gold -= it.price; it.sold = true; run.potions.push(it.id); sfx.potion(); render(); saveRun(); } },
  "buy-removal": () => {
    if (run.gold < run.shop.removal) return;
    pickCtx = { title: "✂️ Remove a card forever", filter: () => true,
      onPick: (i) => { run.gold -= run.shop.removal; run.deck.splice(i, 1); run.removals++;
        run.shop.removal = Math.round(run.shop.removal * 1.35); } };
    modal = "pick"; render();
  },
  "leave": () => { run.shop = null; run.event = null; toMap(); },
  "rest-heal": () => { E.heal(run, Math.round(run.maxHp * 0.3));
    if (E.hasRelic(run, "eternal_feather")) E.heal(run, Math.floor(run.deck.length / 5) * 3);
    if (E.hasRelic(run, "dream_catcher")) E.upgradeRandom(run, 1);
    sfx.potion(); toMap(); },
  "rest-upgrade": () => {
    pickCtx = { title: "🔨 Smith: upgrade a card", filter: (d) => !d.up && !!CARDS[d.id].up,
      onPick: (i) => { run.deck[i].up = 1; toMap(); } };
    modal = "pick"; render();
  },
  "rest-kindle": () => {
    pickCtx = { title: "🔥 Kindle at rest: burn a card forever", filter: (d) => !CARDS[d.id].unplayable,
      onPick: (i) => { E.kindleAtRest(run, i); render(); saveRun(); } };
    modal = "pick"; render();
  },
  "event-opt": (el) => {
    eventNotes = E.applyEventOption(run, +el.dataset.i);
    if (run.combat) { screen = "combat"; eventNotes = null; showBanner("💀 ELITE"); }
    sfx.click(); render(); saveRun();
  },
  "pick": (el) => {
    const ctx = pickCtx; modal = null; pickCtx = null;
    if (ctx) ctx.onPick(+el.dataset.i);
    render(); saveRun();
  },
};
function finishReward() {
  const r = run.reward;
  if (r.relic) E.gainRelic(run, r.relic);
  if (r.bossRelics && r.bossRelics.length) E.gainRelic(run, r.bossRelics[0]);
  if (r.potion && run.potions.length < run.potionSlots && !E.hasRelic(run, "sozu")) run.potions.push(r.potion);
  const wasBoss = run.combat && run.combat.type === "boss";
  run.reward = null; run.combat = null;
  sfx.coin();
  if (wasBoss) {
    if (E.advanceAfterBoss(run) === "won") { finishRun(true); screen = "end"; sfx.victory(); render(); return; }
    showBanner(`✨ ${ACTS[run.act].name}`);
  }
  toMap();
}

document.addEventListener("click", (ev) => {
  initAudio(); startMusic();
  const el = ev.target.closest("[data-action]");
  if (el && actions[el.dataset.action]) { actions[el.dataset.action](el, ev); }
});
document.addEventListener("keydown", (ev) => {
  initAudio();
  if (ev.key === "Escape") { modal = modal ? null : (run ? "pause" : null); render(); return; }
  if (screen !== "combat" || !run || !run.combat || modal || run.pendingEmber) return;
  if (ev.key === "e" || ev.key === "E") actions["end-turn"]();
  else if (ev.key === "k" || ev.key === "K") actions["kindle-mode"]();
  else if (/^[1-9]$/.test(ev.key)) {
    const i = +ev.key - 1;
    if (run.combat.hand[i]) actions.card({ dataset: { i } });
  }
});
document.addEventListener("mouseover", (ev) => {
  const el = ev.target.closest("[data-tip]");
  if (!el) { $tip.hidden = true; return; }
  const [title, ...rest] = el.dataset.tip.split("|");
  $tip.innerHTML = `<b>${esc(title)}</b><br>${esc(rest.join("|"))}`;
  $tip.hidden = false;
  const r = el.getBoundingClientRect();
  $tip.style.left = Math.min(innerWidth - 340, Math.max(8, r.left)) + "px";
  $tip.style.top = Math.max(8, r.top - $tip.offsetHeight - 12) + "px";
});
document.addEventListener("mouseout", (ev) => {
  if (ev.target.closest && ev.target.closest("[data-tip]")) $tip.hidden = true;
});

// ---------- staging shots (?shot=combat|map|reward|boss) ----------
// Cover staging sells the hook in one frame: the KINDLE banner reads in
// full ("KINDLE: burn a card → permanent Ember", as on the v2 cover that
// climbed), the ember ring + burned-card names sit on the hero, the
// Name-Thief holds a labelled STOLEN card clear of his face, and compact
// forecast chips ("next: ...") sit inside every intent bubble. Fighters are
// sized so nothing collides with the banner, log panel or bubbles.
function stageShot(kind) {
  run = E.newRun("warden", "kindlefall-stage", 0);
  run.gold = 187; run.hp = 58;
  run.embers = [{ id: "ember_edge", burned: "Strike" }, { id: "ember_ward", burned: "Defend" },
    { id: "ember_thiefbane", burned: "Kindle Spark" }];
  run.relics = ["ember_heart", "anchor", "pen_nib", "lantern"];
  run.potions = ["fire", "block"];
  run.deck.push(E.cardInst("reckoning", 1), E.cardInst("flame_wave"), E.cardInst("iron_oath"),
    E.cardInst("ash_strike"), E.cardInst("ember_guard", 1), E.cardInst("brand"),
    E.cardInst("ashen_bulwark"), E.cardInst("burnt_offering"));
  if (kind === "map") {
    // walk a real path so the orange trail follows actual map edges
    let id = 0; run.visited = [0];
    for (let i = 0; i < 2; i++) { id = E.nodeById(run, id).edges[0]; run.visited.push(id); }
    run.nodeId = id; run.row = 2;
    screen = "map";
  } else if (kind === "reward") {
    run.reward = { gold: 64, cards: ["reckoning", "phoenix_oath", "immolate"], potion: "strength",
      relic: "pen_nib", bossRelics: null };
    run.combat = null; screen = "reward";
  } else if (kind === "boss") {
    run.act = 2; run.map = E.genMap(run, 2); run.hp = 64;
    E.startCombat(run, "boss");
    const boss = run.combat.enemies[0];
    boss.hp = Math.round(boss.maxHp * 0.42); boss.phase = 2; boss.name = "The Ninth Dealer, Unmasked";
    boss.status = { vuln: 2, str: 3 };
    boss.stolen = E.cardInst("reckoning", 1);
    boss.moveIdx = 0; // forecast after the stolen card: phase-2 attack 12x3
    E.rollIntent(run, boss);
    run.combat.hand = ["reckoning", "ember_guard", "ash_strike", "kindle_spark", "brand"]
      .map((id, i) => E.cardInst(id, i === 0 ? 1 : 0));
    run.combat.energy = 3; run.combat.block = 9; run.combat.kindled = true;
    run.combat.log = ["🔥 KINDLED Strike — burned forever.", "✋ The Ninth Dealer steals your Reckoning+!"];
    banner = "👑 THE NINTH DEALER";
    screen = "combat";
  } else { // combat cover: Kindle hook + Name-Thief + forecast chips
    E.startCombat(run, "battle");
    const mk = (id, hp, intent, moveIdx) => ({ id,
      name: { name_thief: "Name-Thief", ash_imp: "Ash Imp" }[id],
      epithet: { name_thief: "steals your cards!", ash_imp: "horned cinder pest" }[id],
      shape: id === "name_thief" ? "thief" : "imp", color: id === "name_thief" ? "#c084fc" : "#ff7a45",
      hp, maxHp: hp + 8, block: 0, status: id === "name_thief" ? { vuln: 1 } : {}, moveIdx,
      intent, stolen: null, phase: 1, kind: "battle" });
    const thief = mk("name_thief", 29, { k: "stolen" }, 1); // forecast: attack 7
    thief.stolen = E.cardInst("cinder_slam");
    run.combat.enemies = [thief, mk("ash_imp", 21, { k: "attack", a: 6 }, 1)]; // forecast: attack 8
    run.combat.hand = ["reckoning", "ember_guard", "ash_strike", "ashen_bulwark", "kindle_spark"]
      .map((id, i) => E.cardInst(id, i === 1 ? 1 : 0));
    run.combat.energy = 3; run.combat.block = 12; run.combat.kindled = true;
    run.combat.log = ["🔥 KINDLED Strike — Ember Edge inscribed!", "✋ Name-Thief steals your Cinder Slam!"];
    banner = "🔥 KINDLE: burn a card → permanent Ember";
    bannerCls = "left"; // keep the hook clear of the intent+forecast bubbles
    screen = "combat";
  }
  render();
}

// ---------- boot ----------
setMuted(settings.muted);
if (params.get("shot")) stageShot(params.get("shot"));
else render();
if (params.get("auto") === "1") {
  // hidden demo: bot plays a full run in the background, then shows the end
  import("./bot.js").then(({ botRun }) => {
    const { run: r } = botRun("warden", "auto-demo");
    run = r; screen = "end"; render();
  });
}
window.__kindlefall = { get run() { return run; }, get screen() { return screen; },
  setScreen(s) { screen = s; render(); },
  actions, E, render, stageShot };
