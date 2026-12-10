import { writeFile } from 'node:fs/promises';

const UA = 'trip-2026-chiangmai/1.0 (public static trip site; one-time geocode)';

/** Tight boxes. A hit must fall inside. Tokens are optional extra checks. */
const JOBS = [
  { id: 'cnx', q: 'Chiang Mai International Airport', box: [18.74, 18.80, 98.96, 99.02], tokens: ['airport', 'สนามบิน'] },
  { id: 'tpe', q: 'Taiwan Taoyuan International Airport', box: [25.05, 25.12, 121.20, 121.28], tokens: ['airport', '桃園'], country: '' },
  { id: 'wat-chedi-luang', q: 'Wat Chedi Luang, Prapokklao Road, Chiang Mai', box: [18.77, 18.80, 98.97, 99.00], tokens: ['เจดีย์หลวง', 'chedi'] },
  { id: 'wat-phra-singh', q: 'Wat Phra Singh, Samlarn Road, Chiang Mai', box: [18.78, 18.80, 98.97, 99.00], tokens: ['พระสิงห์', 'phra singh', 'phra sing'] },
  { id: 'doi-suthep', q: 'Wat Phra That Doi Suthep, Chiang Mai', box: [18.78, 18.83, 98.90, 98.96], tokens: ['สุเทพ', 'suthep'] },
  { id: 'wat-chiang-man', q: 'Wat Chiang Man, Ratchaphakhinai Road, Chiang Mai', box: [18.79, 18.81, 98.98, 99.01], tokens: ['เชียงมั่น', 'chiang man'] },
  { id: 'wat-pha-lat', q: 'Wat Pha Lat, Chiang Mai', box: [18.79, 18.82, 98.93, 98.97], tokens: ['ผาลาด', 'pha lat'] },
  { id: 'wat-umong', q: 'Wat Umong Suan Putthatham, Suthep, Chiang Mai', box: [18.77, 18.80, 98.94, 98.97], tokens: ['อุโมงค์', 'umong'] },
  { id: 'khao-soi-khun-yai', q: 'Khao Soi Khun Yai, Sri Phum, Chiang Mai', box: [18.78, 18.81, 98.98, 99.01], tokens: ['ข้าวซอย', 'khun yai', 'khao soi'] },
  { id: 'khao-soi-mae-manee', q: 'Khao Soi Mae Manee, Chotana Road, Chiang Mai', box: [18.80, 18.84, 98.97, 99.01], tokens: ['ข้าวซอย', 'manee', 'khao soi'] },
  { id: 'neng', q: 'Neng Earthen Jar Roast Pork, Rattanakosin Road, Chiang Mai', box: [18.79, 18.81, 98.98, 99.01], tokens: ['neng', 'เนื้อ', 'roasted'] },
  { id: 'jing-jai', q: 'Jing Jai Market, Atsadathon Road, Chiang Mai', box: [18.79, 18.82, 98.98, 99.01], tokens: ['จริงใจ', 'jing jai'] },
  { id: 'baan-kang-wat', q: 'Baan Kang Wat, Soi Wat Umong, Chiang Mai', box: [18.76, 18.80, 98.94, 98.98], tokens: ['บ้านข้างวัด', 'kang wat', 'baan kang'] },
  { id: 'sunday-walking', q: 'Tha Phae Walking Street, Ratchadamnoen Road, Chiang Mai', box: [18.78, 18.80, 98.98, 99.01], tokens: ['ท่าแพ', 'walking', 'ratchadamnoen', 'ราชดำเนิน'] },
  { id: 'wua-lai-market', q: 'Wua Lai Walking Street, Chiang Mai', box: [18.76, 18.79, 98.97, 99.00], tokens: ['วัวลาย', 'wua lai'] },
  { id: 'night-bazaar', q: 'Chiang Mai Night Bazaar, Chang Khlan Road', box: [18.77, 18.79, 98.99, 99.01], tokens: ['ไนท์บาซาร์', 'night bazaar', 'ช้างคลาน'] },
  { id: 'anusarn', q: 'Anusarn Market, Chang Khlan, Chiang Mai', box: [18.77, 18.79, 98.99, 99.01], tokens: ['อนุสาร', 'anusarn'] },
  { id: 'cmu-market', q: 'Chiang Mai University Night Market, Suthep', box: [18.79, 18.81, 98.95, 98.98], tokens: ['มหาวิทยาลัย', 'night market', 'suthep'] },
  { id: 'akha-original', q: 'Akha Ama Coffee, Moon Muang Soi 9, Chiang Mai', box: [18.78, 18.80, 98.98, 99.01], tokens: ['akha', 'อาข่า'] },
  { id: 'akha-fattoria', q: 'Akha Ama Coffee La Fattoria, Rachadamnoen Road, Chiang Mai', box: [18.78, 18.80, 98.98, 99.01], tokens: ['akha', 'fattoria', 'อาข่า'] },
  { id: 'roast8ry', q: 'Roast8ry Lab, Nimmanhaemin, Chiang Mai', box: [18.79, 18.81, 98.96, 98.98], tokens: ['roast', 'นิมมาน'] },
  { id: 'ristr8to', q: 'Ristr8to Coffee, Nimmanhaemin Road, Chiang Mai', box: [18.79, 18.81, 98.96, 98.98], tokens: ['ristr', 'นิมมาน'] },
  { id: 'graph', q: 'Graph Cafe, Ratvithi Road, Chiang Mai', box: [18.78, 18.80, 98.97, 99.00], tokens: ['graph', 'กราฟ'] },
  { id: 'charlie-soi9', q: 'CHARLIE THAI TEA, Nimmanhaemin Soi 9, Chiang Mai', box: [18.79, 18.81, 98.96, 98.98], tokens: ['charlie', 'ชาลี'] },
  { id: 'charlie-soi13', q: 'CHARLIE Thai Tea, Nimman Lane 13, Chiang Mai', box: [18.79, 18.81, 98.96, 98.98], tokens: ['charlie', 'ชาลี'] },
  { id: 'cheevit', q: 'Cheevit Cheeva, Siri Mangkalajarn, Chiang Mai', box: [18.79, 18.81, 98.96, 98.98], tokens: ['cheevit', 'ชีวิต'] },
  { id: 'zoe', q: 'Zoe in Yellow, Ratvithi Road, Chiang Mai', box: [18.78, 18.80, 98.98, 99.01], tokens: ['zoe'] },
  { id: 'warmup', q: 'Warm Up Cafe, Nimmanhaemin Road, Chiang Mai', box: [18.79, 18.81, 98.96, 98.98], tokens: ['warm up', 'warmup'] },
  { id: 'north-gate-jazz', q: 'North Gate Jazz Co-Op, Si Phum Road, Chiang Mai', box: [18.79, 18.81, 98.98, 99.01], tokens: ['jazz', 'แจ๊ส', 'north gate'] },
  { id: 'enp', q: 'Elephant Nature Park, Mae Taeng, Chiang Mai', box: [19.05, 19.30, 98.80, 99.05], tokens: ['elephant', 'ช้าง'] },
  { id: 'ejs', q: 'Elephant Jungle Sanctuary, San Pa Tong, Chiang Mai', box: [18.55, 18.75, 98.80, 98.95], tokens: ['elephant', 'ช้าง'] },
  { id: 'cmes', q: 'Chiang Mai Elephant Sanctuary', box: [18.70, 19.20, 98.80, 99.10], tokens: ['elephant', 'ช้าง'] },
  { id: 'grandmas', q: "Grandma's Home Cooking School, Saraphi, Chiang Mai", box: [18.65, 18.78, 98.95, 99.10], tokens: ['grandma', 'cooking', 'ครัว'] },
  { id: 'jungle-flight', q: 'Jungle Flight, Doi Saket, Chiang Mai', box: [18.85, 19.05, 99.10, 99.35], tokens: ['jungle', 'zipline', 'flight'] },
  { id: 'phoenix', q: 'Phoenix Adventure Park, Mae Raem, Chiang Mai', box: [18.75, 18.90, 98.90, 99.05], tokens: ['phoenix', 'adventure'] },
  { id: 'fah-spa', q: 'Fah Lanna Spa, Wiang Kaew Road, Chiang Mai', box: [18.78, 18.81, 98.98, 99.01], tokens: ['fah lanna', 'ฟ้าล้านนา', 'spa'] },
  { id: 'fah-loi', q: 'Fah Lanna Massage, Loi Kroh Road, Chiang Mai', box: [18.77, 18.79, 98.99, 99.01], tokens: ['fah lanna', 'ฟ้าล้านนา', 'massage', 'นวด'] },
  { id: 'hot-springs', q: 'San Kamphaeng Hot Springs, Mae On, Chiang Mai', box: [18.75, 18.90, 99.15, 99.35], tokens: ['spring', 'น้ำพุ', 'hot'] },
  { id: 'lets-relax', q: "Let's Relax Spa Nimman Soi 3, Chiang Mai", box: [18.79, 18.81, 98.96, 98.98], tokens: ['relax', 'spa', 'นวด'] },
  { id: 'tong-tem-toh', q: 'Tong Tem Toh, Nimmanhaemin, Chiang Mai', box: [18.79, 18.81, 98.96, 98.98], tokens: ['tong tem', 'ทองเต็ม', 'โต๋'] },
  { id: 'continental', q: 'The Continental Bar, Nimman, Chiang Mai', box: [18.79, 18.81, 98.96, 98.98], tokens: ['continental'] },
  { id: 'white-temple', q: 'Wat Rong Khun, Chiang Rai', box: [19.80, 19.86, 99.75, 99.78], tokens: ['ร่องขุ่น', 'rong khun', 'white'] },
  { id: 'baan-dam', q: 'Baan Dam Museum, Chiang Rai', box: [19.95, 20.05, 99.80, 99.90], tokens: ['ดำ', 'baan dam', 'black'] },
  { id: 'blue-temple', q: 'Wat Rong Suea Ten, Chiang Rai', box: [19.90, 19.96, 99.82, 99.88], tokens: ['ร่องเสือเต้น', 'suea ten', 'blue'] },
  { id: 'chang-phuak-market', q: 'Chang Phuak Gate Night Market, Chiang Mai', box: [18.79, 18.81, 98.98, 99.00], tokens: ['ช้างเผือก', 'chang phuak', 'night'] },
  { id: 'inthanon-pagoda', q: 'King and Queen Pagodas, Doi Inthanon, Chiang Mai', box: [18.54, 18.62, 98.46, 98.52], tokens: ['อินทนนท์', 'inthanon', 'pagoda', 'เจดีย์'] },
  { id: 'ang-ka', q: 'Ang Ka Nature Trail, Doi Inthanon', box: [18.54, 18.62, 98.46, 98.54], tokens: ['ang ka', 'อินทนนท์', 'inthanon', 'trail'] },
  { id: 'mahori', q: 'MaHoRee City of Music, Prapokklao, Chiang Mai', box: [18.78, 18.80, 98.98, 99.00], tokens: ['mahori', 'มาโหรี', 'music'] },
  { id: 'white-rabbit', q: 'The White Rabbit bar, Chiang Mai', box: [18.77, 18.80, 98.98, 99.01], tokens: ['white rabbit', 'rabbit'] },
  { id: 'tha-phae-east', q: 'Tha Phae East bar, Chiang Mai', box: [18.78, 18.80, 98.99, 99.01], tokens: ['tha phae east', 'ท่าแพ'] },
  { id: 'nophaburi', q: 'Nophaburi Bar, Chiang Mai', box: [18.78, 18.80, 98.97, 99.00], tokens: ['nophaburi', 'นพบุรี'] },
  { id: 'tha-phae-gate', q: 'Tha Phae Gate, Chiang Mai', box: [18.78, 18.80, 98.99, 99.01], tokens: ['ท่าแพ', 'tha phae'] },
  { id: 'punspace', q: 'Punspace Tha Pae Gate, Ratchadamnoen, Chiang Mai', box: [18.78, 18.80, 98.98, 99.01], tokens: ['punspace', 'พันสเปซ'] },
  { id: 'story106', q: 'The Story 106, Tha Phae Road, Chiang Mai', box: [18.78, 18.80, 98.99, 99.01], tokens: ['story'] },
  { id: 'heartwork', q: 'Heartwork the Sharing Space, Chiang Mai', box: [18.77, 18.80, 98.98, 99.01], tokens: ['heartwork'] },
  { id: 'calm', q: 'Calm Massage and Spa, Suriwong Road, Chiang Mai', box: [18.77, 18.79, 98.99, 99.01], tokens: ['calm', 'massage', 'นวด'] },
  { id: 'maya', q: 'MAYA Lifestyle Shopping Center, Chiang Mai', box: [18.80, 18.82, 98.96, 98.98], tokens: ['maya', 'มายา'] },
  { id: 'pai', q: 'Pai, Mae Hong Son, Thailand', box: [19.34, 19.38, 98.42, 98.46], tokens: ['ปาย', 'pai'] },
  { id: 'jaan-joor', q: 'Jaan Joor, Chotana Road, Chiang Mai', box: [18.80, 18.84, 98.97, 99.01], tokens: ['jaan', 'joor'] },
  { id: 'baan-nam-ngiew', q: 'Baan Nam Ngiew Wieng Kao, Nong Pa Khrang, Chiang Mai', box: [18.78, 18.84, 98.99, 99.05], tokens: ['น้ำเงี้ยว', 'nam ngiew', 'nam ngiao'] },
  { id: 'laab-ton-yang', q: 'Laab Ton Yang, San Phi Suea, Chiang Mai', box: [18.82, 18.90, 98.97, 99.02], tokens: ['ลาบ', 'laab', 'ton yang'] },
  { id: 'navan', q: 'NAVAN NAVAN, Mae Rim, Chiang Mai', box: [18.88, 18.96, 98.90, 98.98], tokens: ['navan'] },
  { id: 'nam-ngiao-yong', q: 'Nam Ngiao Yong, Siri Wattana Market, Chiang Mai', box: [18.78, 18.82, 98.98, 99.02], tokens: ['น้ำเงี้ยว', 'nam ngiao', 'yong'] },
  { id: 'guay-tiew-saraphi', q: 'Guay Tiew Pet Tun, Saraphi, Chiang Mai', box: [18.68, 18.76, 99.00, 99.08], tokens: ['ก๋วยเตี๋ยว', 'pet tun', 'duck'] },
  { id: 'rong-cheng', q: 'Rong Cheng restaurant, Tha Sala, Chiang Mai', box: [18.75, 18.80, 99.01, 99.05], tokens: ['rong cheng', '蓉城', '川'] },
  { id: 'tha-kham', q: 'Tha Kham restaurant, Mae Hia, Chiang Mai', box: [18.72, 18.77, 98.95, 99.00], tokens: ['tha kham', 'ท่าข้าม'] },
  { id: 'pari', q: 'Pari restaurant, Sirimangkalajarn, Chiang Mai', box: [18.79, 18.81, 98.96, 98.98], tokens: ['pari'] },
  { id: 'withee-laab', q: 'Withee Laab, Charoen Muang Road, Wat Ket, Chiang Mai', box: [18.78, 18.80, 99.00, 99.02], tokens: ['withee', 'วิถี', 'ลาบ'] },
  { id: 'baan-landai', q: 'Baan Landai, Prapokklao Road, Chiang Mai', box: [18.78, 18.80, 98.98, 99.00], tokens: ['landai', 'บ้านลาน'] },
];

