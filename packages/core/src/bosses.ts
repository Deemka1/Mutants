import data from '../../../data/bosses.json' with { type: 'json' };
import {SeededRng} from './rng.ts';import {createItem} from './chains.ts';import type {LootResult} from './types.ts';
export const BOSSES=data;export type Boss=typeof data[number];
export function rollBossLoot(boss:Boss,stage:number,seed:string|number):LootResult{const cfg=boss.stages.find(x=>x.stage===stage);if(!cfg)throw new Error('invalid_boss_stage');const rng=new SeededRng(seed),count=rng.int(cfg.loot.drops[0],cfg.loot.drops[1]),items=[];for(let i=0;i<count;i++){const picked=rng.weighted(cfg.loot.weights.map(x=>({value:x,weight:x.weight})));items.push(createItem(picked.chain,picked.level,`boss-${boss.id}-${stage}-${String(seed)}-${i}`));}return {items,essence:rng.int(cfg.loot.essence[0],cfg.loot.essence[1])};}
