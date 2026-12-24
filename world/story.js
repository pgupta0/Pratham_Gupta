// Five minutes. Each line has a matching recording in world/assets/voice.
export const OPENING = "How long is five minutes? Ask the person waiting. Then ask the person who made a promise to be there.";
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
      { big: 'Leading volunteers.', small: 'Vice President · Rotaract Club of USME' },
      { big: 'Startup Weekend Delhi.', small: 'Techstars · Outreach & Partnerships Committee' }],
    lines: [
      "In Delhi, Pratham Gupta studied economics. One question stuck with him. Who pays the price?",
      "On his first mountain climb, the answer was easy. His legs.",
      "As vice president of Rotaract, his campus social service club, he led teams organising food drives, blood donation camps and other community projects.",
      "For Techstars Startup Weekend Delhi, he worked on outreach and partnerships, bringing mentors into the room with first-time founders.",
    ] },
  { id: 'htl', title: 'Winning the account', when: 'Himanshu Travel Line · 2023–25',
    titles: [
      { kicker: 'Himanshu Travel Line · 2023–25', big: 'Operations & Growth Manager', small: 'Himanshu Travel Line · Passenger transport' },
      { big: 'Winning the account.', small: 'B2B client acquisition · Educational institutions and businesses' },
      { big: 'A day in Delhi.', small: 'B2C bookings · Local tours and travel' },
      { big: 'Keeping the promise.', small: 'Client relationships · Dispatch · Administration' }],
    cams: [{}, { zoom: 1.2 }],
    lines: [
      "At Himanshu Travel Line, Pratham became the operations and growth manager. His job began long before anyone turned a key.",
      "Most of the business came from institutions. He won clients, including schools, by understanding their routes and negotiating transport contracts.",
      "He also grew bookings from families exploring Delhi. Behind every trip, he managed the daily operations, from dispatch to paperwork.",
      "He took the records digital and helped crews reroute around traffic. Winning a contract was one thing. Earning the renewal took every morning after that.",
    ] },
  { id: 'bitsom', title: 'Back in class', when: 'Mumbai · BITSoM · 2025–27',
    shots: [0, 3, 4],
    titles: [
      { big: 'Finding the right sponsor.', small: 'Senior sponsorship member · Roar & Conclave' },
      { big: 'The wall of fame.', small: 'Tata Imagination Challenge · National finalist' },
      { big: 'Behind the conference.', small: 'All India Deans Conference · Operations Head' }],
    lines: [
      "At business school in Mumbai, he found himself on the other side of the negotiating table, bringing in sponsors for Roar and Conclave.",
      "His team reached the national finals of the Tata Imagination Challenge. At Flipkart, they made the semi-finals twice.",
      "As a senior member of the operations committee, he helped run campus life. For the All India Deans Conference, he led everything from staging to transport.",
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
    titles: [{ kicker: 'BigBasket · summer 2026', big: 'Where did the stock go?', small: 'Strategic Initiative Intern · MBA summer internship' },
      { big: 'The back of the shelf.', small: 'Tracing losses by product and city' },
      { big: 'Changing the order.', small: 'Inventory write-offs fell from 1.21% to 0.88% of sales' },
      { big: 'Seeing the pattern.', small: 'Transit damage and an AI dashboard for write-offs' }],
    cams: [{ pos: [102, 24, -7.5], look: [68, 4, -7.4], fov: 34, zoom: 1, wide: false }],
    lines: [
      "During his MBA summer internship at Big Basket, Pratham had a puzzle. Why was so much inventory being written off?",
      "He followed individual products from the warehouse to the shelf. Sometimes, the stock closest to expiry was sitting at the back.",
      "He worked with buyers and operations teams to change what they ordered and what went out first. Those fixes saved about twenty lakh rupees.",
      "He also traced damage along delivery routes and built an AI dashboard to help teams spot patterns in write-offs and decide where to act.",
    ] },
  { id: 'ailab', title: 'Building things', when: 'Now',
    shots: [1],
    titles: [{ kicker: 'Now', big: 'The other side of the contract.', small: 'Transit One · FinBuddy · Crave · Chhatri' }],
    link: ['/portfolio', 'Build log'],
    lines: [
      "Remember that transport contract? He built a prototype called Transit One, so clients could compare what fleet operators actually offered, beyond the price.",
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
    'From bringing mentors to Startup Weekend Delhi to leading logistics for visiting deans, Pratham kept coming back to the work behind the event.',
  ] },
];

export const ORDER = CHAPTERS.filter(c => c.film !== false).map(c => c.id);

export const chapterById = id => CHAPTERS.find(c => c.id === id);
