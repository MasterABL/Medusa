export function describeSample(values:readonly number[]){
 const ordered=[...values].sort((a,b)=>a-b);const n=ordered.length;if(!n)throw Error('Amostra vazia');
 const mean=ordered.reduce((a,b)=>a+b,0)/n,mid=Math.floor(n/2),median=n%2?ordered[mid]:(ordered[mid-1]+ordered[mid])/2;
 const freq=new Map<number,number>();for(const v of ordered)freq.set(v,(freq.get(v)||0)+1);
 const max=Math.max(...Array.from(freq.values()));const modes=max>1?Array.from(freq.entries()).filter(([,f])=>f===max).map(([v])=>v):[];
 return {ordered,mean,median,modes};
}
export function weightedMean(scores:readonly number[],weights:readonly number[]){
 if(scores.length!==weights.length||weights.some(w=>w<0))throw Error('Pesos inválidos');
 const total=weights.reduce((a,b)=>a+b,0);if(!total)throw Error('Pesos nulos');
 return scores.reduce((a,v,i)=>a+v*weights[i],0)/total;
}
export function classProbability(day:number,night:number,dayOpt:number,nightOpt:number,conditional:boolean){
 const den=conditional?night:day+night,num=conditional?nightOpt:dayOpt+nightOpt;
 if(day<0||night<0||dayOpt<0||nightOpt<0||dayOpt>day||nightOpt>night||den<=0)throw Error('Amostra inválida');
 return {num,den,p:num/den,complement:(den-num)/den};
}
