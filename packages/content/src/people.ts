import type { AchievementDef, BackgroundDef, CrisisDef, RoleDef, TeamGoalDef, WorldEventDef } from '@lj/engine';
import { t } from './lib.ts';

export const roles: RoleDef[] = [
  { id: 'workaholic', name: t('คนบ้างาน', 'Workaholic'), desc: t('ไต่ตำแหน่งไวกว่าใคร แต่ต้องคอยดูแลใจตัวเอง', 'Climbs faster than anyone, if the mind keeps up.'), good: [t('ผลงานเพิ่มเร็วขึ้น 25%', 'Performance grows 25% faster'), t('เงินเดือน +8%', 'Pay +8%')], bad: t('ความเครียดจากงาน +20%', 'Work stress +20%'), mods: { perf: 1.25, pay: 1.08, workStress: 1.2 }, personality: 'career',
    ability: { name: t('โหมดปั่นงาน', 'Overdrive'), desc: t('แอ็กชัน +3 รอบนี้ แลกกับความเครียด +16', '+3 actions this turn for +16 stress'), cooldown: 4, fx: { ap: 3, stress: 16 } } },
  { id: 'entrepreneur', name: t('ผู้ประกอบการ', 'Entrepreneur'), desc: t('มองเห็นร้านในทุกหัวมุมถนน', 'Sees a shop on every corner.'), good: [t('กำไรธุรกิจ +12%', 'Business income +12%'), t('ค่าเปิดและขยายกิจการ −12%', 'Opening and growing costs −12%')], bad: t('เงินเดือนประจำ −10%', 'Salary −10%'), mods: { biz: 1.12, bizCost: 0.88, bizRisk: 0.85, pay: 0.9 }, personality: 'builder',
    ability: { name: t('พรีเซนต์ปิดดีล', 'The big pitch'), desc: t('ทุกกิจการ: ความพอใจ +25 ชื่อเสียง +12 และได้เงินทุน', 'All your businesses: satisfaction +25, reputation +12, and some capital'), cooldown: 4, fx: { money: 3000 }, special: 'pitch' } },
  { id: 'artist', name: t('ศิลปิน', 'Artist'), desc: t('ขายความรู้สึกเป็นอาชีพ', 'Sells feelings for a living.'), good: [t('รายได้งานศิลป์ +30%', 'Creative income +30%'), t('ความสุข +2 ต่อรอบ', 'Happiness +2 each round')], bad: t('ผลงานสายอื่นช้าลง 8%', 'Performance grows 8% slower'), mods: { artPay: 1.3, happyDrift: 2, social: 1.1, perf: 0.92 }, personality: 'balanced',
    ability: { name: t('ผลงานชิ้นเอก', 'Masterpiece'), desc: t('ขายงานหนึ่งชิ้น ราคาตามทักษะศิลปะ', 'Sell one work, priced by your art skill'), cooldown: 3, fx: { happiness: 8, skill: ['arts', 0.4] }, special: 'art' } },
  { id: 'explorer', name: t('นักสำรวจ', 'Explorer'), desc: t('ที่ที่ยังไม่เคยไปคือที่ที่ดีที่สุด', 'The best place is one not yet seen.'), good: [t('ค่าเดินทาง −30%', 'Travel costs −30%'), t('สำรวจได้ผลขึ้น 25% ระยะเดิน +1', 'Exploring 25% better, reach +1')], bad: t('อยู่บ้านไม่ติด บ้านแพงขึ้น 10%', 'Never settles: homes cost 10% more'), mods: { travelCost: 0.7, explore: 1.25, reach: 1, propPrice: 1.1 }, personality: 'explorer',
    ability: { name: t('สัญชาตญาณนักเดินทาง', "Traveller's instinct"), desc: t('ระยะเดิน +3 และสำรวจครั้งถัดไปเจอของแน่นอน', '+3 reach, and the next exploration surely finds a relic'), cooldown: 5, fx: { reach: 3, buff: { id: 'sure', rounds: 4, sureFind: true } } } },
  { id: 'scientist', name: t('นักวิทยาศาสตร์', 'Scientist'), desc: t('ถามว่า "ทำไม" จนถึงดวงดาว', 'Asked "why" all the way to the stars.'), good: [t('เรียนและวิจัยเร็วขึ้น 25%', 'Study and research 25% faster'), t('ค่าเรียน −20%', 'Course costs −20%')], bad: t('เข้าสังคมได้ผลน้อยลง 12%', 'Socialising works 12% less'), mods: { study: 1.25, studyCost: 0.8, skillGain: 1.15, social: 0.88 }, personality: 'balanced',
    ability: { name: t('ยูเรก้า!', 'Eureka!'), desc: t('เรียนคืบหน้า 1 ครั้ง ปัญญา +4 ข้อมูลวิจัย +3', 'One study session done, intelligence +4, research data +3'), cooldown: 4, fx: { study: 1, intelligence: 4, res: { data: 3 }, happiness: 4 } } },
  { id: 'investor', name: t('นักลงทุน', 'Investor'), desc: t('ให้เงินตื่นเช้าไปทำงานแทน', 'Lets the money get up early.'), good: [t('กำไรจากการลงทุน +20%', 'Investment gains +20%'), t('ซื้ออสังหาฯ ถูกลง 10% ค่าเช่าที่ได้ +15%', 'Property 10% cheaper, rent income +15%')], bad: t('งานกินพลังงาน +10%', 'Work takes 10% more energy'), mods: { invest: 1.2, propPrice: 0.9, rentIncome: 1.15, workEnergy: 1.1 }, personality: 'investor',
    ability: { name: t('อ่านเกมตลาด', 'Read the market'), desc: t('เห็นทิศทางราคาทุกตัวล่วงหน้า 2 รอบ', 'See where every price goes next, for 2 rounds'), cooldown: 4, fx: { buff: { id: 'tip', rounds: 2, forecast: true }, money: 1500 } } },
];

