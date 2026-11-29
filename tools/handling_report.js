"use strict";
// =============================================================================
// tools/handling_report.js (T-031)
// Measures how each starting vehicle (compact, pickup, semi) drives, so tuning is backed by
// numbers: 0 to 15 mph, top speed, stopping distance, turning circle, sideways slide in a full
// turn, and what happens when it rams a crate and a parked car. Headless; buildings and other
// traffic are moved out of the way so only the vehicle itself is measured.
// Run: node tools/handling_report.js
// =============================================================================
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { JSDOM } = require("jsdom");
const seed = 1;
const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
function boot() {
  const html = read("index.html");
  const SCRIPTS = JSON.parse(html.match(/const SCRIPTS=(\[[^\]]*\])/)[1]);
  const dom = new JSDOM(html.replace(/<script>[\s\S]*<\/script>/, ""), { runScripts: "outside-only" });
  const w = dom.window,
    ctx = dom.getInternalVMContext();
  const stub = () =>
    new Proxy(function () {}, {
      get(_t, p) {
        if (typeof p === "symbol") return undefined;
        if (p === "canvas") return null;
        if (/^[A-Z_0-9]+$/.test(p)) return 1;
        if (/Location$/.test(p)) return () => 0;
        if (p === "createLinearGradient" || p === "createRadialGradient") return () => ({ addColorStop() {} });
        if (p === "measureText") return () => ({ width: 10 });
        if (p === "getShaderParameter" || p === "getProgramParameter") return () => true;
        return () => ({});
      },
      set() {
        return true;
      },
      apply() {
        return {};
      },
    });
  w.HTMLCanvasElement.prototype.getContext = () => stub();
  const queue = [];
  w.requestAnimationFrame = (cb) => queue.push(cb);
  const meta = JSON.parse(read("assets/vehicle_meshes.json"));
  const bin = fs.readFileSync(path.join(root, "assets/vehicle_meshes.bin"));
  const buf = new w.ArrayBuffer(bin.length);
  new Uint8Array(buf).set(bin);
  w.FREE_ROAM_VEHICLE_ASSETS = { meta, buffer: buf };
  const run = (src) => new vm.Script(src).runInContext(ctx);
  const get = (e) => JSON.parse(run("JSON.stringify(" + e + ")"));
  run(`Math.random=(()=>{let s=${seed * 7919 + 13};return()=>(s=(s*16807)%2147483647)/2147483647})()`);
  for (const name of SCRIPTS) run(read(`src/${name}.js`));
  w.document.getElementById("startbtn").click();
  let t = 0;
  const step = (n) => {
    for (let i = 0; i < n; i++) {
      t += 16.7;
      queue.splice(0).forEach((cb) => cb(t));
    }
  };
  const key = (down, k) => w.dispatchEvent(new w.KeyboardEvent(down ? "keydown" : "keyup", { key: k }));
  run("eventNextRollAt = Infinity; onFoot = false; controlled = playerCar;");
  run("for (const k in keys) keys[k] = false;");
  step(5);
  return { run, get, step, key };
}

