import type { AssetDef, BizDef, CourseDef, FurnitureDef, PropertyDef, Text } from '@lj/engine';
import { t } from './lib.ts';

export const courses: CourseDef[] = [
  { id: 'bachelor', kind: 'degree', name: t('ปริญญาตรี', 'Bachelor degree'), desc: t('เลือกสาขาเอง เปิดประตูงานระดับกลางและโลกใหม่', 'Choose a major. Opens mid-level jobs and new worlds.'), edu: 1, needEdu: 0, sessions: 4, cost: 13000, skill: 2, int: 8 },
  { id: 'master', kind: 'degree', name: t('ปริญญาโท', 'Master degree'), desc: t('จำเป็นสำหรับตำแหน่งบริหารและแพทย์', 'Needed for top management and medicine.'), edu: 2, needEdu: 1, sessions: 4, cost: 26000, skill: 2, int: 8 },
  { id: 'doctorate', kind: 'research', name: t('ปริญญาเอก', 'Doctorate'), desc: t('งานวิจัยของตัวเอง ใช้เวลานานที่สุด', 'Your own research. The longest road.'), edu: 3, needEdu: 2, needInt: 60, sessions: 5, cost: 32000, skill: 2.5, int: 12 },
  { id: 'cert-tech', kind: 'cert', name: t('ใบรับรองนักพัฒนา', 'Developer certificate'), desc: t('พื้นฐานเขียนโปรแกรมแบบเข้มข้น', 'An intense course in programming.'), cat: 'tech', needEdu: 0, sessions: 2, cost: 8000, skill: 1.8, int: 3 },
  { id: 'cert-fin', kind: 'cert', name: t('ใบอนุญาตนักวิเคราะห์การเงิน', 'Financial analyst licence'), desc: t('อ่านงบให้เป็นก่อนลงเงิน', 'Learn to read the books before you bet.'), cat: 'finance', needEdu: 0, sessions: 2, cost: 9000, skill: 1.8, int: 3 },
  { id: 'cert-health', kind: 'cert', name: t('หลักสูตรปฐมพยาบาล', 'Emergency care course'), desc: t('ช่วยคนได้ ก่อนหมอมา', 'Help people before the doctor arrives.'), cat: 'health', needEdu: 0, sessions: 2, cost: 7000, skill: 1.8, int: 2 },
  { id: 'cert-eng', kind: 'cert', name: t('ใบอนุญาตช่างควบคุม', 'Engineering licence'), desc: t('คุมงานก่อสร้างและเครื่องจักร', 'For running sites and machines.'), cat: 'engineering', needEdu: 0, sessions: 2, cost: 8000, skill: 1.8, int: 2 },
  { id: 'skill-cook', kind: 'skill', name: t('คลาสทำอาหารและบริการ', 'Cooking and service class'), desc: t('สั้น สนุก ใช้ได้จริง', 'Short, fun and useful.'), cat: 'hospitality', needEdu: 0, sessions: 1, cost: 3500, skill: 1.1, int: 0 },
  { id: 'skill-art', kind: 'skill', name: t('เวิร์กช็อปศิลปะ', 'Art workshop'), desc: t('ลองผิดลองถูกกับครูเก่ง', 'Try, fail and try again with a good teacher.'), cat: 'arts', needEdu: 0, sessions: 1, cost: 3500, skill: 1.1, int: 1 },
  { id: 'skill-teach', kind: 'skill', name: t('อบรมการสอน', 'Teacher training'), desc: t('ทำเรื่องยากให้เข้าใจง่าย', 'Make hard things simple.'), cat: 'education', needEdu: 0, sessions: 1, cost: 3000, skill: 1.1, int: 1 },
  { id: 'on-biz', kind: 'online', name: t('คอร์สออนไลน์ เปิดธุรกิจแรก', 'Online: your first business'), desc: t('เรียนที่ไหนก็ได้', 'Study from anywhere.'), cat: 'business', needEdu: 0, sessions: 2, cost: 4000, skill: 1.5, int: 1, anywhere: true },
  { id: 'on-code', kind: 'online', name: t('คอร์สออนไลน์ วิเคราะห์ข้อมูล', 'Online: data analysis'), desc: t('เรียนที่ไหนก็ได้', 'Study from anywhere.'), cat: 'tech', needEdu: 0, sessions: 2, cost: 5000, skill: 1.5, int: 2, anywhere: true },
  { id: 'on-sci', kind: 'online', name: t('คอร์สออนไลน์ ฟิสิกส์ดวงดาว', 'Online: physics of the stars'), desc: t('เรียนที่ไหนก็ได้ ปูทางสู่อวกาศ', 'Study from anywhere. A first step to space.'), cat: 'science', needEdu: 0, sessions: 2, cost: 5000, skill: 1.5, int: 3, anywhere: true },
  { id: 'astronaut', kind: 'space', name: t('หลักสูตรนักบินอวกาศ', 'Astronaut course'), desc: t('ฝึกหนัก แต่จบแล้วเดินทางสู่อวกาศได้ทันที', 'Hard training, but it opens Outer Space at once.'), cat: 'space', needEdu: 1, needInt: 45, sessions: 3, cost: 30000, skill: 2.5, int: 5, worlds: ['thailand', 'japan', 'global'] },
  { id: 'terraform', kind: 'space', name: t('วิชาปรับสภาพดาวเคราะห์', 'Terraforming studies'), desc: t('ทำให้ฝุ่นแดงกลายเป็นสวน', 'Turn red dust into a garden.'), cat: 'space', needEdu: 1, sessions: 3, cost: 18000, skill: 2.5, int: 6, worlds: ['space'] },
  { id: 'lore', kind: 'research', name: t('ภาษาที่สาบสูญ', 'The lost language'), desc: t('อ่านสิ่งที่ผนังพยายามบอก', 'Read what the walls are trying to say.'), cat: 'arts', needEdu: 0, sessions: 2, cost: 7000, skill: 2, int: 6, worlds: ['mystery'] },
];

