import type { CardDef, ItemDef, NpcDef, PetDef, RelicDef, Text } from '@lj/engine';
import { t } from './lib.ts';

const EARTH = ['thailand', 'japan', 'global'];
export const items: ItemDef[] = [
  { id: 'coffee', kind: 'food', name: t('กาแฟเย็น', 'Iced coffee'), desc: t('พลังงาน +14 ความเครียด +2', 'Energy +14, stress +2'), price: 350, shop: 'shop', fx: { energy: 14, stress: 2 }, tag: 'food' },
  { id: 'mango', kind: 'food', name: t('ข้าวเหนียวมะม่วง', 'Mango sticky rice'), desc: t('ความสุข +8', 'Happiness +8'), price: 450, shop: 'shop', worlds: ['thailand'], fx: { happiness: 8, energy: 5 }, tag: 'food' },
  { id: 'bento', kind: 'food', name: t('เบนโตะทำมือ', 'Handmade bento'), desc: t('พลังงาน +10 สุขภาพ +4', 'Energy +10, health +4'), price: 500, shop: 'shop', worlds: ['japan'], fx: { energy: 10, health: 4, happiness: 3 }, tag: 'food' },
  { id: 'croissant', kind: 'food', name: t('ครัวซองต์เนยสด', 'Butter croissant'), desc: t('ความสุข +9', 'Happiness +9'), price: 420, shop: 'shop', worlds: ['global'], fx: { happiness: 9, energy: 5 }, tag: 'food' },
  { id: 'spacefood', kind: 'food', name: t('ต้มยำหลอดบีบ', 'Tom yum in a tube'), desc: t('พลังงาน +16', 'Energy +16'), price: 450, shop: 'shop', worlds: ['space'], fx: { energy: 16, happiness: 4 }, tag: 'food' },
  { id: 'medicine', kind: 'care', name: t('ชุดยาสามัญ', 'Medicine kit'), desc: t('สุขภาพ +16', 'Health +16'), price: 1300, shop: 'shop', fx: { health: 16 } },
  { id: 'soap', kind: 'care', name: t('ชุดอาบน้ำพกพา', 'Travel wash kit'), desc: t('สุขอนามัย +35 โดยไม่เสียแอ็กชัน', 'Hygiene +35 without using an action'), price: 600, shop: 'shop', fx: { hygiene: 35 } },
  { id: 'tea', kind: 'care', name: t('ชาผ่อนคลาย', 'Calming tea'), desc: t('ความเครียด −14', 'Stress −14'), price: 700, shop: 'shop', fx: { stress: -14 }, tag: 'food' },
  { id: 'book', kind: 'gift', name: t('หนังสือดีๆ สักเล่ม', 'A good book'), desc: t('ของขวัญ หรืออ่านเอง ปัญญา +2', 'A gift, or read it: intelligence +2'), price: 800, shop: 'shop', fx: { intelligence: 2, happiness: 2 }, tag: 'book' },
  { id: 'flowers', kind: 'gift', name: t('ช่อดอกไม้', 'Bunch of flowers'), desc: t('ของขวัญคลาสสิก', 'A classic gift'), price: 700, shop: 'shop', tag: 'flower' },
  { id: 'toy', kind: 'gift', name: t('ของเล่นสะสม', 'Collector toy'), desc: t('ของขวัญสำหรับคนใจเด็ก', 'For the young at heart'), price: 900, shop: 'shop', tag: 'toy' },
  { id: 'scarf', kind: 'gift', name: t('ผ้าทอมือ', 'Handwoven scarf'), desc: t('ของขวัญสำหรับคนมีสไตล์', 'For people with style'), price: 1200, shop: 'shop', tag: 'craft' },
  { id: 'gadget', kind: 'gift', name: t('แกดเจ็ตจิ๋ว', 'Tiny gadget'), desc: t('ของขวัญสำหรับคนชอบเทคโนโลยี', 'For lovers of technology'), price: 1500, shop: 'shop', tag: 'tech' },
  { id: 'glowjar', kind: 'gift', name: t('โหลหิ่งห้อย', 'Jar of glow'), desc: t('ของขวัญจากดินแดนลึกลับ', 'A gift from the Mystery Lands'), price: 500, shards: 1, shop: 'bazaar', worlds: ['mystery'], tag: 'magic' },
  { id: 'ring', kind: 'ring', name: t('แหวนหมั้น', 'Engagement ring'), desc: t('ใช้ขอแต่งงานกับคนที่คบอยู่', 'For proposing to the one you are dating'), price: 9000, shop: 'shop', worlds: EARTH },
  { id: 'starring', kind: 'ring', name: t('แหวนฝุ่นดาว', 'Stardust ring'), desc: t('ใช้ขอแต่งงาน ทำจากอุกกาบาต', 'For proposing. Made from a meteorite.'), price: 5000, shop: 'bazaar' },
  { id: 'bike', kind: 'vehicle', name: t('จักรยาน', 'Bicycle'), desc: t('ระยะเดิน +1', 'Reach +1'), price: 3500, shop: 'shop', mods: { reach: 1 }, score: 1 },
  { id: 'scooter', kind: 'vehicle', name: t('สกู๊ตเตอร์', 'Scooter'), desc: t('ระยะเดิน +2', 'Reach +2'), price: 14000, shop: 'shop', worlds: EARTH, mods: { reach: 2 }, score: 2 },
  { id: 'car', kind: 'vehicle', name: t('รถยนต์ไฟฟ้า', 'Electric car'), desc: t('ระยะเดิน +3 ค่าเดินทาง −15%', 'Reach +3, travel −15%'), price: 48000, shop: 'shop', worlds: EARTH, mods: { reach: 3, travelCost: 0.85 }, score: 5 },
  { id: 'sports', kind: 'vehicle', name: t('รถสปอร์ต', 'Sports car'), desc: t('ระยะเดิน +4 และความสุข +2 ต่อรอบ', 'Reach +4, happiness +2 each round'), price: 130000, shop: 'shop', worlds: ['japan', 'global'], mods: { reach: 4, happyDrift: 2 }, score: 12 },
  { id: 'glider', kind: 'vehicle', name: t('ปีกร่อนใบไม้', 'Leaf glider'), desc: t('ระยะเดิน +4', 'Reach +4'), price: 20000, shards: 6, shop: 'bazaar', worlds: ['mystery'], mods: { reach: 4 }, score: 8 },
  { id: 'rover', kind: 'vehicle', name: t('รถโรเวอร์ส่วนตัว', 'Private rover'), desc: t('ระยะเดิน +3 สำรวจได้ผลขึ้น 15%', 'Reach +3, exploring 15% better'), price: 42000, shop: 'shop', worlds: ['space'], mods: { reach: 3, explore: 1.15 }, score: 9 },
  { id: 'laptop', kind: 'gear', name: t('แล็ปท็อปตัวแรง', 'Powerful laptop'), desc: t('เรียนเร็วขึ้น 10% ผลงาน +8%', 'Study 10% faster, performance +8%'), price: 12000, shop: 'shop', mods: { study: 1.1, perf: 1.08 } },
  { id: 'boots', kind: 'gear', name: t('รองเท้านักสำรวจ', "Explorer's boots"), desc: t('สำรวจได้ผลขึ้น 20%', 'Exploring 20% better'), price: 9000, shop: 'shop', mods: { explore: 1.2 } },
  { id: 'compass', kind: 'gear', name: t('เข็มทิศที่ชี้หาเรื่อง', 'Compass that points to trouble'), desc: t('สำรวจได้ผลขึ้น 25% และโชคดีขึ้น 10%', 'Exploring 25% better and 10% more luck'), price: 6000, shards: 5, shop: 'bazaar', worlds: ['mystery'], mods: { explore: 1.25, eventLuck: 1.1 }, score: 6 },
  { id: 'watch', kind: 'luxury', name: t('นาฬิกาหรู', 'Luxury watch'), desc: t('ของสะสม คะแนน +8', 'Collectible, +8 points'), price: 38000, shop: 'shop', worlds: ['japan', 'global'], score: 8 },
  { id: 'guitar', kind: 'luxury', name: t('กีตาร์วินเทจ', 'Vintage guitar'), desc: t('ของสะสม คะแนน +5', 'Collectible, +5 points'), price: 16000, shop: 'shop', worlds: EARTH, score: 5 },
  { id: 'alienart', kind: 'luxury', name: t('ประติมากรรมต่างดาว', 'Alien sculpture'), desc: t('ของสะสม คะแนน +12 ขยับเองตอนไม่มีใครมอง', 'Collectible, +12 points. Moves when nobody looks.'), price: 24000, shop: 'bazaar', worlds: ['space'], score: 12 },
];

