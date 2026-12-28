import {SeededRng} from './rng.ts';
import {createMutant} from './mutants.ts';
import type {LabResult} from './types.ts';
import configData from './data/lab.json' with { type: 'json' };
export interface LabConfig {mutantChance:number;pityLimit:number;}
export const DEFAULT_LAB_CONFIG:LabConfig={mutantChance:configData.mutantChance,pityLimit:configData.pityLimit};
export function runLab(seed:number|string,attempt:number,pity:number,config=DEFAULT_LAB_CONFIG):LabResult {const rng=new SeededRng(seed);const guaranteed=pity>=config.pityLimit-1;const mutant=guaranteed||rng.next()<config.mutantChance;const nextPity=mutant?0:pity+1;if(mutant)return {type:'mutant',mutant:createMutant(`${seed}-${attempt}`),pity:nextPity};const outcome=rng.weighted(configData.resourceOutcomes.map(x=>({value:x,weight:x.weight})));const resource=outcome.type==='essence'?{type:'essence' as const,amount:rng.int(outcome.min,outcome.max)}:{type:'geneFragment' as const,amount:rng.int(outcome.min,outcome.max)};return {type:'resource',resource,pity:nextPity};}