const h = (id: string, loc: string, kind: PropertyDef['kind'], name: Text, price: number, rent: number, rooms: number, slots: number, quality: number): PropertyDef => ({ id, loc, kind, name, price, rent, upkeep: Math.round(price * 0.006), rooms, slots, quality });
export const properties: PropertyDef[] = [
  h('bkk-room', 'bangkok', 'apartment', t('ห้องเช่าใกล้รถไฟฟ้า', 'Studio near the train'), 78000, 2100, 1, 2, 2), h('bkk-condo', 'bangkok', 'condo', t('คอนโดวิวเมือง', 'City view condo'), 190000, 5200, 2, 3, 4), h('bkk-shop', 'bangkok', 'commercial', t('ตึกแถวทำเลทอง', 'Prime shophouse'), 260000, 8800, 3, 2, 3),
  h('ayu-house', 'ayutthaya', 'house', t('บ้านไม้ริมน้ำ', 'Wooden river house'), 105000, 2600, 3, 4, 3), h('cnx-condo', 'chiangmai', 'condo', t('คอนโดเชิงดอย', 'Hillside condo'), 98000, 2700, 2, 3, 3), h('cnx-villa', 'chiangmai', 'house', t('บ้านสวนล้านนา', 'Lanna garden house'), 240000, 6000, 4, 5, 5),
  h('cri-cabin', 'chiangrai', 'house', t('กระท่อมทะเลหมอก', 'Sea of mist cabin'), 72000, 1800, 2, 3, 3), h('isn-farm', 'isan', 'house', t('บ้านทุ่งนา', 'Rice field home'), 52000, 1200, 3, 4, 2), h('pty-condo', 'pattaya', 'condo', t('คอนโดริมหาด', 'Beach condo'), 125000, 4000, 2, 3, 3),
  h('kbi-villa', 'krabi', 'house', t('วิลล่าหน้าผา', 'Cliff villa'), 310000, 9200, 4, 5, 5), h('hkt-hotel', 'phuket', 'commercial', t('อาคารบูติกย่านเมืองเก่า', 'Old town boutique building'), 290000, 10200, 6, 2, 4), h('hkt-villa', 'phuket', 'house', t('พูลวิลล่าไข่มุก', 'Pearl pool villa'), 360000, 10500, 4, 5, 5),
  h('tyo-room', 'tokyo', 'apartment', t('ห้องเล็กในโตเกียว', 'Tiny Tokyo room'), 170000, 3000, 1, 2, 2), h('tyo-tower', 'tokyo', 'condo', t('ห้องหรูชั้น 40', 'Fortieth floor apartment'), 430000, 10500, 3, 4, 5), h('fuji-lodge', 'fuji', 'house', t('บ้านพักวิวฟูจิ', 'Fuji view lodge'), 260000, 6300, 3, 4, 4),
  h('kyo-machiya', 'kyoto', 'house', t('บ้านไม้มาจิยะ', 'Machiya townhouse'), 240000, 5600, 3, 4, 4), h('osa-flat', 'osaka', 'apartment', t('แฟลตเหนือตลาด', 'Flat above the market'), 140000, 2700, 2, 3, 3), h('hok-cabin', 'hokkaido', 'house', t('บ้านกลางหิมะ', 'Snow house'), 175000, 3400, 4, 5, 3), h('oki-villa', 'okinawa', 'house', t('บ้านริมปะการัง', 'Coral shore home'), 230000, 5700, 3, 4, 4),
  h('sin-flat', 'singapore', 'condo', t('แฟลตสวนลอยฟ้า', 'Sky garden flat'), 420000, 6200, 2, 3, 4), h('syd-house', 'sydney', 'house', t('บ้านใกล้อ่าว', 'Bayside house'), 460000, 7000, 4, 5, 4), h('seo-studio', 'seoul', 'apartment', t('สตูดิโอดาดฟ้า', 'Rooftop studio'), 220000, 3400, 1, 2, 2), h('dub-pent', 'dubai', 'condo', t('เพนต์เฮาส์กลางทะเลทราย', 'Desert penthouse'), 780000, 15500, 5, 6, 6),
  h('par-flat', 'paris', 'apartment', t('ห้องใต้หลังคาปารีส', 'Paris attic flat'), 300000, 4700, 2, 3, 3), h('lon-house', 'london', 'house', t('บ้านแถวอิฐแดง', 'Red brick terrace'), 490000, 7600, 4, 5, 4), h('nyc-loft', 'newyork', 'condo', t('ลอฟต์ย่านโกดัง', 'Warehouse loft'), 560000, 8700, 3, 4, 5), h('nyc-shop', 'newyork', 'commercial', t('หน้าร้านถนนใหญ่', 'Avenue storefront'), 640000, 14500, 3, 2, 4),
  h('mist-room', 'mistisle', 'apartment', t('ห้องใต้ประภาคาร', 'Room under the lighthouse'), 110000, 2200, 1, 2, 2), h('float-house', 'floating', 'unusual', t('บ้านผูกเชือก', 'Tethered house'), 260000, 5600, 3, 5, 4), h('dome', 'undersea', 'unusual', t('โดมแก้วใต้ทะเล', 'Undersea glass dome'), 340000, 7700, 3, 5, 5), h('cave', 'underground', 'unusual', t('คูหาตะเกียง', 'Lantern cave'), 150000, 3000, 4, 4, 3), h('ice-hall', 'frozen', 'unusual', t('ห้องโถงน้ำแข็ง', 'Hall of ice'), 180000, 3600, 5, 4, 3), h('cloud', 'skykingdom', 'unusual', t('พระราชวังเมฆ', 'Cloud palace'), 720000, 16000, 8, 6, 6),
  h('moon-pod', 'moon', 'unusual', t('แคปซูลจันทรา', 'Lunar pod'), 300000, 4200, 1, 2, 3), h('mars-hab', 'mars', 'unusual', t('บ้านโดมดาวอังคาร', 'Mars dome home'), 470000, 6800, 3, 4, 4), h('saturn-suite', 'saturn', 'unusual', t('ห้องชุดวิววงแหวน', 'Ring view suite'), 900000, 17500, 4, 6, 6), h('deep-ark', 'deepspace', 'unusual', t('ยานบ้านห้วงลึก', 'Deep space ark'), 760000, 14000, 6, 6, 5),
];

