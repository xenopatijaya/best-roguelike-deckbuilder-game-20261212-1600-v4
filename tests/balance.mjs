// Balance gate: 300 heuristic-bot runs (3 classes x 100 seeds).
// Gate (WINNER-BAR): overall win rate 25-60%, each class >=15%,
// median run 12-25 combats, 0 crashes/softlocks.
import { botRun } from "../game/src/bot.js";

const classes = ["warden", "oracle", "duelist"];
let totalWins = 0, total = 0;
const allCombats = [];
for (const cls of classes) {
  let wins = 0; const combats = [];
  for (let i = 0; i < 100; i++) {
    const { won, run } = botRun(cls, "seed-" + i);
    if (won) wins++;
    combats.push(run.stats.combats);
    if (!run.over) throw new Error(`softlock: ${cls} seed-${i} never ended`);
  }
  combats.sort((a, b) => a - b);
  allCombats.push(...combats);
  totalWins += wins; total += 100;
  console.log(`${cls}: win ${wins}%  median combats ${combats[50]}`);
  if (wins < 15) { console.error(`GATE FAIL: ${cls} below 15%`); process.exit(1); }
}
allCombats.sort((a, b) => a - b);
const rate = totalWins / total * 100;
const median = allCombats[Math.floor(allCombats.length / 2)];
console.log(`overall: ${totalWins}/${total} = ${rate.toFixed(1)}%  median combats ${median}  crashes 0`);
if (rate < 25 || rate > 60) { console.error("GATE FAIL: win rate outside 25-60%"); process.exit(1); }
if (median < 12 || median > 25) { console.error("GATE FAIL: median combats outside 12-25"); process.exit(1); }
console.log("balance gate: PASS");
