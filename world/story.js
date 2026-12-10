/* story.js: the chapters of the film and the narration for every shot.
   Edit any line here: it is spoken by the narrator (if the visitor has sound on) and shown as a subtitle.
   The narrator tells the story in the third person; Pratham's own one-liners are quoted.
   Facts come from content.js; the voice lines in quotes there are Pratham's own words.

   Your own voice: record a line, save it as world/assets/voice/<scene>-<shot>.mp3 (for example
   dtu-0.mp3 for the first DTU shot, opening.mp3 for the opening) and add its name to VOICE_FILES.
   Recorded lines play instead of the browser's speech voice. */

export const VOICE_FILES = [
  // 'opening-a.mp3', 'dtu-0-a.mp3',
];

// Told by a narrator, in the third person, like a short biography read aloud.
// Each shot's line is a short paragraph; it is spoken and captioned one sentence at a time.
export const OPENING = "Every city is built one brick at a time. So is every person. This is the story of Pratham Gupta, so far.";
export const OPENING_TITLE = { kicker: 'A short film', big: 'This is Pratham.', small: 'His story so far, brick by brick.' };

// Each chapter: lines (one paragraph per shot), and optionally
//   shots  - which shots play, in this order: an index into this chapter's scene, or 'scene:index' to borrow one
//   titles - caption overrides for those shots, by position
//   cams   - camera overrides for those shots, by position ({ pos, look, fov, zoom })
//   link   - [href, label] for a button shown during the chapter
// film: false keeps a chapter in the text version only (its block still stands in the city).
// Numbers go on the caption; the narration tells what they meant.
export const CHAPTERS = [
  { id: 'dtu', title: 'The college years', when: 'Delhi · DTU · BA Economics',
    shots: [0, 2, 3, 4],
    cams: [{ zoom: 1.05 }],
    titles: [
      { kicker: 'Delhi · DTU', big: 'Where it began.', small: 'BA (Hons) Economics · learning to ask who gains, and who pays' },
      { big: 'First mountain.', small: 'Tungnath · climbed on the first attempt' },
      { big: 'Social work.', small: 'Rotaract · blood donation camps · Vice President · #1 of 60+ clubs' },
      { big: 'Class of 2023.', small: 'Graduated with 84.6%' }],
    lines: [
      "His story begins in Delhi, at Delhi Technological University. Pratham came to study economics. And economics gave him the one question he still asks of every problem: who gains, and who pays?",
      "Then came the mountains. Pratham had never climbed one before, and Tungnath is no gentle hill. It is cold, steep and long. He reached the top on his very first attempt, one step at a time. He came down knowing that a summit is only small steps that refuse to stop.",
      "Back on campus, he found Rotaract, and with it, social work. Blood donation camps and more than ten events, run by over two hundred members who simply chose to show up. As Vice President, he helped lead the club to number one among sixty clubs in the district, with two Best Institutional Club awards. There he learned that people follow purpose, not titles.",
      "In 2023, he graduated, with a degree in economics and 84.6 percent. The classroom was behind him. The real lessons were waiting at a bus depot.",
    ] },
  { id: 'htl', title: 'First corporate journey', when: 'Himanshu Travel Line · 2023–25',
    titles: [
      { kicker: 'Himanshu Travel Line · 2023–25', big: 'First corporate journey.', small: 'Associate Manager, operations and growth · lesson one: figure it out' },
      { small: 'Departure delays down 28% in two months' }, {}, { small: '₹2.5 Cr in new B2B business' }],
    cams: [{}, { zoom: 1.2 }],
    lines: [
      "His first job was at Himanshu Travel Line, a company running buses for schools and offices. The day began before sunrise, with the crews. There was no manual here. When something broke, you figured it out. That became his first real lesson.",
      "The buses were leaving late. So he started daily briefings and simple checklists, and made every crew answerable for its own departure. Within two months, departure delays fell by more than a quarter.",
      "Then the city itself got in the way, with jams and closed roads. With GPS on one screen and drivers on the phone, he rerouted buses live. Delays fell by nearly half, and the children reached school on time.",
      "Buses that arrive on time earn trust, and trust wins contracts. Two crore and fifty lakh rupees of new business followed. Two years on the ground had shown him how a business really runs. Now he wanted to understand why.",
    ] },
  { id: 'bitsom', title: 'The MBA years', when: 'Mumbai · BITSoM · 2025–27',
    shots: [0, 3, 4],
    titles: [
      { small: 'MBA, 2025–27' },
      { big: 'Case comps.', small: 'Many businesses, many problems · national finals and two pre-placement interviews' },
      { big: 'AI and responsibility.', small: 'Sponsorships for Roar & Conclave · Deans Conference · an AI workflow saving 48 hours a week' }],
    lines: [
      "So in 2025, he moved to Mumbai, to the BITS School of Management. After two years in the field, the classroom felt different. Every theory now had a face, a bus, and a crew behind it.",
      "Case competitions became his practice ground. A new business, a new problem, almost every week. He reached national finals and semi-finals, from Tata to Flipkart, and earned two pre-placement interviews along the way.",
      "And with time came responsibility. He brought in sponsors for the college fest and summit. He ran operations for a conference of deans from around the world. And he built an AI workflow that gave his team back forty-eight hours every week.",
    ] },
  { id: 'curious', title: 'Off the clock', when: 'Music · pool · badminton',
    shots: [1, 'bitsom:2'],
    cams: [{ zoom: 1.05 }],
    titles: [{ kicker: 'Off the clock', big: 'Music.', small: 'He sings' }, { kicker: '', big: 'Pool and badminton.', small: 'Still learning' }],
    lines: [
      "But a life is not only work. When the day is done, Pratham sings. Music is his other way of saying things.",
      "And at BITSoM he picked up two new games, pool and badminton. He is still learning both, and happy to be a beginner again.",
    ] },
  { id: 'bb', title: 'The BigBasket summer', when: 'Summer internship · 2026',
    titles: [{ kicker: 'BigBasket · summer 2026', big: 'Back on the floor.', small: 'Strategic initiatives intern · stacking, GRN and bin audits, firsthand' }],
    cams: [{ pos: [102, 24, -7.5], look: [68, 4, -7.4], fov: 34, zoom: 1, wide: false }],
    lines: [
      "In the summer of 2026, he joined BigBasket, a Tata enterprise, as a strategy intern. He did not begin in a boardroom. He began on the warehouse floor, stacking, receiving and auditing, just as he once began at the depot.",
      "Up close, he saw the problem. Good food was expiring on the shelves. So the rule became simple: first to expire, first out, every single day. Write-offs began to fall.",
      "Then he found a leak no one at head office was tracking: the loss on goods returned to vendors. He put it on the daily report, and it fell by sixty percent.",
      "Reports used to arrive two days late. He built a live dashboard for twenty-two cities, and together the fixes saved about twenty lakh rupees. The student who once asked who gains and who pays was now answering it, at scale.",
    ] },
  { id: 'ailab', title: 'Building things', when: 'Now',
    shots: [1],
    titles: [{ kicker: 'Now', big: 'Things he builds.', small: 'Transit One · FinBuddy · Crave · Chhatri' }],
    link: ['portfolio.html', 'Build log'],
    lines: [
      "And in between it all, he builds. Small products, mostly made with friends: Transit One, FinBuddy, Crave and Chhatri. They all live in his build log.",
    ] },
  { id: 'team', title: 'The story so far', when: 'Thanks for watching',
    titles: [{ kicker: 'The end, for now', big: 'One step at a time.', small: 'Delhi · Tungnath · the depot · Mumbai · the warehouse floor' }],
    lines: [
      "A classroom in Delhi. A mountain top. A bus depot before sunrise. Mumbai, and a warehouse floor. Different places, one lesson: take the next step, and figure it out.",
      "That is Pratham's story, so far. The next chapter is still being written. If you would like to be part of it, say hello.",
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
// a paragraph, cut into the sentences that are spoken and captioned one at a time (very short ones join the next)
export const sentences = t => {
  const parts = (t || '').match(/[\s\S]*?[.!?]+["']?(?=\s|$)|[\s\S]+$/g) || [];
  const out = [];
  for (const p of parts.map(x => x.trim()).filter(Boolean)) {
    if (out.length && out[out.length - 1].split(/\s+/).length < 5) out[out.length - 1] += ' ' + p; else out.push(p);
  }
  return out;
};
export const chapterById = id => CHAPTERS.find(c => c.id === id);