function inside(lat, lng, box) {
  const [s, n, w, e] = box;
  return lat >= s && lat <= n && lng >= w && lng <= e;
}

function tokenHit(text, tokens) {
  const hay = text.toLowerCase();
  return tokens.some((token) => hay.includes(token.toLowerCase()));
}

async function search(job) {
  const url = new URL('https://nominatim.openstreetmap.org/search');
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('limit', '5');
  url.searchParams.set('q', job.q);
  if (job.country !== '') url.searchParams.set('countrycodes', 'th');
  const response = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
  if (!response.ok) throw new Error(`${job.id} ${response.status}`);
  const rows = await response.json();
  const ranked = rows.map((row) => {
    const lat = Number(row.lat);
    const lng = Number(row.lon);
    const blob = `${row.name || ''} ${row.display_name || ''}`;
    return {
      lat,
      lng,
      name: row.name || '',
      display: row.display_name || '',
      category: row.category || '',
      type: row.type || '',
      inBox: inside(lat, lng, job.box),
      token: tokenHit(blob, job.tokens),
    };
  });
  const picked = ranked.find((row) => row.inBox && row.token) || null;
  return { id: job.id, q: job.q, picked, candidates: ranked.slice(0, 3) };
}

const results = [];
for (const job of JOBS) {
  try {
    const row = await search(job);
    results.push(row);
    const hit = row.picked;
    console.log(hit ? `OK  ${job.id} ${hit.lat},${hit.lng} ${hit.name}` : `MISS ${job.id}`);
  } catch (error) {
    results.push({ id: job.id, q: job.q, error: String(error), picked: null, candidates: [] });
    console.log(`ERR ${job.id} ${error}`);
  }
  await new Promise((resolve) => setTimeout(resolve, 1100));
}

await writeFile(new URL('../src/data/geocode-raw.json', import.meta.url), JSON.stringify(results, null, 2));
const ok = results.filter((row) => row.picked).length;
console.log(`wrote ${results.length}, accepted ${ok}`);