const r1 = (x) => Math.round(x * 10) / 10;
function measure(id) {
  const { run, get, step, key } = boot();
  const setup = `(() => { const v = vehicles.find(q => q.id === "${id}"); controlled = v; v.parked = false; v.ai = false;
    buildingColliders.length = 0; for (const p of props) { p.x = 400; p.z = -400; }
    for (const o of vehicles) if (o !== v) { o.ai = false; o.parked = true; o.x = -420 + Math.random() * 40; o.z = 420; if (o.trailer) { o.trailer.x = o.x; o.trailer.z = o.z - 8; } }
    window.__v = v; })()`;
  const place = (x, z, yaw, speed = 0) =>
    run(`(() => { const v = __v; v.x = ${x}; v.z = ${z}; v.yaw = ${yaw}; v.vx = Math.sin(${yaw}) * ${speed}; v.vz = Math.cos(${yaw}) * ${speed}; v.yawRate = 0;
      v.y = driveSurfaceH(v.x, v.z) + 0.04; v.vy = 0; v.grounded = true;
      if (v.trailer) { const t = v.trailer; t.x = v.x - Math.sin(${yaw}) * 6.35; t.z = v.z - Math.cos(${yaw}) * 6.35; t.yaw = ${yaw}; t.vx = v.vx; t.vz = v.vz; t.yawRate = 0; } })()`);
  const speed = () => get("Math.hypot(__v.vx, __v.vz)") * 2.2369362920544;
  run(setup);
  const out = { id };
  // 0 to 15 mph and top speed (12 s of gas).
  place(-300, -300, 0);
  key(true, "w");
  let t15 = null;
  for (let i = 1; i <= 720; i++) {
    step(1);
    if (t15 === null && speed() >= 15) t15 = (i * 16.7) / 1000;
  }
  out.zeroTo15 = t15 === null ? "never" : r1(t15);
  out.topMph = r1(speed());
  // Stopping from top speed with S held.
  const z0 = get("__v.z");
  key(false, "w");
  key(true, "s");
  for (let i = 0; i < 600 && speed() > 0.5; i++) step(1);
  key(false, "s");
  out.stopDistance = r1(get("__v.z") - z0 - 0); // includes the run-up; fixed below
  // (measure stopping separately from a known speed)
  place(-300, -300, 0, 20 / 2.2369362920544);
  const zs = get("__v.z");
  key(true, "s");
  for (let i = 0; i < 600 && speed() > 0.5; i++) step(1);
  key(false, "s");
  out.stopFrom20 = r1(get("__v.z") - zs);
  // Turning circle at about 12 mph (gas held, full right).
  place(0, -200, 0, 12 / 2.2369362920544);
  key(true, "w");
  key(true, "d");
  step(120);
  const a = get("({ yawRate: __v.yawRate, v: Math.hypot(__v.vx, __v.vz) })");
  out.turnRadius = r1(Math.abs(a.v / a.yawRate));
  // Slide in a full turn at top speed: sideways speed as a share of speed.
  place(0, -200, 0, get("__v.maxSpeed"));
  let slide = 0;
  for (let i = 0; i < 120; i++) {
    step(1);
    const s = get("(() => { const v = __v, r = [Math.cos(v.yaw), -Math.sin(v.yaw)]; return Math.abs(v.vx * r[0] + v.vz * r[1]) / Math.max(0.1, Math.hypot(v.vx, v.vz)); })()");
    slide = Math.max(slide, s);
  }
  key(false, "w");
  key(false, "d");
  out.slidePct = Math.round(slide * 100);
  // Ram a crate at 15 mph: crate kick speed, own speed lost, damage dealt.
  run(`(() => { const p = props.find(q => q.type === "crate"); p.x = 0; p.z = -90; p.vx = p.vz = 0; p.hp = p.maxHp || p.hp; p.broken = false; window.__p = p; window.__hp0 = p.hp; })()`);
  place(0, -100, 0, 15 / 2.2369362920544);
  key(true, "w");
  let hit = null;
  for (let i = 0; i < 120 && !hit; i++) {
    const before = speed();
    step(1);
    const pv = get("Math.hypot(__p.vx, __p.vz)");
    if (pv > 0.5) hit = { crateKick: r1(pv * 2.2369362920544), speedLost: r1(before - speed()), damage: r1(get("__hp0 - __p.hp")), broke: get("__p.broken") };
  }
  key(false, "w");
  Object.assign(out, hit || { crateKick: "no hit" });
  // Ram a parked car at 15 mph: how much each one's speed changes.
  run(`(() => { const o = vehicles.find(q => q.id !== __v.id && !q.trailer && q.id !== "starter" && q.id !== "pickup"); o.x = 0; o.z = 60; o.vx = o.vz = 0; o.yaw = Math.PI / 2; o.parked = true; window.__o = o; })()`);
  place(0, 45 - get("__v.length") / 2, 0, 15 / 2.2369362920544);
  key(true, "w");
  let car = null;
  for (let i = 0; i < 120 && !car; i++) {
    const before = speed();
    step(1);
    const ov = get("Math.hypot(__o.vx, __o.vz)");
    if (ov > 0.3) car = { carKnock: r1(ov * 2.2369362920544), selfLost: r1(before - speed()) };
  }
  key(false, "w");
  Object.assign(out, car || { carKnock: "no hit" });
  delete out.stopDistance;
  return out;
}
const rows = ["starter", "pickup", "semi"].map(measure);
console.log(JSON.stringify(rows, null, 1));
