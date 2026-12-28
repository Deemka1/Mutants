import type {Item} from './types.ts';
import {createItem,isDnaItem} from './chains.ts';
export interface MergeResult { field:(Item|null)[]; created:Item|null; dnaJars:number; }
export function mergeItems(field:(Item|null)[],from:number,to:number):MergeResult {
 if(field.length!==9) throw new Error('Merge field must be 3x3');
 if(from===to||from<0||to<0||from>8||to>8) throw new Error('Invalid cells');
 const a=field[from],b=field[to]; if(!a||!b||a.chainId!==b.chainId||a.level!==b.level) throw new Error('Items must match');
 if(a.level>=5) throw new Error('DNA containers cannot be merged');
 const next= a.level===5 ? 5 : a.level+1; const copy=[...field]; copy[from]=null; copy[to]=null;
 const created=next===5?null:createItem(a.chainId,next,`merge-${a.id}-${b.id}-${next}`);
 if(created) copy[to]=created;
 return {field:copy,created,dnaJars:isDnaItem({...a,level:next})?1:0};
}
export function placeItem(field:(Item|null)[],item:Item):{field:(Item|null)[];placed:boolean} { const i=field.findIndex(x=>x===null); if(i<0)return {field:[...field],placed:false}; const copy=[...field];copy[i]=item;return {field:copy,placed:true}; }