export const furniture: FurnitureDef[] = [
  { id: 'bed', name: t('เตียงนุ่มพิเศษ', 'Very soft bed'), desc: t('พลังงาน +6 ต่อรอบ', 'Energy +6 each round'), price: 5000, energy: 6 },
  { id: 'bath', name: t('ห้องน้ำครบชุด', 'Full bathroom'), desc: t('สุขอนามัย +7 ต่อรอบ', 'Hygiene +7 each round'), price: 6000, hygiene: 7 },
  { id: 'sofa', name: t('โซฟาตัวใหญ่', 'Big sofa'), desc: t('ความเครียด −4 ต่อรอบ', 'Stress −4 each round'), price: 4500, stress: -4 },
  { id: 'desk', name: t('โต๊ะทำงานดีๆ', 'A proper desk'), desc: t('เรียนเร็วขึ้น 12%', 'Study 12% faster'), price: 5500, mods: { study: 1.12 } },
  { id: 'kitchen', name: t('ครัวในฝัน', 'Dream kitchen'), desc: t('ค่าครองชีพ −12%', 'Living costs −12%'), price: 9000, mods: { livingCost: 0.88 }, happiness: 1 },
  { id: 'garden', name: t('สวนเล็กๆ', 'A little garden'), desc: t('ความสุข +3 ต่อรอบ', 'Happiness +3 each round'), price: 7000, happiness: 3 },
  { id: 'gym', name: t('มุมออกกำลังกาย', 'Exercise corner'), desc: t('งานกินพลังงานน้อยลง 12%', 'Work takes 12% less energy'), price: 8000, mods: { workEnergy: 0.88 } },
  { id: 'art', name: t('ภาพวาดต้นฉบับ', 'Original painting'), desc: t('ความสุข +2 และโชคดีขึ้นเล็กน้อย', 'Happiness +2 and a little more luck'), price: 12000, happiness: 2, mods: { eventLuck: 1.08 } },
];

