// Five minutes. Each line has a matching recording in world/assets/voice.
export const OPENING = "How long is five minutes? That depends. Are you driving the school bus, or waiting for it?";
export const OPENING_TITLE = { kicker: 'A short film', big: 'Five minutes.', small: 'Pratham Gupta' };

// Each chapter: lines (one paragraph per shot), and optionally
//   shots  - which shots play, in this order: an index into this chapter's scene, or 'scene:index' to borrow one
//   titles - title card overrides for those shots, by position
//   cams   - camera overrides for those shots, by position ({ pos, look, fov, zoom })
//   link   - [href, label] for a button shown during the chapter
// film: false keeps a chapter in the text version only (its block still stands in the city).
export const CHAPTERS = [
  { id: 'dtu', title: 'Who pays for time?', when: 'Delhi · DTU · BA Economics',
    shots: [0, 2, 3, 4],
    cams: [{ zoom: 1.05 }],
    titles: [
      { kicker: 'Delhi · DTU', big: 'Where it began.', small: 'BA (Hons) Economics · learning to ask who gains, and who pays' },
      { big: 'The climb to Tungnath.', small: 'His first mountain' },
      { big: 'Giving time.', small: 'Rotaract · blood donation camps · Vice President · #1 of 60+ clubs' },
      { big: 'Class of 2023.', small: 'Graduated with 84.6%' }],
    lines: [
      "In Delhi, Pratham Gupta studied economics. He learned to ask who pays for a delay.",
      "On his first mountain climb, the answer was easy. His legs.",
      "Back on campus, he helped organise blood donation camps. Every volunteer was giving up a piece of their day.",
      "Then he graduated, and found himself responsible for people's mornings.",
    ] },
  { id: 'htl', title: 'Before the first stop', when: 'Himanshu Travel Line · 2023–25',
    titles: [
      { kicker: 'Himanshu Travel Line · 2023–25', big: 'Before sunrise.', small: 'School and office buses · operations and growth' },
      { small: 'Departure delays down 28% in two months' }, {}, { small: '₹2.5 Cr in new B2B business' }],
    cams: [{}, { zoom: 1.2 }],
    lines: [
      "His first job was running buses for schools and offices. Some were late before they even left the depot.",
      "A morning briefing, a checklist, someone responsible for each departure. In two months, delays at the gate fell by a quarter.",
      "Out on the road, he helped drivers find a way around the traffic. Service delays fell by nearly half.",
      "He closed two and a half crore rupees in new business. But there's a funny thing about a bus that runs on time.",
    ] },
  { id: 'bitsom', title: 'Back in class', when: 'Mumbai · BITSoM · 2025–27',
    shots: [0, 3, 4],
    titles: [
      { small: 'MBA, 2025–27' },
      { big: 'Against the clock.', small: 'Many businesses, many problems · national finals and two pre-placement interviews' },
      { big: '48 hours a week.', small: 'Time saved by a campus workflow' }],
    lines: [
      "Nobody gives it a second thought. He took that lesson to business school in Mumbai.",
      "In case competitions, his team had minutes to persuade a panel.",
      "On campus, a tool he built saved his team forty-eight hours a week.",
    ] },
  { id: 'curious', title: 'Off the clock', when: 'Music · pool · badminton',
    shots: [1, 'bitsom:2'],
    cams: [{ zoom: 1.05 }],
    titles: [{ kicker: 'Off the clock', big: 'Music.', small: 'He sings' }, { kicker: '', big: 'Pool and badminton.', small: 'Still learning' }],
    lines: [
      "What do you do with time like that? Well, Pratham sings.",
      "He's also learning pool and badminton. One rewards patience. The other kindly suggests you move.",
    ] },
  { id: 'bb', title: 'The BigBasket summer', when: 'Summer internship · 2026',
    titles: [{ kicker: 'BigBasket · summer 2026', big: 'Back on the floor.', small: 'Strategic initiatives intern · stacking, GRN and bin audits, firsthand' }],
    cams: [{ pos: [102, 24, -7.5], look: [68, 4, -7.4], fov: 34, zoom: 1, wide: false }],
    lines: [
      "That summer, at Big Basket, he traded the classroom for a warehouse floor.",
      "Imagine two crates of milk. The one at the back expires tomorrow. Which one gets picked first?",
      "He helped teams catch those dates, and spotted another loss hiding in returns to suppliers.",
      "A report that used to take two days was now live across twenty-two cities.",
    ] },
  { id: 'ailab', title: 'Building things', when: 'Now',
    shots: [1],
    titles: [{ kicker: 'Now', big: 'Back to the bus.', small: 'Transit One · FinBuddy · Crave · Chhatri' }],
    link: ['/portfolio', 'Build log'],
    lines: [
      "And that school bus? It's back. This time, in a prototype he built to help schools compare offers from fleet operators.",
    ] },
  { id: 'team', title: 'The story so far', when: 'Thanks for watching',
    // the ending walks back through every place, so the camera rises over the whole city
    cams: [{ pos: [180, 95, 120], look: [0, 0, -10], fov: 40, zoom: 1, wide: false, dolly: false, aperture: .0002 }],
    titles: [{ kicker: 'The end, for now', big: 'Five minutes back.', small: 'Pratham Gupta · the story so far' }],
    lines: [
      "From up here, you can see the whole city. Down there, someone gets five minutes of their morning back.",
      "That's Pratham. What would you like to work on together?",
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

export const chapterById = id => CHAPTERS.find(c => c.id === id);
