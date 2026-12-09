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

export const OPENING = "Hi, I'm Pratham. This is my story so far.";

// Each chapter: lines (one per shot, spoken and shown as subtitles), and optionally
//   shots  - which shots play, in this order: an index into this chapter's scene, or 'scene:index' to borrow one
//   titles - caption overrides for those shots, by position
//   cams   - camera overrides for those shots, by position ({ pos, look, fov })
//   link   - [href, label] for a button shown during the chapter
// film: false keeps a chapter in the text version only (its block still stands in the city).
// Keep lines short: numbers go on the caption, the narration says what it meant.
export const CHAPTERS = [
  { id: 'dtu', title: 'Delhi', when: 'DTU · Economics · 2023',
    shots: [0, 2, 3, 4],
    titles: [{ kicker: 'Delhi · DTU', big: "I'm from Delhi.", small: 'BA (Hons) Economics' }, { small: 'Tungnath, with friends' }, { big: 'Social work.' }, {}],
    lines: [
      "I'm from Delhi. At DTU I studied economics, and learned to ask: who gains, and who pays?",
      'With friends, I climbed my first mountain, Tungnath. One step at a time.',
      'At Rotaract I learned social work, and how to lead people who choose to follow.',
      'I graduated in 2023, and went straight into the bus business.',
    ] },
  { id: 'htl', title: 'Figure it out', when: 'Himanshu Travel Line · 2023–25',
    titles: [{ kicker: 'Himanshu Travel Line · 2023–25', big: 'Figure it out.', small: 'Operations and growth · school and office buses' }, {}, {}, { small: '₹2.5 Cr in B2B deals' }],
    lines: [
      'Himanshu Travel Line runs buses for schools and offices. No manual. You figure it out.',
      'Late buses were a routing problem, so I fixed it on the ground.',
      'Traffic jams? Live rerouting. The kids still reached school on time.',
      'Buses that show up win contracts. That is how we grew.',
    ] },
  { id: 'bitsom', title: 'Mumbai', when: 'BITSoM · MBA 2025–27',
    shots: [0, 3, 4],
    titles: [{}, { big: 'Case comps.', small: 'Top 30 nationally · Tata Imagination Challenge' }, { big: 'AI and responsibility.', small: 'Sponsorships, events, and an AI workflow saving 48 hours a week' }],
    lines: [
      'In 2025 I moved to Mumbai, for my MBA at BITSoM.',
      'Case competitions: a new business problem every week, and a few wins.',
      'I took on bigger responsibilities, and started putting AI to work.',
    ] },
  { id: 'curious', title: 'Off the clock', when: 'Music · pool · badminton',
    shots: [1, 'bitsom:2'],
    titles: [{ kicker: 'Off the clock', big: 'Music.', small: 'I sing' }, { kicker: '', big: 'Pool and badminton.', small: 'Still learning' }],
    lines: [
      'Off the clock, there is always music. I sing.',
      "And pool and badminton, which I'm still learning.",
    ] },
  { id: 'bb', title: 'BigBasket', when: 'Summer internship · 2026',
    titles: [{ kicker: 'BigBasket · summer 2026' }],
    lines: [
      'Summer 2026, BigBasket. I started on the warehouse floor.',
      'Food was expiring on shelves. First expiry, first out, every day.',
      'Returns hid a loss nobody tracked. I put it on the daily report.',
      'Then a live dashboard, for 22 cities.',
    ] },
  { id: 'ailab', title: 'Things I build', when: 'Now',
    shots: [1],
    titles: [{ kicker: 'Now', big: 'Things I build.', small: 'Transit One · FinBuddy · Crave · Chhatri' }],
    link: ['portfolio.html', 'Build log'],
    lines: [
      'I also build things, mostly with friends. They are all in my build log.',
    ] },
  { id: 'team', title: 'Say hello', when: 'Thanks for watching',
    titles: [{ kicker: '', big: "That's me, so far.", small: '' }],
    lines: [
      "That's me, so far.",
      "Say hello. I'd love to hear from you.",
    ] },
  // in the text version only
  { id: 'lss', film: false, title: 'Learning the method', when: 'Six Sigma · 2026', lines: [
    'Lean Six Sigma Green Belt, plus data analytics with Google and marketing with Wharton.',
  ] },
  { id: 'lead', film: false, title: 'People follow clarity', when: 'Leadership', lines: [
    'Six roles and an award, from Rotaract vice president to mentoring MBA aspirants.',
  ] },
];

export const ORDER = CHAPTERS.filter(c => c.film !== false).map(c => c.id);

// how a line is read aloud: rupee amounts and symbols the speech voices stumble on
export const speakable = t => t
  .replace(/₹\s?([\d.]+)\s?Cr\b/g, '$1 crore rupees').replace(/₹\s?([\d.]+)\s?L\b/g, '$1 lakh rupees').replace(/₹\s?([\d.,]+)/g, '$1 rupees')
  .replace(/#1\b/g, 'number one').replace(/~/g, 'about ').replace(/(\d)–(\d)/g, '$1 to $2');
export const chapterById = id => CHAPTERS.find(c => c.id === id);
