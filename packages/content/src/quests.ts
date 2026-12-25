import type { Fx, Goal, QuestDef, QuestKind, Text } from '@lj/engine';
import { t } from './lib.ts';

const q = (kind: QuestKind, id: string, title: Text, goal: Goal, reward: Fx, extra: Partial<QuestDef> = {}): QuestDef => ({ id, kind, title, goal, reward, ...extra });
/** Quests that follow one another: a world's story, or a role's personal path. */
const chain = (kind: 'main' | 'personal', key: { world?: string; role?: string }, prefix: string, steps: [Text, Text, Goal, Fx][]) =>
  steps.map(([title, text, goal, reward], i) => q(kind, `${prefix}-${i + 1}`, title, goal, reward, { ...key, text, step: i + 1, roleXp: kind === 'personal' ? 3 : 2, ...(i < steps.length - 1 && { next: `${prefix}-${i + 2}` }) }));

export const quests: QuestDef[] = [
  ...chain('main', { world: 'thailand' }, 'm-th', [
    [t('ตั้งหลัก', 'Finding your feet'), t('หางานแรกให้ได้ แม่โทรมาถามทุกวัน', 'Find a first job. Your mother calls every day to ask.'), { count: 'hired', n: 1 }, { money: 4000, happiness: 6 }],
    [t('เมืองไทยใหญ่กว่าที่คิด', 'Bigger than you thought'), t('ออกไปให้เห็นอย่างน้อย 5 ที่', 'Get out and see at least 5 places.'), { reach: 'visited', n: 5 }, { money: 6000, card: 1 }],
    [t('รากที่หยั่งลงดิน', 'Putting down roots'), t('มีที่ของตัวเองสักแห่ง', 'Own a place of your own.'), { reach: 'props', n: 1 }, { happiness: 12, money: 8000, relic: 1 }],
  ]),
  ...chain('main', { world: 'japan' }, 'm-jp', [
    [t('ก้าวแรกในแดนอาทิตย์อุทัย', 'First steps in Japan'), t('ทำงานในญี่ปุ่นหรือที่ไหนก็ได้อีก 2 ครั้ง', 'Work twice more.'), { count: 'work', n: 2 }, { money: 9000 }],
    [t('ศิลปะแห่งความใส่ใจ', 'The art of care'), t('พัฒนาทักษะใดทักษะหนึ่งให้ถึง 4', 'Bring any skill to 4.'), { reach: 'skill', n: 4 }, { perf: 20, happiness: 8 }],
    [t('ยอดฟูจิยามเช้า', 'Fuji at sunrise'), t('สำรวจญี่ปุ่น 2 ครั้ง', 'Explore Japan twice.'), { count: 'explore', arg: 'japan', n: 2 }, { relic: 1, happiness: 12 }],
  ]),
  ...chain('main', { world: 'global' }, 'm-gl', [
    [t('คนแปลกหน้าในเมืองใหญ่', 'A stranger in the big city'), t('ทำความรู้จักผู้คน 3 ครั้ง', 'Spend time with people 3 times.'), { count: 'social', n: 3 }, { money: 14000, social: 4 }],
    [t('เงินต่อเงิน', 'Money makes money'), t('มีทรัพย์สินสุทธิ ฿400,000', 'Reach a net worth of ฿400,000.'), { reach: 'netWorth', n: 400_000 }, { card: 2, happiness: 8 }],
    [t('ชื่อบนยอดตึก', 'Your name on the tower'), t('ไปถึงตำแหน่งระดับ 4 หรือสูงกว่า', 'Reach job level 4 or higher.'), { reach: 'jobLevel', n: 4 }, { money: 40000, happiness: 14 }],
  ]),
  ...chain('main', { world: 'mystery' }, 'm-my', [
    [t('ตามแสงไป', 'Follow the light'), t('สำรวจดินแดนลึกลับ 2 ครั้ง', 'Explore the Mystery Lands twice.'), { count: 'explore', arg: 'mystery', n: 2 }, { res: { shards: 6 }, xp: 5 }],
    [t('คนที่ฟังประตู', 'The one who listens to doors'), t('มีของโบราณ 4 ชิ้น', 'Own 4 relics.'), { reach: 'relics', n: 4 }, { buff: { id: 'sure', rounds: 6, sureFind: true }, intelligence: 4 }],
    [t('บันไดเหนือเมฆ', 'The stair above the clouds'), t('ค้นหาสถานที่ลับให้พบ', 'Find a hidden place.'), { count: 'secret', n: 1 }, { relic: 1, happiness: 16 }],
  ]),
  ...chain('main', { world: 'space' }, 'm-sp', [
    [t('หายใจลึกๆ', 'Take a deep breath'), t('เติมเสบียง 2 ครั้ง', 'Stock up on supplies twice.'), { count: 'supply', n: 2 }, { res: { fuel: 3, cells: 2 } }],
    [t('ฝุ่นที่มีค่า', 'Precious dust'), t('ขุดแร่ให้ได้ 6 หน่วย', 'Mine 6 minerals.'), { count: 'mine', n: 6 }, { money: 30000, res: { minerals: 3 } }],
    [t('บ้านหลังใหม่ของมนุษย์', 'A new home for us all'), t('เปิดกิจการหรืออาณานิคมในอวกาศ', 'Open a business or found a colony.'), { reach: 'biz', n: 1 }, { happiness: 20, relic: 1 }],
  ]),
  ...chain('personal', { role: 'workaholic' }, 'p-work', [
    [t('พิสูจน์ตัวเอง', 'Prove yourself'), t('ทำงาน 4 ครั้ง', 'Work 4 times.'), { count: 'work', n: 4 }, { perf: 15, money: 3000 }],
    [t('บันไดขั้นต่อไป', 'The next rung'), t('เลื่อนตำแหน่ง 2 ครั้ง', 'Be promoted twice.'), { count: 'promo', n: 2 }, { money: 12000, card: 1 }],
    [t('บนสุดของตึก', 'Top of the building'), t('ไปถึงตำแหน่งระดับ 5', 'Reach job level 5.'), { reach: 'jobLevel', n: 5 }, { money: 50000, happiness: 15 }]]),
  ...chain('personal', { role: 'entrepreneur' }, 'p-biz', [
    [t('ร้านแรก', 'The first shop'), t('เปิดกิจการแห่งแรก', 'Open your first business.'), { reach: 'biz', n: 1 }, { money: 6000, bizRep: 10 }],
    [t('ลูกค้าต่อแถว', 'A queue outside'), t('กำไรธุรกิจรวม ฿40,000', 'Make ฿40,000 in business profit.'), { count: 'bizProfit', n: 40_000 }, { bizSat: 20, card: 1 }],
    [t('อาณาจักรเล็กๆ', 'A small empire'), t('มีกิจการ 3 แห่ง', 'Run 3 businesses.'), { reach: 'biz', n: 3 }, { money: 50000, happiness: 12 }]]),
  ...chain('personal', { role: 'artist' }, 'p-art', [
    [t('ลายเซ็นแรก', 'First signature'), t('มีทักษะใดทักษะหนึ่งถึง 3', 'Bring any skill to 3.'), { reach: 'skill', n: 3 }, { happiness: 8, money: 4000 }],
    [t('ชีวิตคือวัตถุดิบ', 'Life is the material'), t('พบเหตุการณ์ชีวิต 6 ครั้ง', 'Live through 6 events.'), { count: 'event', n: 6 }, { skill: ['arts', 1], card: 1 }],
    [t('ผลงานที่คนจำได้', 'Work people remember'), t('ใช้ความสามารถพิเศษ 4 ครั้ง', 'Use your special ability 4 times.'), { count: 'ability', n: 4 }, { money: 45000, happiness: 15 }]]),
  ...chain('personal', { role: 'explorer' }, 'p-exp', [
    [t('เก็บกระเป๋า', 'Pack a bag'), t('ไป 6 สถานที่', 'Visit 6 places.'), { reach: 'visited', n: 6 }, { money: 5000, card: 1 }],
    [t('นอกแผนที่', 'Off the map'), t('มีของโบราณ 4 ชิ้น', 'Own 4 relics.'), { reach: 'relics', n: 4 }, { happiness: 10, money: 10000 }],
    [t('สามขอบฟ้า', 'Three horizons'), t('ไปให้ถึง 3 โลก', 'Set foot in 3 worlds.'), { reach: 'worlds', n: 3 }, { relic: 1, money: 30000 }]]),
  ...chain('personal', { role: 'scientist' }, 'p-sci', [
    [t('สมมติฐานแรก', 'First hypothesis'), t('เรียน 4 ครั้ง', 'Study 4 times.'), { count: 'study', n: 4 }, { intelligence: 5, money: 4000 }],
    [t('ห้องสมุดคือบ้าน', 'The library is home'), t('ปัญญาถึง 75', 'Reach 75 intelligence.'), { reach: 'intelligence', n: 75 }, { money: 12000, card: 1 }],
    [t('ชื่อในวารสาร', 'Published'), t('จบปริญญาโทขึ้นไป', 'Finish a master degree or higher.'), { reach: 'edu', n: 2 }, { money: 35000, res: { data: 6 }, happiness: 12 }]]),
  ...chain('personal', { role: 'investor' }, 'p-inv', [
    [t('ก้อนแรก', 'The first stake'), t('ลงทุน 3 ครั้ง', 'Invest 3 times.'), { count: 'invest', n: 3 }, { money: 5000, skill: ['finance', 0.6] }],
    [t('ให้เงินทำงาน', 'Let money work'), t('กำไรจากการลงทุนรวม ฿15,000', 'Make ฿15,000 from investing.'), { count: 'investProfit', n: 15_000 }, { card: 2, happiness: 8 }],
    [t('อิสรภาพทางการเงิน', 'Financial freedom'), t('ทรัพย์สินสุทธิ ฿800,000', 'Reach a net worth of ฿800,000.'), { reach: 'netWorth', n: 800_000 }, { money: 50000, happiness: 14 }]]),

  // this round only
  q('round', 'r-rest', t('พักบ้างนะ', 'Take a break'), { count: 'rest', n: 1 }, { happiness: 4, money: 600 }), q('round', 'r-work', t('วันขยัน', 'A busy day'), { count: 'work', n: 2 }, { money: 1500 }),
  q('round', 'r-move', t('ขยับขา', 'Stretch your legs'), { count: 'steps', n: 6 }, { health: 4, money: 700 }), q('round', 'r-social', t('ทักทายกันหน่อย', 'Say hello'), { count: 'social', n: 1 }, { social: 1, happiness: 4 }),
  q('round', 'r-fit', t('ยืดเส้นยืดสาย', 'Loosen up'), { count: 'exercise', n: 1 }, { health: 4, stress: -4 }), q('round', 'r-buy', t('ของมันต้องมี', 'You simply must have it'), { count: 'buy', n: 1 }, { money: 800, happiness: 3 }),
  q('round', 'r-study', t('หน้าหนังสือวันละหน้า', 'A page a day'), { count: 'study', n: 1 }, { intelligence: 2, money: 800 }, { when: { studying: true } }), q('round', 'r-explore', t('อยากรู้อยากเห็น', 'Curious'), { count: 'explore', n: 1 }, { xp: 4, money: 1200 }),
  q('round', 'r-manage', t('เจ้าของมาดูเอง', "The owner's eye"), { count: 'manage', n: 1 }, { bizSat: 8, money: 800 }, { when: { biz: true } }), q('round', 'r-pet', t('เวลาของเจ้าขนฟู', 'Time for the furry one'), { count: 'care', n: 1 }, { bond: 6, happiness: 4 }, { when: { pet: true } }),
  q('round', 'r-place', t('ไปให้ถึงจุดหมาย', 'Arrive somewhere'), { count: 'visit', n: 1 }, { money: 900 }), q('round', 'r-date', t('คืนพิเศษ', 'A special night'), { count: 'date', n: 1 }, { affection: 5, happiness: 5 }, { when: { dating: true } }),
  // within five rounds
  q('season', 's-work', t('ช่วงเร่งงาน', 'Crunch time'), { count: 'work', n: 7 }, { money: 8000, perf: 10 }), q('season', 's-fit', t('หุ่นดีมีวินัย', 'In good shape'), { count: 'exercise', n: 4 }, { health: 14, happiness: 6 }),
  q('season', 's-social', t('เครือข่ายเพื่อน', 'A circle of friends'), { count: 'social', n: 5 }, { social: 6, card: 1 }), q('season', 's-study', t('ภาคเรียนเข้มข้น', 'A hard semester'), { count: 'study', n: 4 }, { intelligence: 6, money: 5000 }),
  q('season', 's-travel', t('สามที่ใหม่', 'Three new places'), { count: 'newPlace', n: 3 }, { money: 6000, card: 1 }), q('season', 's-earn', t('ปีทอง', 'A golden year'), { count: 'earn', n: 60_000 }, { happiness: 10, card: 1 }),
  q('season', 's-invest', t('สร้างพอร์ต', 'Build a portfolio'), { count: 'invest', n: 3 }, { money: 5000, skill: ['finance', 0.5] }), q('season', 's-zen', t('ใจนิ่ง', 'A calm mind'), { count: 'rest', n: 5 }, { stress: -20, happiness: 8 }),
  // career
  q('career', 'c-promo', t('ก้าวขึ้นอีกขั้น', 'One step up'), { count: 'promo', n: 1 }, { money: 6000, happiness: 6 }, { when: { job: true } }), q('career', 'c-level3', t('ระดับหัวหน้า', 'In charge'), { reach: 'jobLevel', n: 3 }, { money: 12000, card: 1 }, { when: { job: true } }),
  q('career', 'c-skill6', t('มือหนึ่งของวงการ', 'Among the best'), { reach: 'skill', n: 6 }, { money: 12000, perf: 20 }), q('career', 'c-degree', t('ใบปริญญา', 'The degree'), { reach: 'edu', n: 1 }, { money: 6000, happiness: 8 }),
  q('career', 'c-free', t('รับจ้างอิสระ', 'On your own terms'), { count: 'freelance', n: 3 }, { money: 6000, skill: ['best', 0.6] }),
  // exploration, one per world
  q('explore', 'x-th', t('ความลับใต้เจดีย์', 'Secrets under the chedi'), { count: 'explore', arg: 'thailand', n: 3 }, { relic: 1 }, { world: 'thailand' }), q('explore', 'x-jp', t('ตามรอยมังกรหิมะ', 'On the trail of the snow dragon'), { count: 'explore', arg: 'japan', n: 3 }, { relic: 1 }, { world: 'japan' }),
  q('explore', 'x-gl', t('ตรอกที่ไม่มีชื่อ', 'Alleys without names'), { count: 'explore', arg: 'global', n: 3 }, { relic: 1, money: 8000 }, { world: 'global' }), q('explore', 'x-my', t('เสียงจากใต้พิภพ', 'A voice from below'), { count: 'explore', arg: 'mystery', n: 4 }, { discover: 1, res: { shards: 5 } }, { world: 'mystery' }),
  q('explore', 'x-sp', t('จุดสีซีด', 'The pale dot'), { count: 'explore', arg: 'space', n: 3 }, { discover: 1, res: { minerals: 4 } }, { world: 'space' }),
  // with other players
  q('multi', 'mp-friend', t('เพื่อนร่วมทาง', 'Travel companions'), { count: 'friends', n: 2 }, { happiness: 8, card: 1 }), q('multi', 'mp-give', t('น้ำใจงาม', 'A kind hand'), { count: 'give', n: 1 }, { happiness: 10, social: 3 }),
  q('multi', 'pvp-duel', t('ใครแน่กว่า', 'Who is better?'), { count: 'challenge', n: 1 }, { money: 4000, card: 1 }), q('multi', 'mp-cards', t('นักเล่นการ์ด', 'Card player'), { count: 'cardsPlayed', n: 4 }, { card: 2 }),
  // hidden until done
  q('hidden', 'h-broke', t('ล้มแล้วลุก', 'Down, not out'), { count: 'broke', n: 2 }, { money: 10000, happiness: 12 }, { roleXp: 2 }), q('hidden', 'h-calm', t('นั่งดูเมฆ', 'Watching clouds'), { count: 'tile:calm', n: 3 }, { stress: -25, happiness: 10 }, { roleXp: 2 }),
  q('hidden', 'h-gift', t('ซานตาคลอสประจำซอย', 'The neighbourhood Santa'), { count: 'gift', n: 6 }, { happiness: 14, card: 2 }, { roleXp: 2 }), q('hidden', 'h-genius', t('สมองเพชร', 'A brilliant mind'), { reach: 'intelligence', n: 95 }, { money: 25000 }, { roleXp: 3 }),
  q('hidden', 'h-walk', t('หมื่นก้าว', 'Ten thousand steps'), { count: 'steps', n: 120 }, { health: 20, relic: 1 }, { roleXp: 3 }),
];
