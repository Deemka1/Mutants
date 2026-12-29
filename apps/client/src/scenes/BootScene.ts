import Phaser from 'phaser';
export class BootScene extends Phaser.Scene {
 constructor(){super('BootScene');}
 preload(){
  this.cameras.main.setBackgroundColor('#0b0f0c');
  this.add.text(240,390,'MUTANTS',{fontFamily:'Trebuchet MS, system-ui, sans-serif',fontSize:'32px',fontStyle:'bold',color:'#7CFF4F',letterSpacing:5}).setOrigin(.5);
  this.add.text(240,430,'LABWASTE // BIO-PUNK',{fontFamily:'system-ui, sans-serif',fontSize:'12px',color:'#FF8A3D',letterSpacing:2}).setOrigin(.5);
  this.add.rectangle(90,482,300,8,0x24352a,1).setOrigin(0,.5);
  const progress=this.add.rectangle(90,482,0,5,0x7cff4f,1).setOrigin(0,.5);
  this.load.on('progress',(value:number)=>{progress.width=300*value;});
  this.load.atlas('mutants-atlas','/assets/mutants-atlas.svg','/assets/mutants-atlas.json');
 }
 create(){this.scene.start('GameScene');}
}
