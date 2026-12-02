// Local metres around the centre of Tech Green. +x east, +z south, y up. Same formulas as tools/bake.py.
export const LAT0 = 33.77466;
export const LON0 = -84.39733;
export const KX = 111320 * Math.cos((LAT0 * Math.PI) / 180);
export const KZ = 110574;

export const proj = (lat, lon) => [(lon - LON0) * KX, -(lat - LAT0) * KZ];
export const unproj = (x, z) => [LAT0 - z / KZ, LON0 + x / KX];
