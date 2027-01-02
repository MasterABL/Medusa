export const genotypes=['AA','Aa','aa'] as const;
export type Genotype=typeof genotypes[number];
export function offspring(a:string,b:string):Genotype{return a===b?(a==='A'?'AA':'aa'):'Aa';}
export function cross(a:Genotype,b:Genotype){const cells=Array.from(a).map(x=>Array.from(b).map(y=>offspring(x,y)));const flat=cells.flat();const count=Object.fromEntries(genotypes.map(g=>[g,flat.filter(v=>v===g).length])) as Record<Genotype,number>;return {cells,count,yellow:25*(count.AA+count.Aa),green:25*count.aa};}