const r = (id: string, world: string, rarity: 1 | 2 | 3, name: Text, desc: Text): RelicDef => ({ id, world, rarity, name, desc, value: [0, 3500, 8000, 20000][rarity]! });
export const relics: RelicDef[] = [
  r('th-amulet', 'thailand', 1, t('ลูกประคำไม้จันทน์', 'Sandalwood beads'), t('หอมทุกครั้งที่ฝนตก', 'They smell sweet whenever it rains.')), r('th-kite', 'thailand', 1, t('ว่าวจุฬาเก่า', 'Old chula kite'), t('ยังบินได้ ถ้ามีคนกล้าวิ่ง', 'It still flies, for anyone willing to run.')), r('th-bowl', 'thailand', 1, t('ชามเบญจรงค์', 'Benjarong bowl'), t('ห้าสี ห้าเรื่องเล่า', 'Five colours, five stories.')),
  r('th-boat', 'thailand', 2, t('หัวเรือสุพรรณจำลอง', 'Model of a royal prow'), t('ช่างแกะอยู่สามปี', 'Three years of carving.')), r('th-bell', 'thailand', 2, t('ระฆังทะเลหมอก', 'Bell of the mist'), t('ตีแล้วหมอกเปิดทาง', 'Ring it and the mist makes way.')), r('th-map', 'thailand', 3, t('แผนที่ใต้ฐานเจดีย์', 'Map from under the chedi'), t('เส้นทางหนึ่งในนั้นไม่มีอยู่บนโลก', 'One of its roads is not on this Earth.')),
  r('jp-doll', 'japan', 1, t('ตุ๊กตาโคเคชิ', 'Kokeshi doll'), t('ยิ้มมาแล้วสองร้อยปี', 'Two hundred years of smiling.')), r('jp-cup', 'japan', 1, t('ถ้วยซ่อมทอง', 'Cup mended with gold'), t('รอยแตกคือส่วนที่สวยที่สุด', 'The cracks are the best part.')), r('jp-fan', 'japan', 1, t('พัดฤดูใบไม้ร่วง', 'Autumn fan'), t('พัดแล้วได้กลิ่นใบไม้', 'It smells of leaves.')),
  r('jp-robot', 'japan', 2, t('หุ่นยนต์สังกะสีรุ่นแรก', 'First tin robot'), t('ยังเดินได้ แต่เลี้ยวซ้ายอย่างเดียว', 'It still walks, but only turns left.')), r('jp-stone', 'japan', 2, t('หินลาวาฟูจิ', 'Fuji lava stone'), t('อุ่นอยู่เสมอ', 'Always a little warm.')), r('jp-scroll', 'japan', 3, t('ม้วนภาพมังกรหิมะ', 'Snow dragon scroll'), t('มังกรในภาพย้ายที่ทุกคืน', 'The dragon moves every night.')),
  r('gl-key', 'global', 1, t('กุญแจห้องสมุดเก่า', 'Old library key'), t('ไม่มีใครรู้ว่าไขห้องไหน', 'Nobody knows which room it opens.')), r('gl-ticket', 'global', 1, t('ตั๋วละครรอบแรก', 'First night ticket'), t('ที่นั่งแถว A เบอร์ 1', 'Row A, seat 1.')), r('gl-coin', 'global', 1, t('เหรียญท่าเรือโบราณ', 'Harbour coin'), t('ผ่านมือกะลาสีมาพันคน', 'A thousand sailors have held it.')),
  r('gl-violin', 'global', 2, t('ไวโอลินริมแม่น้ำ', 'Riverside violin'), t('เสียงดีที่สุดตอนเที่ยงคืน', 'Sounds best at midnight.')), r('gl-lamp', 'global', 2, t('ตะเกียงกลางทะเลทราย', 'Desert lamp'), t('ถูแล้วไม่มียักษ์ แต่มีแสง', 'No genie, but good light.')), r('gl-diary', 'global', 3, t('บันทึกของนักสำรวจนิรนาม', "Nameless explorer's diary"), t('หน้าสุดท้ายเขียนชื่อคุณ', 'The last page has your name.')),
  r('my-feather', 'mystery', 1, t('ขนนกเรืองแสง', 'Glowing feather'), t('นกตัวนั้นยังไม่เกิด', 'The bird has not hatched yet.')), r('my-seed', 'mystery', 1, t('เมล็ดคริสตัล', 'Crystal seed'), t('รดด้วยเสียงเพลง', 'Water it with songs.')), r('my-shell', 'mystery', 1, t('เปลือกหอยเก็บเสียง', 'Shell that keeps sounds'), t('ข้างในมีเสียงหัวเราะ', 'There is laughter inside.')),
  r('my-mask', 'mystery', 2, t('หน้ากากเจ้าเมืองทราย', 'Mask of the sand lord'), t('ใส่แล้วเข้าใจภาษาลม', 'Wear it to understand the wind.')), r('my-lantern', 'mystery', 2, t('ตะเกียงหมื่นปี', 'Ten-thousand-year lantern'), t('น้ำมันไม่เคยพร่อง', 'The oil never runs low.')), r('my-crown', 'mystery', 3, t('มงกุฎน้ำแข็งนิรันดร์', 'Crown of endless ice'), t('ไม่ละลาย แม้แต่กลางทะเลทราย', 'It does not melt, even in the desert.')),
  r('sp-flag', 'space', 1, t('ธงภารกิจแรก', 'First mission flag'), t('สีซีด แต่ยังตั้งอยู่', 'Faded, still standing.')), r('sp-rock', 'space', 1, t('หินดวงจันทร์รูปหัวใจ', 'Heart-shaped moon rock'), t('ของฝากยอดนิยม', 'A popular souvenir.')), r('sp-ice', 'space', 1, t('น้ำแข็งยูโรปาในแก้ว', 'Europa ice in glass'), t('มีบางอย่างเล็กมากอยู่ในนั้น', 'Something very small lives in it.')),
  r('sp-ring', 'space', 2, t('ฝุ่นวงแหวนดาวเสาร์', 'Dust of the rings'), t('ลอยเป็นวงแม้อยู่ในขวด', 'It circles even in a bottle.')), r('sp-chip', 'space', 2, t('ชิปความจำต่างดาว', 'Alien memory chip'), t('เล่นเพลงที่ไม่มีใครเคยได้ยิน', 'Plays a song nobody has heard.')), r('sp-star', 'space', 3, t('ดวงดาวในกล่อง', 'A star in a box'), t('อย่าเปิดในห้องมืด', 'Do not open it in a dark room.')),
];

