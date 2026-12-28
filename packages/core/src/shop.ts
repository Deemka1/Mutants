import {createItem} from './chains.ts';
import type {Item} from './types.ts';
let shopItemSequence=0;
export const SHOP_CATALOG=[{id:'scrap2',chain:'scrap',level:2,cost:12},{id:'bio2',chain:'bio',level:2,cost:14},{id:'toxic2',chain:'toxic',level:2,cost:18},{id:'booster',cost:20} ] as const;
export function buyShopItem(id:string,essence:number):{item?:Item;booster?:number;essence:number}{const p=SHOP_CATALOG.find(x=>x.id===id);if(!p)throw new Error('Unknown product');if(essence<p.cost)throw new Error('Not enough essence');if(p.id==='booster')return {booster:1,essence:essence-p.cost};return {item:createItem(p.chain,p.level,`shop-${id}-${++shopItemSequence}`),essence:essence-p.cost};}
