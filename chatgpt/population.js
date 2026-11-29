export const FLORA_MAX = 56;
export const FAUNA_MAX = 68;

// The controls select stable prefixes of these populations: adjusting one
// population never reshuffles or changes the other. A colony is one flora unit.
export function getPopulation(points, balance) {
  const p = Math.max(0, Math.min(400, Number(points) || 0));
  const b = Math.max(-20, Math.min(20, Number(balance) || 0));
  return {
    flora: Math.round(p / 400 * FLORA_MAX * (1 - Math.max(0, -b) / 20)),
    fauna: Math.round(p / 400 * FAUNA_MAX * (1 - Math.max(0, b) / 20)),
  };
}

