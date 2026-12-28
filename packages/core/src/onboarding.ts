import type {GameState,Mutant} from './types.ts';
import {createMutant} from './mutants.ts';
import {createItem} from './chains.ts';
export function createInitialState(seed='mutants-start'):GameState {const a=createMutant(`${seed}-a`),b=createMutant(`${seed}-b`);return {field:[createItem('scrap',1,'start-scrap-1'),createItem('scrap',1,'start-scrap-2'),createItem('bio',1,'start-bio'),createItem('scrap',4,'tutorial-scrap-4'),null,null,null,null,null],buffer:[],mutants:[a,b],dnaJars:0,essence:20,geneFragments:0,boosters:0,squad:[a.id,b.id,null],positions:['front','back','middle'],questStep:0,language:'ru',battleWins:0,labAttempts:0,pity:0,selectedScreen:'battle'};}
export const ONBOARDING_STEPS=['battle','loot','merge','dna','lab','mutant','battle'] as const;
export function advanceQuest(state:GameState,step:string):GameState {const expected=ONBOARDING_STEPS[Math.min(state.questStep,ONBOARDING_STEPS.length-1)];return step===expected?{...state,questStep:Math.min(state.questStep+1,ONBOARDING_STEPS.length-1)}:state;}