export const backgrounds: BackgroundDef[] = [
  { id: 'student', name: t('นักเรียนธรรมดา', 'Ordinary student'), desc: t('เริ่มเร็ว มีเวลามากที่สุด', 'Starts young, with the most time ahead.'), age: 18, money: 0, edu: 0, int: 45, soc: 35, skills: { education: 0.5 }, mods: { study: 1.08 } },
  { id: 'graduate', name: t('บัณฑิตจบใหม่', 'Fresh graduate'), desc: t('มีปริญญา แต่ยังไม่มีเงิน', 'A degree, and not much money.'), age: 22, money: -9000, edu: 1, int: 52, soc: 35, skills: { business: 1, tech: 1 } },
  { id: 'office', name: t('พนักงานออฟฟิศ', 'Office worker'), desc: t('มีประสบการณ์และเงินเก็บบ้าง', 'Some experience and some savings.'), age: 26, money: 8000, edu: 0, int: 45, soc: 40, skills: { business: 2.2, finance: 1 } },
  { id: 'founder', name: t('คนค้าขาย', 'Shopkeeper'), desc: t('โตมากับหน้าร้าน', 'Grew up behind the counter.'), age: 24, money: 12000, edu: 0, int: 40, soc: 48, skills: { business: 1.2, hospitality: 2 }, mods: { biz: 1.04 } },
  { id: 'wealthy', name: t('ลูกหลานบ้านรวย', 'Wealthy family'), desc: t('เงินเยอะ แต่ใช้ชีวิตแพง', 'Lots of money, and expensive habits.'), age: 22, money: 45000, edu: 0, int: 42, soc: 45, skills: {}, mods: { livingCost: 1.35, happyDrift: -1 } },
  { id: 'freelancer', name: t('ฟรีแลนซ์', 'Freelancer'), desc: t('ไม่มีเจ้านาย ไม่มีวันหยุด', 'No boss, no days off.'), age: 24, money: 3000, edu: 0, int: 46, soc: 38, skills: { arts: 2.5, tech: 1 }, item: 'coffee' },
  { id: 'adventurer', name: t('นักผจญภัย', 'Adventurer'), desc: t('กระเป๋าใบเดียวก็ไปได้', 'One bag is enough.'), age: 21, money: -4000, edu: 0, int: 40, soc: 45, skills: { hospitality: 1, science: 0.5 }, item: 'boots' },
  { id: 'scientist', name: t('เด็กโอลิมปิกวิชาการ', 'Science prodigy'), desc: t('ฉลาดมาก เพื่อนน้อย', 'Very bright, few friends.'), age: 19, money: -3000, edu: 0, int: 62, soc: 22, skills: { science: 2.5, engineering: 1 } },
];

