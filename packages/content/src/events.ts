import type { Choice, Cond, EventCategory, EventDef, Fx, Outcome, Text } from '@lj/engine';
import { t } from './lib.ts';

const o = (p: number, th: string, en: string, fx: Fx = {}): Outcome => ({ p, text: t(th, en), fx });
const c = (label: Text, outcomes: Outcome[], extra: Partial<Choice> = {}): Choice => ({ label, outcomes, ...extra });
const e = (id: string, cat: EventCategory, title: Text, text: Text, choices: Choice[], when?: Cond, weight = 10): EventDef => ({ id, cat, weight, title, text, choices, ...(when && { when }) });
const risk = (d: EventDef): EventDef => ({ ...d, risk: true });

/** The first outcome of a choice is the good one: skill and luck make it more likely. */
export const events: EventDef[] = [
  // ---- personal
  e('old-friend', 'personal', t('เพื่อนเก่าทักมา', 'A message from an old friend'), t('ไม่ได้คุยกันเจ็ดปี เขาอยากนัดกินข้าว', 'Seven years of silence, and now an invitation to dinner.'), [
    c(t('ไปเจอ', 'Go and meet'), [o(7, 'คุยกันจนร้านปิด เหมือนไม่เคยห่างกัน', 'You talked until the place closed, as if no time had passed.', { happiness: 12, social: 3 }), o(3, 'เขาชวนขายตรง คุณกินข้าวไปหนึ่งจานเต็ม', 'He wanted to sell you something. At least dinner was good.', { happiness: -3, stress: 4 })]),
    c(t('ส่งสติกเกอร์กลับไป', 'Send a sticker back'), [o(1, 'ไว้คราวหน้า คราวหน้าที่ไม่รู้เมื่อไหร่', 'Next time, whenever that is.', { stress: -3 })])]),
  e('morning-run', 'personal', t('ตื่นเช้าเอง', 'Awake at dawn'), t('ตีห้าครึ่ง ตาสว่าง ข้างนอกอากาศดี', 'Half past five, wide awake, and the air is lovely.'), [
    c(t('ออกไปวิ่ง', 'Go for a run'), [o(8, 'เห็นพระอาทิตย์ขึ้น ปอดโล่งทั้งวัน', 'You saw the sunrise and breathed easily all day.', { health: 8, happiness: 5, energy: -6 }), o(2, 'ข้อเท้าพลิก แต่ได้รู้จักร้านโจ๊ก', 'A twisted ankle, but you found a good porridge shop.', { health: -5, happiness: 3 })]),
    c(t('นอนต่อ', 'Go back to sleep'), [o(1, 'หลับอีกสองชั่วโมง คุ้ม', 'Two more hours. Worth it.', { energy: 12 })])]),
  e('book-club', 'personal', t('หนังสือที่วางไม่ลง', 'A book you cannot put down'), t('ห้าทุ่มแล้ว เหลืออีกครึ่งเล่ม', 'It is eleven at night and half the book is left.'), [
    c(t('อ่านจนจบ', 'Finish it'), [o(1, 'ตอนจบดีมาก ตาโหลมาก', 'A great ending, and very tired eyes.', { intelligence: 4, happiness: 6, energy: -12 })]),
    c(t('คั่นหน้าไว้', 'Mark the page'), [o(1, 'วินัยดีเยี่ยม', 'Excellent discipline.', { intelligence: 1, energy: 4 })])]),
  e('lost-wallet', 'personal', t('กระเป๋าเงินตกพื้น', 'A wallet on the pavement'), t('ข้างในมีเงินหนา กับรูปถ่ายครอบครัว', 'Thick with cash, and a family photo inside.'), [
    c(t('ตามหาเจ้าของ', 'Find the owner'), [o(6, 'คุณยายร้องไห้แล้วยัดรางวัลใส่มือ', 'The old lady cried and pressed a reward into your hand.', { money: 2500, happiness: 10, social: 2 }), o(4, 'เขาแค่พยักหน้า แต่คุณหลับสบาย', 'Only a nod, but you slept well.', { happiness: 7 })]),
    c(t('เก็บไว้', 'Keep it'), [o(1, 'เงินเข้ากระเป๋า แต่รูปถ่ายมองคุณอยู่', 'The money is yours. The photo keeps looking at you.', { money: 4500, happiness: -10, stress: 8 })])]),
  e('hobby', 'personal', t('งานอดิเรกใหม่', 'A new hobby'), t('เพื่อนชวนไปลองเวิร์กช็อปปั้นดิน', 'A friend invites you to a pottery class.'), [
    c(t('ลองดู', 'Try it'), [o(6, 'แก้วใบแรกเบี้ยว แต่คุณรักมัน', 'The first cup is crooked and you love it.', { happiness: 9, stress: -8, skill: ['arts', 0.5] }), o(4, 'ดินกระเด็นเต็มผนัง สนุกดี', 'Clay on every wall. Good fun.', { happiness: 5, hygiene: -10, stress: -6 })], { cost: 700 }),
    c(t('ไว้ก่อน', 'Maybe later'), [o(1, 'ปฏิทินคุณแน่นอยู่แล้ว', 'Your calendar is full enough.', {})])]),
  e('checkup', 'personal', t('ใบนัดตรวจสุขภาพ', 'Time for a check-up'), t('คลินิกส่งข้อความมาเตือนเป็นครั้งที่สาม', 'The clinic has reminded you three times now.'), [
    c(t('ไปตรวจ', 'Go'), [o(7, 'ผลออกมาดี หมอชมด้วย', 'All good. The doctor even praised you.', { health: 10, stress: -8 }), o(3, 'เจอเร็ว รักษาง่าย', 'Found early, easy to treat.', { health: 5, money: -1200 })], { cost: 900 }),
    c(t('เลื่อนอีก', 'Put it off'), [o(1, 'ครั้งที่สี่กำลังจะมา', 'Reminder four is on its way.', { health: -5, stress: 3 })])]),
  e('noisy', 'personal', t('เพื่อนบ้านร้องคาราโอเกะ', 'Karaoke next door'), t('ตีหนึ่ง เพลงที่สิบสอง', 'One in the morning. Song twelve.'), [
    c(t('ไปเคาะประตูคุยดีๆ', 'Knock and talk nicely'), [o(6, 'เขาขอโทษ แล้วให้ขนมมาถุงใหญ่', 'They apologised and gave you a bag of sweets.', { social: 2, happiness: 5 }), o(4, 'กลายเป็นการประชุมซอย', 'It became a street meeting.', { stress: 10 })], { skill: ['social', 45] }),
    c(t('ไปร้องด้วย', 'Join in'), [o(1, 'คุณได้คะแนน 98', 'You scored 98.', { happiness: 12, energy: -12, social: 2 })]),
    c(t('ใส่ที่อุดหู', 'Use ear plugs'), [o(1, 'ได้ยินเสียงหัวใจตัวเองแทน', 'Now you can hear your own heart.', { energy: -5 })])]),
  e('mirror', 'personal', t('วันเกิด', 'Birthday'), t('อีกปีแล้ว อยากฉลองแบบไหน', 'Another year. How will you mark it?'), [
    c(t('จัดงานใหญ่', 'Throw a party'), [o(1, 'คนมากันเต็ม เค้กไม่พอ', 'Everyone came. Not enough cake.', { happiness: 16, social: 3, energy: -6 })], { cost: 3000 }),
    c(t('กินเค้กชิ้นเล็กคนเดียว', 'One small cake, alone'), [o(1, 'เงียบ แต่ดี', 'Quiet, and good.', { happiness: 6, stress: -10 })])]),
  // ---- career
  e('promo-offer', 'career', t('โครงการใหญ่กำลังหาคน', 'A big project needs someone'), t('หัวหน้ามองมาทางคุณ แล้วมองอีกครั้ง', 'The boss looks at you, then looks again.'), [
    c(t('รับไว้', 'Take it'), [o(6, 'ผลงานออกมาดีเกินคาด', 'It went better than anyone hoped.', { perf: 32, stress: 12, salary: 0.5 }), o(4, 'เสร็จทัน แต่สภาพเหมือนผ่านสงคราม', 'Done in time, but you look like you came from a war.', { perf: 12, stress: 20, energy: -14 })], { skill: ['intelligence', 55] }),
    c(t('ขอแบ่งงานกับเพื่อนร่วมทีม', 'Share it with the team'), [o(1, 'ทีมช่วยกันจนจบ ทุกคนได้หน้า', 'The team pulled it off, and everyone shared the credit.', { perf: 14, social: 2, stress: 4 })]),
    c(t('ปฏิเสธ', 'Say no'), [o(1, 'คุณกลับบ้านตรงเวลา', 'You went home on time.', { stress: -8, perf: -6 })])], { job: true }, 14),
  e('headhunt', 'career', t('สายจากบริษัทจัดหางาน', 'A call from a recruiter'), t('"เงินเดือนดีกว่าแน่นอนค่ะ ขอเวลาแค่ห้านาที"', '"Better pay, I promise. Just five minutes."'), [
    c(t('ใช้ข้อเสนอไปต่อรองที่เดิม', 'Use it to bargain where you are'), [o(5, 'หัวหน้าถอนหายใจ แล้วเซ็นโบนัส', 'The boss sighed and signed a bonus.', { salary: 1.6, perf: 5 }), o(5, 'หัวหน้าจำไว้แล้ว', 'The boss will remember this.', { perf: -14, stress: 8 })], { skill: ['social', 50] }),
    c(t('ฟังไว้เฉยๆ', 'Just listen'), [o(1, 'รู้ค่าตัวเองมากขึ้น', 'Good to know what you are worth.', { happiness: 4, xp: 3 })])], { job: true }),
  e('mistake', 'career', t('ส่งอีเมลผิดคน', 'Sent to the wrong person'), t('ข้อความบ่นลูกค้า ส่งถึงลูกค้า', 'A complaint about the client went to the client.'), [
    c(t('โทรไปขอโทษทันที', 'Call at once and apologise'), [o(6, 'ลูกค้าหัวเราะ แล้วต่อสัญญา', 'The client laughed and renewed the contract.', { perf: 16, stress: 6 }), o(4, 'ลูกค้าเงียบไปนานมาก', 'The client was silent for a very long time.', { perf: -14, stress: 12 })], { skill: ['social', 45] }),
    c(t('บอกว่าโดนแฮก', 'Say you were hacked'), [o(3, 'รอดแบบงงๆ', 'Somehow it worked.', { stress: 10 }), o(7, 'ฝ่ายไอทีตรวจแล้ว ไม่มีใครแฮก', 'IT checked. Nobody hacked anything.', { perf: -22, stress: 14 })])], { job: true }),
  e('layoff', 'career', t('บริษัทปรับโครงสร้าง', 'Restructuring'), t('ห้องประชุมเล็กสุด เก้าอี้สองตัว', 'The smallest meeting room, and two chairs.'), [
    c(t('แสดงผลงานที่ทำมา', 'Show what you have done'), [o(6, 'เขาเก็บคุณไว้ แถมให้ทีมเล็กๆ', 'They kept you, and gave you a small team.', { perf: 18, stress: 12 }), o(4, 'ผลงานดี แต่ตัวเลขไม่ผ่าน', 'Fine work, wrong numbers.', { loseJob: 1, salary: 2, stress: 14 })], { skill: ['intelligence', 60] }),
    c(t('รับแพ็กเกจแล้วไป', 'Take the package and go'), [o(1, 'เงินก้อนโต กับเช้าวันจันทร์ที่ว่างเปล่า', 'A good sum, and an empty Monday morning.', { loseJob: 1, salary: 4, stress: -10 })])], { job: true, minRound: 5 }, 5),
  e('training', 'career', t('บริษัทส่งไปอบรม', 'Sent on a course'), t('สามวัน โรงแรมดี วิทยากรพูดเร็ว', 'Three days, a nice hotel, a fast speaker.'), [
    c(t('ตั้งใจเรียน', 'Pay attention'), [o(1, 'จดมาสี่สิบหน้า', 'Forty pages of notes.', { skill: ['job', 0.9], perf: 6, energy: -6 })]),
    c(t('ไปสระว่ายน้ำ', 'Find the pool'), [o(1, 'ผิวแทนสวย', 'A lovely tan.', { happiness: 9, stress: -12, perf: -4 })])], { job: true }),
  e('sidejob', 'career', t('งานด่วนตอนเที่ยงคืน', 'Urgent job at midnight'), t('ลูกค้าจ่ายสองเท่า ขอก่อนเช้า', 'The client pays double, if it is done by morning.'), [
    c(t('จัดไป', 'Do it'), [o(7, 'ส่งงานพร้อมเสียงไก่ขัน', 'Delivered as the rooster crowed.', { money: 5500, energy: -20, stress: 8 }), o(3, 'ลูกค้าเปลี่ยนใจตอนตีห้า จ่ายครึ่งเดียว', 'The client changed their mind at five and paid half.', { money: 2000, energy: -20, stress: 14 })]),
    c(t('นอน', 'Sleep'), [o(1, 'หลับสนิท', 'You slept deeply.', { energy: 8 })])]),
  e('team-lunch', 'career', t('มื้อเที่ยงของแผนก', 'Department lunch'), t('ใครจะเป็นคนเลี้ยง ทุกคนเงียบ', 'Who is paying? Silence.'), [
    c(t('เลี้ยงเอง', 'Treat everyone'), [o(1, 'คุณกลายเป็นคนโปรดของชั้น 7', 'You are now the favourite of the seventh floor.', { social: 4, perf: 8, happiness: 5 })], { cost: 1800 }),
    c(t('หารเท่ากัน', 'Split the bill'), [o(1, 'ยุติธรรม และมีคนกดเครื่องคิดเลขสิบนาที', 'Fair, after ten minutes with a calculator.', { social: 1 })])], { job: true }),
  e('nojob', 'career', t('ป้ายรับสมัครงานหน้าร้าน', 'Help wanted'), t('ร้านเล็กๆ ขาดคนด่วนวันนี้', 'A small shop is short of hands today.'), [
    c(t('ช่วยหนึ่งวัน', 'Help for a day'), [o(8, 'เจ้าของร้านจ่ายเพิ่ม เพราะคุณขยัน', 'The owner paid extra for your hard work.', { money: 3800, energy: -10, skill: ['hospitality', 0.4] }), o(2, 'ทำจานแตกหกใบ', 'You broke six plates.', { money: 1200, energy: -10, stress: 5 })]),
    c(t('เดินผ่าน', 'Walk by'), [o(1, 'ไว้พรุ่งนี้', 'Tomorrow, perhaps.', {})])], { job: false }, 14),
  // ---- finance
  e('stock-tip', 'finance', t('พี่ข้างบ้านมีเด็ด', 'The neighbour has a tip'), t('"ตัวนี้ขึ้นแน่ พี่ถามหลานมาแล้ว"', '"This one is going up. My nephew said so."'), [
    c(t('ลงตามพี่', 'Follow the tip'), [o(35, 'หลานพี่เก่งจริง', 'The nephew knows his business.', { money: 9000, happiness: 6 }), o(65, 'หลานพี่อายุเก้าขวบ', 'The nephew is nine.', { stress: 8, happiness: -5 })], { cost: 4000, skill: ['finance', 3] }),
    c(t('ขอบคุณแล้วผ่าน', 'Thank them and pass'), [o(1, 'พี่ข้างบ้านส่ายหน้า', 'The neighbour shakes his head.', { xp: 2 })])]),
  e('boom-land', 'finance', t('มีคนขอซื้อที่จอดรถเก่า', 'An offer for the old parking space'), t('มรดกที่ลืมไปแล้วว่ามี', 'An inheritance you had forgotten about.'), [
    c(t('ขายเลย', 'Sell it now'), [o(1, 'เงินเข้าในวันเดียว', 'Paid within the day.', { money: 7500 })]),
    c(t('ต่อราคา', 'Bargain'), [o(5, 'ได้เกือบสองเท่า', 'Nearly double.', { money: 13500 }), o(5, 'เขาไปซื้อแปลงข้างๆ แทน', 'They bought the one next door instead.', { money: 1500, stress: 5 })], { skill: ['business', 3] })], { minRound: 3 }, 6),
  e('tax-letter', 'finance', t('จดหมายจากสรรพากร', 'A letter from the tax office'), t('ซองสีน้ำตาล หนาผิดปกติ', 'A brown envelope, thicker than usual.'), [
    c(t('จ้างนักบัญชี', 'Hire an accountant'), [o(7, 'ได้เงินคืนด้วยซ้ำ', 'You even got money back.', { money: 4500, stress: -4 }), o(3, 'ถูกต้องหมดแล้ว จบเรื่อง', 'All in order. Case closed.', { stress: -4 })], { cost: 1200 }),
    c(t('จ่ายตามที่บอก', 'Pay what it says'), [o(1, 'เจ็บแต่จบ', 'It hurts, but it is over.', { money: -3000 })])], { minRound: 4 }),
  e('crisis-talk', 'finance', t('ข่าวเศรษฐกิจไม่ค่อยดี', 'Bad economic news'), t('ทุกคนในร้านกาแฟคุยเรื่องเดียวกัน', 'Everyone in the cafe is talking about one thing.'), [
    c(t('กระจายความเสี่ยง', 'Spread your risk'), [o(1, 'หลับสบายกว่าคนอื่นในร้าน', 'You sleep better than the rest of the cafe.', { stress: -4, skill: ['finance', 0.5] })]),
    c(t('ช้อนซื้อตอนคนกลัว', 'Buy while others panic'), [o(5, 'เดือนเดียว ราคากลับมา', 'Within a month prices were back.', { money: 11000 }), o(5, 'ก้นเหวมีชั้นใต้ดิน', 'The bottom had a basement.', { stress: 12 })], { cost: 5000, skill: ['finance', 4] })], { invested: true }),
  e('debt-call', 'finance', t('ธนาคารเสนอปรับหนี้', 'The bank offers new terms'), t('ดอกเบี้ยลดลง ถ้าจ่ายก้อนหนึ่งวันนี้', 'Lower interest, if you pay some today.'), [
    c(t('ตกลง', 'Agree'), [o(1, 'ภาระเบาลงทันตา', 'The weight lifts at once.', { stress: -16, happiness: 5 })], { cost: 2500 }),
    c(t('คงเดิม', 'Leave it'), [o(1, 'ดอกเบี้ยยังยิ้มให้คุณทุกเดือน', 'The interest keeps smiling at you.', { stress: 5 })])], { indebted: true }, 14),
  // ---- social
  e('wedding-guest', 'social', t('การ์ดแต่งงานใบที่สี่ของเดือน', 'Fourth wedding card this month'), t('ซองช่วยเท่าไหร่ดี', 'How much goes in the envelope?'), [
    c(t('ใส่ซองหนา ไปทั้งงาน', 'Be generous and stay all night'), [o(1, 'ได้ช่อดอกไม้มาแบบไม่ตั้งใจ', 'You caught the bouquet by accident.', { happiness: 9, social: 4, affection: 5 })], { cost: 1600 }),
    c(t('ส่งข้อความอวยพร', 'Send kind words'), [o(1, 'เจ้าสาวส่งหัวใจกลับมา', 'The bride sent back a heart.', { social: 1 })])]),
  e('stray', 'social', t('ลูกแมวหน้าประตู', 'A kitten at the door'), t('เปียกฝน ตัวเท่ากำปั้น', 'Wet from the rain and no bigger than a fist.'), [
    c(t('พาไปหาหมอ', 'Take it to the vet'), [o(1, 'มันหลับบนตักคุณทั้งทางกลับ', 'It slept on your lap all the way home.', { happiness: 13, stress: -8, bond: 8 })], { cost: 1000 }),
    c(t('ให้ข้าวแล้วหาคนรับเลี้ยง', 'Feed it and find it a home'), [o(1, 'บ้านตรงข้ามรับไป ได้เจอกันทุกเช้า', 'The house opposite took it. You meet every morning.', { happiness: 7, social: 2 })])]),
  e('anniversary', 'social', t('วันครบรอบ', 'Anniversary'), t('คุณจำได้ก่อนเที่ยงคืนสิบนาที', 'You remembered ten minutes before midnight.'), [
    c(t('ทำอาหารมื้อดึก', 'Cook a midnight dinner'), [o(8, 'ข้าวไหม้นิดหน่อย แต่กอดแน่นมาก', 'The rice was burnt, the hug was not.', { affection: 16, happiness: 10, energy: -6 }), o(2, 'เครื่องดับเพลิงทำงาน', 'The fire alarm worked well.', { affection: 5, stress: 8 })]),
    c(t('จองร้านแพงพรุ่งนี้', 'Book somewhere fancy tomorrow'), [o(1, 'ให้อภัย แต่จดไว้', 'Forgiven, and noted.', { affection: 10, happiness: 6 })], { cost: 2800 })], { married: true }, 14),
  e('jealous', 'social', t('คุยกันหน่อยได้ไหม', 'Can we talk?'), t('ช่วงนี้คุณงานเยอะ อีกฝ่ายเริ่มเงียบ', 'You have been busy, and someone has gone quiet.'), [
    c(t('วางมือถือ แล้วฟัง', 'Put the phone away and listen'), [o(1, 'คุยกันจนเข้าใจ', 'You talked until it made sense.', { affection: 14, stress: -5, perf: -4 })]),
    c(t('ขอเวลาอีกนิด', 'Ask for a bit more time'), [o(1, 'ความเงียบยาวขึ้น', 'The silence grew longer.', { affection: -14, happiness: -6, perf: 6 })])], { dating: true }, 14),
  e('kid-school', 'social', t('ลูกขึ้นแสดงที่โรงเรียน', 'The school play'), t('รับบทเป็นต้นไม้ มีหนึ่งบรรทัด', 'Your child plays a tree with one line.'), [
    c(t('ลางานไปดู', 'Take the day off'), [o(1, 'ต้นไม้พูดผิด แต่คนปรบมือดังที่สุด', 'The tree got it wrong and got the loudest applause.', { happiness: 18, stress: -8, perf: -8 })]),
    c(t('ให้คนอื่นอัดวิดีโอ', 'Have someone film it'), [o(1, 'ภาพสั่น เห็นแต่ม่าน', 'Shaky, mostly curtain.', { happiness: -5, perf: 4 })])], { kids: true }, 16),
  e('party-invite', 'social', t('ปาร์ตี้ดาดฟ้า', 'Rooftop party'), t('ไม่รู้จักใครเลยสักคน', 'You know nobody there.'), [
    c(t('เดินเข้าไปทัก', 'Walk up and say hello'), [o(6, 'กลับบ้านพร้อมเบอร์โทรห้าคน', 'You left with five new numbers.', { social: 5, happiness: 8, affection: 6 }), o(4, 'ทักผิดคน แล้วทักผิดอีก', 'Wrong name, then wrong name again.', { social: 1, stress: 7 })], { skill: ['social', 40] }),
    c(t('ยืนใกล้โต๊ะของกิน', 'Stand by the food'), [o(1, 'ปอเปี๊ยะอร่อยมาก', 'Excellent spring rolls.', { energy: 8, happiness: 3 })])]),
  e('pet-sick', 'social', t('เพื่อนสี่ขาไม่กินข้าว', 'Your pet will not eat'), t('มองคุณด้วยตาละห้อย', 'Two sad eyes are looking at you.'), [
    c(t('พาไปหาหมอทันที', 'Straight to the vet'), [o(1, 'แค่กินขนมเยอะไป', 'Just too many snacks.', { bond: 20, stress: -3 })], { cost: 1500 }),
    c(t('เฝ้าดูทั้งคืน', 'Watch over it all night'), [o(6, 'เช้ามากระดิกหาง', 'By morning it was fine.', { bond: 15, energy: -14 }), o(4, 'ต้องไปหาหมออยู่ดี', 'The vet it is, after all.', { money: -2500, energy: -14, bond: 8 })])], { pet: true }, 14),
  // ---- business
  e('critic', 'finance', t('นักรีวิวชื่อดังเดินเข้าร้าน', 'A famous critic walks in'), t('ไม่บอกใคร แต่ทุกคนรู้', 'She told nobody. Everybody knows.'), [
    c(t('เสิร์ฟเมนูที่มั่นใจที่สุด', 'Serve your best'), [o(6, 'ห้าดาว คิวยาวถึงปากซอย', 'Five stars, and a queue down the street.', { bizRep: 20, bizSat: 6, happiness: 8 }), o(4, '"ธรรมดา" คำเดียวสั้นๆ', '"Ordinary." One word.', { bizRep: -10, stress: 8 })], { skill: ['hospitality', 3] }),
    c(t('บริการเหมือนลูกค้าทุกคน', 'Treat her like anyone'), [o(1, 'เธอเขียนว่า "จริงใจ"', 'She wrote: "Sincere."', { bizRep: 7 })])], { biz: true }, 16),
  e('staff-quit', 'finance', t('พนักงานเก่งขอลาออก', 'Your best worker resigns'), t('มีร้านอื่นให้มากกว่า', 'Another shop offered more.'), [
    c(t('ขึ้นค่าจ้าง', 'Raise the pay'), [o(1, 'อยู่ต่อ และทั้งทีมฮึกเหิม', 'They stay, and the whole team lifts.', { bizSat: 14 })], { cost: 2200 }),
    c(t('อวยพรให้โชคดี', 'Wish them well'), [o(1, 'ร้านวุ่นไปพักหนึ่ง', 'A messy few weeks follow.', { bizSat: -14, stress: 7 })])], { biz: true }, 14),
  e('partner', 'finance', t('มีคนอยากร่วมทุน', 'Someone wants to invest'), t('แววตาเป็นประกาย นามบัตรหนามาก', 'Bright eyes and a very thick business card.'), [
    c(t('ตรวจประวัติก่อนรับเงิน', 'Check them out, then accept'), [o(6, 'ตัวจริง เงินจริง', 'The real thing, with real money.', { money: 14000, bizRep: 5 }), o(4, 'ประวัติว่างเปล่า ถอยทัน', 'No record at all. You backed out in time.', { xp: 4 })], { skill: ['business', 3] }),
    c(t('รับเลย', 'Accept at once'), [o(4, 'โชคดีที่เป็นคนดี', 'Luckily, an honest one.', { money: 15000 }), o(6, 'เขาหายไปพร้อมเงินในลิ้นชัก', 'They vanished, along with the cash drawer.', { money: -8000, stress: 14 })])], { biz: true, minRound: 4 }),
  // ---- risk tiles
  risk(e('phone-broken', 'personal', t('มือถือตกน้ำ', 'Phone in the water'), t('ฟองสุดท้ายลอยขึ้นมาช้าๆ', 'The last bubble rises slowly.'), [
    c(t('ซื้อใหม่', 'Buy a new one'), [o(1, 'เครื่องใหม่ เบอร์เดิม', 'New phone, same number.', { stress: 3 })], { cost: 2200 }),
    c(t('เอาไปฝังถังข้าวสาร', 'Bury it in rice'), [o(4, 'ฟื้นคืนชีพ!', 'It lives!', { happiness: 8 }), o(6, 'ได้ข้าวกลิ่นมือถือ', 'Now the rice smells of phone.', { stress: 8, perf: -6 })])])),
  risk(e('fine', 'personal', t('จอดผิดที่', 'Parked in the wrong place'), t('ใบสั่งยังอุ่นๆ', 'The ticket is still warm.'), [
    c(t('จ่ายค่าปรับ', 'Pay the fine'), [o(1, 'จบแบบผู้ใหญ่', 'Handled like an adult.', { money: -1600 })]),
    c(t('อธิบายเหตุผล', 'Explain yourself'), [o(4, 'เจ้าหน้าที่ใจดี ฉีกทิ้งให้', 'A kind officer tore it up.', { social: 2, happiness: 5 }), o(6, 'ได้อีกใบ ข้อหาพูดเยอะ', 'A second ticket, for talking.', { money: -2800, stress: 8 })], { skill: ['social', 50] })])),
  risk(e('food-poison', 'disaster', t('หอยนางรมลดราคา', 'Half-price oysters'), t('ตอนนั้นดูเป็นความคิดที่ดี', 'It seemed a good idea at the time.'), [
    c(t('ไปโรงพยาบาล', 'Go to hospital'), [o(1, 'น้ำเกลือหนึ่งขวด บทเรียนหนึ่งข้อ', 'One drip, one lesson.', { health: -4, money: -1500 })]),
    c(t('ดื่มน้ำเยอะๆ แล้วนอน', 'Drink water and lie down'), [o(4, 'พรุ่งนี้ดีขึ้น', 'Better by tomorrow.', { health: -7, energy: -8 }), o(6, 'ไม่ดีขึ้น', 'Not better.', { health: -17, energy: -16 })])])),
  risk(e('scam', 'finance', t('พัสดุตกค้าง', 'Your parcel is held'), t('ปลายสายบอกให้โอนค่าธรรมเนียมด่วน', 'The voice asks for an urgent fee.'), [
    c(t('วางสาย', 'Hang up'), [o(1, 'ฉลาดมาก', 'Very wise.', { xp: 3, happiness: 3 })]),
    c(t('ซักถามจนเขางง', 'Question them until they are lost'), [o(6, 'มิจฉาชีพขอวางสายเอง', 'The scammer hung up on you.', { happiness: 9, intelligence: 1 }), o(4, 'หลุดบอกข้อมูลไปนิดเดียว', 'You let one little detail slip.', { money: -4500, stress: 14 })], { skill: ['intelligence', 50] })])),
  risk(e('storm', 'disaster', t('พายุเข้า', 'A storm rolls in'), t('ท้องฟ้าเป็นสีที่ไม่ควรเป็น', 'The sky is a colour it should not be.'), [
    c(t('หลบในร้านก๋วยเตี๋ยว', 'Shelter in a noodle shop'), [o(1, 'ได้ฟังเรื่องเล่าดีๆ จากเจ้าของร้าน', 'The owner had good stories.', { happiness: 4, money: -400 })]),
    c(t('ฝ่าไป', 'Push through'), [o(4, 'ถึงก่อนใคร เปียกกว่าใคร', 'First to arrive, wettest too.', { ap: 1, health: -5 }), o(6, 'ร่มกลับด้าน ไข้ขึ้น', 'Umbrella inside out, then a fever.', { health: -13, stress: 7 })])])),
  risk(e('accident', 'disaster', t('รถเฉี่ยว', 'A close call'), t('แค่ถลอก แต่ใจสั่น', 'Only a graze, but your heart is racing.'), [
    c(t('ตรวจให้ละเอียด', 'Get checked properly'), [o(1, 'ไม่มีอะไรหัก', 'Nothing is broken.', { health: -6, stress: 3 })], { cost: 2000 }),
    c(t('ไม่เป็นไรหรอก', 'It is nothing'), [o(4, 'ไม่เป็นไรจริงๆ', 'It really was nothing.', { health: -7 }), o(6, 'เช้ามาลุกไม่ขึ้น', 'You could not get up the next morning.', { health: -20, apNext: -1 })])])),
  risk(e('leak', 'personal', t('ท่อน้ำแตก', 'Burst pipe'), t('ห้องนั่งเล่นกลายเป็นสระ', 'The living room is now a pool.'), [
    c(t('เรียกช่าง', 'Call a plumber'), [o(1, 'ช่างมาเร็ว คิดแพง', 'Quick, and expensive.', { money: -2400 })]),
    c(t('ซ่อมเอง', 'Fix it yourself'), [o(5, 'เทปกาวคือสิ่งประดิษฐ์ที่ดีที่สุด', 'Tape is the best invention ever.', { skill: ['engineering', 0.6], happiness: 6 }), o(5, 'ตอนนี้มีสองรู', 'Now there are two holes.', { money: -4800, hygiene: -12 })], { skill: ['engineering', 2] })])),
  // ---- travel
  e('street-food', 'travel', t('กลิ่นหอมจากซอยเล็ก', 'A smell from a side street'), t('คิวยาว ไม่มีป้ายชื่อร้าน', 'A long queue and no sign.'), [
    c(t('ต่อคิว', 'Join the queue'), [o(9, 'มื้อที่ดีที่สุดในรอบปี', 'The best meal of the year.', { happiness: 12, energy: 10 }), o(1, 'หมดก่อนถึงคิวคุณพอดี', 'Sold out, right before you.', { stress: 5 })], { cost: 300 }),
    c(t('ขอเรียนสูตร', 'Ask for the recipe'), [o(5, 'ป้าสอนให้ แต่ไม่บอกส่วนผสมลับ', 'Auntie taught you all but the secret.', { skill: ['hospitality', 0.8], social: 2 }), o(5, 'ป้ามองแรง', 'Auntie gave you a look.', { stress: 2 })])], { space: false }),
  e('photo', 'travel', t('ขอให้ถ่ายรูปให้', 'Could you take our photo?'), t('ครอบครัวนักท่องเที่ยวสิบสองคน', 'A family of twelve tourists.'), [
    c(t('ถ่ายให้อย่างตั้งใจ', 'Do it properly'), [o(5, 'หนึ่งในนั้นเป็นเจ้าของนิตยสาร', 'One of them owns a magazine.', { money: 3500, skill: ['arts', 0.5] }), o(5, 'เขาให้ลูกอมมาเต็มมือ', 'They filled your hand with sweets.', { happiness: 7, energy: 4 })], { skill: ['arts', 2] }),
    c(t('รีบอยู่', 'You are in a hurry'), [o(1, 'ไปทันเวลา', 'You were on time.', { perf: 3 })])]),
  e('lost', 'travel', t('หลงทาง', 'Lost'), t('แผนที่บอกให้เลี้ยวลงแม่น้ำ', 'The map says to turn into the river.'), [
    c(t('ถามคนแถวนั้น', 'Ask a local'), [o(1, 'เขาพาเดินไปส่ง พร้อมเล่าประวัติเมือง', 'He walked you there, with the history of the town.', { social: 2, intelligence: 1, happiness: 5 })]),
    c(t('เดินตามใจ', 'Follow your feet'), [o(4, 'เจอที่ที่ไม่มีในแผนที่', 'You found a place that is not on the map.', { discover: 1, happiness: 10, xp: 3 }), o(6, 'เดินวนสามรอบ', 'Three full circles.', { energy: -10, health: 3 })])]),
  // ---- Thailand
  e('temple-fair', 'world', t('งานวัด', 'Temple fair'), t('ชิงช้าสวรรค์ ปาเป้า สายไหมสีชมพู', 'A Ferris wheel, darts and pink candy floss.'), [
    c(t('เล่นทุกอย่าง', 'Try everything'), [o(7, 'ได้ตุ๊กตาตัวใหญ่กว่าคุณ', 'You won a doll bigger than you.', { happiness: 14, item: 'toy' }), o(3, 'ปาเป้าไม่โดนสักลูก แต่หัวเราะจนเจ็บท้อง', 'You missed every shot and laughed until it hurt.', { happiness: 10 })], { cost: 600 }),
    c(t('ทำบุญแล้วกลับ', 'Make merit and go home'), [o(1, 'ใจสงบ', 'A quiet mind.', { stress: -12, happiness: 4 })])], { world: ['thailand'] }),
  e('monsoon', 'world', t('ฝนตกหนักรถติดยาว', 'Rain, and the traffic stops'), t('แอปบอกอีกสองชั่วโมง', 'The app says two more hours.'), [
    c(t('เรียกมอเตอร์ไซค์', 'Take a motorbike taxi'), [o(7, 'พี่วินขับเหมือนมีทางลับ', 'The driver knows secret roads.', { ap: 1, stress: 4 }), o(3, 'เปียกถึงกระดูก', 'Soaked to the bone.', { health: -6, hygiene: -10 })], { cost: 300 }),
    c(t('ฟังพอดแคสต์รอ', 'Listen to a podcast'), [o(1, 'ได้ความรู้เรื่องผึ้งมาหนึ่งชั่วโมง', 'You now know a lot about bees.', { intelligence: 2, stress: 3 })])], { world: ['thailand'] }),
  e('elephant', 'world', t('ช้างหลงเข้าสวน', 'An elephant in the garden'), t('มันกินกล้วยหมดเครือแล้วยิ้ม', 'It ate all the bananas and smiled.'), [
    c(t('พากลับศูนย์อนุรักษ์', 'Walk it back to the sanctuary'), [o(1, 'ศูนย์มอบสร้อยลูกปัดเป็นที่ระลึก', 'The sanctuary gave you a keepsake.', { happiness: 14, item: 'scarf', energy: -8 })]),
    c(t('ถ่ายคลิปลงโซเชียล', 'Film it'), [o(1, 'ยอดวิวล้านในคืนเดียว', 'A million views overnight.', { money: 2600, bizRep: 8, social: 2 })])], { world: ['thailand'] }),
  e('night-market', 'world', t('แผงว่างในตลาดนัดกลางคืน', 'An empty stall at the night market'), t('เจ้าของตลาดให้ลองขายหนึ่งคืน', 'You may try selling for one night.'), [
    c(t('ขายของมือสอง', 'Sell old things'), [o(1, 'บ้านโล่ง เงินเข้า', 'A tidy home and a full purse.', { money: 3000, energy: -8 })]),
    c(t('ลงทุนทำของกิน', 'Cook and sell'), [o(6, 'หมดก่อนสามทุ่ม', 'Sold out by nine.', { money: 6500, skill: ['hospitality', 0.6], energy: -12 }), o(4, 'ฝนลงตอนสองทุ่ม', 'Rain at eight.', { happiness: -5, energy: -12 })], { cost: 1500, skill: ['hospitality', 2.5] })], { world: ['thailand'] }),
  // ---- Japan
  e('onsen', 'world', t('บ่อน้ำพุร้อนกลางหิมะ', 'Hot spring in the snow'), t('ลิงภูเขานั่งแช่อยู่ก่อนแล้ว', 'A mountain monkey is already in.'), [
    c(t('ลงแช่', 'Get in'), [o(1, 'กล้ามเนื้อทุกมัดกล่าวขอบคุณ', 'Every muscle says thank you.', { stress: -22, hygiene: 35, energy: 8 })], { cost: 700 }),
    c(t('วาดรูปลิง', 'Sketch the monkey'), [o(1, 'ลิงขอดูรูปก่อนกลับ', 'The monkey asked to see it.', { skill: ['arts', 0.6], happiness: 7 })])], { world: ['japan'] }),
  e('last-train', 'world', t('พลาดรถไฟเที่ยวสุดท้าย', 'Missed the last train'), t('ประตูปิดต่อหน้า พนักงานโค้งให้', 'The doors closed and the guard bowed.'), [
    c(t('นอนโรงแรมแคปซูล', 'Sleep in a capsule hotel'), [o(1, 'เหมือนนอนในยานอวกาศ', 'Like sleeping in a spaceship.', { energy: 8, happiness: 4 })], { cost: 600 }),
    c(t('เดินกลับ', 'Walk home'), [o(1, 'เมืองตอนตีสองสวยมาก', 'The city at two in the morning is beautiful.', { health: 4, energy: -14, happiness: 7 })])], { world: ['japan'] }),
  e('karoshi', 'world', t('ออฟฟิศไฟยังสว่าง', 'The office lights are still on'), t('สี่ทุ่ม ไม่มีใครลุกก่อน', 'Ten at night and nobody leaves first.'), [
    c(t('ลุกก่อน', 'Leave first'), [o(6, 'คนอื่นลุกตาม ทั้งชั้นขอบคุณคุณ', 'The others followed, and the floor thanked you.', { stress: -12, social: 3 }), o(4, 'ความเงียบดังมาก', 'The silence was loud.', { stress: 4, perf: -8 })]),
    c(t('อยู่ต่อ', 'Stay'), [o(1, 'หัวหน้าพยักหน้าหนึ่งครั้ง', 'The boss nodded, once.', { perf: 18, stress: 16, energy: -14 })])], { world: ['japan'], job: true }, 13),
  e('arcade', 'world', t('ตู้คีบตุ๊กตา', 'Claw machine'), t('มันเกือบได้แล้ว เกือบทุกครั้ง', 'So close. So close every time.'), [
    c(t('อีกครั้งเดียว', 'One more go'), [o(4, 'ได้แล้ว! ทั้งร้านปรบมือ', 'Got it! The whole arcade clapped.', { happiness: 14, item: 'toy' }), o(6, 'เงินหมดกระเป๋า ตุ๊กตายังยิ้ม', 'Your coins are gone and the toy still smiles.', { stress: 5 })], { cost: 500 }),
    c(t('เดินออกมาอย่างผู้ชนะ', 'Walk away a winner'), [o(1, 'ใจแข็งมาก', 'Strong will.', { xp: 2 })])], { world: ['japan'] }),
  // ---- global
  e('visa', 'world', t('วีซ่าใกล้หมดอายุ', 'Your visa is running out'), t('คิวสถานทูตยาวถึงถนนใหญ่', 'The queue reaches the main road.'), [
    c(t('จ้างทนาย', 'Hire a lawyer'), [o(1, 'เสร็จก่อนมื้อเที่ยง', 'Done before lunch.', { stress: -3 })], { cost: 2200 }),
    c(t('ทำเอง', 'Do it yourself'), [o(5, 'ผ่าน! พร้อมลายเซ็นสวย', 'Approved, with a pretty signature.', { intelligence: 2, happiness: 5 }), o(5, 'เอกสารขาดหนึ่งใบ ทุกครั้ง', 'One paper missing, every time.', { stress: 14, apNext: -1 })], { skill: ['intelligence', 60] })], { world: ['global'] }),
  e('busker', 'world', t('นักดนตรีข้างถนน', 'Street musician'), t('เขาขาดคนตีกลอง', 'He needs a drummer.'), [
    c(t('ลองตี', 'Have a go'), [o(6, 'คนมุงเต็มจัตุรัส', 'A crowd filled the square.', { happiness: 13, social: 3, money: 1200, skill: ['arts', 0.4] }), o(4, 'จังหวะเป็นของคุณคนเดียว', 'The rhythm was yours alone.', { happiness: 6 })], { skill: ['arts', 2] }),
    c(t('หย่อนเหรียญแล้วฟัง', 'Drop a coin and listen'), [o(1, 'เพลงติดหูไปทั้งสัปดาห์', 'The tune stayed all week.', { happiness: 6, stress: -6 })], { cost: 100 })], { world: ['global'] }),
  e('elevator', 'world', t('ติดลิฟต์กับมหาเศรษฐี', 'Stuck in a lift with a billionaire'), t('คุณมีเวลาหกสิบวินาที', 'You have sixty seconds.'), [
    c(t('เล่าไอเดียธุรกิจ', 'Pitch your idea'), [o(4, '"ส่งแผนมาพรุ่งนี้"', '"Send me the plan tomorrow."', { money: 16000, bizRep: 8, happiness: 10 }), o(6, '"น่าสนใจนะ" แปลว่าไม่', '"Interesting." Meaning no.', { xp: 4, stress: 4 })], { skill: ['business', 4] }),
    c(t('ชวนคุยเรื่องแมว', 'Talk about cats'), [o(1, 'เขาก็มีแมว คุยกันยาวหลังลิฟต์เปิด', 'He has cats too. You talked long after the doors opened.', { social: 5, happiness: 8 })])], { world: ['global'] }),
  e('gallery', 'world', t('คืนเปิดหอศิลป์', 'Gallery opening'), t('ภาพหนึ่งดูเหมือนมองคุณ', 'One painting seems to look back.'), [
    c(t('ซื้อภาพนั้น', 'Buy it'), [o(5, 'ศิลปินดังขึ้นสามเดือนต่อมา', 'Three months later the artist was famous.', { money: 14000, happiness: 6 }), o(5, 'มันยังมองคุณอยู่ในห้องน้ำ', 'It now watches you from the bathroom wall.', { happiness: 4 })], { cost: 6000, skill: ['arts', 3.5] }),
    c(t('ดื่มน้ำผลไม้ฟรี', 'Enjoy the free juice'), [o(1, 'แก้วที่สี่อร่อยสุด', 'The fourth glass was the best.', { happiness: 5, social: 1 })])], { world: ['global'] }),
  // ---- mystery
  e('talking-door', 'mystery', t('ประตูที่ตั้งคำถาม', 'The door that asks'), t('"อะไรยิ่งให้ ยิ่งมีมาก"', '"What grows when you give it away?"'), [
    c(t('"ความรู้"', '"Knowledge"'), [o(7, 'ประตูเปิดพร้อมเสียงหัวเราะเก่าแก่', 'It opened with a very old laugh.', { res: { shards: 5 }, intelligence: 3, happiness: 6 }), o(3, 'ประตูขอเวลาคิด', 'The door needs time to think.', { stress: 3 })], { skill: ['intelligence', 50] }),
    c(t('"ความรัก"', '"Love"'), [o(1, 'ประตูร้องไห้ แล้วเปิด', 'The door wept, and opened.', { happiness: 12, affection: 6 })]),
    c(t('ปีนข้าม', 'Climb over it'), [o(4, 'ด้านบนมีของวางอยู่', 'There was something on top.', { relic: 1 }), o(6, 'ประตูสูงขึ้นเรื่อยๆ', 'It kept getting taller.', { health: -9, energy: -10 })])], { world: ['mystery'] }, 14),
  e('mirror-lake', 'mystery', t('ทะเลสาบที่สะท้อนพรุ่งนี้', 'The lake that shows tomorrow'), t('เงาในน้ำขยับก่อนคุณ', 'Your reflection moves first.'), [
    c(t('มองให้ลึก', 'Look deeper'), [o(6, 'คุณเห็นทางที่ควรเดิน', 'You saw which way to go.', { buff: { id: 'luck', rounds: 3, mods: { eventLuck: 1.4 } }, happiness: 4 }), o(4, 'เงามองกลับ แล้วส่ายหน้า', 'It looked back and shook its head.', { stress: 12 })]),
    c(t('โยนเหรียญ', 'Throw a coin'), [o(1, 'พรุ่งนี้โยนกลับมาสองเหรียญ', 'Tomorrow threw two back.', { money: 3500 })])], { world: ['mystery'] }, 14),
  e('ghost-market', 'mystery', t('ตลาดเที่ยงคืน', 'The midnight market'), t('แม่ค้าไม่มีเงา แต่มีโปรโมชัน', 'The seller has no shadow, but she has a discount.'), [
    c(t('แลกความทรงจำวันฝนตก', 'Trade the memory of a rainy day'), [o(1, 'คุณลืมอะไรไปอย่างหนึ่ง แต่มือไม่ว่างแล้ว', 'You forgot something, but your hands are full.', { relic: 1, happiness: -8 })]),
    c(t('จ่ายเป็นเศษแสง', 'Pay in shards'), [o(1, 'แม่ค้าให้แถมการ์ดหนึ่งใบ', 'She added a card for free.', { card: 2, res: { shards: -2 } })])], { world: ['mystery'] }, 12),
  risk(e('sand-door', 'mystery', t('พื้นทรายยุบ', 'The sand gives way'), t('ข้างล่างมีแสงสีฟ้า', 'Blue light glows below.'), [
    c(t('กระโดดลงไป', 'Jump in'), [o(5, 'ห้องสมบัติที่ถูกลืม', 'A forgotten treasury.', { money: 9000, res: { shards: 4 } }), o(5, 'แสงมาจากแมงกะพรุน ตัวใหญ่มาก', 'The light was a jellyfish. A big one.', { health: -16, stress: 10 })]),
    c(t('คว้าขอบไว้', 'Grab the edge'), [o(1, 'ปลอดภัย แต่เสียรองเท้าหนึ่งข้าง', 'Safe, minus one shoe.', { stress: 5, money: -500 })])], { world: ['mystery'] }, 30)),
  // ---- space
  e('first-contact', 'space', t('สัญญาณจากที่ว่าง', 'A signal from nowhere'), t('จังหวะเหมือนเพลงกล่อมเด็ก', 'It has the rhythm of a lullaby.'), [
    c(t('ตอบกลับด้วยเพลง', 'Answer with a song'), [o(6, 'พวกเขาร้องตาม ผิดคีย์แต่จริงใจ', 'They sang along, off key and sincere.', { res: { data: 5 }, happiness: 14, xp: 6 }), o(4, 'พวกเขาคิดว่าเป็นคำสั่งซื้ออาหาร', 'They took it as a food order.', { item: 'spacefood', happiness: 6 })], { skill: ['science', 4] }),
    c(t('บันทึกแล้วส่งศูนย์วิจัย', 'Record it for the lab'), [o(1, 'ศูนย์วิจัยตื่นเต้นมาก', 'The lab is thrilled.', { res: { data: 3 }, money: 3000 })])], { space: true }, 14),
  risk(e('hull-leak', 'space', t('รอยรั่วที่ผนังยาน', 'A leak in the hull'), t('เสียงฟู่เบาๆ ที่ไม่มีใครอยากได้ยิน', 'A soft hiss that nobody wants to hear.'), [
    c(t('ซ่อมด้วยมือเดียว', 'Patch it one-handed'), [o(6, 'อุดทันในสี่สิบวินาที', 'Sealed in forty seconds.', { skill: ['engineering', 0.7], happiness: 7 }), o(4, 'อุดได้ แต่ออกซิเจนหายไปครึ่งถัง', 'Sealed, but half a tank is gone.', { res: { oxygen: -30 }, stress: 12 })], { skill: ['engineering', 3] }),
    c(t('เรียกทีมฉุกเฉิน', 'Call the emergency team'), [o(1, 'มาเร็ว คิดค่าบริการนอกโลก', 'Fast, at out-of-this-world prices.', { money: -3500, res: { oxygen: -10 } })])], { space: true }, 40)),
  e('zero-g', 'space', t('แข่งบาสไร้แรงโน้มถ่วง', 'Zero gravity basketball'), t('ไม่มีใครรู้ว่าห่วงอยู่ข้างไหน', 'Nobody knows which way the hoop is.'), [
    c(t('ลงแข่ง', 'Play'), [o(6, 'ดังก์จากเพดาน', 'You dunked from the ceiling.', { happiness: 13, health: 6, social: 3, energy: -8 }), o(4, 'ลอยออกนอกสนามไปสิบนาที', 'You drifted off court for ten minutes.', { happiness: 6, energy: -8 })]),
    c(t('เป็นกรรมการ', 'Be the referee'), [o(1, 'เป่านกหวีดแล้วตัวหมุนเอง', 'You blew the whistle and spun around.', { social: 3 })])], { space: true }),
  e('comet', 'space', t('ดาวหางผ่านใกล้มาก', 'A comet, very close'), t('มีเวลาเก็บตัวอย่างสิบนาที', 'Ten minutes to take a sample.'), [
    c(t('ออกไปเก็บ', 'Go out and get it'), [o(6, 'ได้ผลึกสีน้ำเงินมาเต็มถุง', 'A bag full of blue crystals.', { res: { minerals: 4, data: 2 }, xp: 4 }), o(4, 'ได้แค่ฝุ่นกับความทรงจำ', 'Only dust, and a memory.', { happiness: 6, res: { oxygen: -15 } })], { skill: ['space', 2.5] }),
    c(t('ดูจากหน้าต่าง', 'Watch from the window'), [o(1, 'สวยที่สุดเท่าที่เคยเห็น', 'The most beautiful thing you have ever seen.', { happiness: 12, stress: -10 })])], { space: true }),
  e('homesick', 'space', t('คิดถึงบ้าน', 'Homesick'), t('โลกเล็กเท่าเม็ดข้าว', 'Earth is the size of a grain of rice.'), [
    c(t('โทรหาคนที่บ้าน', 'Call home'), [o(1, 'สัญญาณช้ายี่สิบนาที แต่คุ้มที่รอ', 'Twenty minutes of delay, worth every one.', { happiness: 12, affection: 10, stress: -8 })], { cost: 500 }),
    c(t('ทำงานให้ลืม', 'Work until you forget'), [o(1, 'ลืมได้ครึ่งวัน', 'It worked for half a day.', { perf: 10, happiness: -5 })])], { space: true }),
];
