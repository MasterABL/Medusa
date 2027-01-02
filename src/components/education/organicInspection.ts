export type Side='left'|'right';
export type Element='C'|'O'|'H';
export type Part={kind:'atom';side:Side;index:number;element:Element;functional:boolean}|{kind:'bond';side:Side;a:number;b:number;order:1|2;elements:[Element,Element]};
export type Inspection={part:Part;neighbors?:{element:Element;order:number}[]};
export const elementName={C:'Carbono',O:'Oxigênio',H:'Hidrogênio'};
export function parsePart(name:string):Part|null{
 const a=name.match(/^CHEM_ATOM_([LR])_(\d+)_([COH])_([FN])/);
 if(a)return {kind:'atom',side:a[1]==='L'?'left':'right',index:Number(a[2]),element:a[3] as Element,functional:a[4]==='F'};
 const b=name.match(/^CHEM_BOND_([LR])_(\d+)_(\d+)_([12])_\d+_([COH])_([COH])/);
 if(b)return {kind:'bond',side:b[1]==='L'?'left':'right',a:Number(b[2]),b:Number(b[3]),order:Number(b[4]) as 1|2,elements:[b[5] as Element,b[6] as Element]};
 return null;
}
export function partStage(p:Part):number{
 const e=p.kind==='atom'?[p.element]:p.elements;
 return e.includes('H')?2:e.includes('O')?1:0;
}
export function inspectPart(p:Part,parts:Part[]):Inspection{
 if(p.kind==='bond')return {part:p};
 const unique=new Set<string>(),neighbors:{element:Element;order:number}[]=[];
 for(const b of parts){if(b.kind!=='bond'||b.side!==p.side||(b.a!==p.index&&b.b!==p.index))continue;
 const k=b.a+':'+b.b;if(unique.has(k))continue;unique.add(k);
 neighbors.push({element:b.a===p.index?b.elements[1]:b.elements[0],order:b.order});
 }
 return {part:p,neighbors};
}