export const achievements: AchievementDef[] = [
  { id: 'first-job', name: t('เงินเดือนเดือนแรก', 'First pay cheque'), desc: t('ได้งานครั้งแรก', 'Get hired for the first time'), goal: { count: 'hired', n: 1 } },
  { id: 'top-job', name: t('ห้องมุมตึก', 'Corner office'), desc: t('ไปถึงตำแหน่งระดับ 5', 'Reach job level 5'), goal: { reach: 'jobLevel', n: 5 } },
  { id: 'graduate', name: t('โยนหมวก', 'Hats in the air'), desc: t('จบปริญญาตรี', 'Finish a bachelor degree'), goal: { reach: 'edu', n: 1 } },
  { id: 'doctor', name: t('ด็อกเตอร์', 'Doctor, doctor'), desc: t('จบปริญญาเอก', 'Finish a doctorate'), goal: { reach: 'edu', n: 3 } },
  { id: 'home', name: t('กุญแจดอกแรก', 'First key'), desc: t('ซื้อบ้านหลังแรก', 'Buy your first home'), goal: { reach: 'props', n: 1 } },
  { id: 'landlord', name: t('เจ้าของซอย', 'Owner of the street'), desc: t('มีอสังหาฯ 4 แห่ง', 'Own 4 properties'), goal: { reach: 'props', n: 4 } },
  { id: 'open', name: t('เปิดร้านวันแรก', 'Open for business'), desc: t('เปิดกิจการแรก', 'Open your first business'), goal: { reach: 'biz', n: 1 } },
  { id: 'chain', name: t('เครือข่ายทั่วโลก', 'Everywhere at once'), desc: t('มีกิจการ 4 แห่งพร้อมกัน', 'Run 4 businesses at once'), goal: { reach: 'biz', n: 4 } },
  { id: 'married', name: t('ใช่เลย คนนี้', 'The one'), desc: t('แต่งงาน', 'Get married'), goal: { reach: 'married', n: 1 } },
  { id: 'family', name: t('บ้านเสียงดัง', 'A loud house'), desc: t('มีลูก 3 คน', 'Have 3 children'), goal: { reach: 'kids', n: 3 } },
  { id: 'pets', name: t('ทาสตัวจริง', 'Who owns whom?'), desc: t('เลี้ยงสัตว์ 2 ตัว', 'Keep 2 pets'), goal: { reach: 'pets', n: 2 } },
  { id: 'million', name: t('เศรษฐีเงินล้าน', 'Millionaire'), desc: t('ทรัพย์สินสุทธิ ฿1,000,000', 'Net worth of ฿1,000,000'), goal: { reach: 'netWorth', n: 1_000_000 } },
  { id: 'five-million', name: t('มหาเศรษฐี', 'Tycoon'), desc: t('ทรัพย์สินสุทธิ ฿5,000,000', 'Net worth of ฿5,000,000'), goal: { reach: 'netWorth', n: 5_000_000 } },
  { id: 'broke', name: t('มาม่าทั้งเดือน', 'Noodles all month'), desc: t('เงินหมดแล้วลุกขึ้นใหม่', 'Run out of money and carry on'), goal: { count: 'broke', n: 1 }, secret: true },
  { id: 'relic5', name: t('พิพิธภัณฑ์ในห้องนอน', 'Bedroom museum'), desc: t('มีของโบราณ 5 ชิ้น', 'Own 5 relics'), goal: { reach: 'relics', n: 5 } },
  { id: 'relic12', name: t('ภัณฑารักษ์', 'The curator'), desc: t('มีของโบราณ 12 ชิ้น', 'Own 12 relics'), goal: { reach: 'relics', n: 12 } },
  { id: 'thai-all', name: t('เที่ยวเมืองไทยไม่ไปไม่รู้', 'Thailand, end to end'), desc: t('ไปครบ 8 สถานที่', 'Visit 8 places'), goal: { reach: 'visited', n: 8 } },
  { id: 'world-all', name: t('พลเมืองจักรวาล', 'Citizen of everywhere'), desc: t('ไปครบทั้ง 5 โลก', 'Set foot in all 5 worlds'), goal: { reach: 'worlds', n: 5 } },
  { id: 'space', name: t('ก้าวเล็กๆ', 'One small step'), desc: t('ออกสำรวจในอวกาศครั้งแรก', 'Explore in Outer Space'), goal: { count: 'explore:space', n: 1 }, world: 'space' },
  { id: 'secret', name: t('ไม่มีในแผนที่', 'Not on the map'), desc: t('พบสถานที่ลับ', 'Find a hidden place'), goal: { count: 'secret', n: 1 }, secret: true },
  { id: 'miner', name: t('มือเปื้อนฝุ่นดาว', 'Stardust hands'), desc: t('ขุดแร่รวม 20 หน่วย', 'Mine 20 minerals'), goal: { count: 'mine', n: 20 } },
  { id: 'trader', name: t('ซื้อถูกขายแพง', 'Buy low, sell high'), desc: t('กำไรจากการลงทุนรวม ฿50,000', 'Make ฿50,000 from investing'), goal: { count: 'investProfit', n: 50000 } },
  { id: 'debt-free', name: t('ปลดหนี้', 'Debt free'), desc: t('คืนเงินกู้จนหมด', 'Pay back a loan in full'), goal: { count: 'debtFree', n: 1 } },
  { id: 'champion', name: t('ใจสู้', 'Good sport'), desc: t('ชนะการดวล 3 ครั้ง', 'Win 3 challenges'), goal: { count: 'challengeWon', n: 3 } },
];

