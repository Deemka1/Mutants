import {SeededRng} from './rng.ts';
import {createItem} from './chains.ts';
import type {LootResult} from './types.ts';
export type EnemyType='normal'|'elite'|'boss'|'clanBoss';
const TABLE:Record<EnemyType,{drops:number[];essence:[number,number];weights:{chain:string;level:number;weight:number}[]}>={
 normal:{drops:[1,2],essence:[2,5],weights:[{chain:'scrap',level:1,weight:6},{chain:'bio',level:1,weight:4},{chain:'toxic',level:1,weight:2},{chain:'tech',level:1,weight:1}]},
 elite:{drops:[2,3],essence:[6,11],weights:[{chain:'scrap',level:2,weight:4},{chain:'bio',level:2,weight:4},{chain:'toxic',level:2,weight:3},{chain:'tech',level:2,weight:2}]},
 boss:{drops:[3,5],essence:[15,25],weights:[{chain:'scrap',level:3,weight:3},{chain:'bio',level:3,weight:4},{chain:'toxic',level:3,weight:4},{chain:'tech',level:3,weight:3}]},
 clanBoss:{drops:[5,7],essence:[30,45],weights:[{chain:'scrap',level:4,weight:3},{chain:'bio',level:4,weight:4},{chain:'toxic',level:4,weight:4},{chain:'tech',level:4,weight:4}]}
};
export function rollLoot(enemy:EnemyType,seed:number|string):LootResult { const rng=new SeededRng(seed),t=TABLE[enemy],count=rng.int(t.drops[0],t.drops[1]);const items=[];for(let i=0;i<count;i++){const x=rng.weighted(t.weights.map(v=>({value:v,weight:v.weight})));items.push(createItem(x.chain,x.level,`loot-${String(seed)}-${i}`));}return {items,essence:rng.int(t.essence[0],t.essence[1])}; }
