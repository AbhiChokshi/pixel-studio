// Unified loader for all 36 visually verified handcrafted pixel-art sprites!
const { BATCH1_SPRITES } = require('./sprites-batch1');
const { BATCH2_SPRITES } = require('./sprites-batch2');
const { BATCH3_SPRITES } = require('./sprites-batch3');

const ALL_SPRITES = {
  ...BATCH3_SPRITES,
  ...BATCH1_SPRITES,
  ...BATCH2_SPRITES,
};

// Stable display order placing fan favorites first.
const ORDERED_IDS = [
  'default',
  'cap', 'ironman', 'groot', 'hulk', 'thor', 'spiderman', 'superman', 'batman', 'deadpool', 'wolverine',
  'pikachu', 'doraemon', 'tanjiro', 'itachi', 'naruto', 'sasuke', 'kakashi', 'gojo', 'luffy', 'zoro', 'goku', 'goku-ssj', 'saitama',
  'modi', 'motabhai', 'baburao',
  'vader', 'yoda', 'mario', 'sonic', 'shrek', 'potter',
  'tux', 'duck', 'neko',
];

const SPRITE_LIST = ORDERED_IDS.filter((id) => ALL_SPRITES[id]).map((id) => ALL_SPRITES[id]);
const SPRITE_CATEGORIES = ['all', 'heroes', 'anime', 'desi', 'movies', 'memes', 'custom'];

function getSprite(id) {
  return ALL_SPRITES[id] || ALL_SPRITES.default;
}

module.exports = { ALL_SPRITES, SPRITE_LIST, SPRITE_CATEGORIES, getSprite };
