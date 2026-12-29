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

















 }
 create(){void this.preparePortraits().finally(()=>this.scene.start('GameScene'));}
 private async preparePortraits(){const assets=[['character-slime','/assets/characters/slime.png'],['character-gecko','/assets/characters/gecko.png'],['character-mantis','/assets/characters/mantis.png'],['character-beetle','/assets/characters/beetle.png'],['character-moth','/assets/characters/moth.png'],['character-rat','/assets/characters/rat.png'],['character-spore','/assets/characters/spore.png'],['character-hound','/assets/characters/hound.png'],['character-brute','/assets/characters/brute.png'],['character-medic','/assets/characters/medic.png'],['character-wisp','/assets/characters/wisp.png'],['character-crawler','/assets/characters/crawler.png'],['character-golem','/assets/characters/golem.png'],['character-leech','/assets/characters/leech.png'],['character-stalker','/assets/characters/stalker.png'],['boss-marsh_brute','/assets/characters/bosses/marsh_brute.png'],['boss-scrapyard_titan','/assets/characters/bosses/scrapyard_titan.png'],['boss-spore_queen','/assets/characters/bosses/spore_queen.png'] ] as const;await Promise.all(assets.map(async([key,url])=>{try{const response=await fetch(url,{method:'HEAD',cache:'no-cache'});if(!response.ok||!response.headers.get('content-type')?.toLowerCase().includes('image/png'))return;const image=new Image();image.src=url;await image.decode();this.textures.addImage(key,image);}catch{/* Missing art keeps the bright vector fallback. */}}));}
}