export const pets: PetDef[] = [
  { id: 'cat', name: t('แมว', 'Cat'), desc: t('ไม่ง้อ แต่มานั่งตักเสมอ', 'Ignores you, then sits on your lap.'), perk: t('ความเครียด −3 ต่อรอบ', 'Stress −3 each round'), price: 3500, food: 450, happiness: 5, mods: { stressDrift: -3 } },
  { id: 'dog', name: t('หมา', 'Dog'), desc: t('ดีใจทุกครั้งที่คุณกลับบ้าน', 'Overjoyed every time you come home.'), perk: t('พักผ่อนได้พลังงานเพิ่ม 5', 'Resting gives 5 more energy'), price: 3500, food: 600, happiness: 6, mods: { restBonus: 5 } },
  { id: 'rabbit', name: t('กระต่าย', 'Rabbit'), desc: t('หูยาว ใจอ่อน', 'Long ears, soft heart.'), perk: t('เข้าสังคมได้ผลขึ้น 15%', 'Socialising works 15% better'), price: 2800, food: 350, happiness: 4, mods: { social: 1.15 } },
  { id: 'robot', name: t('หุ่นยนต์คู่ใจ', 'Robot companion'), desc: t('จำวันเกิดคุณได้แม่นกว่าใคร', 'Remembers your birthday better than anyone.'), perk: t('ผลงาน +12%', 'Performance +12%'), price: 16000, food: 250, happiness: 3, worlds: ['japan', 'global', 'space'], mods: { perf: 1.12 } },
  { id: 'fox', name: t('จิ้งจอกคริสตัล', 'Crystal fox'), desc: t('หางส่องแสงเวลามีความสุข', 'Its tail glows when it is happy.'), perk: t('โชคดีขึ้น 15%', '15% more luck'), price: 11000, food: 500, happiness: 6, worlds: ['mystery'], mods: { eventLuck: 1.15 } },
  { id: 'alien', name: t('เจ้าก้อนต่างดาว', 'Little alien blob'), desc: t('กินเสียงเป็นอาหาร', 'It eats sounds.'), perk: t('สำรวจได้ผลขึ้น 25%', 'Exploring works 25% better'), price: 13000, food: 400, happiness: 7, worlds: ['space'], mods: { explore: 1.25 } },
];

