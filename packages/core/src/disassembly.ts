import {SeededRng} from './rng.ts';
import type {Mutant} from './types.ts';
export interface DisassemblyResult {essence:number;geneFragments:number;}
export function disassemble(mutant:Mutant,confirmed=false,seed:number|string=1):DisassemblyResult {if(mutant.locked)throw new Error('Mutant is locked');if((mutant.rarity==='Legendary'||mutant.rarity==='Mythic')&&!confirmed)throw new Error('Confirmation required for high-rarity mutant');const base={Common:5,Uncommon:9,Rare:15,Epic:25,Legendary:45,Mythic:80}[mutant.rarity];const rng=new SeededRng(seed);return {essence:base+mutant.level*2,geneFragments:['Rare','Epic','Legendary','Mythic'].includes(mutant.rarity)&&rng.next()<0.45?1+rng.int(0,1):0};}
