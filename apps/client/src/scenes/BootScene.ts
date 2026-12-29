import Phaser from 'phaser';
export class BootScene extends Phaser.Scene {
 constructor(){super('BootScene');}
 preload(){
  this.cameras.main.setBackgroundColor('#35a7ff');
  this.add.text(240,390,'MUTANTS',{fontFamily:'Trebuchet MS, system-ui, sans-serif',fontSize:'32px',fontStyle:'bold',color:'#FFC93C',letterSpacing:5}).setOrigin(.5);
  this.add.text(240,430,'CARTOON MUTANT ARENA',{fontFamily:'system-ui, sans-serif',fontSize:'12px',color:'#22223B',letterSpacing:2}).setOrigin(.5);
  this.add.rectangle(90,482,300,8,0x24352a,1).setOrigin(0,.5);
  const progress=this.add.rectangle(90,482,0,5,0x7cff4f,1).setOrigin(0,.5);
  this.load.on('progress',(value:number)=>{progress.width=300*value;});
  this.load.atlas('mutants-atlas','/assets/mutants-atlas.svg','/assets/mutants-atlas.json');
  for(const id of ['slime','gecko','mantis','beetle','moth','rat','spore','hound','brute','medic','wisp','crawler','golem','leech','stalker'])this.load.image(`character-${id}`,`/assets/characters/${id}.svg`,{width:256,height:284});
 }
 create(){this.scene.start('GameScene');}
}