const n = (id: string, world: string, loc: string, name: Text, job: Text, bio: Text, likes: string[], look: NpcDef['look']): NpcDef => ({ id, world, loc, name, job, bio, likes, look });
const k = (body: 'a' | 'b' | 'c', skin: number, hair: number, hairColor: number, eyes: number, outfit: number, outfitColor: number, extra: number) => ({ body, skin, hair, hairColor, eyes, outfit, outfitColor, extra });
export const npcs: NpcDef[] = [
  n('ploy', 'thailand', 'chiangmai', t('พลอย', 'Ploy'), t('เจ้าของร้านดอกไม้', 'Flower shop owner'), t('ตื่นตีห้าทุกวันเพราะอยากเห็นดอกไม้บาน', 'Up at five every day to watch the flowers open.'), ['flower', 'craft'], k('b', 2, 3, 0, 0, 2, 3, 3)),
  n('ton', 'thailand', 'bangkok', t('ต้น', 'Ton'), t('วิศวกรซอฟต์แวร์', 'Software engineer'), t('เขียนโค้ดเก่ง ทำกับข้าวเก่งกว่า', 'Good at code, better at cooking.'), ['tech', 'food'], k('a', 3, 1, 0, 0, 1, 1, 1)),
  n('mali', 'thailand', 'isan', t('มะลิ', 'Mali'), t('พยาบาลชุมชน', 'Village nurse'), t('จำชื่อทุกคนในหมู่บ้านได้', 'Knows everyone in the village by name.'), ['book', 'food'], k('b', 3, 4, 0, 1, 4, 5, 0)),
  n('beam', 'thailand', 'phuket', t('บีม', 'Beam'), t('ครูสอนดำน้ำ', 'Diving teacher'), t('พูดน้อยบนบก ร่าเริงใต้น้ำ', 'Quiet on land, cheerful under water.'), ['toy', 'food'], k('c', 4, 2, 2, 2, 0, 2, 2)),
  n('yuki', 'japan', 'hokkaido', t('ยูกิ', 'Yuki'), t('สัตวแพทย์', 'Vet'), t('คุยกับหมารู้เรื่องกว่าคุยกับคน', 'Talks to dogs more easily than to people.'), ['toy', 'flower'], k('b', 0, 2, 0, 0, 4, 6, 1)),
  n('ren', 'japan', 'tokyo', t('เร็น', 'Ren'), t('นักออกแบบเกม', 'Game designer'), t('นอนตอนเช้า ฝันเป็นพิกเซล', 'Sleeps in the morning, dreams in pixels.'), ['toy', 'tech'], k('a', 1, 5, 4, 1, 1, 4, 2)),
  n('sora', 'japan', 'kyoto', t('โซระ', 'Sora'), t('ช่างปั้นถ้วยชา', 'Tea bowl potter'), t('ทุบทิ้งเก้าใบ เก็บไว้หนึ่ง', 'Breaks nine bowls and keeps one.'), ['craft', 'book'], k('c', 1, 1, 0, 0, 3, 0, 0)),
  n('hana', 'japan', 'osaka', t('ฮานะ', 'Hana'), t('เชฟและตลกคาเฟ่', 'Chef and comedian'), t('ทำให้หัวเราะก่อนเสิร์ฟเสมอ', 'Always a joke before the food.'), ['food', 'flower'], k('b', 1, 4, 1, 0, 2, 0, 3)),
  n('amara', 'global', 'london', t('อมารา', 'Amara'), t('นักดาราศาสตร์', 'Astronomer'), t('ตั้งชื่อดาวตามชื่อเพื่อน', 'Names stars after her friends.'), ['book', 'tech'], k('b', 6, 5, 0, 0, 3, 4, 1)),
  n('leo', 'global', 'paris', t('เลโอ', 'Léo'), t('ช่างทำขนมปัง', 'Baker'), t('เชื่อว่าขนมปังอุ่นแก้ได้ทุกเรื่อง', 'Believes warm bread can fix anything.'), ['craft', 'food'], k('a', 1, 2, 2, 2, 2, 5, 3)),
  n('jiwoo', 'global', 'seoul', t('จีอู', 'Jiwoo'), t('นักแต่งเพลง', 'Songwriter'), t('ฮัมทำนองใหม่ตลอดเวลา', 'Always humming something new.'), ['flower', 'toy'], k('c', 0, 3, 5, 0, 1, 6, 2)),
  n('omar', 'global', 'dubai', t('โอมาร์', 'Omar'), t('สถาปนิก', 'Architect'), t('วาดตึกบนกระดาษเช็ดปาก', 'Draws towers on napkins.'), ['tech', 'craft'], k('a', 4, 1, 0, 0, 3, 1, 0)),
  n('mira', 'mystery', 'mistisle', t('มิรา', 'Mira'), t('คนเฝ้าประภาคาร', 'Lighthouse keeper'), t('ไม่เคยบอกอายุจริง เพราะนับไม่ไหวแล้ว', 'Never says her age; she has lost count.'), ['magic', 'book'], k('b', 0, 4, 6, 3, 5, 4, 0)),
  n('oru', 'mystery', 'crystal', t('โอรุ', 'Oru'), t('คนจูนเสียงต้นไม้', 'Tuner of trees'), t('ได้ยินว่าต้นไหนเหงา', 'Can hear which tree is lonely.'), ['flower', 'magic'], k('c', 5, 5, 5, 3, 5, 3, 3)),
  n('kesh', 'mystery', 'desert', t('เคช', 'Kesh'), t('พ่อค้ากองคาราวาน', 'Caravan trader'), t('ขายได้ทุกอย่าง ยกเว้นความลับ', 'Sells everything except secrets.'), ['craft', 'food'], k('a', 5, 0, 0, 1, 5, 0, 2)),
  n('nova', 'space', 'mars', t('โนวา', 'Nova'), t('ชาวสวนดาวอังคาร', 'Mars gardener'), t('ร้องเพลงให้มะเขือเทศฟังทุกเช้า', 'Sings to the tomatoes every morning.'), ['flower', 'food'], k('b', 4, 2, 3, 2, 6, 1, 0)),
  n('atlas7', 'space', 'iss', t('แอตลาส-7', 'Atlas-7'), t('แอนดรอยด์ผู้บังคับสถานี', 'Android station chief'), t('กำลังเรียนรู้ว่าทำไมคนถึงหัวเราะ', 'Learning why people laugh.'), ['tech', 'book'], k('c', 7, 0, 4, 3, 6, 6, 1)),
  n('zuri', 'space', 'saturn', t('ซูรี', 'Zuri'), t('นักบินทดสอบ', 'Test pilot'), t('บอกว่าวงแหวนดาวเสาร์มีกลิ่นเหมือนป๊อปคอร์น', 'Swears that the rings smell of popcorn.'), ['toy', 'magic'], k('b', 6, 1, 0, 0, 6, 0, 2)),
  n('blip', 'space', 'alienport', t('บลิป', 'Blip'), t('ทูตการค้าต่างดาว', 'Alien trade envoy'), t('มีสี่มือ และจับมือทักทายพร้อมกันหมด', 'Has four hands, and shakes with all of them.'), ['toy', 'food'], k('c', 8, 6, 5, 3, 6, 3, 0)),
];

