/* story.js: the chapters of the film and the narration for every shot.
   Edit any line here: it is spoken by the narrator (if the visitor has sound on) and shown as a subtitle.
   The narrator tells the story in the third person; Pratham's own one-liners are quoted.
   Facts come from content.js; the voice lines in quotes there are Pratham's own words.

   Your own voice: record a line, save it as world/assets/voice/<scene>-<shot>.mp3 (for example
   dtu-0.mp3 for the first DTU shot, opening.mp3 for the opening) and add its name to VOICE_FILES.
   Recorded lines play instead of the browser's speech voice. */

export const VOICE_FILES = [
  // 'opening.mp3', 'dtu-0.mp3',
];

export const OPENING = "This is Pratham. This little city is built from his story so far. Come along.";

// Each chapter: lines (one per shot, spoken and shown as subtitles), and optionally
//   shots  - which of the scene's shots play, in this order (default: all of them)
//   titles - caption overrides for those shots, by position
//   cams   - camera overrides for those shots, by position ({ pos, look, fov })
//   link   - [href, label] for a button shown during the chapter
// film: false keeps a chapter in the text version only (its block still stands in the city).
export const CHAPTERS = [
  { id: 'dtu', title: 'Where it started', when: 'DTU, Delhi · graduated 2023', lines: [
    'It begins in Delhi. Pratham studied economics at DTU, and learned to ask one question of every problem: who gains, and who pays?',
    'Most of college happened around a chai stall, with friends, arguing about everything.',
    'And on trips. Tungnath was his first mountain: a long, cold climb with those same friends, to a small stone temple near the top of the world.',
    'He also led a team for the first time, at the Rotaract club, and saw what people will do when the plan is clear.',
    'In 2023 he graduated, and did something unexpected with an economics degree. He went into the bus business.',
  ] },
  { id: 'htl', title: 'The bus business', when: 'Himanshu Travel Line · 2023–25',
    titles: [{ kicker: 'Himanshu Travel Line · school and office buses' }, {}, {}, { small: '₹2.5 Cr in B2B deals' }],
    lines: [
      'Himanshu Travel Line runs buses for schools and offices. Pratham ran its operations and helped it grow, and every day started before sunrise, with the drivers.',
      "The first problem was late buses. It wasn't the drivers. It was routing and discipline. So mornings began with a briefing and a checklist, and the buses started leaving on time.",
      'Then there was the traffic. Drivers were rerouted around jams as they happened, and the children still reached school on time.',
      'Schools and companies noticed. Buses that show up win contracts, from new clients and from old ones who wanted more.',
    ] },
  { id: 'bitsom', title: 'Back to class', when: 'BITS School of Management · Mumbai',
    shots: [0, 3, 2, 4],
    cams: [{ pos: [4, 9, 17], look: [-8, 4.5, -3] }],
    titles: [{}, { big: 'Case comps.', small: 'Top 30 national finalist, Tata Imagination Challenge' }, {}, {}],
    lines: [
      'Two years of buses showed him how a business really runs. In 2025 he went back to class, for an MBA in Mumbai.',
      'In case competitions, companies bring real problems and the answers get ranked. His teams kept going deep, and the wall started filling up.',
      'Between classes, new games: pool, all angles and patience, and badminton, whenever a court is free.',
      "And people trusted him with the big jobs: bringing in the sponsors, and running the show behind the scenes.",
    ] },
  { id: 'bb', title: 'A summer at BigBasket', when: 'BigBasket · summer internship 2026',
    titles: [{ kicker: 'BigBasket · online groceries · summer 2026' }],
    lines: [
      'In the summer of 2026 he interned at BigBasket, the online grocery company. He started where the groceries are: on the warehouse floor, stacking crates.',
      'The first leak was food expiring on the shelves. The fix was simple: what expires first goes out first, checked every day. Less food went to waste.',
      "The second leak was hiding in returns to suppliers, a loss head office couldn't see. Once it showed up on the daily report, it started shrinking.",
      'By the end of the summer, a live dashboard was watching all of it, every day, in every city.',
    ] },
  { id: 'ailab', title: 'Things he builds', when: 'AI Lab · now',
    shots: [1],
    titles: [{ kicker: 'AI Lab · now', big: 'Things he builds.', small: 'Transit One · FinBuddy · Crave Command Center · Chhatri' }],
    link: ['portfolio.html', 'See the products'],
    lines: [
      "On the side, he builds things, mostly with friends. One is live; the rest are prototypes and ideas worth testing. They're all on his products page.",
    ] },
  { id: 'curious', title: 'Off the clock', when: 'Still curious',
    shots: [0],
    titles: [{ small: 'A good song, new food, new places' }],
    cams: [{ pos: [9, 12, -26], look: [0, 3, -60], fov: 36 }],
    lines: [
      'And off the clock, he is still curious: a good song, a cuisine he has never tried, a new place to see.',
    ] },
  { id: 'team', title: 'Say hello', when: 'Thanks for watching', lines: [
    "That's Pratham's story so far, built brick by brick.",
    "Thank you for coming along. If you'd like to say hello, here's where to find him.",
  ] },
  // in the text version only
  { id: 'lss', film: false, title: 'Learning the method', when: 'Six Sigma · 2026', lines: [
    'Along the way he earned a Lean Six Sigma Green Belt, and kept learning: advanced data analytics with Google, and marketing and business foundations with Wharton.',
  ] },
  { id: 'lead', film: false, title: 'People follow clarity', when: 'Leadership', lines: [
    'Through all of it, one lesson kept coming back: people follow clarity. Six roles and an award, from Rotaract vice president to mentoring MBA aspirants.',
  ] },
];

export const ORDER = CHAPTERS.filter(c => c.film !== false).map(c => c.id);

// how a line is read aloud: rupee amounts and symbols the speech voices stumble on
export const speakable = t => t
  .replace(/₹\s?([\d.]+)\s?Cr\b/g, '$1 crore rupees').replace(/₹\s?([\d.]+)\s?L\b/g, '$1 lakh rupees').replace(/₹\s?([\d.,]+)/g, '$1 rupees')
  .replace(/#1\b/g, 'number one').replace(/~/g, 'about ').replace(/(\d)–(\d)/g, '$1 to $2');
export const chapterById = id => CHAPTERS.find(c => c.id === id);
