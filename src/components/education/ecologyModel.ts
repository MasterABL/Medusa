export const FISH_COUNT = 12;
export type EcologyState = { step:number; oxygen:number; algae:number; vegetation:number; organicLoad:number; decomposerActivity:number; exposure:number; alive:number; fishStress:number[]; fishAlive:boolean[] };
export const initialEcology:EcologyState={step:0,oxygen:94,algae:12,vegetation:100,organicLoad:3,decomposerActivity:4,exposure:0,alive:FISH_COUNT,fishStress:Array(FISH_COUNT).fill(0),fishAlive:Array(FISH_COUNT).fill(true)};
const clamp=(v:number,min=0,max=100)=>Math.max(min,Math.min(max,v));
// Illustrative indices and arbitrary time steps, not a calibrated ecotoxicological forecast.
// Individuals differ in sensitivity. Dead fish stay dead even after water quality recovers.
const tolerance=[.92,1.16,.48,1.08,.64,1.23,.97,.55,1.12,.88,1.04,.74];
export function advanceEcology(s:EcologyState,oil:number,nutrients:number):EcologyState{
  oil=clamp(oil); nutrients=clamp(nutrients);
  const algae=clamp(s.algae+(Math.max(2,8+nutrients*.92-oil*.62)-s.algae)*.14);
  const vegetation=clamp(s.vegetation+(100-oil*.88-Math.max(0,algae-30)*.7-s.vegetation)*.10);
  const organicLoad=clamp(s.organicLoad+(Math.min(100,3+Math.max(0,algae-12)*1.08+(100-vegetation)*.32+(FISH_COUNT-s.alive)*2.8)-s.organicLoad)*.22);
  const decomposerActivity=clamp(s.decomposerActivity+(organicLoad-s.decomposerActivity)*.27);
  const oxygen=clamp(s.oxygen+(96-oil*.25-Math.max(0,decomposerActivity-8)*1.23-s.oxygen)*.19);
  const stress=oil*.078+Math.max(0,48-oxygen)*.22;
  const fishStress=s.fishStress.map((v,i)=>s.fishAlive[i]?clamp(v+stress/tolerance[i]-(stress<.3?1.4:0)):100);
  const fishAlive=s.fishAlive.map((v,i)=>v&&fishStress[i]<100);
  const alive=fishAlive.filter(Boolean).length;
  const exposure=clamp(s.exposure+stress);
  return {step:s.step+1,oxygen,algae,vegetation,organicLoad,decomposerActivity,exposure,alive,fishStress,fishAlive};
}
export function energyLevels(base=10000,transfer=.1){return [0,1,2,3].map(i=>base*transfer**i)}
