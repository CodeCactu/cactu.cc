// The terrains a world's hills can have. A terrain is an object (`Terrain`, types.ts): its outline, and the details it
// paints over itself. A new one is a new file here, exported below; scenes pick one by calling it
export { createDunes } from "./dunes"
export { createMesa } from "./mesa"
export { createPeaks } from "./peaks"
export { createPuffs } from "./puffs"
