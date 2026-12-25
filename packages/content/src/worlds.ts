import type { WorldDef } from '@lj/engine';
import { t } from './lib.ts';

export const worlds: WorldDef[] = [
  {
    id: 'thailand', name: t('ประเทศไทย', 'Thailand'), tagline: t('บ้านเกิดแห่งรอยยิ้ม', 'Where it all begins'),
    desc: t('ค่าครองชีพไม่แพง เทศกาลเยอะ งานหาง่าย เหมาะเริ่มต้นชีวิต แต่เพดานเงินเดือนไม่สูงนัก', 'Cheap to live in, full of festivals and easy to find work. A good place to start, though salaries only go so high.'),
    unlockText: t('เปิดให้เดินทางเสมอ', 'Always open'), currency: { code: 'THB', symbol: '฿', rate: 1, name: t('บาท', 'Baht') }, cost: 1, wage: 1, tax: 0.07, volatility: 0, ticket: 6000, ticketAp: 2, via: 'plane', gate: 'bangkok', unlock: null,
    locations: [
      { id: 'bangkok', name: t('กรุงเทพฯ', 'Bangkok'), desc: t('เมืองหลวงที่ไม่เคยหลับ งานออฟฟิศและมหาวิทยาลัยอยู่ที่นี่', 'The capital that never sleeps: offices, universities and the main airport.'), x: 1, z: 1, has: ['jobs', 'school', 'shop', 'clinic', 'homes', 'market', 'gate'], focus: 'business' },
      { id: 'ayutthaya', name: t('อยุธยา', 'Ayutthaya'), desc: t('เมืองเก่าริมน้ำ มีเรื่องเล่าใต้ซากอิฐ', 'The old river capital, with stories under every brick.'), x: -4, z: -5, has: ['jobs', 'homes', 'explore', 'nature'], focus: 'education' },
      { id: 'chiangmai', name: t('เชียงใหม่', 'Chiang Mai'), desc: t('เมืองคนทำงานสร้างสรรค์ อากาศดี คาเฟ่เยอะ', 'Mountain air, cafes and a creative crowd.'), x: -11, z: -10, has: ['jobs', 'school', 'shop', 'homes', 'market', 'pets', 'nature'], focus: 'arts' },
      { id: 'chiangrai', name: t('เชียงราย', 'Chiang Rai'), desc: t('ดอยสูง ทะเลหมอก และวัดสีขาว', 'High hills, a sea of mist and a white temple.'), x: -3, z: -14.5, has: ['explore', 'homes', 'nature'] },
      { id: 'isan', name: t('ชนบทอีสาน', 'Rural Isan'), desc: t('ทุ่งนากว้าง ชีวิตช้าลง ค่าบ้านถูก', 'Wide rice fields, slow days and cheap homes.'), x: 9, z: -9, has: ['jobs', 'homes', 'pets', 'nature', 'clinic'], focus: 'health' },
      { id: 'pattaya', name: t('พัทยา', 'Pattaya'), desc: t('เมืองทะเลใกล้กรุง คึกคักทั้งคืน', 'The nearest beach to the capital, lively all night.'), x: 10.5, z: 4.5, has: ['jobs', 'shop', 'market', 'homes'], focus: 'hospitality' },
      { id: 'krabi', name: t('กระบี่', 'Krabi'), desc: t('หน้าผาหินปูนกลางทะเลสีมรกต', 'Limestone cliffs standing in an emerald sea.'), x: 3.5, z: 11.5, has: ['explore', 'nature', 'homes'] },
      { id: 'phuket', name: t('ภูเก็ต', 'Phuket'), desc: t('เกาะท่องเที่ยวระดับโลก โรงแรมเต็มทุกฤดูหนาว', 'A world-class island; the hotels fill every winter.'), x: -8, z: 10, has: ['jobs', 'shop', 'homes', 'market', 'clinic', 'gate'], focus: 'hospitality' },
    ],
    roads: [
      { a: 'bangkok', b: 'ayutthaya', tiles: 2, via: 'train', bend: 0.1 }, { a: 'ayutthaya', b: 'chiangmai', tiles: 2, via: 'train', bend: -0.12 }, { a: 'chiangmai', b: 'chiangrai', tiles: 2, via: 'bus', bend: 0.18 },
      { a: 'chiangrai', b: 'isan', tiles: 3, via: 'bus', bend: 0.14 }, { a: 'isan', b: 'bangkok', tiles: 3, via: 'bus', bend: 0.12 }, { a: 'ayutthaya', b: 'isan', tiles: 3, via: 'bus', bend: -0.05 }, { a: 'bangkok', b: 'pattaya', tiles: 2, via: 'bus', bend: -0.14 },
      { a: 'pattaya', b: 'krabi', tiles: 2, via: 'ship', bend: 0.16 }, { a: 'krabi', b: 'phuket', tiles: 2, via: 'ship', bend: 0.18 }, { a: 'phuket', b: 'bangkok', tiles: 3, via: 'train', bend: 0.1 },
    ],
  },
  {
    id: 'japan', name: t('ญี่ปุ่น', 'Japan'), tagline: t('ฝันให้ไกล ทำให้สุด', 'Dream far, work hard'),
    desc: t('เงินเดือนสูงกว่าไทยชัดเจน สายเทคโนโลยีและอนิเมะแข็งแรง แต่ความเครียดสะสมเร็ว', 'Clearly better pay, strong in technology and animation, but stress builds quickly.'),
    unlockText: t('มีเงินสด ฿40,000 หรือจบปริญญาตรี', '฿40,000 in cash, or a bachelor degree'), currency: { code: 'JPY', symbol: '¥', rate: 0.23, name: t('เยน', 'Yen') }, cost: 1.5, wage: 1.55, tax: 0.12, volatility: 0.05, ticket: 9000, ticketAp: 2, via: 'plane', gate: 'tokyo', unlock: { money: 40000, or: { edu: 1 } },
    locations: [
      { id: 'tokyo', name: t('โตเกียว', 'Tokyo'), desc: t('มหานครแห่งเทคโนโลยี รถไฟตรงเวลาทุกขบวน', 'A giant of technology where every train is on time.'), x: 7, z: 0, has: ['jobs', 'school', 'shop', 'homes', 'market', 'gate', 'clinic'], focus: 'tech' },
      { id: 'fuji', name: t('ภูเขาไฟฟูจิ', 'Mount Fuji'), desc: t('ยอดเขาหิมะเหนือทะเลสาบเงียบ', 'A snowy peak above a quiet lake.'), x: 0.5, z: 4, has: ['explore', 'nature', 'homes'] },
      { id: 'kyoto', name: t('เกียวโต', 'Kyoto'), desc: t('เมืองวัดเก่า ชาเขียว และงานฝีมือ', 'Old temples, green tea and careful craft.'), x: -6, z: 0.5, has: ['jobs', 'school', 'homes', 'explore', 'nature'], focus: 'arts' },
      { id: 'osaka', name: t('โอซาก้า', 'Osaka'), desc: t('เมืองคนกินเก่ง ค้าขายคล่อง', 'A city that loves to eat and to trade.'), x: -9, z: 7, has: ['jobs', 'shop', 'market', 'homes', 'pets'], focus: 'business' },
      { id: 'hokkaido', name: t('ฮอกไกโด', 'Hokkaido'), desc: t('หิมะหนา ทุ่งดอกไม้ และน้ำพุร้อน', 'Deep snow, flower fields and hot springs.'), x: 9, z: -12, has: ['jobs', 'homes', 'nature', 'pets', 'explore'], focus: 'health' },
      { id: 'okinawa', name: t('โอกินาวา', 'Okinawa'), desc: t('เกาะใต้ที่คนอายุยืนที่สุด', 'The southern isles, known for long lives.'), x: -1, z: 13.5, has: ['jobs', 'homes', 'nature', 'clinic', 'market'], focus: 'hospitality' },
    ],
    roads: [
      { a: 'tokyo', b: 'fuji', tiles: 2, via: 'train', bend: -0.1 }, { a: 'fuji', b: 'kyoto', tiles: 2, via: 'train', bend: 0.1 }, { a: 'kyoto', b: 'osaka', tiles: 2, via: 'train', bend: 0.14 }, { a: 'osaka', b: 'okinawa', tiles: 3, via: 'ship', bend: 0.16 },
      { a: 'okinawa', b: 'tokyo', tiles: 4, via: 'plane', bend: 0.18 }, { a: 'tokyo', b: 'hokkaido', tiles: 3, via: 'train', bend: 0.12 }, { a: 'hokkaido', b: 'kyoto', tiles: 4, via: 'plane', bend: 0.16 },
    ],
  },
  {
    id: 'global', name: t('มหานครโลก', 'Global Cities'), tagline: t('เวทีใหญ่ เดิมพันใหญ่', 'Bigger stage, bigger stakes'),
    desc: t('เงินเดือนและการลงทุนดีที่สุดบนโลก แลกกับภาษี ค่าเช่า และอัตราแลกเปลี่ยนที่ผันผวน', 'The best pay and business on Earth, in exchange for tax, rent and swinging exchange rates.'),
    unlockText: t('จบปริญญาตรี หรือมีทรัพย์สินสุทธิ ฿150,000', 'A bachelor degree, or a net worth of ฿150,000'), currency: { code: 'USD', symbol: '$', rate: 35, name: t('ดอลลาร์', 'Dollar') }, cost: 2.1, wage: 2.15, tax: 0.18, volatility: 0.075, ticket: 16000, ticketAp: 2, via: 'plane', gate: 'singapore', unlock: { edu: 1, or: { netWorth: 150000 } },
    locations: [
      { id: 'singapore', name: t('สิงคโปร์', 'Singapore'), desc: t('ประตูสู่โลก การเงินและท่าเรือ', 'A gateway to everywhere: finance and shipping.'), x: 7, z: 9, has: ['jobs', 'shop', 'market', 'homes', 'gate', 'clinic'], focus: 'finance' },
      { id: 'sydney', name: t('ซิดนีย์', 'Sydney'), desc: t('ชายหาดหลังเลิกงาน', 'The beach is right after work.'), x: 15, z: 12, has: ['jobs', 'homes', 'nature', 'pets', 'explore'], focus: 'education' },
      { id: 'seoul', name: t('โซล', 'Seoul'), desc: t('เมืองแห่งเพลง แฟชั่น และมือถือ', 'Music, fashion and phones.'), x: 13, z: -5, has: ['jobs', 'school', 'shop', 'homes', 'explore'], focus: 'arts' },
      { id: 'dubai', name: t('ดูไบ', 'Dubai'), desc: t('ตึกสูงกลางทะเลทราย ภาษีเบา ของหรูครบ', 'Towers in the desert, and every luxury.'), x: 0, z: 4, has: ['jobs', 'shop', 'homes', 'market'], focus: 'engineering' },
      { id: 'paris', name: t('ปารีส', 'Paris'), desc: t('ศิลปะ ขนมปัง และแสงไฟริมแม่น้ำ', 'Art, bread and lights on the river.'), x: -5.5, z: -3, has: ['jobs', 'school', 'homes', 'explore', 'market'], focus: 'arts' },
      { id: 'london', name: t('ลอนดอน', 'London'), desc: t('มหาวิทยาลัยเก่าแก่และย่านธนาคาร', 'Old universities and older banks.'), x: -8, z: -11, has: ['jobs', 'school', 'homes', 'market', 'clinic'], focus: 'science' },
      { id: 'newyork', name: t('นิวยอร์ก', 'New York'), desc: t('ถ้าไปรอดที่นี่ ที่ไหนก็รอด', 'If you can make it here, you can make it anywhere.'), x: -16, z: 0, has: ['jobs', 'shop', 'homes', 'market', 'gate'], focus: 'finance' },
    ],
    roads: [
      { a: 'singapore', b: 'sydney', tiles: 2, via: 'plane', bend: -0.18 }, { a: 'singapore', b: 'seoul', tiles: 3, via: 'plane', bend: 0.14 }, { a: 'sydney', b: 'seoul', tiles: 4, via: 'plane', bend: 0.12 }, { a: 'singapore', b: 'dubai', tiles: 2, via: 'ship', bend: 0.14 },
      { a: 'dubai', b: 'paris', tiles: 2, via: 'plane', bend: 0.12 }, { a: 'paris', b: 'london', tiles: 2, via: 'train', bend: -0.12 }, { a: 'london', b: 'newyork', tiles: 3, via: 'plane', bend: 0.14 }, { a: 'newyork', b: 'paris', tiles: 3, via: 'ship', bend: 0.12 }, { a: 'london', b: 'seoul', tiles: 5, via: 'plane', bend: -0.12 },
    ],
  },
  {
    id: 'mystery', name: t('ดินแดนลึกลับ', 'Mystery Lands'), tagline: t('แผนที่หน้าสุดท้ายที่ไม่มีใครวาด', 'The page nobody finished drawing'),
    desc: t('แทบไม่มีเงินเดือน แต่เต็มไปด้วยของโบราณ เศษแสงที่ใช้แทนเงิน และสถานที่ที่ต้องค้นให้เจอเอง', 'Few salaries here, but relics, shards that work as money, and places you must find for yourself.'),
    unlockText: t('เคยไปแล้ว 9 สถานที่ หรือมีของโบราณ 3 ชิ้น', '9 places visited, or 3 relics found'), currency: { code: 'LUM', symbol: '◈', rate: 18, name: t('ลูเมน', 'Lumen') }, cost: 1.35, wage: 1.4, tax: 0, volatility: 0.09, ticket: 18000, ticketAp: 2, via: 'ship', gate: 'mistisle', unlock: { visited: 9, or: { relics: 3 } },
    locations: [
      { id: 'mistisle', name: t('เกาะหมอก', 'Mist Isle'), desc: t('ท่าเรือที่ปรากฏเฉพาะคืนมีหมอก', 'A harbour that only appears in fog.'), x: 0, z: 11, has: ['gate', 'jobs', 'bazaar', 'homes', 'explore', 'clinic'], focus: 'hospitality' },
      { id: 'floating', name: t('เกาะลอยฟ้า', 'Floating Island'), desc: t('แผ่นดินที่ลืมวิธีตก', 'Land that forgot how to fall.'), x: 9, z: 6, has: ['explore', 'homes', 'nature', 'jobs'], focus: 'engineering' },
      { id: 'undersea', name: t('เมืองใต้ทะเล', 'Underwater City'), desc: t('โดมแก้วและฝูงปลาเรืองแสง', 'Glass domes among glowing fish.'), x: -10, z: 7, has: ['explore', 'homes', 'market', 'jobs', 'lab'], focus: 'science' },
      { id: 'crystal', name: t('ป่าคริสตัล', 'Crystal Forest'), desc: t('ต้นไม้ที่ส่งเสียงเมื่อแสงผ่าน', 'Trees that sing when light passes through.'), x: -3, z: 0, has: ['explore', 'nature', 'pets', 'school'], focus: 'arts' },
      { id: 'desert', name: t('อาณาจักรทะเลทรายที่สาบสูญ', 'Lost Desert Kingdom'), desc: t('เมืองที่ทรายคืนให้ปีละครั้ง', 'A city the sand gives back once a year.'), x: 10, z: -4, has: ['explore', 'bazaar', 'jobs'], focus: 'business' },
      { id: 'underground', name: t('นครใต้พิภพ', 'Ancient Underground City'), desc: t('บันไดหมื่นขั้นและตะเกียงที่ไม่ดับ', 'Ten thousand steps and lamps that never go out.'), x: -12, z: -5, has: ['explore', 'homes', 'jobs', 'school'], focus: 'education' },
      { id: 'frozen', name: t('อารยธรรมน้ำแข็ง', 'Frozen Civilization'), desc: t('เมืองทั้งเมืองที่หลับอยู่ในน้ำแข็ง', 'A whole city asleep in the ice.'), x: -3, z: -11, has: ['explore', 'lab', 'homes'] },
      { id: 'skykingdom', name: t('อาณาจักรเหนือเมฆ', 'Sky Kingdom'), desc: t('ที่สุดของทุกบันได เปิดให้เฉพาะคนที่หาเจอ', 'Where every stair ends. Open to those who find it.'), x: 8, z: -13, has: ['explore', 'bazaar', 'homes', 'market', 'nature'], hidden: true },
    ],
    roads: [
      { a: 'mistisle', b: 'floating', tiles: 2, via: 'ship', bend: -0.16 }, { a: 'mistisle', b: 'undersea', tiles: 2, via: 'ship', bend: 0.16 }, { a: 'mistisle', b: 'crystal', tiles: 2, via: 'walk', bend: 0.08 }, { a: 'undersea', b: 'crystal', tiles: 2, via: 'walk', bend: 0.1 }, { a: 'floating', b: 'desert', tiles: 2, via: 'walk', bend: -0.12 },
      { a: 'crystal', b: 'desert', tiles: 3, via: 'walk', bend: 0.1 }, { a: 'undersea', b: 'underground', tiles: 2, via: 'walk', bend: 0.14 }, { a: 'crystal', b: 'frozen', tiles: 2, via: 'walk', bend: -0.1 }, { a: 'underground', b: 'frozen', tiles: 2, via: 'walk', bend: 0.14 }, { a: 'frozen', b: 'skykingdom', tiles: 2, via: 'walk', bend: 0.14 }, { a: 'desert', b: 'skykingdom', tiles: 2, via: 'walk', bend: -0.14 },
    ],
  },
  {
    id: 'space', name: t('อวกาศ', 'Outer Space'), tagline: t('บ้านหลังต่อไปของมนุษย์', 'The next place we call home'),
    desc: t('ต้องคอยเติมออกซิเจนและเชื้อเพลิง แต่ขุดแร่ ทำวิจัย ค้าขายกับชาวต่างดาว และสร้างอาณานิคมได้', 'Oxygen and fuel run out, but you can mine, research, trade with aliens and found a colony.'),
    unlockText: t('จบหลักสูตรนักบินอวกาศ หรือมีทรัพย์สินสุทธิ ฿600,000', 'The astronaut course, or a net worth of ฿600,000'), currency: { code: 'STC', symbol: '✦', rate: 90, name: t('สเตลลาร์', 'Stellar') }, cost: 2.7, wage: 2.9, tax: 0.1, volatility: 0.06, ticket: 40000, ticketAp: 3, via: 'spacecraft', gate: 'iss', unlock: { course: 'astronaut', or: { netWorth: 600000 } }, space: true,
    locations: [
      { id: 'iss', name: t('สถานีอวกาศนานาชาติ', 'International Space Station'), desc: t('ประตูบานแรกนอกโลก เห็นพระอาทิตย์ขึ้นวันละ 16 ครั้ง', 'The first door off Earth, with sixteen sunrises a day.'), x: -13, z: 8, has: ['gate', 'supply', 'jobs', 'lab', 'clinic'], focus: 'science' },
      { id: 'moon', name: t('ฐานดวงจันทร์', 'Moon Base'), desc: t('ก้าวเดียวไปได้ไกลหกเท่า', 'One step takes you six times as far.'), x: -6.5, z: 1, has: ['supply', 'mine', 'homes', 'jobs', 'explore', 'market'], focus: 'engineering' },
      { id: 'mars', name: t('อาณานิคมดาวอังคาร', 'Mars Colony'), desc: t('ฝุ่นแดงและต้นมะเขือเทศต้นแรก', 'Red dust, and the first tomato plants.'), x: 1, z: 8.5, has: ['supply', 'homes', 'jobs', 'market', 'school', 'mine', 'shop'], focus: 'space' },
      { id: 'europa', name: t('สถานีวิจัยยูโรปา', 'Europa Research Station'), desc: t('ใต้น้ำแข็งนั้นมีบางอย่างว่ายอยู่', 'Something is swimming under that ice.'), x: 6, z: -1, has: ['supply', 'lab', 'explore', 'jobs'], focus: 'science' },
      { id: 'saturn', name: t('สถานีวงโคจรดาวเสาร์', 'Saturn Orbital Station'), desc: t('ห้องพักวิววงแหวน จองยากที่สุดในระบบสุริยะ', 'Rooms with a ring view, the hardest booking in the solar system.'), x: 13, z: 6, has: ['supply', 'homes', 'jobs', 'market', 'nature', 'explore'], focus: 'hospitality' },
      { id: 'alienport', name: t('ท่าเรือการค้าต่างดาว', 'Alien Trading Port'), desc: t('ต่อราคาได้ แต่ต้องใช้สี่มือ', 'You may haggle, if you have four hands.'), x: 9, z: -10, has: ['supply', 'port', 'bazaar', 'pets', 'explore', 'jobs'], focus: 'business' },
      { id: 'deepspace', name: t('อาณานิคมห้วงลึก', 'Deep Space Colony'), desc: t('ไกลจนแสงจากบ้านยังมาไม่ถึง', 'So far that light from home has not arrived yet.'), x: -4, z: -11, has: ['supply', 'homes', 'mine', 'lab', 'explore', 'market'], hidden: true },
    ],
    roads: [
      { a: 'iss', b: 'moon', tiles: 2, via: 'spacecraft', bend: -0.14 }, { a: 'iss', b: 'mars', tiles: 3, via: 'spacecraft', bend: 0.14 }, { a: 'moon', b: 'mars', tiles: 2, via: 'spacecraft', bend: 0.12 }, { a: 'mars', b: 'europa', tiles: 2, via: 'spacecraft', bend: 0.12 }, { a: 'moon', b: 'europa', tiles: 3, via: 'spacecraft', bend: 0.12 },
      { a: 'europa', b: 'saturn', tiles: 2, via: 'spacecraft', bend: 0.14 }, { a: 'mars', b: 'saturn', tiles: 3, via: 'spacecraft', bend: 0.16 }, { a: 'europa', b: 'alienport', tiles: 2, via: 'spacecraft', bend: -0.12 }, { a: 'moon', b: 'deepspace', tiles: 3, via: 'spacecraft', bend: -0.14 }, { a: 'alienport', b: 'deepspace', tiles: 3, via: 'spacecraft', bend: 0.14 },
    ],
  },
];
