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
  this.load.image('character-slime','/assets/characters/slime.png');
  this.load.image('character-gecko','/assets/characters/gecko.png');
  this.load.image('character-mantis','/assets/characters/mantis.png');
  this.load.image('character-beetle','/assets/characters/beetle.png');
  this.load.image('character-moth','/assets/characters/moth.png');
  this.load.image('character-rat','/assets/characters/rat.png');
  this.load.image('character-spore','/assets/characters/spore.png');
  this.load.image('character-hound','/assets/characters/hound.png');
  this.load.image('character-brute','/assets/characters/brute.png');
  this.load.image('character-medic','/assets/characters/medic.png');
  this.load.image('character-wisp','/assets/characters/wisp.png');
  this.load.image('character-crawler','/assets/characters/crawler.png');
  this.load.image('character-golem','/assets/characters/golem.png');
  this.load.image('character-leech','/assets/characters/leech.png');
  this.load.image('character-stalker','/assets/characters/stalker.png');
  this.load.image('boss-marsh_brute','/assets/characters/bosses/marsh_brute.png');
  this.load.image('boss-scrapyard_titan','/assets/characters/bosses/scrapyard_titan.png');
  this.load.image('boss-spore_queen','/assets/characters/bosses/spore_queen.png'); }
 create(){this.scene.start('GameScene');}
}
