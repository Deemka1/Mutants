export type Rarity = 'Common'|'Uncommon'|'Rare'|'Epic'|'Legendary'|'Mythic';
export type MutantClass = 'Warrior'|'Mage'|'Shooter'|'Assassin'|'Support'|'Berserk'|'Warlock';
export type Position = 'front'|'middle'|'back';
export interface Item { id:string; chainId:string; level:number; name:string; }
export interface GeneSlot { geneId:string; tier:number; }
export interface Mutant { id:string; speciesId:string; name:string; class:MutantClass; rarity:Rarity; level:number; xp:number; genes:[GeneSlot|null,GeneSlot|null,GeneSlot|null]; talents:string[]; locked?:boolean; }
export interface LootDrop { item:Item; }
export interface LootResult { items:Item[]; essence:number; }
export interface BattleUnit { mutant:Mutant; position:Position; }
export interface BattleLogEntry { turn:number; message:string; event?:string; actorId?:string; targetId?:string; damage?:number; timingMs?:number; }
export interface BattleResult { won:boolean; turns:number; log:BattleLogEntry[]; loot:LootResult; }
export interface LabResult { type:'mutant'|'resource'; mutant?:Mutant; resource?:{type:'essence'|'geneFragment';amount:number}; pity:number; }
export interface GameState { field:(Item|null)[]; buffer:Item[]; mutants:Mutant[]; dnaJars:number; essence:number; geneFragments:number; boosters:number; squad:(string|null)[]; positions:Position[]; questStep:number; language:'ru'|'en'; battleWins:number; labAttempts:number; pity:number; selectedScreen:string; bossProgress?:Record<string,number>; }
