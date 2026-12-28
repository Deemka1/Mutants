import data from './data/talents.json' with { type: 'json' };
import type {Mutant} from './types.ts';
export const TALENTS=data;
export type TalentEffect=typeof data[number]['effect'];
export function effectValue(mutant:Mutant,type:string,base:number):number {let v=base;for(const id of mutant.talents){const t=data.find(x=>x.id===id);if(t&&t.effect.type===type)v+=t.effect.value;}return v;}
