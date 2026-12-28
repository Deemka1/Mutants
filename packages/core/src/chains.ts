import chains from './data/chains.json' with { type: 'json' };
import type {Item} from './types.ts';
export const CHAINS=chains;
let itemSequence=0;
export function createItem(chainId:string,level:number,id?:string):Item { const chain=CHAINS.find(x=>x.id===chainId); if(!chain||level<1||level>5) throw new Error('Unknown chain or level'); return {id:id??`${chainId}-${level}-${++itemSequence}`,chainId,level,name:chain.levels[level-1]!}; }
export function isDnaItem(item:Item):boolean { return item.level===5; }
