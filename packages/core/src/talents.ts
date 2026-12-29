import data from './data/talents.json' with { type: 'json' };
import type {Mutant} from './types.ts';
export const TALENTS=data;
export type Talent=typeof data[number];
export type TalentEffect=typeof data[number]['effect'];
export const MAX_SELECTED_TALENTS=3;
export function isTalentUnlocked(mutant:Mutant,talent:Talent):boolean {const rule=talent.unlock;return mutant.level>=rule.level&&rule.rarities.includes(mutant.rarity);}
export function availableTalents(mutant:Mutant):Talent[]{return data.filter(t=>isTalentUnlocked(mutant,t));}
export function validateTalentSelection(mutant:Mutant,ids:unknown):string[]{if(!Array.isArray(ids)||ids.length>MAX_SELECTED_TALENTS||ids.some(x=>typeof x!=='string'))throw new Error('invalid_talent_selection');const selected=ids as string[];if(new Set(selected).size!==selected.length)throw new Error('invalid_talent_selection');const allowed=new Set(availableTalents(mutant).map(t=>t.id));if(selected.some(id=>!allowed.has(id)))throw new Error('talent_locked_or_unknown');return selected;}
export function effectValue(mutant:Mutant,type:string,base:number):number{let v=base;for(const id of mutant.talents){const t=data.find(x=>x.id===id);if(t&&t.effect.type===type)v+=t.effect.value;}return v;}