export const businesses: BizDef[] = [
  { id: 'food', name: t('ร้านสตรีทฟู้ด', 'Street food stall'), desc: t('ลงทุนน้อย คืนทุนเร็ว โตได้จำกัด', 'Small stake, quick return, limited growth.'), capital: 16000, revenue: 12500, wage: 1300, staff: 2, risk: 0.8, cat: 'hospitality', worlds: ['thailand', 'japan', 'global', 'mystery'] },
  { id: 'coffee', name: t('ร้านกาแฟ', 'Coffee shop'), desc: t('ลูกค้าประจำคือหัวใจ', 'Regulars are everything.'), capital: 28000, revenue: 18500, wage: 1500, staff: 3, risk: 0.7, cat: 'hospitality', worlds: ['thailand', 'japan', 'global', 'mystery'] },
  { id: 'clothes', name: t('ร้านเสื้อผ้า', 'Clothing store'), desc: t('ชื่อเสียงขึ้นไว ตกก็ไว', 'Fame comes fast and leaves fast.'), capital: 42000, revenue: 25500, wage: 1600, staff: 4, risk: 1, cat: 'arts', worlds: ['thailand', 'japan', 'global'] },
  { id: 'startup', name: t('สตาร์ทอัปเทคโนโลยี', 'Technology startup'), desc: t('เสี่ยงสูง กำไรสูง', 'High risk, high reward.'), capital: 70000, revenue: 47500, wage: 3200, staff: 5, risk: 2, cat: 'tech', worlds: ['thailand', 'japan', 'global', 'space'] },
  { id: 'restaurant', name: t('ร้านอาหาร', 'Restaurant'), desc: t('งานหนัก แต่มั่นคง', 'Hard work, steady money.'), capital: 60000, revenue: 36500, wage: 1700, staff: 6, risk: 0.9, cat: 'hospitality', worlds: ['thailand', 'japan', 'global', 'space'] },
  { id: 'tour', name: t('บริษัททัวร์', 'Tourism agency'), desc: t('รุ่งตอนเทศกาล เงียบตอนวิกฤต', 'Booms with festivals, quiet in a crisis.'), capital: 48000, revenue: 30500, wage: 1800, staff: 4, risk: 1.4, cat: 'hospitality' },
  { id: 'hotel', name: t('โรงแรม', 'Hotel'), desc: t('ลงทุนหนัก รายได้ยาว', 'A heavy investment with a long return.'), capital: 150000, revenue: 81000, wage: 1900, staff: 10, risk: 1, cat: 'business' },
  { id: 'relicshop', name: t('ร้านวัตถุโบราณ', 'Relic dealer'), desc: t('ลูกค้าน้อย แต่จ่ายไม่อั้น', 'Few customers, deep pockets.'), capital: 46000, revenue: 31000, wage: 1500, staff: 3, risk: 1.5, cat: 'arts', worlds: ['mystery', 'global'] },
  { id: 'spacemine', name: t('บริษัทเหมืองอวกาศ', 'Space mining company'), desc: t('หุ่นยนต์ขุดแร่แทนคุณทั้งวัน', 'Robots dig while you sleep.'), capital: 120000, revenue: 74000, wage: 3000, staff: 6, risk: 1.7, cat: 'engineering', worlds: ['space'], minerals: 4 },
  { id: 'colony', name: t('อาณานิคมของคุณ', 'Your own colony'), desc: t('ใช้แร่และข้อมูลวิจัย แล้วตั้งชื่อเมืองบนดาวดวงใหม่', 'Takes minerals and research, and puts your town on a new world.'), capital: 160000, revenue: 95000, wage: 2400, staff: 9, risk: 1.1, cat: 'space', worlds: ['space'], minerals: 10, data: 8 },
];

