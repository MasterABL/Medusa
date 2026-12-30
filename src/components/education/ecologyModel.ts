export const FISH_COUNT = 12;
export type EcologyState = { step:number; oxygen:number; algae:number; exposure:number; alive:number };
export const initialEcology:EcologyState={step:0,oxygen:94,algae:12,exposure:0,alive:FISH_COUNT};
const clamp=(v:number,min=0,max=100)=>Math.max(min,Math.min(max,v));
// Illustrative indices and arbitrary time steps, not a calibrated ecotoxicological forecast.
export function advanceEcology(s:EcologyState,oil:number,nutrients:number):EcologyState{
  oil=clamp(oil); nutrients=clamp(nutrients);
  const algae=clamp(s.algae+(8+nutrients*.92-s.algae)*.14);
  const oxygen=clamp(s.oxygen+(96-oil*.25-Math.max(0,algae-20)*1.18-s.oxygen)*.15);
  const stress=oil*.078+Math.max(0,48-oxygen)*.22;
  const exposure=clamp(s.exposure+stress);
  const alive=Math.min(s.alive,Math.max(0,FISH_COUNT-Math.floor(exposure*FISH_COUNT/100)));
  return {step:s.step+1,oxygen,algae,exposure,alive};
}
export function energyLevels(base=10000,transfer=.1){return [0,1,2,3].map(i=>base*transfer**i)}
