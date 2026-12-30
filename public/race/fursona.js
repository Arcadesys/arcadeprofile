// The fursona model: a plain description of a character, and the shapes built from it.
// A description holds one id per option and one '#rrggbb' per colour, so it can be saved, shared as a code, and checked.
// makeFursona only needs THREE. The screen for editing a character is in creator.js.
window.makeFursona = () => {
  const T = THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), PI = Math.PI;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- Options. Share codes store positions in these lists, so only ever add to the END of a list ---------- */
  const O = {
    ears: 'point:Pointed,tall:Tall and pointed,tuft:Pointed with tufts,round:Round,big:Big and round,long:Long and upright,lop:Long and droopy,fold:Folded over,hang:Wide and hanging,side:Sideways,bat:Bat,fin:Fins,feather:Feathers,antenna:Antennae,none:None',
    earSize: 'm:Medium,s:Small,l:Large,xl:Extra large',
    earTip: 'none:No tips,tip:Marking color tips,all:Marking color all over',
    headSize: 'm:Medium,s:Small,l:Large',
    cheeks: 'none:Smooth,some:Fluffy,lots:Extra fluffy',
    horns: 'none:None,nub:Little nubs,back:Swept back,ram:Ram curls,antler:Antlers,tall:Tall and ringed,bull:Bull,demon:Curved up,uni:Unicorn,crest:Row of spikes',
    hairStyle: 'none:None,tuft:Small tuft,bangs:Swept bangs,spiky:Spiky,mohawk:Mohawk,curly:Curly,long:Long,pony:Ponytail,braids:Two braids,mane:Lion mane,horse:Horse mane,bob:Short bob',
    muzzle: 'medium:Medium,short:Short,long:Long,blunt:Wide and blunt,broad:Horse or cow,dragon:Dragon,beak:Pointed beak,bill:Duck bill,shark:Shark,flat:Very flat,visor:Visor screen,rodent:Small and pointy',
    eyes: 'round:Round,big:Big and sparkly,sleepy:Sleepy,fierce:Fierce,happy:Happy and closed,wide:Wide and startled,wink:Winking',
    pupil: 'round:Round,slit:Cat slit,bar:Goat bar,none:No pupil,star:Star shine',
    brows: 'none:None,thick:Thick brows,dots:Brow dots,angry:Angry brows',
    lashes: 'no:No,yes:Yes',
    mouth: 'smile:Smile,grin:Open grin,blep:Tongue out,fangs:Fangs,frown:Grumpy,buck:Buck teeth,none:None',
    extra: 'none:None,whisk:Whiskers,goatee:Goatee,beard:Full beard,freck:Freckles,scar:Scar,noser:Nose ring',
    face: 'cheeks:Light muzzle and cheeks,none:One color,muzzle:Light muzzle,mask:Husky mask,blaze:Blaze stripe,bandit:Bandit mask,rings:Dark eye rings,patch:One eye patch,split:Half and half,tears:Tear lines,badger:Badger stripes,dark:Dark muzzle',
    coat: 'none:Plain,tiger:Tiger stripes,spots:Spots,rosette:Leopard rosettes,patches:Big patches,speck:Speckles,back:Stripe down the back,fade:Fade to marking color,scales:Scales,stars:Stars',
    belly: 'light:Light belly,none:Same as main color,ridge:Ridged belly',
    paws: 'socks:Short socks,none:Same as main color,long:Long socks,light:Light socks',
    tailPat: 'tip:Colored tip,none:Same as main color,rings:Rings,stripe:Stripe along the top,fade:Fade,all:Tail color all over',
    build: 'avg:Average,small:Small,slim:Slim,curvy:Curvy,chunky:Chunky,buff:Muscular',
    fluff: 'none:None,some:Chest fluff,lots:Big chest ruff',
    tail: 'bushy:Big and bushy,wolf:Wolf,thin:Long and thin,tuft:Thin with a tuft,puff:Puffball,stub:Short,curl:Curled over,plume:Giant plume,lizard:Dragon or lizard,spiked:Dragon with spikes,shark:Shark fin,otter:Thick and smooth,horse:Horse,fan:Feather fan,paddle:Flat paddle,two:Two bushy tails,nine:Nine tails,none:None',
    tailSize: 'm:Medium,s:Small,l:Large,xl:Extra large',
    wings: 'none:None,feather:Feathered,bat:Bat or dragon,moth:Butterfly or moth,tiny:Tiny feathered',
    top: 'tee:T-shirt,none:None,tank:Tank top,hoodie:Hoodie,race:Racing suit,jacket:Open jacket,over:Overalls,harness:Harness,stripe:Striped shirt',
    pants: 'none:None,shorts:Shorts,long:Long pants,leggings:Striped leggings',
    hat: 'none:None,cap:Cap,beanie:Beanie,helmet:Racing helmet,crown:Crown,party:Party hat,witch:Witch hat,tophat:Top hat,cowboy:Cowboy hat,phones:Headphones,flowers:Flower crown,halo:Halo,bow:Big bow',
    glasses: 'none:None,round:Round glasses,shades:Sunglasses,goggles:Goggles on forehead,visor:Wraparound visor,patch:Eye patch,mono:Monocle,heart:Heart glasses',
    neck: 'none:None,collar:Collar with tag,bandana:Bandana,scarf:Scarf,bowtie:Bow tie,tie:Necktie,spike:Spiked collar,lei:Flower garland',
    rings: 'none:None,one:One hoop,two:Two hoops,studs:Studs'
  };
  for (const k in O) O[k] = O[k].split(',').map(s => { const i = s.indexOf(':'); return [s.slice(0, i), s.slice(i + 1)]; });
  const COLORS = ['main', 'second', 'mark', 'inner', 'nose', 'eyeL', 'eyeR', 'white', 'hair', 'hair2', 'horn', 'tailC', 'wing', 'topC', 'topC2', 'pantsC', 'hatC', 'glassC', 'neckC', 'kart', 'trim'];
  const NAMED = [['White', '#ffffff'], ['Cream', '#fff1dc'], ['Light gray', '#c8ccd6'], ['Gray', '#8a8f9c'], ['Dark gray', '#4a4e5a'], ['Black', '#1c1a22'],
    ['Tan', '#d9b184'], ['Sand', '#e8c092'], ['Golden brown', '#b8792c'], ['Brown', '#8a5634'], ['Chocolate', '#5a3420'], ['Dark brown', '#33201a'],
    ['Peach', '#ffc09a'], ['Fox orange', '#ff7a1c'], ['Rust', '#c8442a'], ['Red', '#e8202c'], ['Dark red', '#8a1424'], ['Coral', '#ff6a5a'],
    ['Yellow', '#ffe14a'], ['Gold', '#ffb800'], ['Lime', '#a8f03a'], ['Green', '#2fb84a'], ['Forest green', '#1f6a3a'], ['Mint', '#9af0c8'],
    ['Teal', '#18b8a0'], ['Cyan', '#30e0f0'], ['Sky blue', '#6ac4ff'], ['Blue', '#2f6fe0'], ['Navy', '#1c2a6a'], ['Slate blue', '#6f86b8'],
    ['Lavender', '#c8a8ff'], ['Purple', '#8a3ae0'], ['Dark purple', '#3a2060'], ['Magenta', '#e02fc0'], ['Hot pink', '#ff4fae'], ['Pink', '#ff9ac0'], ['Pale pink', '#ffd0e0']];
  const NC = Object.fromEntries(NAMED);

  /* ---------- Species: a starting point that fills in shapes and natural colours; everything can be changed after ---------- */
  const BASE = { name: '', species: 'fox', main: '#ff7a1c', second: '#fff1dc', mark: '#33201a', inner: '#33201a', nose: '#1c1a22', eyeL: '#2fb84a', eyeR: '#2fb84a', white: '#ffffff', hair: '#fff1dc', hair2: '#fff1dc', horn: '#e8c092', tailC: '#fff1dc', wing: '#8a3ae0', topC: '#2f6fe0', topC2: '#ffffff', pantsC: '#1c2a6a', hatC: '#e8202c', glassC: '#1c1a22', neckC: '#e8202c', kart: '#e8202c', trim: '#e8ecf4' };
  for (const k in O) BASE[k] = O[k][0][0];
  const gray = '#8a8f9c', cream = '#fff1dc', black = '#1c1a22', pink = '#ff9ac0', brown = '#8a5634';
  // The look of the animal itself. Clothes, kart and name stay as they are when the species changes
  const S = {
    fox: ['Fox', {}],
    arctic: ['Arctic fox', { main: '#ffffff', second: '#eaf2ff', mark: '#c8ccd6', inner: '#ffd0e0', tailC: '#ffffff', hair: '#ffffff', eyeC: '#6ac4ff', cheeks: 'some' }],
    fennec: ['Fennec fox', { main: '#f0cf9a', inner: '#ffd0c0', mark: '#5a3420', ears: 'tall', earSize: 'xl', muzzle: 'rodent', tailC: '#33201a', paws: 'none', eyeC: '#8a5634', eyes: 'big' }],
    wolf: ['Wolf', { main: '#6f7686', second: '#e6e8ee', mark: '#3a3e4a', inner: '#e0b0b0', muzzle: 'long', cheeks: 'lots', tail: 'wolf', tailC: '#2a2c34', hair: '#6f7686', eyeC: '#ffb800', paws: 'light', fluff: 'some' }],
    husky: ['Husky', { main: '#39465e', second: '#ffffff', mark: '#ffffff', inner: '#ffc0c0', face: 'mask', brows: 'dots', tail: 'curl', tailC: '#ffffff', eyeC: '#6ac4ff', paws: 'long', hair: '#39465e', fluff: 'some' }],
    shepherd: ['German shepherd', { main: '#b8792c', second: '#e8c092', mark: black, inner: '#5a3420', ears: 'tall', face: 'dark', coat: 'back', muzzle: 'long', tail: 'wolf', tailC: black, paws: 'none', eyeC: brown }],
    lab: ['Labrador', { main: '#e8c078', second: cream, mark: '#b8792c', inner: '#d9a86a', ears: 'hang', earSize: 's', face: 'muzzle', muzzle: 'blunt', tail: 'otter', tailPat: 'none', tailSize: 's', paws: 'none', mouth: 'blep', eyeC: brown }],
    dalmatian: ['Dalmatian', { main: '#ffffff', second: '#ffffff', mark: black, inner: pink, ears: 'hang', earSize: 's', earTip: 'all', face: 'none', coat: 'spots', muzzle: 'blunt', tail: 'thin', tailPat: 'none', paws: 'none', eyeC: brown }],
    corgi: ['Corgi', { main: '#e0913c', inner: '#ffc8b0', ears: 'point', earSize: 'l', face: 'blaze', tail: 'stub', tailC: '#fff1dc', paws: 'light', build: 'small', mouth: 'blep', eyeC: brown, fluff: 'some' }],
    shiba: ['Shiba', { main: '#e8903c', inner: '#ffd8c0', brows: 'dots', tail: 'curl', tailC: '#fff1dc', paws: 'light', cheeks: 'some', earSize: 's', eyeC: '#5a3420' }],
    collie: ['Border collie', { main: '#26242c', second: '#ffffff', inner: '#8a6a6a', ears: 'fold', face: 'blaze', tailC: '#ffffff', paws: 'light', fluff: 'lots', cheeks: 'some', eyeC: brown }],
    jackal: ['Jackal', { main: '#2a2834', second: '#ffb800', mark: '#ffb800', inner: '#ffb800', ears: 'tall', earSize: 'l', muzzle: 'long', face: 'none', tail: 'wolf', tailC: '#ffb800', belly: 'none', eyeC: '#ffe14a' }],
    hyena: ['Hyena', { main: '#c8a070', second: '#e8d0a8', mark: '#4a3426', inner: '#5a4438', ears: 'round', earSize: 'l', face: 'dark', coat: 'spots', muzzle: 'blunt', hair: '#4a3426', hairStyle: 'mohawk', tail: 'wolf', tailSize: 's', tailC: '#33201a', mouth: 'grin', eyeC: '#ffb800' }],
    cat: ['Cat', { main: '#f0a050', second: '#fff1dc', mark: '#c05a1c', inner: pink, nose: '#ff8aa0', muzzle: 'short', coat: 'tiger', tail: 'thin', tailPat: 'rings', tailC: '#c05a1c', pupil: 'slit', extra: 'whisk', paws: 'light' }],
    siamese: ['Siamese cat', { main: '#f4e6d4', second: '#f4e6d4', mark: '#4a3028', inner: '#8a6a60', earTip: 'all', muzzle: 'short', face: 'dark', tail: 'thin', tailPat: 'all', tailC: '#4a3028', pupil: 'slit', extra: 'whisk', paws: 'long', eyeC: '#6ac4ff', belly: 'none' }],
    lynx: ['Lynx', { main: '#c8a884', mark: '#4a3426', inner: '#fff1dc', nose: '#d0808a', ears: 'tuft', cheeks: 'lots', muzzle: 'short', coat: 'speck', tail: 'stub', tailC: black, extra: 'whisk', paws: 'none', eyeC: '#ffb800', pupil: 'slit' }],
    lion: ['Lion', { main: '#e0a850', mark: '#8a4a1c', inner: cream, nose: '#8a4a40', ears: 'round', muzzle: 'blunt', face: 'muzzle', hairStyle: 'mane', hair: '#a8521c', tail: 'tuft', tailC: '#8a4a1c', paws: 'none', eyeC: '#ffb800' }],
    tiger: ['Tiger', { main: '#ff8a1c', second: '#ffffff', mark: black, inner: '#ffffff', nose: '#ff8aa0', ears: 'round', muzzle: 'blunt', coat: 'tiger', tail: 'thin', tailPat: 'rings', tailC: black, extra: 'whisk', paws: 'none', cheeks: 'some', eyeC: '#ffb800' }],
    leopard: ['Leopard', { main: '#f0b850', mark: '#33201a', inner: cream, nose: '#d07a80', ears: 'round', muzzle: 'blunt', face: 'muzzle', coat: 'rosette', tail: 'thin', tailPat: 'rings', tailC: '#33201a', paws: 'none', eyeC: '#a8f03a' }],
    snow: ['Snow leopard', { main: '#d8dce6', second: '#ffffff', mark: '#5a5e6c', inner: '#ffffff', nose: '#e09aa8', ears: 'round', earSize: 's', muzzle: 'blunt', face: 'muzzle', coat: 'rosette', tail: 'plume', tailSize: 's', tailPat: 'rings', tailC: '#5a5e6c', paws: 'none', eyeC: '#6ac4ff' }],
    cheetah: ['Cheetah', { main: '#f0c060', mark: black, inner: cream, ears: 'round', earSize: 's', muzzle: 'short', face: 'tears', coat: 'spots', tail: 'thin', tailPat: 'rings', tailC: black, build: 'slim', paws: 'none', eyeC: '#ffb800' }],
    panther: ['Panther', { main: '#2a2438', second: '#4a4060', mark: '#14101c', inner: '#c8a8ff', ears: 'round', muzzle: 'blunt', face: 'none', tail: 'thin', tailPat: 'none', paws: 'none', belly: 'none', eyeC: '#ffe14a', pupil: 'slit' }],
    redpanda: ['Red panda', { main: '#c8442a', second: '#ffffff', mark: '#33201a', inner: '#ffffff', ears: 'round', earSize: 'l', cheeks: 'some', muzzle: 'short', tailPat: 'rings', tailC: '#ffb070', paws: 'long', belly: 'none', eyeC: '#5a3420' }],
    panda: ['Panda', { main: '#ffffff', second: '#ffffff', mark: black, inner: black, ears: 'round', earTip: 'all', face: 'rings', muzzle: 'blunt', tail: 'puff', tailPat: 'none', tailSize: 's', paws: 'long', build: 'chunky', eyeC: '#5a3420' }],
    bear: ['Bear', { main: brown, second: '#e8c092', mark: '#5a3420', inner: '#e8c092', ears: 'round', muzzle: 'blunt', face: 'muzzle', tail: 'puff', tailPat: 'none', tailSize: 's', paws: 'none', build: 'chunky', eyeC: '#33201a' }],
    polar: ['Polar bear', { main: '#ffffff', second: '#f0f4fa', mark: '#c8d4e4', inner: '#c8ccd6', ears: 'round', earSize: 's', muzzle: 'blunt', face: 'none', tail: 'puff', tailPat: 'none', tailSize: 's', paws: 'none', build: 'chunky', eyeC: '#33201a' }],
    raccoon: ['Raccoon', { main: gray, second: '#eef0f4', mark: '#2a2c34', inner: '#eef0f4', ears: 'round', face: 'bandit', cheeks: 'some', tailPat: 'rings', tailC: '#2a2c34', eyeC: brown }],
    skunk: ['Skunk', { main: '#26242c', second: '#ffffff', mark: '#ffffff', inner: pink, nose: '#ff8aa0', ears: 'round', earSize: 's', face: 'blaze', coat: 'back', tail: 'plume', tailPat: 'stripe', tailC: '#ffffff', paws: 'none', belly: 'none', hairStyle: 'tuft', hair: '#ffffff', eyeC: '#8a3ae0' }],
    badger: ['Badger', { main: '#7a7e8a', second: '#ffffff', mark: black, inner: '#ffffff', ears: 'round', earSize: 's', face: 'badger', muzzle: 'long', tail: 'stub', tailC: '#ffffff', belly: 'none', build: 'chunky', eyeC: brown }],
    otter: ['Otter', { main: '#7a4e34', second: '#e0c0a0', mark: '#5a3420', inner: '#c89a80', ears: 'round', earSize: 's', muzzle: 'short', tail: 'otter', tailPat: 'none', extra: 'whisk', paws: 'none', build: 'slim', eyeC: '#33201a' }],
    bunny: ['Bunny', { main: '#e8dcd0', second: '#ffffff', mark: '#b89a84', inner: pink, nose: '#ff8aa0', ears: 'long', muzzle: 'flat', tail: 'puff', tailC: '#ffffff', tailPat: 'all', mouth: 'buck', paws: 'light', eyeC: '#e02f60', eyes: 'big' }],
    lop: ['Lop bunny', { main: '#b8896a', mark: '#7a5238', inner: pink, nose: '#ff8aa0', ears: 'lop', muzzle: 'flat', tail: 'puff', tailPat: 'all', mouth: 'buck', paws: 'light', eyeC: '#5a3420', eyes: 'big' }],
    mouse: ['Mouse', { main: '#a8acb8', second: '#eef0f4', mark: '#6a6e7a', inner: pink, nose: '#ff8aa0', ears: 'big', muzzle: 'rodent', tail: 'thin', tailPat: 'all', tailC: pink, extra: 'whisk', paws: 'none', build: 'small', mouth: 'buck', eyeC: '#33201a' }],
    rat: ['Rat', { main: '#5a5460', second: '#c8bcc0', mark: '#3a3440', inner: '#e0a0a8', nose: '#e08a98', ears: 'big', earSize: 's', muzzle: 'long', tail: 'thin', tailSize: 'l', tailPat: 'all', tailC: '#e0a0a8', extra: 'whisk', paws: 'none', mouth: 'buck', eyeC: '#e8202c' }],
    squirrel: ['Squirrel', { main: '#b8602c', inner: '#e8c092', ears: 'tuft', earSize: 's', muzzle: 'rodent', cheeks: 'some', tail: 'plume', tailPat: 'fade', tailC: '#e8a060', paws: 'none', mouth: 'buck', build: 'small', eyeC: '#33201a' }],
    possum: ['Opossum', { main: '#c8ccd2', second: '#ffffff', mark: '#3a3a44', inner: '#ffb0c0', nose: '#ff9ab0', ears: 'big', earSize: 's', earTip: 'all', face: 'mask', muzzle: 'long', tail: 'thin', tailPat: 'all', tailC: '#f0a8b0', mouth: 'fangs', eyeC: '#1c1a22' }],
    deer: ['Deer', { main: '#b87a48', mark: '#fff1dc', inner: '#ffd0c0', ears: 'side', horns: 'antler', muzzle: 'long', coat: 'speck', tail: 'stub', tailC: '#ffffff', paws: 'none', build: 'slim', lashes: 'yes', eyeC: '#33201a' }],
    goat: ['Goat', { main: '#f4f0ea', second: '#ffffff', mark: '#8a7a6a', inner: pink, nose: '#e0a0a0', ears: 'side', horns: 'back', muzzle: 'long', face: 'none', extra: 'goatee', tail: 'stub', tailPat: 'none', pupil: 'bar', eyeC: '#ffb800', paws: 'none' }],
    ram: ['Sheep', { main: '#3a3438', second: '#f4eee4', mark: '#f4eee4', inner: '#d09a9a', ears: 'side', horns: 'ram', hairStyle: 'curly', hair: '#f4eee4', muzzle: 'long', face: 'none', tail: 'puff', tailPat: 'all', tailC: '#f4eee4', pupil: 'bar', fluff: 'lots', eyeC: '#ffb800', paws: 'none' }],
    cow: ['Cow', { main: '#ffffff', second: '#ffc8c8', mark: black, inner: '#ffc8c8', nose: '#d07a80', ears: 'side', horns: 'nub', muzzle: 'broad', face: 'muzzle', coat: 'patches', tail: 'tuft', tailC: black, belly: 'none', build: 'chunky', eyeC: '#33201a', extra: 'noser' }],
    horse: ['Horse', { main: '#8a4e2c', second: '#ffffff', mark: '#33201a', inner: '#c89a80', hairStyle: 'horse', hair: '#33201a', muzzle: 'broad', face: 'blaze', tail: 'horse', tailPat: 'all', tailC: '#33201a', belly: 'none', eyeC: '#33201a' }],
    unicorn: ['Unicorn', { main: '#ffffff', second: '#ffd0e0', mark: '#c8a8ff', inner: pink, nose: '#ff9ac0', horns: 'uni', horn: '#ffb800', hairStyle: 'long', hair: '#ff9ac0', hair2: '#8ad0ff', muzzle: 'broad', face: 'none', tail: 'horse', tailPat: 'fade', tailC: '#8ad0ff', lashes: 'yes', eyeC: '#8a3ae0', eyes: 'big' }],
    zebra: ['Zebra', { main: '#ffffff', second: '#ffffff', mark: black, inner: gray, hairStyle: 'mohawk', hair: black, muzzle: 'broad', face: 'dark', coat: 'tiger', tail: 'tuft', tailC: black, eyeC: '#33201a', belly: 'none', paws: 'none' }],
    dragon: ['Dragon', { main: '#2f9a5a', second: '#ffe9a0', mark: '#1f5a3a', inner: '#ffb070', nose: '#1f5a3a', horn: '#f4e0b0', wing: '#ffb060', ears: 'fin', horns: 'demon', muzzle: 'dragon', face: 'muzzle', coat: 'scales', belly: 'ridge', tail: 'spiked', tailPat: 'none', wings: 'bat', pupil: 'slit', eyeC: '#ffb800', mouth: 'fangs', paws: 'none' }],
    kobold: ['Kobold', { main: '#d0503c', second: '#ffd9a0', mark: '#7a2420', inner: '#ffb070', nose: '#7a2420', horn: '#f4e0b0', ears: 'none', horns: 'back', muzzle: 'dragon', face: 'muzzle', belly: 'ridge', tail: 'lizard', tailPat: 'none', pupil: 'slit', build: 'small', eyeC: '#ffe14a', paws: 'none' }],
    gator: ['Alligator', { main: '#4a7a3a', second: '#d8e0a0', mark: '#2c5230', nose: '#2c5230', ears: 'none', horns: 'crest', horn: '#2c5230', muzzle: 'dragon', face: 'muzzle', coat: 'scales', belly: 'ridge', tail: 'spiked', tailSize: 'l', tailPat: 'none', pupil: 'slit', mouth: 'fangs', build: 'buff', eyeC: '#ffe14a', paws: 'none' }],
    dino: ['Raptor', { main: '#3a8a9a', second: '#f0e8c8', mark: '#e8602c', ears: 'feather', inner: '#e8602c', nose: '#245a66', muzzle: 'long', face: 'muzzle', coat: 'tiger', hairStyle: 'mohawk', hair: '#e8602c', tail: 'lizard', tailPat: 'rings', tailC: '#e8602c', pupil: 'slit', mouth: 'fangs', eyeC: '#ffe14a' }],
    shark: ['Shark', { main: '#6a8ab0', second: '#ffffff', mark: '#3a5a80', nose: '#3a5a80', ears: 'fin', earSize: 's', inner: '#6a8ab0', muzzle: 'shark', face: 'muzzle', tail: 'shark', tailPat: 'none', mouth: 'fangs', paws: 'none', eyeC: '#1c1a22' }],
    bat: ['Bat', { main: '#5a4a6a', second: '#c8b0d0', mark: '#33263f', inner: '#ff9ac0', wing: '#8a5a90', ears: 'bat', earSize: 'l', muzzle: 'short', cheeks: 'some', fluff: 'lots', tail: 'stub', tailPat: 'none', wings: 'bat', mouth: 'fangs', eyeC: '#ffb800', paws: 'none' }],
    crow: ['Crow', { main: '#26243a', second: '#3c3a5c', mark: '#14121e', nose: '#4a4a5a', wing: '#26243a', ears: 'none', hairStyle: 'tuft', hair: '#26243a', muzzle: 'beak', face: 'none', tail: 'fan', tailPat: 'none', wings: 'feather', belly: 'none', eyeC: '#ffe14a', paws: 'none' }],
    owl: ['Owl', { main: '#a87a50', second: '#f4e4c8', mark: '#5a3a24', inner: '#5a3a24', nose: '#ffb800', wing: '#8a5e3c', ears: 'feather', muzzle: 'beak', face: 'mask', coat: 'speck', tail: 'fan', tailPat: 'tip', tailC: '#5a3a24', wings: 'feather', fluff: 'some', eyes: 'wide', eyeC: '#ffb800', paws: 'none' }],
    duck: ['Duck', { main: '#ffe14a', second: '#fff4b0', mark: '#ffb800', nose: '#ff8a1c', wing: '#ffe14a', ears: 'none', hairStyle: 'tuft', hair: '#ffe14a', muzzle: 'bill', face: 'none', tail: 'stub', tailPat: 'none', wings: 'tiny', eyeC: '#33201a', mouth: 'none', paws: 'none' }],
    gryphon: ['Gryphon', { main: '#d09a50', second: '#ffffff', mark: '#ffffff', inner: '#fff1dc', nose: '#ffb800', wing: '#a8703c', muzzle: 'beak', face: 'mask', ears: 'tall', tail: 'tuft', tailC: '#6a3c1c', wings: 'feather', fluff: 'lots', eyeC: '#ffb800', paws: 'none' }],
    moth: ['Moth', { main: '#e8d8b8', second: '#ffffff', mark: '#a86a4a', nose: '#a86a4a', wing: '#d8905a', inner: '#a86a4a', ears: 'antenna', muzzle: 'flat', face: 'none', cheeks: 'some', fluff: 'lots', tail: 'puff', tailPat: 'none', wings: 'moth', eyes: 'big', pupil: 'none', eyeC: '#1c1a22', paws: 'none' }],
    visor: ['Robot with visor', { main: '#e8ecf4', second: '#4a4e5a', mark: '#30e0f0', inner: '#30e0f0', nose: '#1c1a22', muzzle: 'visor', face: 'none', eyes: 'happy', belly: 'none', tail: 'lizard', tailC: '#30e0f0', tailPat: 'rings', eyeC: '#30e0f0', paws: 'long' }],
    hybrid: ['Something else', { main: '#8a3ae0', second: '#9af0c8', mark: '#30e0f0', inner: '#ff4fae', hairStyle: 'bangs', hair: '#30e0f0', hair2: '#ff4fae', tailC: '#30e0f0', eyeC: '#ffe14a' }]
  };
  O.species = Object.entries(S).map(([k, v]) => [k, v[0]]);
  const KEYS = ['species', ...Object.keys(O).filter(k => k !== 'species')], HEX = /^#[0-9a-f]{6}$/;
  const WORN = ['name', 'top', 'pants', 'hat', 'glasses', 'neck', 'rings', 'topC', 'topC2', 'pantsC', 'hatC', 'glassC', 'neckC', 'kart', 'trim'];
  // Anything read from storage or a code goes through here, so a bad value can only ever become the default
  function clean(o) {
    const r = { ...BASE }; if (!o || typeof o !== 'object') return r;
    for (const k of KEYS) if (O[k].some(q => q[0] === o[k])) r[k] = o[k];
    for (const k of COLORS) { const c = String(o[k]).toLowerCase(); if (HEX.test(c)) r[k] = c; }
    r.name = typeof o.name === 'string' ? o.name.replace(/[\u0000-\u001f]/g, '').slice(0, 16) : ''; return r;
  }
  function fromSpecies(id, keep) {
    const { eyeC, ...a } = (S[id] || S.fox)[1], r = { ...BASE, ...a, species: S[id] ? id : 'fox' };
    if (eyeC) r.eyeL = r.eyeR = eyeC; if (!a.hair) r.hair = r.second; if (!a.hair2) r.hair2 = r.hair; if (keep) for (const k of WORN) r[k] = keep[k]; return r;
  }

  /* ---------- Share codes ---------- */
  // Options, colours and name are separate, and anything missing from the end becomes the default, so old codes keep working
  const encode = s => 'SONA1-' + KEYS.map(k => O[k].findIndex(q => q[0] === s[k]).toString(36).padStart(2, '0')).join('') + '-' + COLORS.map(k => s[k].slice(1)).join('') + '-' + encodeURIComponent(s.name);
  function decode(code) {
    const m = /SONA1-([0-9a-z]+)-([0-9a-f]+)-(\S*)/.exec(String(code)); if (!m) return null; const o = {};
    KEYS.forEach((k, i) => { o[k] = O[k][parseInt(m[1].substr(i * 2, 2), 36)]?.[0]; }); COLORS.forEach((k, i) => { o[k] = '#' + m[2].substr(i * 6, 6); });
    try { o.name = decodeURIComponent(m[3]); } catch { o.name = ''; } return clean(o);
  }

  /* ---------- Shape kit: every piece takes a colour, or a function giving the colour at each point ---------- */
  const rgb = new Map(), C = h => { let c = rgb.get(h); if (!c) rgb.set(h, c = new T.Color(h).toArray()); return c; };
  const mix = (a, b, t) => t <= 0 ? a : t >= 1 ? b : [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const edge = (v, w = .012) => clamp(v / w * .5 + .5, 0, 1), shade = (h, k) => C(h).map(v => v * k), glow = h => C(h).map(v => .15 + v * 1.5);
  const balls = new Map(), ico = d => { let g = balls.get(d); if (!g) balls.set(d, g = new T.IcosahedronGeometry(1, d)); return g; };
  const M = (p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => new T.Matrix4().compose(V(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), V(...s));
  const v0 = V();
  function shapes() {
    const parts = [], stack = [new T.Matrix4()];
    const api = {
      in(m, f) { stack.push(stack[stack.length - 1].clone().multiply(m)); f(api); stack.pop(); return api; },
      // `info` is passed on to the colour function: how far along a tube each point is
      add(g, c, m, info) {
        const n = g.index ? g.toNonIndexed() : g.clone(), t = info && g.index ? Array.from(g.index.array, i => info[i]) : null;
        n.applyMatrix4(m ? stack[stack.length - 1].clone().multiply(m) : stack[stack.length - 1]); const a = n.attributes.position, k = a.count, q = new Float32Array(k * 3);
        if (typeof c === 'function') for (let i = 0; i < k; i++) q.set(c(v0.fromBufferAttribute(a, i), t ? t[i] : 0), i * 3); else { const v = Array.isArray(c) ? c : C(c); for (let i = 0; i < k; i++) q.set(v, i * 3); }
        parts.push([a.array, n.attributes.normal.array, q, api.part || 0]); return api;
      },
      ball: (c, p, s, d = 4, r) => api.add(ico(d), c, M(p, r, typeof s === 'number' ? [s, s, s] : s)),
      cone: (c, r, h, p, rot, s, n = 10) => api.add(new T.ConeGeometry(r, h, n), c, M(p, rot, s)),
      cyl: (c, a, b, h, p, rot, s, n = 20) => api.add(new T.CylinderGeometry(a, b, h, n), c, M(p, rot, s)),
      box: (c, w, h, d, p, rot) => api.add(new T.BoxGeometry(w, h, d), c, M(p, rot)),
      ring: (c, R, r, p, rot, s, arc = PI * 2) => api.add(new T.TorusGeometry(R, r, 8, 28, arc), c, M(p, rot, s)),
      // A rounded tube through points. w and h give its half width and half height along the way; `up` is the direction of the height
      tube(c, pts, w, h = w, up = [0, 1, 0], n = 16, m = 12) {
        const cv = new T.CatmullRomCurve3(pts.map(p => V(...p))), P = [], I = [], t_ = [], U = V(), S = V(), A = V(), flat = V(...up);
        for (let i = 0; i <= n; i++) {
          const t = i / n, o = cv.getPoint(t), d = cv.getTangent(t); U.copy(flat).addScaledVector(d, -flat.dot(d)); if (U.lengthSq() < 1e-4) U.set(1, 0, 0).addScaledVector(d, -d.x); U.normalize(); S.crossVectors(d, U);
          const a = Math.max(.002, w(t)), b = Math.max(.002, h(t));
          for (let j = 0; j < m; j++) { const q = j / m * PI * 2; A.copy(o).addScaledVector(S, Math.cos(q) * a).addScaledVector(U, Math.sin(q) * b); P.push(A.x, A.y, A.z); t_.push(t); if (i < n) { const x = i * m + j, y = i * m + (j + 1) % m; I.push(x, x + m, y, y, x + m, y + m); } }
        }
        for (const [i, t] of [[0, 0], [n, 1]]) { cv.getPoint(t, A); const o = P.length / 3; P.push(A.x, A.y, A.z); t_.push(t); for (let j = 0; j < m; j++) { const x = i * m + j, y = i * m + (j + 1) % m; I.push(o, i ? y : x, i ? x : y); } }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return api.add(g, c, null, t_);
      },
      // A flat leaf: hair locks, feathers, tufts
      leaf: (c, pts, w, th = .45, up = [0, 0, 1]) => { const f = t => w * Math.pow(Math.sin(PI * (.2 + .8 * t)), .8); return api.tube(c, pts, f, t => f(t) * th, up, 10, 8); },
      geo(g, m) { const n = g.clone().applyMatrix4(m); parts.push([n.attributes.position.array, n.attributes.normal.array, n.attributes.color.array]); return api; },
      done() {
        let n = 0; for (const p of parts) n += p[0].length; const a = [0, 1, 2].map(() => new Float32Array(n)); let o = 0; for (const p of parts) { p.slice(0, 3).forEach((v, i) => a[i].set(v, o)); o += p[0].length; }
        const G = new T.BufferGeometry(); ['position', 'normal', 'color'].forEach((k, i) => G.setAttribute(k, new T.BufferAttribute(a[i], 3))); { const t = new Float32Array(n / 3); let j = 0; for (const p of parts) { t.fill(p[3] || 0, j, j + p[0].length / 3); j += p[0].length / 3; } G.setAttribute('part', new T.BufferAttribute(t, 1)); } G.computeBoundingSphere(); return G;
      }
    }; return api;
  }

  /* ---------- Fur patterns, worked out in 3D so they wrap around ---------- */
  const h3 = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const sm = t => t * t * (3 - 2 * t);
  function noise(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = sm(x - i), v = sm(y - j), w = sm(z - k), l = (a, b) => lerp(lerp(h3(i, j + a, k + b), h3(i + 1, j + a, k + b), u), lerp(h3(i, j + a, k + b), h3(i + 1, j + a, k + b), u), 0); return lerp(lerp(l(0, 0), l(1, 0), v), lerp(l(0, 1), l(1, 1), v), w); }
  // Distance to the nearest scattered dot, and that dot's own random number
  function dots(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let d = 9, r = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const q = h3(i + a, j + b, k + c), X = i + a + .2 + q * .6 - x, Y = j + b + .2 + h3(k + c, i + a, j + b) * .6 - y, Z = k + c + .2 + h3(j + b, k + c, i + a) * .6 - z, l = Math.sqrt(X * X + Y * Y + Z * Z); if (l < d) { d = l; r = q; } } return [d, r]; }
  const COAT = {
    none: () => 0,
    tiger: (p, a) => edge(Math.sin(a * 21 + noise(p.x * 5 + 9, p.y * 5, p.z * 5) * 3.4 + Math.abs(p.x) * 5) - .42, .3) * edge(Math.abs(p.x) + Math.max(0, p.z) * .8 - .1, .06),
    spots: p => { const [d, r] = dots(p.x * 5.4 + 5, p.y * 5.4, p.z * 5.4); return edge(.24 + r * .16 - d, .06); },
    rosette: p => { const [d, r] = dots(p.x * 4.4 + 5, p.y * 4.4, p.z * 4.4); return edge(.1 - Math.abs(d - .3), .07) * edge(noise(p.x * 11, p.y * 11, p.z * 11) - .3, .1) || edge(.09 - d, .06) * (r > .5 ? 1 : 0); },
    patches: p => edge(noise(p.x * 2.6 + 3.1, p.y * 2.6 + 1.7, p.z * 2.6 + 8) - .56, .03),
    speck: p => { const [d, r] = dots(p.x * 9 + 5, p.y * 9, p.z * 9); return r > .35 ? edge(.24 - d, .08) : 0; },
    back: (p, a, limb) => limb ? 0 : edge(.17 - Math.abs(p.x), .02) * edge(p.z - .02, .04),
    fade: (p, a, limb, t) => limb ? sm(clamp(t, 0, 1)) : sm(clamp(.85 - a * .9, 0, 1)) * .9,
    scales: p => { const u = p.y * 11, r = Math.floor(u), v = (Math.atan2(p.x, -p.z) * 3.2 + (r % 2) * .5), f = Math.abs(v - Math.floor(v) - .5) * 2, g = u - r; return edge(f * f * .8 + .16 - g, .16) * .55; },
    stars: p => { const s = 2.9, [d, r] = dots(p.x * s + 5, p.y * s, p.z * s); const a = Math.atan2(p.y, p.x) * 5; return r > .25 ? edge(.23 + Math.cos(a) * .1 - d, .03) : 0; }
  };

  /* ---------- Head: neck at 0,0,0, facing -z ---------- */
  const SNOUT = { medium: [.42, .2, .165], short: [.2, .25, .17], long: [.6, .19, .165], blunt: [.38, .27, .21], broad: [.56, .25, .23], dragon: [.62, .23, .17], beak: [.5, .2, .19], bill: [.5, .27, .09], shark: [.44, .46, .27], flat: [.1, .2, .13], rodent: [.34, .15, .13] };
  function head(s, wearing = true) {
    const k = shapes(), main = C(s.main), sec = C(s.second), mk = C(s.mark), coat = COAT[s.coat], hs = { m: 1, s: .88, l: 1.14 }[s.headSize], visor = s.muzzle === 'visor', dark = '#1c1420';
    const [L, W, H] = SNOUT[s.muzzle] || [0, 0, 0], tip = -.5 - L, my = .35;
    const light = (x, y, z) => { const a = Math.abs(x), nose = edge(.33 - Math.hypot(a, (y - .3) * 1.25), .02) * edge(-.2 - z);
      return { none: 0, muzzle: nose, cheeks: edge(.33 + a * .55 - y) * edge(-.02 - z, .03) * edge(.68 - y), mask: Math.max(edge(-.12 - z, .02) * edge(.55 + Math.min(a, .3) * 1.35 - y, .02), 0), blaze: Math.max(nose, edge(.075 + Math.max(0, .5 - y) * .3 - a) * edge(-z)), bandit: Math.max(nose, edge(-.1 - z) * edge(.06 - Math.abs(y - .84 - a * .12)) * edge(a - .1)), rings: nose, patch: nose, split: 0, tears: nose, badger: edge(-.0 - z, .03), dark: 0 }[s.face]; };
    const marks = (x, y, z) => { const a = Math.abs(x), f = edge(-.05 - z);
      return { bandit: f * edge(.15 - Math.abs(y - .61 + (a - .25) * .35)) * edge(a - .05), rings: f * edge(.215 - Math.hypot((a - .26) * 1.05, (y - .59) * .85)), patch: f * edge(.25 - Math.hypot(x - .27, y - .6)), split: edge(x, .01), tears: f * edge(.034 - Math.abs(a - .13 - Math.max(0, y - .4) * .35)) * edge(.56 - y), badger: edge(.115 - Math.abs(a - .25)) * edge(y - .3), dark: edge(.36 - Math.hypot(a * .9, (y - .3) * 1.2), .04) * edge(-.25 - z, .04) }[s.face] || 0; };
    const fur = p => { const { x, y, z } = p, l = light(x, y, z); let c = mix(main, sec, l); if (l < 1) c = mix(c, s.coat === 'back' ? (s.face === 'dark' ? mk : mk) : mk, COAT.none === coat ? 0 : coat(p, y, false, 0) * (1 - l)); return mix(c, mk, marks(x, y, z)); };
    k.in(M([0, 0, 0], [0, 0, 0], [hs, hs, hs]), () => {
      k.ball(fur, [0, .5, 0], [.65, .57, .6], 26);
      if (s.cheeks !== 'none') for (const q of [-1, 1]) for (let i = 0, n = s.cheeks === 'lots' ? 4 : 3; i < n; i++) { const e = s.cheeks === 'lots' ? 1.45 : 1, a = .05 - i * .34, y = .5 - i * .12, l = (.2 - Math.abs(i - 1) * .025) * e; k.leaf(p => mix(main, sec, light(p.x * .8, p.y, -.3)), [[q * .5, y, -.02], [q * .62, y - .01, .03], [q * (.62 + Math.cos(a) * l), y + Math.sin(a) * l - .03, .1]], .1 * (e * .4 + .6), .7); }

      /* Muzzle, nose and mouth */
      const lead = s.eyeL, fang = '#ffffff', bulge = s.muzzle === 'broad' ? t => .85 + .35 * sm(clamp((t - .3) / .5, 0, 1)) : s.muzzle === 'dragon' ? t => 1 - .3 * Math.sin(t * PI * .8) + (t > .6 ? .12 : 0) : s.muzzle === 'shark' ? t => 1 - t * .72 : t => 1 - t * (s.muzzle === 'long' || s.muzzle === 'rodent' ? .5 : .32), round = t => t > .72 ? Math.sqrt(Math.max(0, 1 - ((t - .72) / .28) ** 2)) : 1;
      // The front of the face at a point, so noses, mouths and teeth sit on the surface whatever the muzzle
      const skin = (x, y) => { const e = 1 - (x / .65) ** 2 - ((y - .5) / .57) ** 2; let z = e > 0 ? -.6 * Math.sqrt(e) : 0; if (W && s.muzzle !== 'beak' && s.muzzle !== 'bill') for (let t = 1; t > 0; t -= .012) { const c = t < .5 ? my + .04 - t * .06 : my + .01 - (t - .5) * .08, w = bulge(t) * round(t); if ((x / (W * w + 1e-4)) ** 2 + ((y - c) / (H * w + 1e-4)) ** 2 < 1) return Math.min(z, lerp(-.3, tip, t)); } return z; }; let nz = tip + .02, ny = my + H * .55;
      if (visor) {
        k.ball(C('#0c0e1c'), [0, .47, -.12], [.56, .43, .58], 12).ball(main, [0, .13, -.32], [.34, .14, .3], 6);
        k.ring(glow(lead), .11, .02, [0, .29, -.665], [-.32, 0, PI], [1.5, .7, 1], PI);
      } else if (s.muzzle === 'beak') {
        k.tube(s.nose, [[0, .42, -.4], [0, .43, -.72], [0, .3, tip]], t => W * Math.sqrt(1 - t * .98), t => H * Math.sqrt(1 - t * .98), [0, 1, 0], 14).tube(shade(s.nose, .75), [[0, .3, -.42], [0, .26, -.78]], t => W * .8 * (1 - t * .95), t => .07 * (1 - t * .9));
      } else if (s.muzzle === 'bill') {
        for (const [y, e] of [[.38, 1], [.3, .92]]) k.tube(e < 1 ? shade(s.nose, .75) : s.nose, [[0, y + .02, -.42], [0, y - .03, -.7], [0, y - .01 * e, tip * (e + .03)]], t => W * e * (t > .85 ? Math.sqrt(Math.max(0, 1 - ((t - .85) / .15) ** 2)) : .82 + t * .25), t => H * e * (1 - t * .55));
        for (const q of [-1, 1]) k.ball(dark, [q * .07, .46, -.6], [.022, .02, .035], 2);
      } else {
        k.tube(p => { const l = s.face === 'none' || s.face === 'split' || s.face === 'dark' ? 0 : s.face === 'cheeks' ? edge(my + .015 + Math.abs(p.x) * .3 - p.y) : s.face === 'badger' ? 1 : s.face === 'blaze' || s.face === 'mask' || s.face === 'bandit' && s.muzzle !== 'x' ? 1 : s.muzzle === 'shark' || s.muzzle === 'dragon' ? edge(my - .02 - p.y) : 1; return mix(mix(main, sec, l), mk, s.face === 'dark' ? 1 : s.face === 'split' ? edge(p.x, .01) : s.face === 'tears' ? edge(.03 - Math.abs(Math.abs(p.x) - W * .82)) * edge(-tip * .85 + p.z + .25) : 0); },
          [[0, my + .04, -.3], [0, my + .01, -.5 - L * .3], [0, my - .03, tip]], t => W * bulge(t) * round(t), t => H * bulge(t) * round(t), [0, 1, 0], 22, 20);
        if (s.muzzle === 'broad' || s.muzzle === 'dragon') { for (const q of [-1, 1]) k.ball(s.muzzle === 'dragon' ? s.nose : shade(s.nose, .55), [q * W * .42, my + H * .42, skin(q * W * .42, my + H * .42) + .012], s.muzzle === 'dragon' ? [.055, .05, .06] : [.045, .055, .03], 3); ny = my + H * .3; if (s.species === 'cow') k.ball(s.nose, [0, my + .03, tip + .05], [W * .8, H * .5, .075], 6); }
        else if (s.muzzle !== 'shark') { const w = s.muzzle === 'flat' || s.muzzle === 'rodent' ? .055 : s.muzzle === 'blunt' ? .11 : .085; k.ball(s.nose, [0, ny - .035, nz + .035], [w, w * .72, w * .75], 5).ball('#ffffff', [-w * .3, ny - .035 + w * .45, nz + .035 - w * .52], w * .17, 2); }
        else for (const q of [-1, 1]) for (let i = 0; i < 3; i++) k.ball(shade(s.main, .55), [q * .635, .34 + i * .02, .02 + i * .1], [.02, .1, .02], 2);
      }
      if (!visor && s.muzzle !== 'bill') {
        const bk = s.muzzle === 'beak', wide = bk ? .13 : s.muzzle === 'shark' ? .3 : Math.max(.1, W * .62), y0 = bk ? .15 : my - H * (s.muzzle === 'flat' || s.muzzle === 'rodent' ? .42 : .36), under = C(s.face === 'dark' ? s.mark : s.face === 'none' || s.face === 'split' ? s.main : s.second), line = under[0] * .3 + under[1] * .59 + under[2] * .11 < .16 ? shade('#ffffff', .62) : C(dark);
        const lip = u => { const a = Math.abs(u), x = u * wide, y = y0 + (s.mouth === 'frown' ? .02 - a * a * .06 : a * a * .075 - Math.sin(Math.min(1, a * 1.6) * PI) * .028); return [x, y, skin(x, y) - .004]; };
        if (s.mouth !== 'none' && s.mouth !== 'grin') { k.tube(line, Array.from({ length: 15 }, (_, i) => lip(i / 7 - 1)), () => .0125, undefined, [0, 0, 1], 40, 6); if (!bk && s.muzzle !== 'shark' && s.muzzle !== 'dragon') { const y1 = ny - .09; if (y1 > y0 + .02) k.tube(line, [0, .5, 1].map(t => { const y = lerp(y0, y1, t); return [0, y, skin(0, y) - .003]; }), () => .01, undefined, [1, 0, 0], 8, 6); } }
        if (s.mouth === 'fangs') for (const u of s.muzzle === 'shark' ? [-.85, -.6, -.35, -.12, .12, .35, .6, .85] : [-.62, .62]) { const p = lip(u); k.cone(fang, .032, .1, [p[0], p[1] - .045, p[2] + .012], [PI, 0, 0]); }
        if (s.mouth === 'buck') { const p = lip(0); k.box(fang, .09, .085, .03, [0, p[1] - .04, p[2] + .005]).box(shade('#ffffff', .6), .006, .08, .034, [0, p[1] - .04, p[2] + .004]); }
        if (s.mouth === 'blep') { const p = lip(0); k.ball('#ff6a8a', [0, p[1] - .055, p[2] + .012], [.055, .075, .03], 5); }
        if (s.mouth === 'grin') { const y = y0 - .03, z = skin(0, y); k.ball('#5a1428', [0, y, z + .035], [wide * .8, .085, .06], 8).ball('#ff6a8a', [0, y - .04, z + .02], [wide * .48, .042, .055], 6).tube(fang, [-1, -.5, 0, .5, 1].map(u => [u * wide * .62, y + .055 - u * u * .012, skin(u * wide * .62, y + .055) - .002]), () => .016); }
      }
      if (s.extra === 'whisk') for (const q of [-1, 1]) for (let i = -1; i < 2; i++) k.cyl(shade('#ffffff', .95), .004, .01, .42, [q * (W + .17), my + .01 + i * .05, tip + .16], [0, q * .35, PI / 2 + q * i * .17], [1, 1, 1], 5);
      if (s.extra === 'goatee') k.leaf(s.hair, [[0, my - H * .6, tip + .16], [0, .1, tip + .14], [0, -.12, tip + .22]], .085, .7);
      if (s.extra === 'beard') for (let i = -3; i < 4; i++) k.leaf(s.hair, [[i * .11, .2 + Math.abs(i) * .05, -.38 + Math.abs(i) * .06], [i * .125, .04 + Math.abs(i) * .05, -.46 + Math.abs(i) * .06], [i * .11, -.16 + Math.abs(i) * .07, -.4 + Math.abs(i) * .06]], .1, .6);
      if (s.extra === 'freck') for (const q of [-1, 1]) for (const [a, b] of [[.33, .42], [.41, .45], [.37, .36]]) k.ball(mk, [q * a, b, -.6 * Math.sqrt(1 - (a / .65) ** 2 - ((b - .5) / .57) ** 2)], .022, 2);
      if (s.extra === 'scar') k.in(M([.29, .6, -.655], [.1, -.35, -.2]), () => { k.box('#e05a6a', .028, .42, .03, [0, 0, 0]); for (const y of [-.12, .12]) k.box('#e05a6a', .11, .022, .03, [0, y, 0]); });
      if (s.extra === 'noser') k.ring('#ffc83c', .06, .014, [0, ny - .1, skin(0, ny - .1) - .015], [.2, 0, 0]);

      /* Eyes */
      for (const q of [-1, 1]) { k.part = q < 0 ? 1 : 2;
        const iris = q < 0 ? s.eyeL : s.eyeR, e = s.eyes === 'big' ? 1.22 : 1, closed = s.eyes === 'happy' || s.eyes === 'wink' && q > 0;
        k.in(M([q * (visor ? .22 : .255), .595, visor ? -.6 : -.53], [visor ? .22 : .1, -q * .34, 0], [e, e, 1]), () => {
          if (closed) k.ring(visor ? glow(iris) : dark, .11, .026, [0, -.05, -.05], [0, 0, 0], [1, .95, 1], PI);
          else if (visor) k.ball(glow(iris), [0, 0, -.045], s.eyes === 'fierce' ? [.13, .06, .03] : [.09, .12, .03], 5, [0, 0, s.eyes === 'fierce' ? q * .35 : 0]);
          else {
            k.ball(s.white, [0, 0, 0], [.15, .185, .085], 8); const r = s.eyes === 'wide' ? .062 : .118, ix = -q * .03;
            k.ball(iris, [ix, -.005, -.045], [r, r * 1.3, .052], 7); const w = { round: [.55, .62], slit: [.2, 1.0], bar: [.8, .26], star: [.55, .62] }[s.pupil];
            if (w) k.ball(dark, [ix, -.005, -.068], [r * w[0], r * 1.3 * w[1], .036], 6);
            if (s.pupil === 'star') for (const a of [0, PI / 2]) k.ball('#ffffff', [ix, 0, -.1], [.014, .062, .014], 3, [0, 0, a]);
            k.ball('#ffffff', [ix + .035, .062, -.098], s.eyes === 'big' ? .034 : .027, 3); if (s.eyes === 'big') k.ball('#ffffff', [ix - .035, -.06, -.095], .018, 3);
            if (s.eyes !== 'sleepy' && s.eyes !== 'fierce') k.ring(dark, 1, .11, [0, 0, -.012], [0, 0, .3 - q * .12], [.155, .19, .3], PI - .6);
            const lid = (a, r) => k.add(new T.SphereGeometry(1, 20, 12, 0, PI * 2, 0, a), p => { const l = light(p.x, .62, p.z), m = marks(p.x, p.y, p.z); return mix(mix(main, sec, l), mk, m).map(v => v * .86); }, M([0, 0, -.004], [0, 0, r], [.165, .2, .125]));
            const lash = (y, r) => k.tube(dark, [-1, -.5, 0, .5, 1].map(u => { const x = u * .165; return [x * Math.cos(r) - y * Math.sin(r), y * Math.cos(r) + x * Math.sin(r), -.125 * Math.sqrt(Math.max(0, 1 - u * u * .98 - (y / .2) ** 2)) - .006]; }), () => .015, undefined, [0, 1, 0], 14, 6);
            if (s.eyes === 'sleepy') { lid(PI * .5, 0); lash(0, 0); } if (s.eyes === 'fierce') { lid(PI * .4, q * .42); lash(.06, q * .42); }
          }
          if (s.lashes === 'yes') for (let i = 0; i < 3; i++) k.cone(visor ? glow(iris) : dark, .02, .12, [q * (.11 + i * .025), .13 - i * .055, -.04], [0, 0, -q * (.55 + i * .35)], [1, 1, .6], 6);
          if (s.brows !== 'none' && !visor) s.brows === 'dots' ? k.ball(s.face === 'mask' ? s.main : s.second, [-q * .03, .27, .0], [.07, .05, .05], 5) : k.ball(mix(mk, C(dark), .5), [0, .25, -.01], [.13, .032, .05], 5, [0, 0, s.brows === 'angry' ? q * .38 : -q * .1]);
        });
      }

      k.part = 0;
      /* Ears */
      const E = { m: 1, s: .75, l: 1.3, xl: 1.65 }[s.earSize], inn = C(s.inner), et = s.earTip;
      for (const q of [-1, 1]) { k.part = q < 0 ? 3 : 4;
        const ear = (pts, w, prof, o = {}) => { const wf = t => w * prof(t) * Math.sqrt(Math.min(1, (t + .03) / .16)); k.tube((p, t) => et === 'all' ? mk : et === 'tip' ? mix(s.face === 'split' && q > 0 ? mk : main, mk, edge(t - (o.tipAt || .58), .05)) : s.face === 'split' && q > 0 ? mk : s.coat !== 'none' && s.coat !== 'back' && s.coat !== 'fade' ? mix(main, mk, coat(p, p.y, false, 0)) : main, pts, wf, t => wf(t) * .34 + .012, o.up || [0, 0, 1], 18, 14); if (!o.plain) { const f = o.front || [0, 0, -(w * .27 + .012)]; k.tube(inn, pts.map((p, i) => { const b = pts[Math.min(i, 1)]; return [lerp(pts[0][0], p[0], .86) + f[0], lerp(pts[0][1], p[1], .86) + f[1] + .02, lerp(pts[0][2], p[2], .86) + f[2]]; }), t => wf(t) * .64, t => wf(t) * .22 + .006, o.up || [0, 0, 1], 14, 10); } };
        const point = t => Math.pow(1 - t, .72), leaf = t => Math.pow(Math.sin(PI * (.14 + .85 * t)), .75), disc = t => Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)), P = (x, y, z) => [q * x, y, z];
        if (s.ears === 'point' || s.ears === 'tuft') { ear([P(.33, .74, .02), P(.4, .82 + .32 * E, .0), P(.45, .82 + .66 * E, .02)], .27 * (E * .6 + .4), point); if (s.ears === 'tuft') for (const a of [0, .1]) k.leaf(mk, [P(.44, .8 + .58 * E, .02), P(.47 + a * .4, .8 + .76 * E, .03), P(.5 + a, .8 + .95 * E, .06)], .05, .7); }
        if (s.ears === 'tall') ear([P(.29, .74, .02), P(.38, .8 + .45 * E, .0), P(.44, .8 + .98 * E, .03)], .26 * (E * .6 + .4), t => Math.pow(1 - t, .6) * (.82 + .3 * Math.sin(t * PI)));
        if (s.ears === 'round') ear([P(.42, .8, .02), P(.5, .8 + .22 * E, .01), P(.58, .8 + .46 * E, .02)], .25 * E, disc);
        if (s.ears === 'big') ear([P(.44, .74, .03), P(.62, .74 + .32 * E, .02), P(.76, .74 + .66 * E, .04)], .38 * E, disc);
        if (s.ears === 'long') ear([P(.2, .92, .04), P(.27, .92 + .6 * E, .02), P(.36, .92 + 1.18 * E, .1)], .18 * (E * .5 + .5), leaf, { tipAt: .72 });
        if (s.ears === 'lop') ear([P(.3, .92, .03), P(.56, 1.08, .02), P(.76, .72, -.04), P(.76, .95 - .95 * E, -.1)], .19 * (E * .5 + .5), leaf, { up: [q * .8, .5, 0], front: [q * -.03, -.03, -.01], tipAt: .74 });
        if (s.ears === 'fold') ear([P(.36, .84, .04), P(.44, .84 + .34 * E, .02), P(.5, .84 + .4 * E, -.13), P(.54, .84 + .16 * E, -.27)], .22 * (E * .5 + .5), t => Math.pow(1 - t, .55), { plain: 1 });
        if (s.ears === 'hang') ear([P(.42, .86, .05), P(.64, .86, .03), P(.73, .62, -.02), P(.7, .88 - .66 * E, -.06)], .24 * (E * .5 + .5), t => .5 + .6 * sm(t) - (t > .8 ? (t - .8) ** 2 * 26 : 0), { up: [q * .9, .4, 0], plain: 1 });
        if (s.ears === 'side') ear([P(.46, .76, .04), P(.46 + .3 * E, .84, .02), P(.46 + .6 * E, .76, .05)], .18 * (E * .5 + .5), leaf);
        if (s.ears === 'bat') ear([P(.35, .7, .02), P(.48, .76 + .5 * E, .0), P(.74, .76 + .92 * E, .04)], .33 * (E * .6 + .4), t => Math.pow(1 - t, .5) * (.75 + .45 * Math.sin(t * PI)));
        if (s.ears === 'fin') for (let i = 0; i < 3; i++) { const a = .75 - i * .5, l = (.52 - i * .07) * E; k.leaf(i % 2 ? inn : main, [P(.5, .7 - i * .14, .1), P(.5 + Math.cos(a) * l * .5, .7 - i * .14 + Math.sin(a) * l * .5, .18), P(.5 + Math.cos(a) * l, .7 - i * .14 + Math.sin(a) * l, .3)], .14 * E, .25); }
        if (s.ears === 'feather') for (let i = 0; i < 3; i++) k.leaf((p, t) => mix(i === 1 ? inn : main, mk, et === 'none' ? 0 : edge(t - .6)), [P(.36 + i * .06, .9 - i * .06, .05), P(.46 + i * .1, .9 + .24 * E - i * .1, .12), P(.54 + i * .16, .9 + .5 * E - i * .18, .26)], .09 * E, .4);
        if (s.ears === 'antenna') { k.tube(mk, [P(.16, 1, -.15), P(.24, 1.25, -.2), P(.42, 1 + .5 * E, -.3)], () => .022); for (let i = 0; i < 6; i++) for (const d of [-1, 1]) { const t = .3 + i * .12, x = lerp(.17, .42, t * t * .4 + t * .6), y = 1 + .5 * E * t; k.leaf(inn, [P(x, y, -.15 - t * .15), P(x + d * .09, y + .05, -.16 - t * .15), P(x + d * .16 * (1.2 - t), y + .1, -.17 - t * .15)], .024, .8); } }
        if (s.rings !== 'none' && (s.rings !== 'one' || q > 0)) s.rings === 'studs' ? k.ball('#ffc83c', P(.61, .66, -.08), .045, 4) : k.ring('#ffc83c', .085, .017, P(.66, .56, -.04), [0, q * .7, 0]);
      }

      k.part = 0;
      /* Horns */
      const hc = C(s.horn), banded = (p, t) => mix(hc, shade(s.horn, .72), edge(Math.sin(t * 44) - .3, .4));
      for (const q of [-1, 1]) { const P = (x, y, z) => [q * x, y, z], taper = r => t => r * Math.pow(1 - t * .97, .7), hn = s.horns;
        if (hn === 'nub') k.tube(hc, [P(.2, .98, -.12), P(.23, 1.12, -.13), P(.26, 1.24, -.12)], t => .075 * Math.sqrt(1 - t * t * .98));
        if (hn === 'back') k.tube(banded, [P(.2, .98, -.1), P(.25, 1.28, -.06), P(.32, 1.44, .2), P(.38, 1.36, .5)], taper(.095));
        if (hn === 'ram') { const pts = []; for (let i = 0; i < 9; i++) { const a = 1.75 - i * .72, r = .29 - i * .018; pts.push(P(.36 + i * .055, .72 + Math.sin(a) * r, .12 - Math.cos(a) * -r)); } k.tube(banded, pts, t => .135 * Math.pow(1 - t * .95, .6), undefined, [1, 0, 0], 40); }
        if (hn === 'antler') { const a = [P(.17, .98, -.06), P(.3, 1.28, .02), P(.52, 1.55, .06), P(.52, 1.95, -.02)]; k.tube(hc, a, taper(.055)); for (const [p, d] of [[a[1], [.06, .26, -.2]], [a[2], [.26, .24, 0]], [[q * .53, 1.72, .03], [-.16, .24, -.04]]]) k.tube(hc, [p, [p[0] + q * d[0] * .6, p[1] + d[1] * .5, p[2] + d[2] * .6], [p[0] + q * d[0], p[1] + d[1], p[2] + d[2]]], taper(.042)); }
        if (hn === 'tall') k.tube(banded, [P(.17, .98, -.06), P(.23, 1.4, .08), P(.3, 1.85, .3)], taper(.075));
        if (hn === 'bull') k.tube((p, t) => mix(hc, C('#33201a'), edge(t - .8, .1)), [P(.38, .92, -.02), P(.68, 1.02, -.04), P(.86, 1.3, -.1)], taper(.105));
        if (hn === 'demon') k.tube(banded, [P(.24, .95, -.12), P(.36, 1.18, -.14), P(.36, 1.4, -.1), P(.24, 1.58, -.08)], taper(.09)); }
      if (s.horns === 'uni') k.in(M([0, .98, -.3], [-.42, 0, 0]), () => k.tube((p, t) => mix(hc, C('#ffffff'), edge(Math.sin(t * 40 + Math.atan2(p.x, p.z) * 1) - .2, .4) * .6), [[0, 0, 0], [0, .35, 0], [0, .78, 0]], t => .085 * (1 - t * .97), undefined, [0, 0, 1]));
      if (s.horns === 'crest') for (let i = 0; i < 5; i++) { const a = -.35 + i * .5; k.cone(hc, .075, .24 - Math.abs(i - 1.5) * .025, [0, .5 + Math.cos(a) * .64, Math.sin(a) * .66], [a, 0, 0], [.6, 1, 1.2]); }

      /* Hair */
      const hr = C(s.hair), h2 = C(s.hair2), lk = (p, t) => mix(hr, h2, sm(clamp((t - .45) / .3, 0, 1))), st = s.hairStyle, lock = (a, b, c, w, th) => k.leaf(lk, [a, b, c], w, th);
      const bangs = n => { for (let i = 0; i < n; i++) { const x = -.36 + i * .72 / (n - 1); lock([x * .55 + .1, 1.03, -.05], [x * 1.05 + .03, 1.06 - Math.abs(x) * .3, -.44], [x * 1.25 - .12, .8 - Math.abs(x) * .15, -.62 + Math.abs(x) * .3], .115, .5); } };
      const cap = (y = 0) => k.add(new T.SphereGeometry(1, 28, 14, 0, PI * 2, 0, PI * .46), hr, M([0, .5 + y, .06], [.42, 0, 0], [.69, .615, .625]));
      if (st === 'tuft') for (let i = 0; i < 3; i++) lock([(i - 1) * .08, 1, -.12], [(i - 1) * .13, 1.2, -.2], [(i - 1) * .24, 1.3 - Math.abs(i - 1) * .06, -.36], .1, .7);
      if (st === 'bangs') { cap(); bangs(6); }
      if (st === 'spiky') { cap(); for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const x = -.45 + i * .18, z = -.3 + j * .32; lock([x * .8, .98 - Math.abs(x) * .4 - j * .05, z], [x * 1.05, 1.16 - Math.abs(x) * .35 - j * .06, z + .02 + j * .06], [x * 1.4, 1.36 - Math.abs(x) * .5 - j * .1 + (i % 2) * .08, z - .08 + j * .2], .12, .7); } }
      if (st === 'mohawk') for (let i = 0; i < 8; i++) { const a = -.6 + i * .36, y = .5 + Math.cos(a) * .54, z = Math.sin(a) * .57, l = .42 - Math.abs(i - 3) * .03; k.leaf(lk, [[0, y, z], [0, y + Math.cos(a) * l * .6, z + Math.sin(a) * l * .5 + .03], [0, y + Math.cos(a) * l, z + Math.sin(a) * l + .12]], .15, .45, [1, 0, 0]); }
      if (st === 'curly') for (let i = 0; i < 46; i++) { const y = 1 - i / 46 * 1.05, r = Math.sqrt(1 - y * y), a = i * 2.4, z = Math.sin(a) * r; if (z < -.5 && y < .72) continue; k.ball(i % 3 ? hr : mix(hr, h2, .6), [Math.cos(a) * r * .66, .5 + y * .6, z * .62 + .03], .155 + (i % 4) * .012, 4); }
      const drape = (len, n = 9) => { for (let i = 0; i < n; i++) { const a = -1.75 + i * 3.5 / (n - 1), x = Math.sin(a), z = Math.cos(a); lock([x * .5, .82, z * .42 + .02], [x * .72, .45, z * .62 + .08], [x * .68, .45 - len + (i % 2) * .07, z * .62 + .12], .19, .4); } };
      if (st === 'long') { cap(); bangs(6); drape(.85); } if (st === 'bob') { cap(); bangs(7); drape(.42); }
      if (st === 'pony') { cap(); bangs(5); k.ring(C(s.topC), .1, .04, [0, .95, .5], [.7, 0, 0]); k.tube(lk, [[0, .92, .46], [0, 1.12, .78], [0, .75, 1.02], [0, .2, .98]], t => .2 * Math.sin(PI * (.16 + .82 * t)), undefined, [0, 0, 1]); }
      if (st === 'braids') { cap(); bangs(5); for (const q of [-1, 1]) { for (let i = 0; i < 7; i++) k.ball(lk({}, i / 6), [q * (.6 + (i % 2) * .05), .48 - i * .12, .1 - i * .02], [.105, .095, .1], 4); k.ball(s.topC, [q * .62, -.33, -.03], [.07, .05, .07], 3).leaf(h2, [[q * .62, -.34, -.03], [q * .63, -.44, -.03], [q * .62, -.55, -.03]], .06, .9); } }
      if (st === 'mane') { for (let j = 0; j < 2; j++) for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2 + j * .16, x = Math.cos(a), y = Math.sin(a), l = .95 + j * .12 + (i % 2) * .05; k.leaf(j ? h2 : hr, [[x * .5, .5 + y * .46, .02 + j * .16], [x * .74, .5 + y * .7, .05 + j * .2], [x * l, .5 + y * l * .92, .2 + j * .25]], .16, .5); } for (let i = 0; i < 3; i++) lock([(i - 1) * .12, 1, -.1], [(i - 1) * .2, 1.2, -.24], [(i - 1) * .32, 1.22, -.46], .13, .7); }
      if (st === 'horse') for (let i = 0; i < 9; i++) { const a = -.5 + i * .33, y = .5 + Math.cos(a) * .57, z = Math.sin(a) * .6; i < 2 ? lock([0, y, z], [.04, y + .1, z - .2], [.1 - i * .16, y - .16, z - .3], .13, .5) : lock([0, y, z], [.2, y + .06, z + .08], [.36, y - .34, z + .12], .16, .5); }

      /* Hats and glasses */
      if (!wearing) return; const H1 = C(s.hatC), H2 = mix(H1, C('#ffffff'), .75), low = shade(s.hatC, .7), dome = (c, a, R, y, rot = 0) => k.add(new T.SphereGeometry(1, 28, 16, 0, PI * 2, 0, a), c, M([0, y, 0], [rot, 0, 0], R));
      if (s.hat === 'cap') { dome(H1, PI * .5, [.63, .5, .6], .78); k.tube(low, [[0, .82, -.42], [0, .84, -.75], [0, .76, -.98]], t => .46 * Math.sqrt(1 - t * t * .9), () => .03).ball(H2, [0, 1.28, 0], .05, 3).ball(H2, [0, 1, -.52], [.13, .13, .05], 5); }
      if (s.hat === 'beanie') { dome(p => mix(H1, low, edge(Math.sin(Math.atan2(p.x, p.z) * 14), .8) * .5), PI * .5, [.665, .62, .62], .76); k.ring(H2, .6, .085, [0, .78, 0], [PI / 2, 0, 0], [1.05, .98, 1]).ball(H2, [0, 1.42, 0], .13, 5); }
      if (s.hat === 'helmet') { dome(p => mix(H1, C('#ffffff'), edge(.11 - Math.abs(p.x))), PI * .56, [.72, .68, .7], .62, .28); k.tube(low, [[0, .98, -.5], [0, 1, -.72], [0, .95, -.86]], t => .48 * (1 - t * .15), () => .025); }
      if (s.hat === 'crown') { k.cyl(s.hatC, .4, .36, .16, [0, 1.09, 0], [0, 0, 0], [1, 1, .95]); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; k.cone(s.hatC, .13, .26, [Math.sin(a) * .36, 1.27, Math.cos(a) * .34], [0, a, 0], [1, 1, .4], 4).ball('#ffffff', [Math.sin(a) * .37, 1.42, Math.cos(a) * .35], .04, 3); } }
      if (s.hat === 'party') k.cone(p => edge(Math.sin(p.y * 30 + Math.atan2(p.x, p.z) * 2), .4) > .5 ? H1 : H2, .3, .75, [0, 1.38, 0], [0, 0, 0], [1, 1, 1], 24).ball(H2, [0, 1.76, 0], .1, 4);
      if (s.hat === 'witch') { k.cyl(H1, .92, .95, .05, [0, 1.0, 0], [-.05, 0, 0], [1, 1, 1], 32).tube(H1, [[0, .98, 0], [0, 1.4, .04], [.1, 1.75, .12], [.3, 1.92, .2]], t => .44 * (1 - t * .96), undefined, [0, 0, 1]).ring(H2, .4, .05, [0, 1.08, 0], [PI / 2, 0, 0]); }
      if (s.hat === 'tophat') k.cyl(H1, .72, .72, .05, [0, 1.02, 0], [0, 0, 0], [1, 1, 1], 32).cyl(H1, .46, .41, .62, [0, 1.33, 0], [0, 0, 0], [1, 1, 1], 28).cyl(H2, .425, .42, .12, [0, 1.1, 0], [0, 0, 0], [1, 1, 1], 28);
      if (s.hat === 'cowboy') { k.add(new T.CylinderGeometry(1, 1, .05, 36), H1, M([0, 1.02, 0], [0, 0, 0], [.92, 1, .74])); for (const q of [-1, 1]) k.tube(H1, [[q * .72, 1.02, -.5], [q * .92, 1.16, 0], [q * .72, 1.02, .5]], t => .12 * Math.sin(PI * (.1 + .8 * t)), () => .035, [q * .6, 1, 0]); k.tube(H1, [[0, 1, 0], [0, 1.2, 0], [0, 1.42, 0], [0, 1.46, 0]], t => .44 - t * .12 - (t > .9 ? (t - .9) * 3 : 0), undefined, [0, 0, 1]).ring(H2, .42, .045, [0, 1.1, 0], [PI / 2, 0, 0]); }
      if (s.hat === 'phones') { k.ring(H1, .68, .05, [0, .56, .04], [0, 0, 0], [1, 1, 1], PI); for (const q of [-1, 1]) k.cyl(H1, .2, .2, .13, [q * .69, .52, .04], [0, 0, PI / 2]).cyl(H2, .13, .13, .15, [q * .7, .52, .04], [0, 0, PI / 2]); }
      if (s.hat === 'flowers') for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, c = i % 3 === 0 ? H1 : i % 3 === 1 ? H2 : mix(H1, C('#ffe14a'), .6), x = Math.sin(a) * .54, z = Math.cos(a) * .5, y = .93 + Math.cos(a) * .06; for (let j = 0; j < 5; j++) { const b = j / 5 * PI * 2; k.ball(c, [x * 1.02 + Math.cos(b) * .075 * Math.cos(a), y + Math.sin(b) * .075, z * 1.02 - Math.cos(b) * .075 * Math.sin(a)], .06, 2); } k.ball('#ffc83c', [x * 1.1, y, z * 1.1], .045, 3); }
      if (s.hat === 'halo') k.ring(glow(s.hatC), .42, .045, [0, 1.6, .05], [PI / 2 - .15, 0, 0]);
      if (s.hat === 'bow') { for (const q of [-1, 1]) k.tube(H1, [[.0, 1.06, -.12], [q * .2, 1.16, -.12], [q * .4, 1.12, -.12]], t => .05 + .16 * t * (t > .9 ? .8 : 1), () => .06, [0, 0, 1]); k.ball(low, [0, 1.07, -.13], .085, 4); }
      const GC = s.glassC, g = s.glasses, pair = f => { for (const q of [-1, 1]) k.in(M([q * .265, .59, -.655], [.06, -q * .22, 0]), () => f(q)); }, arms = y => { for (const q of [-1, 1]) k.box(GC, .025, .035, .55, [q * .61, y, -.3], [0, q * .28, 0]); }, bridge = () => k.box(GC, .14, .03, .03, [0, .62, -.7]);
      if (g === 'round') { pair(() => k.ring(GC, .2, .025)); bridge(); arms(.6); }
      if (g === 'shades') { pair(() => k.tube(GC, [[-.23, .03, 0], [0, 0, -.02], [.23, .03, 0]], t => .06 + .12 * Math.sin(PI * (.12 + .76 * t)), () => .03, [0, 0, 1]).box('#ffffff', .03, .14, .01, [-.09, .03, -.045], [0, 0, -.5])); bridge(); arms(.64); }
      if (g === 'heart') { pair(() => { for (const q of [-1, 1]) k.ball(GC, [q * .075, .05, 0], [.115, .12, .035], 5); k.cone(GC, .185, .25, [0, -.085, 0], [PI, 0, 0], [1, 1, .18], 16); }); bridge(); arms(.62); }
      if (g === 'visor') k.add(new T.CylinderGeometry(.74, .72, .25, 40, 1, true, PI * .62, PI * .76), p => mix(C(GC), C('#ffffff'), edge(.02 - Math.abs(p.y - .65)) * .7), M([0, .6, .0], [0, 0, 0], [1, 1, 1.02]));
      if (g === 'patch') { k.in(M([.265, .59, -.64], [.06, -.24, 0]), () => k.ball(GC, [0, 0, 0], [.2, .21, .05], 7)); k.ring(GC, .625, .018, [0, .66, 0], [PI / 2, .3, 0], [1.05, .98, 1]); }
      if (g === 'mono') k.in(M([.265, .59, -.655], [.06, -.22, 0]), () => k.ring('#ffc83c', .2, .024).tube('#ffc83c', [[.19, -.05, 0], [.26, -.35, .1], [.2, -.62, .16]], () => .01));
      if (g === 'goggles') { for (const q of [-1, 1]) k.in(M([q * .2, .92, -.5], [.75, -q * .25, 0]), () => k.ring(GC, .16, .05).ball('#8ae0ff', [0, 0, 0], [.15, .15, .04], 6)); k.ring(GC, .6, .035, [0, .86, .02], [PI / 2 - .1, 0, 0], [1.02, .93, 1]); }
    });
    return k.done();
  }

  /* ---------- Tail: base at 0,0,0, rising behind ---------- */
  function tail(s) {
    const k = shapes(), z = { m: 1, s: .72, l: 1.28, xl: 1.6 }[s.tailSize], main = C(s.main), tc = C(s.tailC), coat = COAT[s.coat], mk = C(s.mark), ty = s.tail; if (ty === 'none') return k.ball(main, [0, 0, -.1], .02, 1).done();
    const c = (p, t) => { let b = s.coat === 'none' || s.coat === 'back' || s.coat === 'fade' ? main : mix(main, mk, coat(p, p.y, false, 0)); return { none: b, tip: mix(b, tc, edge(t - .68 + Math.sin(Math.atan2(p.x, p.z) * 5) * .03, .03)), rings: mix(b, tc, edge(Math.sin(t * 25 - 1.2), .25)), stripe: mix(b, tc, edge(.45 - Math.abs(Math.atan2(p.x, p.z + .3 - p.y * .2)), .12)), fade: mix(b, tc, sm(clamp((t - .15) / .7, 0, 1))), all: tc }[s.tailPat]; };
    const fat = (r, a = .13, e = .75) => t => r * z * Math.pow(Math.sin(PI * (a + (1 - a) * .995 * t)), e), T_ = (pts, w, h, up = [1, 0, 0], n = 48, col = c) => k.tube(col, pts.map(p => p.map(v => v * z)), w, h, up, n, 22);
    if (ty === 'bushy') T_([[0, 0, -.05], [.12, .08, .4], [.5, .42, .66], [.78, .98, .56], [.72, 1.32, .4]], fat(.31));
    if (ty === 'wolf') T_([[0, 0, -.05], [.06, -.02, .4], [.25, .12, .75], [.42, .5, .92]], fat(.22));
    if (ty === 'thin') T_([[0, 0, -.05], [.12, .05, .42], [.5, .45, .62], [.62, .95, .5], [.95, 1.25, .5]], t => .078 * z * Math.sqrt(1 - Math.pow(t, 9) * .99));
    if (ty === 'tuft') { T_([[0, 0, -.05], [.12, .02, .42], [.5, .4, .62], [.66, .95, .5]], () => .055 * z, undefined, undefined, 34, (p, t) => c(p, t * .5)); for (let i = 0; i < 5; i++) { const a = i * 1.257; k.leaf(tc, [[.64 * z, .88 * z, .5 * z], [(.68 + Math.cos(a) * .1) * z, 1.06 * z, (.48 + Math.sin(a) * .1) * z], [.74 * z, 1.32 * z, .44 * z]], .1 * z, .8); } }
    if (ty === 'puff') { const w = s.tailPat === 'all' ? tc : main; for (let i = 0; i < 15; i++) { const y = 1 - i / 14 * 2, r = Math.sqrt(1 - y * y), a = i * 2.4; k.ball(w, [Math.cos(a) * r * .15 * z, .08 + y * .15 * z, .12 + Math.sin(a) * r * .15 * z], .17 * z, 4); } }
    if (ty === 'stub') T_([[0, 0, -.05], [0, .16, .12], [0, .42, .22]], fat(.15), fat(.09));
    if (ty === 'curl') T_([[0, 0, -.05], [.05, .3, .34], [.1, .72, .4], [.14, .95, .14], [.18, .74, -.08], [.2, .52, .06]], fat(.225, .16));
    if (ty === 'plume') T_([[0, 0, -.05], [0, .2, .5], [.0, .85, .72], [0, 1.45, .55], [.0, 1.72, .85], [0, 1.5, 1.08]], fat(.36), fat(.3));
    if (ty === 'lizard' || ty === 'spiked') { const pts = [[0, 0, -.12], [.05, -.12, .4], [.3, -.1, .85], [.72, .25, 1.05], [.9, .72, .95]]; T_(pts, t => .24 * z * Math.pow(1 - t * .97, .85)); if (ty === 'spiked') { const cv = new T.CatmullRomCurve3(pts.map(p => V(...p).multiplyScalar(z))); for (let i = 1; i < 9; i++) { const p = cv.getPoint(i / 9), r = .24 * z * Math.pow(1 - i / 9 * .97, .85); k.cone(s.horn, .07 * z, .2 * z, [p.x, p.y + r + .05 * z, p.z + r * .3], [.5, 0, -i * .04], [.6, 1, 1], 6); } k.leaf(s.horn, [[.86 * z, .62 * z, .97 * z], [.93 * z, .82 * z, .93 * z], [.92 * z, 1.05 * z, .85 * z]], .15 * z, .3); } }
    if (ty === 'shark') { T_([[0, 0, -.12], [0, .0, .35], [0, .16, .75], [0, .3, 1]], t => .2 * z * (1 - t * .75), t => .2 * z * (1 - t * .7)); for (const [y, zz, w] of [[.95, 1.32, .19], [-.12, 1.28, .14]]) k.leaf(c({ x: 0, y: 0, z: 1 }, .9), [[0, .26 * z, .86 * z], [0, (.26 + (y - .26) * .55) * z, 1.02 * z], [0, y * z, zz * z]], w * z, .22, [1, 0, 0]); }
    if (ty === 'otter') T_([[0, 0, -.12], [.05, -.05, .4], [.28, .08, .8], [.5, .42, 1]], t => .17 * z * Math.pow(1 - t * t * .97, .6), t => .13 * z * Math.pow(1 - t * t * .97, .6));
    if (ty === 'horse') for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .1 + (i % 3) * .05; k.leaf(c, [[0, 0, 0], [Math.cos(a) * r * z, .14 * z, .34 * z], [Math.cos(a) * r * 1.5 * z, -.12 * z, (.55 + Math.sin(a) * r) * z], [Math.cos(a) * r * z, -.55 * z, (.5 + Math.sin(a) * r) * z]], .13 * z, .7); }
    if (ty === 'fan') for (let i = -3; i < 4; i++) k.leaf(c, [[0, 0, -.03], [i * .12 * z, .26 * z, (.4 - Math.abs(i) * .02) * z], [i * .25 * z, (.62 - Math.abs(i) * .06) * z, (.72 - Math.abs(i) * .03) * z]], .15 * z, .25);
    if (ty === 'paddle') T_([[0, 0, -.1], [0, .02, .35], [0, .16, .75], [0, .42, 1.05]], t => .29 * z * Math.pow(Math.sin(PI * (.1 + .88 * t)), .6), t => .06 * z);
    if (ty === 'two' || ty === 'nine') { const n = ty === 'two' ? 2 : 9; for (let i = 0; i < n; i++) { k.part=5+i; const a = (i - (n - 1) / 2) * (n === 2 ? 1.1 : .3), x = Math.sin(a), y = Math.cos(a); T_([[0, 0, -.05], [x * .3, y * .22, .36], [x * .85, y * .7, .55], [x * 1.12, y * 1.15 + .05, .42 + (i % 2) * .12], [x * 1.1, y * 1.45 + .1, .3 + (i % 2) * .12]], fat(n === 2 ? .27 : .17), undefined, [0, 0, 1], n === 2 ? 30 : 20); } }
    return k.done();
  }

  /* ---------- Body and limbs, at the sizes the ragdoll uses: hips at 0,0,0, shoulders .56 up, limbs pointing +y from the joint ---------- */
  const BUILD = { avg: [.3, .31, .27, .32, 1], small: [.26, .27, .24, .27, .88], slim: [.23, .22, .21, .28, .78], curvy: [.36, .3, .23, .31, .92], chunky: [.4, .46, .42, .38, 1.22], buff: [.29, .28, .3, .44, 1.35] };
  function dress(s) {
    const T1 = C(s.topC), T2 = C(s.topC2), P1 = C(s.pantsC), stripes = v => edge(Math.sin(v), .5), t = s.top, full = t === 'race' || t === 'over';
    return {
      body(p) { const { x, y, z } = p, a = Math.abs(x), front = z < 0;
        if (t === 'race') return mix(mix(T1, T2, edge(.05 - a, .01) * (front ? 1 : 0)), T2, edge(.03 - Math.abs(y - .1)));
        if (t === 'over') { const bib = front ? edge(.17 - a) * edge(.42 - y) : edge(.13 - a) * edge(.36 - y), strap = edge(.045 - Math.abs(a - .15)) * edge(y - .3), o = Math.max(edge(.16 - y), bib, strap); return mix(T2, T1, o); }
        if (s.pants !== 'none' && y < .06) return P1;
        if (t === 'none') return null; if (t === 'harness') return edge(.03 - Math.abs(a - .02 - Math.max(0, y - .3) * .7)) * edge(y - .3) + edge(.032 - Math.abs(y - .3)) > .5 ? T1 : null;
        if (y < -.07) return null; if (t === 'tank') return y < .44 || Math.abs(a - .15) < .05 && y < .6 ? T1 : null;
        if (t === 'jacket') return front && a < .1 + y * .06 ? null : mix(T1, T2, edge(.025 - Math.abs(y - .05)));
        if (t === 'stripe') return mix(T1, T2, stripes(y * 42)); if (t === 'hoodie') return mix(T1, T2, front ? edge(.012 - Math.abs(Math.hypot(a, y - .18) - .15)) * edge(.2 - y) : 0); return y < .6 ? T1 : null; },
      arm(y) { return t === 'tee' ? (y < .2 ? T1 : null) : t === 'stripe' ? mix(T1, T2, stripes(y * 42)) : t === 'over' ? (y < .2 ? T2 : null) : t === 'hoodie' || t === 'jacket' ? T1 : t === 'race' ? mix(T1, T2, edge(.03 - Math.abs(y - .1))) : null; },
      hand(y) { return t === 'stripe' ? (y < .1 ? mix(T1, T2, stripes(y * 42)) : null) : t === 'hoodie' || t === 'jacket' || t === 'race' ? (y < .16 ? T1 : y < .2 ? T2 : null) : null; },
      thigh(y) { return full ? T1 : { shorts: y < .34 ? P1 : null, long: P1, leggings: mix(P1, T2, stripes(y * 38)) }[s.pants] || null; },
      shin(y) { return full ? (y < .33 ? T1 : null) : { long: y < .34 ? P1 : null, leggings: y < .36 ? mix(P1, T2, stripes(y * 38 + 1)) : null }[s.pants] || null; }
    };
  }
  function body(s) {
    const k = shapes(), [hip, bel, waist, chest] = BUILD[s.build], main = C(s.main), sec = C(s.second), mk = C(s.mark), coat = COAT[s.coat], wear = dress(s), N = C(s.neckC), W = C(s.wing);
    const R = [hip * .62, hip, bel, waist, (waist + chest) / 2, chest, chest * .86, .2, .1], wf = t => { const f = t * (R.length - 1), i = Math.min(R.length - 2, Math.floor(f)); return lerp(R[i], R[i + 1], sm(f - i) * .5 + (f - i) * .5) * (t < .02 ? .5 : 1); };
    const furAt = p => { const a = Math.abs(p.x), lit = s.belly === 'none' ? 0 : edge(-.02 - p.z, .03) * edge(.17 + (.35 - Math.abs(p.y - .25)) * .12 - a) * edge(p.y - .02, .04); let c = mix(main, s.face === 'split' ? mk : mk, Math.max(s.face === 'split' ? edge(p.x, .01) : 0, s.coat === 'none' ? 0 : coat(p, p.y, false, 0))); c = mix(c, sec, lit); return s.belly === 'ridge' && lit > .5 ? c.map(v => v * (1 - .22 * edge(Math.sin(p.y * 62) - .55, .3))) : c; };
    k.tube(p => wear.body(p) || furAt(p), [[0, -.17, 0], [0, .1, s.build === 'chunky' ? -.03 : 0], [0, .4, 0], [0, .72, 0]], wf, t => wf(t) * .82, [0, 0, 1], 64, 48);
    if (s.top === 'hoodie') k.ring(C(s.topC), .24, .085, [0, .6, .06], [PI / 2 - .3, 0, 0], [1.1, 1.05, 1]); if (s.top === 'race') k.ring(C(s.topC2), .2, .035, [0, .63, 0], [PI / 2, 0, 0]);
    if (s.top === 'jacket') for (const q of [-1, 1]) k.leaf(C(s.topC2), [[q * .15, .6, -.12], [q * .15, .45, -.27], [q * .1, .3, -.29]], .06, .4);
    if (s.top === 'harness') k.ring('#d8dce8', .05, .014, [0, .3, -waist * .82 - .02], [.1, 0, 0]);
    if (s.fluff !== 'none') { const e = s.fluff === 'lots' ? 1.35 : 1, r = chest * .8; for (let j = 0; j < (e > 1 ? 3 : 2); j++) for (let i = -2; i < 3; i++) k.leaf(sec, [[i * .06, .64 - j * .1, -.1], [i * .085 * e, .54 - j * .11, -r * .95 - .03], [i * .07 * e, .37 - j * .11 + Math.abs(i) * .05, -r - .07 * e]], .085 * e, .5); if (e > 1) for (let i = 0; i < 10; i++) { const a = -2.2 + i * .49; k.leaf(sec, [[Math.sin(a) * .14, .66, Math.cos(a) * .14], [Math.sin(a) * .32, .6, Math.cos(a) * .3], [Math.sin(a) * .43, .46, Math.cos(a) * .4]], .13, .5); } }
    if (s.wings !== 'none') for (const q of [-1, 1]) { const w = s.wings, P = (x, y, z) => [q * x, y, z];
      if (w === 'feather' || w === 'tiny') { const e = w === 'tiny' ? .5 : 1; for (let i = 0; i < 7; i++) { const a = 1.0 - i * .27, l = (1.15 - i * .09) * e; k.leaf((p, t) => mix(W, mix(W, C('#ffffff'), .55), edge(t - .72, .1)), [P(.1, .5, .2), P(.1 + Math.cos(a) * l * .5, .55 + Math.sin(a) * l * .5 + .08 * e, .34 + i * .012), P(.1 + Math.cos(a) * l, .5 + Math.sin(a) * l, .42 + i * .02)], .15 * e + .02, .22); } }
      if (w === 'bat') { const F = [[1.2, 1.12], [1.32, .55], [1.08, .06], [.7, -.12]], r = P(.1, .5, .2); for (let i = 0; i < 4; i++) k.tube(shade(s.wing, .62), [r, P(.42, .88 - i * .1, .34), P(F[i][0], F[i][1], .42)], t => .034 * (1 - t * .7)); const tri = [], n = 8, mid = P(.42, .82, .35); const pt = (i, u, v) => { const a = F[i], b = F[i + 1], sag = 1 - .28 * Math.sin(PI * u), x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u); return [q * lerp(.26, lerp(.42, x, sag), v), lerp(.55, lerp(.7, y, sag), v), .34 + v * .06]; }; for (let i = 0; i < 3; i++) for (let j = 0; j < n; j++) for (let v = 0; v < 3; v++) { const A = pt(i, j / n, v / 3), B = pt(i, (j + 1) / n, v / 3), Cc = pt(i, j / n, (v + 1) / 3), D = pt(i, (j + 1) / n, (v + 1) / 3), th = .012; for (const d of [-th, th]) { const f = z => [z[0], z[1], z[2] + d], front = (d < 0) !== (q > 0); tri.push(...(front ? [A, B, Cc, B, D, Cc] : [A, Cc, B, B, Cc, D]).flatMap(f)); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(tri, 3)); g.computeVertexNormals(); k.add(g, W); k.cone(s.horn, .035, .14, P(1.22, 1.2, .42), [0, 0, -q * .3]); }
      if (w === 'moth') for (const [a, l, r] of [[.62, 1.15, .36], [-.42, .8, .28]]) k.tube((p, t) => { const d = Math.hypot(Math.abs(p.x) - .1 - Math.cos(a) * l * .66, p.y - .45 - Math.sin(a) * l * .66); return d < .09 ? C('#1c1420') : d < .15 ? C('#ffffff') : mix(W, shade(s.wing, .6), edge(t - .86, .04)); }, [P(.1, .45, .2), P(.1 + Math.cos(a) * l * .5, .45 + Math.sin(a) * l * .5, .32), P(.1 + Math.cos(a) * l, .45 + Math.sin(a) * l, .36)], t => r * Math.pow(Math.sin(PI * (.06 + .93 * t)), .6) * (.55 + .6 * t), () => .02, [0, 0, 1], 30, 28); }
    const nk = s.neck, front = -.25;
    if (nk === 'collar' || nk === 'spike') { k.ring(N, .235, .038, [0, .61, -.01], [PI / 2 + .12, 0, 0], [1.02, 1, 1.25]); if (nk === 'collar') k.cyl('#ffc83c', .075, .075, .025, [0, .5, front - .06], [PI / 2 - .1, 0, 0]); else for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; k.in(M([0, .6, 0], [0, -a, 0]), () => k.cone('#e8ecf4', .035, .13, [0, -.03 * Math.cos(a), -.33], [-PI / 2, 0, 0])); } }
    if (nk === 'bandana') { k.ring(N, .25, .06, [0, .6, 0], [PI / 2 + .15, 0, 0]); k.tube(p => { const [d] = dots(p.x * 11, p.y * 11, 2.3); return mix(N, C('#ffffff'), edge(.2 - d, .1)); }, [[0, .62, front - .0], [0, .46, front - .12], [0, .24, front - .1]], t => .25 * (1 - t * .97), () => .035, [0, 0, 1]); }
    if (nk === 'scarf') { k.ring(p => mix(N, C('#ffffff'), edge(Math.sin(Math.atan2(p.x, p.z) * 9), .4) * .8), .26, .1, [0, .6, 0], [PI / 2 + .1, 0, 0]); k.tube((p, t) => mix(N, C('#ffffff'), edge(Math.sin(t * 22), .4) * .8), [[.14, .58, front], [.2, .4, front - .12], [.17, .1, front - .12]], () => .085, () => .035, [0, 0, 1]); }
    if (nk === 'bowtie') { for (const q of [-1, 1]) k.cone(N, .12, .2, [q * .1, .55, front - .08], [0, 0, q * PI / 2], [1, 1, .4], 12); k.ball(N.map(v => v * .7), [0, .55, front - .09], .05, 3); }
    if (nk === 'tie') k.ball(N, [0, .56, front - .07], [.06, .05, .04], 3).tube(N, [[0, .55, front - .08], [0, .35, front - .13], [0, .08, front - .1]], t => .05 + .06 * t - (t > .85 ? (t - .85) * .7 : 0), () => .02, [0, 0, 1]);
    if (nk === 'lei') for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; k.ball(i % 2 ? N : mix(N, C('#ffffff'), .7), [Math.sin(a) * .3, .58 - Math.max(0, Math.cos(a)) * .15, -Math.cos(a) * .3], [.09, .08, .09], 2); }
    return k.done();
  }
  function limbs(s) {
    const g = BUILD[s.build][4], main = C(s.main), sec = C(s.second), mk = C(s.mark), coat = COAT[s.coat], wear = dress(s), out = {};
    const beast = ['unicorn', 'horse', 'cow', 'deer', 'goat', 'ram', 'zebra'].includes(s.species), claw = ['dragon', 'visor', 'shark'].includes(s.muzzle) || s.species === 'dino', bird = s.muzzle === 'beak' || s.muzzle === 'bill';
    for (const [n, l, r0, r1, end, sock] of [['arm', .29, .125, .105, 0, 9], ['hand', .3, .105, .09, .145, s.paws === 'long' ? .02 : .19], ['thigh', .46, .165, .125, 0, 9], ['shin', .43, .125, .1, .15, s.paws === 'long' ? .06 : .27]]) {
      const k = shapes(), pc = s.paws === 'none' ? null : s.paws === 'light' ? sec : mk, foot = n === 'shin', off = n === 'hand' ? .29 : n === 'thigh' ? .1 : foot ? .5 : 0;
      const fur = (p, t) => { const q = { x: p.x + .3, y: p.y + off, z: p.z }; let c = bird && foot ? C(s.nose) : s.coat === 'none' || s.coat === 'back' ? main : mix(main, mk, s.coat === 'tiger' ? edge(Math.sin((p.y + off) * 32) - .3, .3) : COAT[s.coat](q, p.y, true, s.coat === 'fade' ? (p.y + off) / (n === 'arm' || n === 'hand' ? .6 : .9) : 0)); if (end && pc) c = mix(c, pc, edge(p.y - sock, .015)); return c; }, col = (p, t) => wear[n](p.y) || fur(p, t);
      k.tube(col, [[0, -r0 * .9 * g, 0], [0, 0, 0], [0, l * .5, 0], [0, l, 0], [0, l + r1 * .9 * g, 0]], t => { const e = t < .2 ? Math.sqrt(1 - ((.2 - t) / .2) ** 2) : t > .8 ? Math.sqrt(Math.max(0, 1 - ((t - .8) / .2) ** 2)) : 1; return lerp(r0, r1, t) * g * e; }, undefined, [0, 0, 1], 22, 14);
      if (end) {
        const e = end * (.75 + g * .25), pads = C(s.inner), tc = bird && foot ? C(s.nose) : beast ? C('#33201a') : null, pf = tc ? () => tc : p => fur({ x: p.x, y: Math.max(p.y, sock + .1), z: p.z }, 1);
        if (foot) { k.ball(pf, [0, l + .015, .1], [e * .95, e * .68, e * 1.5], 7); if (!beast) for (const i of [-1, 0, 1]) { k.ball(pf, [i * e * .55, l + .035, .1 + e * 1.25], [e * .38, e * .42, e * .42], 4); if (claw || bird) k.cone('#fff4dc', .028, .1, [i * e * .55, l + .05, .1 + e * 1.7], [PI / 2, 0, 0]); } if (!beast && !bird) k.ball(pads, [0, l + .015 + e * .52, .08], [e * .5, e * .2, e * .6], 4); }
        else { k.ball(pf, [0, l + .02, 0], [e, e * 1.05, e * .92], 7); if (!beast) for (const i of [-1, 0, 1]) { k.ball(pf, [i * e * .55, l + .02 + e * .85, -.01], e * .37, 4); if (claw) k.cone('#fff4dc', .024, .09, [i * e * .55, l + .02 + e * 1.35, -.01]); } }
      }
      out[n] = k.done();
    }
    return out;
  }

  /* ---------- Poses: hips, then where each joint is, matching the ragdoll's joint lengths ---------- */
  const STAND = { shoulder: [.27, .53, 0], elbow: [.43, .3, .02], hand: [.5, .02, -.08], hip: [.15, 0, 0], knee: [.19, -.44, -.03], foot: [.2, -.87, 0] };
  const SEAT = { shoulder: [.27, .5, -.02], elbow: [.44, .36, -.24], hand: [.22, .42, -.46], hip: [.15, .02, 0], knee: [.25, .1, -.44], foot: [.25, .0, -.84] };
  // Turn a limb to point from a to b, keeping toes and knees facing sensibly
  function limbMatrix(a, b, m = new T.Matrix4()) { const Y = b.clone().sub(a).normalize(), X = Math.abs(Y.x) > .9 ? V(0, 0, 1) : V(1, 0, 0), Z = V().crossVectors(X, Y).normalize(); X.crossVectors(Y, Z); return m.makeBasis(X, Y, Z).setPosition(a); }
  // Body, arms and legs as one piece, held in a pose
  function assemble(g, pose) {
    const k = shapes().geo(g.body, new T.Matrix4());
    for (const q of [-1, 1]) { const P = n => V(pose[n][0] * q, pose[n][1], pose[n][2]); for (const [n, a, b] of [['arm', 'shoulder', 'elbow'], ['hand', 'elbow', 'hand'], ['thigh', 'hip', 'knee'], ['shin', 'knee', 'foot']]) k.geo(g.limbs[n], limbMatrix(P(a), P(b))); }
    return k.done();
  }
  function build(s) { return { head: head(s), tail: tail(s), body: body(s), limbs: limbs(s) }; }

  // The description in the form setHero in index.html takes, for the kart and the ragdoll. They throw shapes away when done, so each asks for its own
  function asHero(s) {
    let g = null; const all = () => g || (g = build(s)), copy = q => q.clone();
    return { fur: s.main, pale: s.second, inner: s.inner, tip: s.tailC, kart: s.kart, trim: s.trim, shirt: s.topC, cap: 0,
      head: () => copy(all().head), tailShape: () => copy(all().tail), body: () => copy(all().body), limbs: () => { const l = all().limbs; return Object.fromEntries(Object.keys(l).map(k => [k, copy(l[k])])); },
      torso: () => { const t = assemble(all(), SEAT); return t.applyMatrix4(M([0, .74, .36])); } };
  }

  return { O, COLORS, NAMED, build, assemble, STAND, SEAT, asHero, SPECIES: S, KEYS, clean, fromSpecies, encode, decode };
};
