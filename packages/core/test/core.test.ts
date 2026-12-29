import {describe,it,expect} from 'vitest';
import {SeededRng,createItem,mergeItems,storeLoot,withdrawBufferItem,rollLoot,createMutant,mergeMutants,disassemble,runLab,simulateBattle,addBattleXp,createInitialState,MUTANT_ROSTER,TALENTS,buildBattlePlayback,arenaBattleReward} from '../src/index';

describe('deterministic RNG',()=>{it('repeats sequence for same seed',()=>{const a=new SeededRng('seed'),b=new SeededRng('seed');expect([a.next(),a.next(),a.next()]).toEqual([b.next(),b.next(),b.next()]);});});
describe('merge field',()=>{it('merges two matching items 2-to-1',()=>{const f=[createItem('scrap',1,'a'),createItem('scrap',1,'b'),null,null,null,null,null,null,null];const r=mergeItems(f,0,1);expect(r.created?.level).toBe(2);expect(r.field.filter(Boolean)).toHaveLength(1);});it('converts max chain item to DNA jar',()=>{const f=[createItem('bio',4,'a'),createItem('bio',4,'b'),null,null,null,null,null,null,null];const r=mergeItems(f,0,1);expect(r.dnaJars).toBe(1);expect(r.created).toBeNull();expect(()=>mergeItems([createItem('bio',5,'c'),createItem('bio',5,'d'),null,null,null,null,null,null,null],0,1)).toThrow();});});
describe('loot and unlimited buffer',()=>{it('rewards better enemy tiers with more valuable drops',()=>{const n=rollLoot('normal','same'),e=rollLoot('elite','same'),b=rollLoot('boss','same'),c=rollLoot('clanBoss','same');expect(e.items[0]!.level).toBeGreaterThan(n.items[0]!.level);expect(b.items[0]!.level).toBeGreaterThan(e.items[0]!.level);expect(c.items[0]!.level).toBeGreaterThan(b.items[0]!.level);});it('never loses loot when field is full',()=>{const f=Array.from({length:9},(_,i)=>createItem('scrap',1,`f${i}`));const r=storeLoot(f,[],[createItem('bio',1,'loot')]);expect(r.buffer).toHaveLength(1);});it('withdraws buffered items into empty cell',()=>{const r=withdrawBufferItem([null,...Array(8).fill(null)],[createItem('bio',1,'b')],0);expect(r.ok).toBe(true);expect(r.buffer).toHaveLength(0);});});
describe('mutants and rarity',()=>{it('contains 12-15 species and seven classes',()=>{expect(MUTANT_ROSTER.length).toBeGreaterThanOrEqual(12);expect(MUTANT_ROSTER.length).toBeLessThanOrEqual(15);expect(new Set(MUTANT_ROSTER.map(x=>x.class)).size).toBe(7);});it('merges exactly three same-rarity mutants',()=>{const xs=[createMutant('a'),createMutant('b'),createMutant('c')];expect(mergeMutants(xs,'out').rarity).toBe('Uncommon');expect(()=>mergeMutants(xs.slice(0,2),'x')).toThrow();});});
describe('lab pity',()=>{it('guarantees mutant after four failed attempts',()=>{let pity=0;let result;for(let i=0;i<4;i++){result=runLab(`seed-${i}`,i,pity,{mutantChance:0,pityLimit:4});pity=result.pity;}expect(result!.type).toBe('mutant');expect(pity).toBe(0);});});
describe('disassembly and progression',()=>{it('requires confirmation for Legendary and Mythic and refuses locked mutants',()=>{for(const rarity of ['Legendary','Mythic'] as const){const m=createMutant(`rare-${rarity}`,rarity);expect(()=>disassemble(m,false)).toThrow('Confirmation');expect(disassemble(m,true).essence).toBeGreaterThan(0);m.locked=true;expect(()=>disassemble(m,true)).toThrow('locked');}});it('grants battle experience',()=>{const m=createMutant('xp');expect(addBattleXp(m,100).level).toBe(2);});});
describe('battle and onboarding',()=>{it('is deterministic and uses three units',()=>{const squad=[0,1,2].map((_,i)=>({mutant:createMutant(`b${i}`),position:(['front','middle','back'] as const)[i]!}));expect(simulateBattle(squad,'normal','battle')).toEqual(simulateBattle(squad,'normal','battle'));expect(()=>simulateBattle(squad.slice(0,2),'normal','x')).toThrow();});it('starts with two mutants and a 3x3 field',()=>{const s=createInitialState();expect(s.mutants).toHaveLength(2);expect(s.field).toHaveLength(9);expect(s.field.filter(Boolean).length).toBe(4);});it('completes the tutorial battle → loot → merge → DNA → lab core loop',()=>{const s=createInitialState();const units=s.squad.slice(0,2).map((id,i)=>({mutant:s.mutants.find(m=>m.id===id)!,position:s.positions[i]!}));const helper={...s.mutants[0]!,id:'tutorial-drone',speciesId:'medic',name:'Training drone',class:'Support' as const};const battle=simulateBattle([...units,{mutant:helper,position:'back'}],'normal','battle-0-normal');expect(battle.won).toBe(true);const received=storeLoot(s.field,s.buffer,[...battle.loot.items,createItem('scrap',4,'tutorial-item')]);expect(received.buffer).toHaveLength(0);const maxItems=received.field.map((item,i)=>item?.level===4?i:-1).filter(i=>i>=0);expect(maxItems).toHaveLength(2);const merged=mergeItems(received.field,maxItems[0]!,maxItems[1]!);expect(merged.dnaJars).toBe(1);const lab=runLab('tutorial-lab',0,0,{mutantChance:1,pityLimit:4});expect(lab.type).toBe('mutant');});});
describe('data-driven talents',()=>{it('has 10-15 talents',()=>{expect(TALENTS.length).toBeGreaterThanOrEqual(10);expect(TALENTS.length).toBeLessThanOrEqual(15);});});

