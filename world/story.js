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
export const OPENING = "Listen. Every city is built the same way — one brick at a time. So is every person. This is the story of Pratham Gupta. Not the whole story. Only the story so far.";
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
      "It begins in Delhi. A campus gate, morning traffic, a hundred conversations at once. Delhi Technological University. A young man walks in to study economics. He does not know it yet, but he is about to be handed a question he will carry for the rest of his life. Who gains? And who pays?",
      "Then, the mountains. Tungnath. Thin air, and a cold that gets into your bones. A path that keeps rising long after your legs have voted to stop. Pratham had never climbed a mountain before. He reached the top on his very first attempt. Not by running. One step — then the next — then the next. Remember that. It comes back.",
      "Back on campus, he found Rotaract, and with it, other people's problems. Blood donation camps. Strangers rolling up their sleeves for strangers. More than ten events, and over two hundred members who owed him nothing, and showed up anyway. As Vice President, he helped take the club to number one, out of sixty clubs in the district, with two Best Institutional Club awards. And he learned what no classroom teaches. People don't follow a title. They follow a reason.",
      "Twenty twenty-three. Graduation. A degree in economics, and eighty-four point six percent. That day, everyone asks the same question. What's next? His answer would not be an office tower. It would be a bus depot.",
    ] },
  { id: 'htl', title: 'First corporate journey', when: 'Himanshu Travel Line · 2023–25',
    titles: [
      { kicker: 'Himanshu Travel Line · 2023–25', big: 'First corporate journey.', small: 'Associate Manager, operations and growth · lesson one: figure it out' },
      { small: 'Departure delays down 28% in two months' }, {}, { small: '₹2.5 Cr in new B2B business' }],
    cams: [{}, { zoom: 1.2 }],
    lines: [
      "Himanshu Travel Line. Buses for schools and offices. Picture it. Before sunrise. Engines coughing awake. Drivers with tea in one hand and a route sheet in the other. This was his first job. And the first thing it taught him was simple. There is no manual. When something breaks — and something always breaks — you figure it out.",
      "Problem one. The buses were leaving late. Not by hours. By minutes. But minutes, multiplied across fifty vehicles, become a reputation. So every morning began with a briefing. Every crew got a checklist. Every departure got an owner. Two months later, delays were down by more than a quarter. Nobody gave a speech about it. The buses simply left on time.",
      "Problem two was bigger, and it had no off switch. The city itself. Jams. Closed roads. A thousand horns. So he sat with GPS on one screen and a phone pressed to his ear, talking drivers around the chaos, turn by turn. Delays fell by almost half. Somewhere across the city, children walked into class on time, and never knew why.",
      "Here is the thing about buses that arrive on time. People notice. And trust, it turns out, compounds faster than interest. It brought in two crore fifty lakh rupees of new business. Two years on the ground had shown him how a business runs. Now he wanted to know why. So he packed a bag for Mumbai.",
    ] },
  { id: 'bitsom', title: 'The MBA years', when: 'Mumbai · BITSoM · 2025–27',
    shots: [0, 3, 4],
    titles: [
      { small: 'MBA, 2025–27' },
      { big: 'Case comps.', small: 'Many businesses, many problems · national finals and two pre-placement interviews' },
      { big: 'AI and responsibility.', small: 'Sponsorships for Roar & Conclave · Deans Conference · an AI workflow saving 48 hours a week' }],
    lines: [
      "Twenty twenty-five. Mumbai. The BITS School of Management. The classroom looked like any other. But he didn't. When a professor said operations, he heard engines at five in the morning. When someone said customer, he saw a parent waiting at a school gate. Every theory now had a face.",
      "Then came the case competitions. Every week, a different company. A different crisis. A team, a deadline, and a deck. Some people play to take part. He played to find out how far he could go. National finals. Semi-finals. From Tata to Flipkart. And two pre-placement interviews, earned on his feet.",
      "But the MBA also asked a quieter question. Who carries the work nobody sees? He did. He brought in sponsors for the college fest and the leadership summit, with SBI as title sponsor. He ran operations for a conference of deans from across the world. And he built an AI workflow that handed his team back forty-eight hours — every single week.",
    ] },
  { id: 'curious', title: 'Off the clock', when: 'Music · pool · badminton',
    shots: [1, 'bitsom:2'],
    cams: [{ zoom: 1.05 }],
    titles: [{ kicker: 'Off the clock', big: 'Music.', small: 'He sings' }, { kicker: '', big: 'Pool and badminton.', small: 'Still learning' }],
    lines: [
      "Now. Every story needs a pause. When the day ends and the noise fades, Pratham sings. No stage required. Music is simply his other way of saying things.",
      "And at BITSoM, he picked up two new games. Pool, where patience is the whole game. And badminton, where it isn't. He is still learning both. Happily, a beginner again.",
    ] },
  { id: 'bb', title: 'The BigBasket summer', when: 'Summer internship · 2026',
    titles: [{ kicker: 'BigBasket · summer 2026', big: 'Back on the floor.', small: 'Strategic initiatives intern · stacking, GRN and bin audits, firsthand' }],
    cams: [{ pos: [102, 24, -7.5], look: [68, 4, -7.4], fov: 34, zoom: 1, wide: false }],
    lines: [
      "Summer, twenty twenty-six. BigBasket, a Tata enterprise. Strategy intern. Now, that title says boardroom. But he went somewhere else first. The warehouse floor. Stacking crates. Receiving trucks. Auditing bins, one by one. He had been here before. It was the depot, all over again.",
      "And on that floor, he saw what spreadsheets hide. Good food, quietly expiring on the shelves. Money, in other words, turning into waste. So he set one rule, and made it sacred. First to expire, first out. Every shelf. Every day. Write-offs began to fall, across twenty-two cities.",
      "Then he found something worse. A leak head office could not see, because nobody was looking. Losses on goods sent back to vendors. Untracked. Unreported. He put it on the daily report, in plain sight. And it fell by sixty percent.",
      "Reports used to arrive two days late. By then, the damage was history. So he built a live dashboard, for twenty-two cities. Together, the fixes saved around twenty lakh rupees. And somewhere in all of it, the student from Delhi got his answer. Who gains, and who pays? Now he knew how to change it.",
    ] },
  { id: 'ailab', title: 'Building things', when: 'Now',
    shots: [1],
    titles: [{ kicker: 'Now', big: 'Things he builds.', small: 'Transit One · FinBuddy · Crave · Chhatri' }],
    link: ['portfolio.html', 'Build log'],
    lines: [
      "And in the quiet hours, between all of this, he builds. Small products, made mostly with friends. Transit One. FinBuddy. Crave. Chhatri. Each one, a problem he could not leave alone. They all live in his build log.",
    ] },
  { id: 'team', title: 'The story so far', when: 'Thanks for watching',
    // the ending walks back through every place, so the camera rises over the whole city
    cams: [{ pos: [180, 95, 120], look: [0, 0, -10], fov: 40, zoom: 1, wide: false, dolly: false, aperture: .0002 }],
    titles: [{ kicker: 'The end, for now', big: 'One step at a time.', small: 'Delhi · Tungnath · the depot · Mumbai · the warehouse floor' }],
    lines: [
      "So. Let's walk it back. A campus gate in Delhi. A mountain, climbed on the first try. A bus depot before sunrise. A classroom in Mumbai. A warehouse floor. Different places. Same habit. Take the next step — and figure it out.",
      "That is Pratham's story. So far. The next chapter has not been written yet. Maybe you are in it. Say hello.",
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
    if (out.length && out[out.length - 1].split(/\s+/).length < 3 && p.split(/\s+/).length < 7) out[out.length - 1] += ' ' + p; else out.push(p);
  }
  return out;
};
export const chapterById = id => CHAPTERS.find(c => c.id === id);