export const assets: AssetDef[] = [
  { id: 'bond', name: t('กองทุนตราสารหนี้มั่นคง', 'Steady Bond Fund'), desc: t('ช้าแต่แทบไม่ตก', 'Slow, and it hardly ever falls.'), kind: 'fund', price: 100, drift: 0.022, vol: 0.012, tags: ['bond'], dividend: 0.012 },
  { id: 'index', name: t('กองทุนรวมทั้งตลาด', 'Whole Market Fund'), desc: t('ถือยาวแล้วไม่ต้องคิดมาก', 'Hold it and think about something else.'), kind: 'fund', price: 200, drift: 0.045, vol: 0.06, tags: ['stock'] },
  { id: 'chang', name: t('หุ้นช้างน้อยดิจิทัล', 'Little Elephant Digital'), desc: t('เทคโนโลยี เติบโตไว แกว่งแรง', 'Technology: grows fast, swings hard.'), kind: 'share', price: 340, drift: 0.06, vol: 0.14, tags: ['stock', 'tech'] },
  { id: 'pearl', name: t('หุ้นรีสอร์ตไข่มุก', 'Pearl Resorts'), desc: t('ขึ้นลงตามนักท่องเที่ยว', 'Moves with the tourists.'), kind: 'share', price: 150, drift: 0.045, vol: 0.12, tags: ['stock', 'tourism'], dividend: 0.01 },
  { id: 'krua', name: t('หุ้นครัวบ้านทุ่ง', 'Baan Thung Foods'), desc: t('คนต้องกินทุกวัน ปันผลดี', 'People eat every day. Good dividends.'), kind: 'share', price: 90, drift: 0.03, vol: 0.06, tags: ['stock', 'food'], dividend: 0.02 },
  { id: 'hibari', name: t('หุ้นสตูดิโอฮิบาริ', 'Hibari Studio'), desc: t('ดังเรื่องเดียวราคาพุ่ง', 'One hit and it flies.'), kind: 'share', price: 260, drift: 0.05, vol: 0.18, tags: ['stock', 'culture'] },
  { id: 'atlas', name: t('หุ้นอัตลาส โลจิสติกส์', 'Atlas Logistics'), desc: t('ขนส่งทั้งโลก', 'Carries the whole world around.'), kind: 'share', price: 480, drift: 0.04, vol: 0.09, tags: ['stock', 'trade'], dividend: 0.008 },
  { id: 'helios', name: t('หุ้นเฮลิออส สเปซ', 'Helios Space'), desc: t('เดิมพันกับอนาคตนอกโลก', 'A bet on a future off Earth.'), kind: 'share', price: 720, drift: 0.075, vol: 0.22, tags: ['stock', 'space', 'tech'] },
  { id: 'res-minerals', name: t('แร่หายาก', 'Rare minerals'), desc: t('ขายที่ท่าเรือการค้า', 'Sold at trading ports.'), kind: 'resource', price: 4200, drift: 0, vol: 0.13, tags: ['resource', 'space'] },
  { id: 'res-data', name: t('ข้อมูลวิจัย', 'Research data'), desc: t('ขายที่ท่าเรือการค้า', 'Sold at trading ports.'), kind: 'resource', price: 2900, drift: 0, vol: 0.1, tags: ['resource'] },
  { id: 'res-shards', name: t('เศษแสง', 'Light shards'), desc: t('เงินตราของดินแดนลึกลับ', 'The money of the Mystery Lands.'), kind: 'resource', price: 1500, drift: 0, vol: 0.12, tags: ['resource', 'mystery'] },
];
