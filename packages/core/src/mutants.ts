import roster from './data/mutants.json' with { type: 'json' };
import type {Mutant,MutantClass,Rarity} from './types.ts';
import {SeededRng} from './rng.ts';
export const MUTANT_ROSTER=roster as {id:string;name:string;class:MutantClass;baseHp:number;baseAttack:number}[];
export const RARITIES:Rarity[]=['Common','Uncommon','Rare','Epic','Legendary','Mythic'];
export function createMutant(seed:number|string,rarity:Rarity='Common'):Mutant { const r=new SeededRng(seed),s=r.pick(MUTANT_ROSTER);return {id:`mut-${String(seed)}-${s.id}`,speciesId:s.id,name:s.name,class:s.class,rarity,level:1,xp:0,genes:[null,null,null],talents:[]}; }
export function speciesData(id:string){return MUTANT_ROSTER.find(x=>x.id===id);}
