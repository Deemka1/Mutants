/** Small deterministic xorshift32 RNG. Same seed and call sequence => same results. */
export class SeededRng {
  private state:number;
  constructor(seed:number|string) { const n=typeof seed==='string'?hash(seed):seed>>>0; this.state=n||0x6d2b79f5; }
  nextUint():number { let x=this.state; x^=x<<13; x^=x>>>17; x^=x<<5; this.state=x>>>0; return this.state; }
  next():number { return this.nextUint()/0x100000000; }
  int(min:number,max:number):number { return Math.floor(this.next()*(max-min+1))+min; }
  pick<T>(items:readonly T[]):T { if(!items.length) throw new Error('Cannot pick from empty array'); return items[this.int(0,items.length-1)]!; }
  weighted<T>(items:readonly {value:T;weight:number}[]):T { const total=items.reduce((s,x)=>s+Math.max(0,x.weight),0); if(total<=0) throw new Error('Weights must sum above zero'); let n=this.next()*total; for(const x of items){n-=Math.max(0,x.weight);if(n<0)return x.value;} return items[items.length-1]!.value; }
}
function hash(s:string):number { let h=2166136261; for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);} return h>>>0; }
