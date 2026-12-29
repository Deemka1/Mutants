import data from '../../../data/arena.json' with {type:'json'};
export function arenaBattleReward(won:boolean){
 const base=won?data.rewards.win:data.rewards.loss;
 return {trophiesDelta:won?data.trophies.win:-data.trophies.loss,tokensDelta:base.tokens,essence:base.essence};
}