export const teamGoals: TeamGoalDef[] = [
  { id: 'fund', name: t('กองทุนกลางของทีม', 'Fill the shared fund'), goal: { sum: 'fund', per: 40000 } }, { id: 'wealth', name: t('ทรัพย์สินรวมของทีม', 'Total net worth of the team'), goal: { sum: 'netWorth', per: 350000 } }, { id: 'explore', name: t('ออกสำรวจด้วยกัน', 'Explore together'), goal: { sum: 'explore', per: 6 } },
  { id: 'relics', name: t('รวบรวมของโบราณ', 'Collect relics'), goal: { sum: 'relics', per: 3 } }, { id: 'promo', name: t('เลื่อนตำแหน่งทั้งทีม', 'Promotions across the team'), goal: { sum: 'promo', per: 2 } }, { id: 'study', name: t('ชั่วโมงเรียนของทีม', 'Study sessions'), goal: { sum: 'study', per: 7 } },
  { id: 'friends', name: t('ใช้เวลาด้วยกัน', 'Spend time together'), goal: { sum: 'friends', per: 5 } }, { id: 'worlds', name: t('ไปให้ถึงหลายโลก', 'Reach many worlds'), goal: { sum: 'worlds', per: 2 } },
];
export const crises: CrisisDef[] = [
  { id: 'flood', title: t('น้ำท่วมใหญ่', 'The great flood'), text: t('ช่วยกันบริจาคเข้ากองทุนก่อนหมดเวลา', 'Give to the fund before time runs out.'), per: 5000, fail: { happiness: -10, stress: 12, money: -4000 }, win: { happiness: 8, card: 1 } },
  { id: 'virus', title: t('ไวรัสระบาด', 'An outbreak'), text: t('ต้องซื้อวัคซีนให้ทุกคน', 'Everyone needs a vaccine.'), per: 6000, fail: { health: -22, energy: -10 }, win: { health: 8, happiness: 5 } },
  { id: 'meteor', title: t('อุกกาบาตกำลังมา', 'Incoming meteor'), text: t('สร้างเกราะให้ทันก่อนมันจะถึง', 'Build the shield before it arrives.'), per: 8000, fail: { money: -9000, stress: 18 }, win: { happiness: 10, relic: 1 } },
  { id: 'crash', title: t('ธนาคารโลกสะดุด', 'A global bank stumbles'), text: t('รวมเงินพยุงไว้ก่อนล้มทั้งแถว', 'Hold it up before the rest fall too.'), per: 7000, fail: { cashPct: -12, stress: 10 }, win: { salary: 1, happiness: 5 } },
];

