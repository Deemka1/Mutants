import Phaser from 'phaser';
export class BootScene extends Phaser.Scene {constructor(){super('BootScene');}preload(){this.load.atlas('mutants-atlas','/assets/mutants-atlas.svg','/assets/mutants-atlas.json');}create(){this.scene.start('GameScene');}}
