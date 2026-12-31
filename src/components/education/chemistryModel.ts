export function reaction(h2:number,o2:number){
 const h=Math.max(0,Math.floor(h2)),o=Math.max(0,Math.floor(o2));
 const extent=Math.min(Math.floor(h/2),o);
 return {h2:h,o2:o,extent,product:2*extent,remainingH:h-2*extent,remainingO:o-extent,limiting: h===2*o?'proporção exata':h<2*o?'H₂':'O₂',hydrogenAtoms:2*h,oxygenAtoms:2*o};
}
export function dilution(moles:number,volumeMl:number){return {moles,volumeMl,concentration:moles/(volumeMl/1000)}}
export function acidPH(exponent:number){const c=Math.pow(10,-exponent);return {concentration:c,ph:exponent}}
export type Atom={id:string;element:'H'|'O';initial:[number,number,number];final:[number,number,number]};
export type Bond={a:string;b:string;order:1|2;when:'before'|'after'|'always'};
export function reactionLayout(h2:number,o2:number){
 const r=reaction(h2,o2);const atoms:Atom[]=[],bonds:Bond[]=[];
 const slot=(index:number,total:number,right=false):[number,number,number]=>{const cols=right?2:3;const rows=Math.ceil(total/cols);return [(right?2.5:-2.5)+(index%cols-(Math.min(cols,total)-1)/2)*1.10,(rows-1)*.55-Math.floor(index/cols)*1.10,0]};
 const add=(id:string,element:'H'|'O',initial:[number,number,number])=>{const a={id,element,initial,final:initial};atoms.push(a);return a};
 const h:Atom[]=[],o:Atom[]=[];
 for(let i=0;i<r.h2;i++){const p=slot(i,r.h2+r.o2);h.push(add('h'+(2*i),'H',[p[0]-.19,p[1],0]),add('h'+(2*i+1),'H',[p[0]+.19,p[1],0]));bonds.push({a:'h'+(2*i),b:'h'+(2*i+1),order:1,when:i<2*r.extent?'before':'always'})}
 for(let i=0;i<r.o2;i++){const p=slot(r.h2+i,r.h2+r.o2);o.push(add('o'+(2*i),'O',[p[0]-.23,p[1],0]),add('o'+(2*i+1),'O',[p[0]+.23,p[1],0]));bonds.push({a:'o'+(2*i),b:'o'+(2*i+1),order:2,when:i<r.extent?'before':'always'})}
 for(let i=0;i<r.product;i++){const p=slot(i,r.product,true);o[i].final=p;h[2*i].final=[p[0]-.32,p[1]-.25,0];h[2*i+1].final=[p[0]+.32,p[1]-.25,0];bonds.push({a:o[i].id,b:h[2*i].id,order:1,when:'after'},{a:o[i].id,b:h[2*i+1].id,order:1,when:'after'})}
 return {atoms,bonds,r};
}