export const worldEvents: WorldEventDef[] = [
  { id: 'songkran', world: 'thailand', every: [5, 2], rounds: 1, good: true, title: t('สงกรานต์', 'Songkran'), text: t('ทั้งประเทศเล่นน้ำ ร้านค้าขายดี ความเครียดละลาย', 'The whole country is throwing water. Shops are full and stress washes away.'), fx: { happiness: 9, stress: -10, hygiene: 10 }, mods: { biz: 1.2, social: 1.3 }, market: ['tourism', 5] },
  { id: 'loykrathong', world: 'thailand', every: [5, 4], rounds: 1, good: true, title: t('ลอยกระทง', 'Loy Krathong'), text: t('แสงเทียนเต็มแม่น้ำ คนที่คบกันยิ่งใกล้กัน', 'Candles fill the river, and couples grow closer.'), fx: { happiness: 7, affection: 6 }, mods: { social: 1.35 } },
  { id: 'tourism', world: 'thailand', weight: 0.1, rounds: 2, good: true, title: t('นักท่องเที่ยวทะลัก', 'Tourism boom'), text: t('โรงแรมเต็มทุกคืน ธุรกิจรายได้ +25%', 'Every hotel is full. Business income +25%.'), mods: { biz: 1.25, rentIncome: 1.2 }, market: ['tourism', 12] },
  { id: 'floodth', world: 'thailand', weight: 0.07, rounds: 1, good: false, title: t('น้ำท่วมฉับพลัน', 'Flash floods'), text: t('เดินทางลำบาก ค่าใช้จ่ายสูงขึ้น', 'Getting around is hard and everything costs more.'), fx: { stress: 7, hygiene: -10 }, mods: { travelCost: 1.6, livingCost: 1.25, reach: -2 } },
  { id: 'sakura', world: 'japan', every: [4, 1], rounds: 1, good: true, title: t('ซากุระบาน', 'Cherry blossom'), text: t('ทุกคนปูเสื่อใต้ต้นไม้ แม้แต่เจ้านาย', 'Everyone is under the trees, even the boss.'), fx: { happiness: 10, stress: -12 }, mods: { social: 1.3 } },
  { id: 'typhoon', world: 'japan', weight: 0.07, rounds: 1, good: false, title: t('ไต้ฝุ่น', 'Typhoon'), text: t('รถไฟหยุดวิ่ง อยู่บ้านกันก่อน', 'The trains have stopped. Stay in.'), fx: { stress: 6 }, mods: { reach: -3, biz: 0.8 } },
  { id: 'animeexpo', world: 'japan', weight: 0.1, rounds: 1, good: true, title: t('มหกรรมอนิเมะ', 'Animation expo'), text: t('งานสร้างสรรค์จ่ายดีเป็นพิเศษ', 'Creative work pays extra.'), mods: { artPay: 1.4 }, market: ['culture', 14] },
  { id: 'summit', world: 'global', weight: 0.1, rounds: 2, good: true, title: t('ประชุมสุดยอดเศรษฐกิจ', 'Economic summit'), text: t('เงินเดือนและกำไรขึ้นทั่วโลก', 'Pay and profits rise around the world.'), mods: { pay: 1.12, biz: 1.12 }, market: ['trade', 8] },
  { id: 'strike', world: 'global', weight: 0.08, rounds: 1, good: false, title: t('พนักงานขนส่งนัดหยุดงาน', 'Transport strike'), text: t('ค่าเดินทางพุ่งเท่าตัว', 'Travel costs double.'), mods: { travelCost: 2, reach: -1 }, market: ['trade', -8] },
  { id: 'fashion', world: 'global', every: [6, 3], rounds: 1, good: true, title: t('แฟชั่นวีก', 'Fashion week'), text: t('ทั้งเมืองแต่งตัว ร้านค้าคึกคัก', 'The whole city dresses up.'), fx: { happiness: 6 }, mods: { biz: 1.18, artPay: 1.2 } },
  { id: 'aurora', world: 'mystery', every: [4, 2], rounds: 1, good: true, title: t('คืนประตูเปิด', 'Night of open doors'), text: t('ของที่ซ่อนอยู่เผยตัวง่ายขึ้น', 'Hidden things are easier to find.'), fx: { happiness: 6, res: { shards: 2 } }, mods: { explore: 1.45 } },
  { id: 'whisper', world: 'mystery', weight: 0.09, rounds: 1, good: false, title: t('เสียงกระซิบในหมอก', 'Whispers in the mist'), text: t('นอนไม่ค่อยหลับกันทั้งเกาะ', 'Nobody on the island sleeps well.'), fx: { stress: 10, energy: -8 }, mods: { eventLuck: 0.85 }, market: ['mystery', 15] },
  { id: 'solarstorm', world: 'space', weight: 0.1, rounds: 1, good: false, title: t('พายุสุริยะ', 'Solar storm'), text: t('ระบบสำรองกินออกซิเจนเพิ่ม', 'Backup systems burn extra oxygen.'), fx: { res: { oxygen: -15 }, stress: 8 }, mods: { reach: -2 }, market: ['space', -8] },
  { id: 'meteors', world: 'space', every: [5, 3], rounds: 1, good: true, title: t('ฝนดาวตกแร่ทองคำ', 'Golden meteor shower'), text: t('แร่ลอยมาถึงประตูยาน', 'Minerals drift right up to the airlock.'), fx: { res: { minerals: 2 }, happiness: 6 }, market: ['space', 6] },
  { id: 'contact', world: 'space', weight: 0.07, rounds: 2, good: true, title: t('ทูตต่างดาวมาเยือน', 'Alien envoys arrive'), text: t('อยากซื้อทุกอย่างที่มนุษย์ทำ', 'They want to buy everything humans make.'), mods: { biz: 1.25, artPay: 1.4, social: 1.2 }, market: ['resource', 18] },
  { id: 'techwave', world: 'any', weight: 0.05, rounds: 2, good: true, title: t('คลื่นเทคโนโลยีใหม่', 'New wave of technology'), text: t('เรียนรู้เร็วขึ้น หุ้นเทคโนโลยีพุ่ง', 'Learning is faster and technology shares jump.'), mods: { study: 1.15, skillGain: 1.2 }, market: ['tech', 14] },
  { id: 'inflation', world: 'any', weight: 0.05, rounds: 2, good: false, title: t('ของแพงทั้งแผ่นดิน', 'Everything costs more'), text: t('ค่าครองชีพ +25%', 'Living costs +25%'), mods: { livingCost: 1.25 }, market: ['food', 8] },
];
