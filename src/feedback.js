"use strict";
// =============================================================================
// src/feedback.js (T-027)
// Reward feedback that is easy to read while driving:
// - Small rewards (crash bonus, smashed prop, air time) no longer use the message line. They pop
//   up as a cash chip under the cash counter ("+$24 CRASH"). Rewards that land close together
//   add up in one chip ("+$66 COMBO") instead of flickering over each other.
// - The cash counter rolls up to the new total and gives a little bounce, so you can see the
//   money arrive.
// - Big moments (activity done, event won, upgrade bought) use sayBig(): they hold the message
//   line for their whole time, and small notes (SMASH!, BOING!, Nice landing!) cannot cover them.
// - Every reward shows what was actually paid (activities and events grow with the reward
//   multiplier after upgrades, which the old messages did not show).
// =============================================================================

const CASH_POP_MERGE = 1.1; // seconds: rewards this close together add up in one chip
const CASH_POP_SECONDS = 1.6;
const CASH_ROLL_SHARE = 0.2; // share of the gap the counter closes each frame (about 0.35 s at 60 fps)

let bigMessageUntil = 0;
const cashPop = { amount: 0, label: "", count: 0, until: 0, last: -Infinity };
let cashShown = 0;

// A big moment: always shown, and protected from small notes until it ends.
function sayBig(text, duration = 2600) {
  bigMessageUntil = performance.now() + duration;
  showMessage(text, duration);
}
function bigMessageShowing() {
  return performance.now() < bigMessageUntil;
}

// Cash chip under the counter. label is a short word: CRASH, SMASH, AIR, DELIVERY...
function rewardPop(amount, label) {
  if (!(amount > 0)) return;
  const now = performance.now() / 1000;
  if (now - cashPop.last < CASH_POP_MERGE && now < cashPop.until) {
    cashPop.amount += amount;
    cashPop.count++;
    cashPop.label = cashPop.label === label ? label : "COMBO";
  } else {
    cashPop.amount = amount;
    cashPop.count = 1;
    cashPop.label = label;
  }
  cashPop.last = now;
  cashPop.until = now + CASH_POP_SECONDS;
  const el = $("cashPop");
  if (!el) return;
  el.innerHTML = "<b>+$" + Math.round(cashPop.amount).toLocaleString("en-US") + "</b> " + cashPop.label;
  placeCashPop();
  el.classList.remove("show");
  void el.offsetWidth; // restart the pop animation
  el.classList.add("show");
}
function placeCashPop() {
  const el = $("cashPop"),
    anchor = $("cash");
  if (!el || !anchor) return;
  const r = anchor.getBoundingClientRect();
  el.style.left = Math.round(r.left + r.width / 2) + "px";
  el.style.top = Math.round(r.bottom + 6) + "px";
}

// Called every frame from updateUI(): hide the chip when it is done and roll the counter.
function updateFeedback() {
  const now = performance.now() / 1000;
  const el = $("cashPop");
  if (el && el.classList.contains("show") && now > cashPop.until) el.classList.remove("show");
  if (cashShown !== cash) {
    // Spending shows at once; money coming in rolls up over about a third of a second
    // (a fixed share per frame, so it also settles in the headless tests).
    if (cash < cashShown || Math.abs(cash - cashShown) < 1) cashShown = cash;
    else cashShown += (cash - cashShown) * CASH_ROLL_SHARE;
    $("cash").textContent = "$" + Math.floor(cashShown).toLocaleString("en-US");
    fitCashText();
  }
}
// Phones: the cash total shrinks its font (down to 8 px) instead of being cut off with dots,
// and only if it still does not fit is it shortened ($12.3k).
const CASH_MIN_FONT = 8;
function fitCashText() {
  const el = $("cash");
  if (!el || !el.clientWidth) return;
  el.style.fontSize = "";
  let size = parseFloat(getComputedStyle(el).fontSize) || 15;
  while (el.scrollWidth > el.clientWidth + 0.5 && size > CASH_MIN_FONT) {
    size -= 1;
    el.style.fontSize = size + "px";
  }
  if (el.scrollWidth > el.clientWidth + 0.5 && cashShown >= 10000)
    el.textContent = "$" + (Math.floor(cashShown / 100) / 10).toLocaleString("en-US") + "k";
}
window.addEventListener("resize", fitCashText);
// The counter bounces when money arrives (spending just updates it).
function cashBump() {
  const el = $("cash");
  if (!el) return;
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
}
