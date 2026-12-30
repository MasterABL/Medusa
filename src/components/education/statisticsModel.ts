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

export function distributeEvenly(values:readonly number[]){
 const total=values.reduce((a,b)=>a+b,0);if(!values.length||values.some(v=>!Number.isInteger(v)||v<0))throw Error('Quantidades inválidas');
 const low=Math.floor(total/values.length),extra=total%values.length;
 return values.map((_,i)=>low+(i<extra?1:0));
}
export function amplitude(values:readonly number[]){if(!values.length)throw Error('Amostra vazia');return Math.max(...values)-Math.min(...values);}
export function drawStudent(day:number,night:number,dayOpt:number,nightOpt:number,conditional:boolean,random:number){
 classProbability(day,night,dayOpt,nightOpt,conditional);
 const den=conditional?night:day+night,idx=Math.min(den-1,Math.max(0,Math.floor(random*den)));
 const isNight=conditional||idx>=day;
 const seat=isNight?(conditional?idx:idx-day):idx;
 return {night:isNight,seat,participant:seat<(isNight?nightOpt:dayOpt)};
}