describe('arena combat and playback invariants',()=>{
 it('same seed and squad produce a measurable damage difference with an equipped talent',()=>{
  const base=[0,1,2].map((_,i)=>({mutant:{...createMutant(`arena-diff-${i}`),level:4},position:(['front','middle','back'] as const)[i]!}));
  const plain=structuredClone(base),talented=structuredClone(base);talented[0]!.mutant.talents=['focus'];
  const a=simulateBattle(plain,'normal','fixed-arena-seed'),b=simulateBattle(talented,'normal','fixed-arena-seed');
  const actor=plain[0]!.mutant.id;const firstA=a.log.find(x=>x.event==='attack'&&x.actorId===actor),firstB=b.log.find(x=>x.event==='attack'&&x.actorId===actor);
  expect(firstB?.damage).toBeGreaterThan(firstA?.damage??0);
 });
 it('1x, 2x and skip preserve the same server summary; skip emits no events',()=>{
  const squad=[0,1,2].map((_,i)=>({mutant:createMutant(`playback-${i}`),position:(['front','middle','back'] as const)[i]!}));
  const result=simulateBattle(squad,'normal','fixed-playback-seed');
  const one=buildBattlePlayback(result,1,false),two=buildBattlePlayback(result,2,false),skip=buildBattlePlayback(result,1,true);
  expect(one.summary).toEqual(two.summary);expect(two.summary).toEqual(skip.summary);
  expect(one.events).toHaveLength(result.log.length);expect(two.events).toHaveLength(result.log.length);
  expect(two.events[0]!.delayMs).toBe(one.events[0]!.delayMs/2);expect(skip.events).toHaveLength(0);
 });
 it('arena battle uses the supplied defender snapshot deterministically',()=>{
  const a=[0,1,2].map((_,i)=>({mutant:createMutant(`attacker-${i}`),position:(['front','middle','back'] as const)[i]!}));
  const d=[0,1,2].map((_,i)=>({mutant:createMutant(`defender-${i}`),position:(['front','middle','back'] as const)[i]!}));
  expect(simulateBattle(a,'boss','arena-fixed-seed',undefined,d)).toEqual(simulateBattle(a,'boss','arena-fixed-seed',undefined,d));
 });
});

describe('arena rewards',()=>{
 it('uses separate win and loss trophy/token rewards',()=>{
  expect(arenaBattleReward(true)).toEqual({trophiesDelta:20,tokensDelta:12,essence:3});
  expect(arenaBattleReward(false)).toEqual({trophiesDelta:-5,tokensDelta:3,essence:0});
 });
 it('deterministically supports both arena combat outcomes',()=>{
  const strong=[0,1,2].map((_,i)=>({mutant:{...createMutant('strong-'+i),speciesId:'golem',level:30},position:(['front','middle','back'] as const)[i]!}));
  const weak=[0,1,2].map((_,i)=>({mutant:{...createMutant('weak-'+i),speciesId:'rat',level:1},position:(['front','middle','back'] as const)[i]!}));
  expect(simulateBattle(strong,'boss','arena-win-seed',undefined,weak).won).toBe(true);
  expect(simulateBattle(weak,'boss','arena-loss-seed',undefined,strong).won).toBe(false);
 });
});
