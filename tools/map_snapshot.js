"use strict";
// =============================================================================
// tools/map_snapshot.js
// Fingerprints everything the map builds, so a refactor can prove the city came out exactly the
// same: every mesh (vertex data hash, in build order), building colliders, shadow casters, props,
// ramps and the tuning pad, activity pads, event spawn spots and a grid of ground heights.
//   node tools/map_snapshot.js > before.json      (on the old code)
//   node tools/map_snapshot.js --compare before.json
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
  for (const name of SCRIPTS) {
    run(read(`src/${name}.js`));
    if (name === "renderer")
      run(`window.__meshHashes = []; { const fin = MeshBuilder.prototype.finish; MeshBuilder.prototype.finish = function () {
        let h = 2166136261; const d = this.data; for (let i = 0; i < d.length; i++) { h ^= Math.round(d[i] * 1000) | 0; h = Math.imul(h, 16777619) >>> 0; }
        window.__meshHashes.push(d.length + ":" + h.toString(16)); return fin.call(this); }; }`);
  }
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
  step(5);
  return { run, get, step, key };
}

const { get } = boot();
const r3 = "(v) => Math.round(v * 1000) / 1000";
const snap = get(`(() => { const r = ${r3};
  const heights = []; for (let x = -430; x <= 430; x += 7.3) for (let z = -430; z <= 430; z += 7.3) heights.push(r(driveSurfaceH(x, z)));
  let hh = 2166136261; for (const v of heights) { hh ^= Math.round(v * 1000) | 0; hh = Math.imul(hh, 16777619) >>> 0; }
  return {
    meshes: window.__meshHashes,
    buildings: buildingColliders.map(b => [b.id, r(b.x), r(b.z), r(b.hw), r(b.hl), r(b.yaw || 0), b.kind]),
    shadowCasters: staticShadowCasters.length,
    props: props.map(p => [p.type, r(p.x), r(p.z), r(p.hp), r(p.radius || 0)]),
    ramps: allRamps.map(q => [q.id, q.x, q.halfWidth, q.startZ, q.crestZ, q.flatEndZ, q.endZ, q.rise]),
    pad: { halfWidth: upgradePad.halfWidth, z0: upgradePad.z0, z1: upgradePad.z1, deckLift: upgradePad.deckLift, stripeLift: upgradePad.stripeLift, stripeHeight: upgradePad.stripeHeight }, padCenter,
    activities: activityDefs.map(a => [a.id, a.type, JSON.stringify(a.pickup || a.pad || a.x), JSON.stringify(a.dropoff || null)]),
    lawnSites: eventLawnSites.map(s => [r(s.x), r(s.z)]),
    roadSpots: eventRoadSpots.length,
    heights: heights.length + ":" + hh.toString(16),
  }; })()`);
const i = process.argv.indexOf("--compare");
if (i < 0) {
  console.log(JSON.stringify(snap, null, 1));
} else {
  const before = JSON.parse(fs.readFileSync(process.argv[i + 1], "utf8"));
  let diffs = 0;
  for (const k of Object.keys(before)) {
    const a = JSON.stringify(before[k]), b = JSON.stringify(snap[k]);
    if (a !== b) {
      diffs++;
      console.log("DIFFERENT: " + k);
      if (Array.isArray(before[k]) && Array.isArray(snap[k])) {
        const n = Math.max(before[k].length, snap[k].length);
        let shown = 0;
        for (let j = 0; j < n && shown < 5; j++)
          if (JSON.stringify(before[k][j]) !== JSON.stringify(snap[k][j])) { console.log("  [" + j + "] before " + JSON.stringify(before[k][j]) + "  after " + JSON.stringify(snap[k][j])); shown++; }
      } else console.log("  before " + a.slice(0, 200) + "\n  after  " + b.slice(0, 200));
    }
  }
  console.log(diffs ? diffs + " part(s) of the map changed." : "Map identical: " + Object.keys(before).length + " parts match.");
  process.exit(diffs ? 1 : 0);
}
