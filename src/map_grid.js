"use strict";
// =============================================================================
// src/map_grid.js (T-055, data-driven map phase 1)
// One shared record of what occupies the map, so every placement asks the same question:
// "is this spot free?". Streets and sidewalks, ramps, buildings, rocks, trees and the starting
// props all claim their footprint here as they are built. Placement code then calls
// mapBlocked(x, z, halfX, halfZ, rules) or mapNear(x, z, kinds, distance) instead of scanning
// each list itself.
//
// rules maps a kind to a margin: { street: 1, building: 2, ramp: 0.8 } means "blocked if within
// 1 of a street or sidewalk, 2 of a building, 0.8 of a ramp". Kinds not listed are ignored.
// The tests are written exactly like the per-system checks they replaced, so the city builds
// identically (tools/map_snapshot.js proves it). Footprints are axis-aligned rectangles stored
// as centre and half sizes; a point is a rectangle with zero half sizes.
//
// The grid describes the map as built. Props move during play; their claims are where they
// started (enough for placing things at load).
// =============================================================================

const MAP_CELL = 20; // spatial hash cell, world units
const mapGrid = {
  cells: new Map(), // cell key -> items covering that cell
  bands: [], // streets: full-length bands, checked directly
  byKind: new Map(),
  stamp: 0,
};
const mapCellKey = (ix, iz) => ix * 4096 + iz;
const mapCellOf = (v) => Math.floor((v + WORLD_HALF * 4) / MAP_CELL);

// Claim a footprint. kind: "street", "ramp", "building", "rock", "tree", "prop", ...
// ref is whatever the caller wants back (the collider, the prop).
function mapClaim(kind, cx, cz, hx, hz, ref = null) {
  const item = { kind, cx, cz, hx, hz, ref, seen: 0 };
  if (!mapGrid.byKind.has(kind)) mapGrid.byKind.set(kind, []);
  mapGrid.byKind.get(kind).push(item);
  if (!Number.isFinite(hx) || !Number.isFinite(hz)) {
    mapGrid.bands.push(item);
    return item;
  }
  for (let ix = mapCellOf(cx - hx); ix <= mapCellOf(cx + hx); ix++)
    for (let iz = mapCellOf(cz - hz); iz <= mapCellOf(cz + hz); iz++) {
      const key = mapCellKey(ix, iz);
      let cell = mapGrid.cells.get(key);
      if (!cell) mapGrid.cells.set(key, (cell = []));
      cell.push(item);
    }
  return item;
}
// Remove a claimed item (T-061: trees cleared from activity spots after activities load).
function mapUnclaim(item) {
  const list = mapGrid.byKind.get(item.kind);
  if (list && list.includes(item)) list.splice(list.indexOf(item), 1);
  if (!Number.isFinite(item.hx) || !Number.isFinite(item.hz)) {
    const i = mapGrid.bands.indexOf(item);
    if (i >= 0) mapGrid.bands.splice(i, 1);
    return;
  }
  for (let ix = mapCellOf(item.cx - item.hx); ix <= mapCellOf(item.cx + item.hx); ix++)
    for (let iz = mapCellOf(item.cz - item.hz); iz <= mapCellOf(item.cz + item.hz); iz++) {
      const cell = mapGrid.cells.get(mapCellKey(ix, iz));
      if (cell && cell.includes(item)) cell.splice(cell.indexOf(item), 1);
    }
}
function mapItems(kind) {
  return mapGrid.byKind.get(kind) || [];
}
// Visit each claimed item whose cell lies within reach of the query rectangle (each item once).
function mapEachNear(x, z, hx, hz, reach, fn) {
  const stamp = ++mapGrid.stamp;
  for (const item of mapGrid.bands) if (fn(item)) return true;
  for (let ix = mapCellOf(x - hx - reach); ix <= mapCellOf(x + hx + reach); ix++)
    for (let iz = mapCellOf(z - hz - reach); iz <= mapCellOf(z + hz + reach); iz++) {
      const cell = mapGrid.cells.get(mapCellKey(ix, iz));
      if (!cell) continue;
      for (const item of cell) {
        if (item.seen === stamp) continue;
        item.seen = stamp;
        if (fn(item)) return true;
      }
    }
  return false;
}
// True when a rectangle (centre x, z; half sizes hx, hz) comes within the given margin of any
// claimed item of a kind listed in rules. Ramps keep their own exact rule (isNearAnyRamp).
function mapBlocked(x, z, hx, hz, rules) {
  if (rules.ramp !== undefined && isNearAnyRamp(x, z, rules.ramp + Math.max(hx, hz))) return true;
  let reach = 0;
  for (const k in rules) if (k !== "ramp") reach = Math.max(reach, rules[k]);
  return mapEachNear(x, z, hx, hz, reach, (item) => {
    const m = rules[item.kind];
    if (m === undefined || item.kind === "ramp") return false;
    return Math.abs(x - item.cx) < hx + item.hx + m && Math.abs(z - item.cz) < hz + item.hz + m;
  });
}
// True when a point is closer than dist (straight-line, to the rectangle's edge) to any claimed
// item of the given kinds.
function mapNear(x, z, kinds, dist) {
  return mapEachNear(x, z, 0, 0, dist, (item) => {
    if (!kinds.includes(item.kind)) return false;
    const dx = Math.max(Math.abs(x - item.cx) - item.hx, 0),
      dz = Math.max(Math.abs(z - item.cz) - item.hz, 0);
    return Math.hypot(dx, dz) < dist;
  });
}

// Streets and sidewalks: each street line is a full-length band SIDEWALK_OUTER either side.
for (const line of streetLines) {
  mapClaim("street", line, 0, SIDEWALK_OUTER, Infinity, { line, along: "z" });
  mapClaim("street", 0, line, Infinity, SIDEWALK_OUTER, { line, along: "x" });
}
// Ramps (their own exact rule is used for queries; the claim is for listing and future use).
for (const r of allRamps) mapClaim("ramp", r.x, (r.startZ + r.endZ) / 2, r.halfWidth, (r.endZ - r.startZ) / 2, r);