export const cards: CardDef[] = [
  { id: 'overtime', target: 'self', weight: 5, name: t('ฟิตจัด', 'Second wind'), desc: t('แอ็กชัน +2 ทันที', '+2 actions now'), fx: { ap: 2, energy: 5 } },
  { id: 'shortcut', target: 'self', weight: 5, name: t('ทางลัด', 'Shortcut'), desc: t('ระยะเดินรอบนี้ +4 (ใช้หลังทอยเต๋า)', '+4 reach this turn (after rolling)'), fx: { reach: 4 } },
  { id: 'lottery', target: 'self', weight: 4, name: t('โชคลาภจากคุณป้า', "Auntie's envelope"), desc: t('ได้เงินก้อนหนึ่ง', 'A gift of money'), fx: { money: 5000 } },
  { id: 'spa', target: 'self', weight: 5, name: t('วันสปา', 'Spa day'), desc: t('ความเครียด −30 สุขอนามัย +30', 'Stress −30, hygiene +30'), fx: { stress: -30, hygiene: 30, happiness: 5 } },
  { id: 'mentor', target: 'self', weight: 4, name: t('พี่เลี้ยงใจดี', 'Kind mentor'), desc: t('ทักษะที่ถนัด +0.8 ผลงาน +12', 'Best skill +0.8, performance +12'), fx: { skill: ['best', 0.8], perf: 12 } },
  { id: 'crash', target: 'self', weight: 4, name: t('อ่านหนังสือข้ามคืน', 'All-night study'), desc: t('ความคืบหน้าเรียน +1 ความเครียด +8', 'Study progress +1, stress +8'), fx: { study: 1, stress: 8, intelligence: 2 } },
  { id: 'viral', target: 'self', weight: 4, name: t('ร้านดังในโซเชียล', 'Gone viral'), desc: t('ชื่อเสียงธุรกิจ +18 และได้เงินเล็กน้อย', 'Business reputation +18 and a little money'), fx: { bizRep: 18, money: 1500 } },
  { id: 'letter', target: 'self', weight: 4, name: t('จดหมายถึงคนพิเศษ', 'Letter to someone special'), desc: t('ความสัมพันธ์ +15', 'Affection +15'), fx: { affection: 15, happiness: 5 } },
  { id: 'umbrella', target: 'self', weight: 3, name: t('ร่มวิเศษ', 'Magic umbrella'), desc: t('กันการ์ดและเหตุร้ายจากคนอื่น 3 รอบ', 'Blocks rivals and bad world events for 3 rounds'), fx: { buff: { id: 'umbrella', rounds: 3, shield: true } } },
  { id: 'tip', target: 'self', weight: 3, name: t('ข่าววงใน (ในเกม)', 'Market whisper'), desc: t('เห็นทิศทางตลาดรอบหน้า 2 รอบ', 'See where prices go next, for 2 rounds'), fx: { buff: { id: 'tip', rounds: 2, forecast: true } } },
  { id: 'luck', target: 'self', weight: 4, name: t('ดวงกำลังขึ้น', 'Rising star'), desc: t('โชคดีขึ้น 40% เป็นเวลา 3 รอบ', '40% more luck for 3 rounds'), fx: { buff: { id: 'luck', rounds: 3, mods: { eventLuck: 1.4 } } } },
  { id: 'mapcard', target: 'self', weight: 3, name: t('แผนที่ขาดครึ่ง', 'Torn map'), desc: t('สำรวจครั้งถัดไปเจอของแน่นอน', 'Your next exploration is sure to find a relic'), fx: { buff: { id: 'sure', rounds: 5, sureFind: true } } },
  { id: 'jam', target: 'rival', weight: 4, name: t('รถติดหนึบ', 'Traffic jam'), desc: t('เป้าหมายเสียแอ็กชัน 1 ในรอบหน้า', 'Target loses 1 action next round'), fx: { apNext: -1, stress: 6 } },
  { id: 'rumour', target: 'rival', weight: 4, name: t('ข่าวลือ', 'Rumour'), desc: t('ชื่อเสียงธุรกิจเป้าหมาย −14 ผลงาน −10', "Target's business reputation −14, performance −10"), fx: { bizRep: -14, perf: -10, happiness: -4 } },
  { id: 'bill', target: 'rival', weight: 4, name: t('บิลปริศนา', 'Mystery bill'), desc: t('เป้าหมายจ่ายเงินก้อนหนึ่ง', 'Target pays a sum of money'), fx: { money: -3500 } },
  { id: 'noise', target: 'rival', weight: 3, name: t('เพื่อนบ้านซ้อมกลอง', 'Drumming neighbour'), desc: t('เป้าหมายพลังงาน −16 ความเครียด +10', 'Target: energy −16, stress +10'), fx: { energy: -16, stress: 10 } },
  { id: 'party', target: 'all', weight: 3, name: t('ปาร์ตี้ทั้งซอย', 'Street party'), desc: t('ทุกคนมีความสุข +10', 'Everyone: happiness +10'), fx: { happiness: 10, social: 1 } },
  { id: 'bullrun', target: 'self', weight: 2, name: t('ตลาดคึกคัก', 'Bull run'), desc: t('หุ้นทุกตัวขึ้น 10% สำหรับทุกคน', 'Every share rises 10%, for everyone'), fx: { market: ['stock', 10] } },
];
