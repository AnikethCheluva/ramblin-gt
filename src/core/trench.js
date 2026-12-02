// The Downtown Connector (I-75/85) trench: lowers the terrain grid under the motorway before the ground mesh is built.
// Called from data.js right after fixTerrain, before makeTerrain. Owned by the connector agent (see AGENTS.md).
// w: the raw world.json object (w.terrain {x0, z0, dx, nx, nz}, w.roads [{id, k, n, p (decimetres x,z), w (dm), br, tn,
// ly}], w.buildings [{id, r (decimetres x,z ring), ...}]). H: Float32Array of heights in metres, index j * nx + i.
export function carveTrench(w, H) {}
