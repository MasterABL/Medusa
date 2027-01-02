export const direct = (quantity:number,unitPrice=12) => quantity*unitPrice;
export const inverse = (workers:number,work=24) => work/workers;
export const scale = (k:number) => ({length:k,area:k*k,volume:k*k*k});
export const successive = (start:number,change1:number,change2:number) => {
 const middle=start*(1+change1/100), end=middle*(1+change2/100);
 return {start,middle,end,net:(end/start-1)*100};
};
