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

export const OPENING = "This is Pratham. This little city is his story so far, every block a chapter. Come along.";

// chapters in the order the film plays them (the city layout doesn't change).
// film: false keeps a chapter in the text version only (its block still stands in the city).
export const CHAPTERS = [
  { id: 'dtu', title: 'Where it started', when: 'DTU, Delhi · graduated 2023', lines: [
    'It begins in Delhi, at DTU, where Pratham studied economics, and learned to start every problem with one question: who gains, and who pays?',
    'Between classes there was always chai, always friends, and always an argument about something.',
    'And there were trips. Tungnath was his first mountain: a long, cold climb with friends to a small stone temple near the top of the world.',
    'He led people for the first time as Vice President of the Rotaract club, which was ranked first of more than sixty.',
    'In 2023 he graduated. And then, of all places, he went to work at a bus depot.',
  ] },
  { id: 'htl', title: 'The depot years', when: 'Himanshu Travel Line · 2023–25', lines: [
    "For two years he ran operations and growth for a school and corporate bus fleet. In his words: customers don't buy the cheapest seat. They buy the bus that shows up.",
    'Late buses, he found, were a routing and discipline problem, not a driver problem. So every morning began with a briefing, and the buses started leaving on time.',
    'When the roads jammed, drivers were rerouted live, and the children still made it to school.',
    'Keeping a client turned out to be the best way to win the next one. Those two years brought in ₹2.5 Cr of B2B deals.',
  ] },
  { id: 'bitsom', title: 'Back to class', when: 'BITS School of Management · Mumbai', lines: [
    'In 2025 he went back to class, for an MBA in Mumbai. A strategy, he believes, is only as good as the plan that carries it out.',
    'Companies hand over real problems, and the answers get ranked. Which means late nights, cold coffee, and one more slide.',
    'Campus also meant new games. He is learning pool, all angles and patience, and badminton, whenever a court is free.',
    'Some of those late nights paid off, including a place in the national finals of the Tata Imagination Challenge.',
    'And people trusted him with the big jobs, from finding sponsors for the college fest to running the logistics of a conference of deans.',
  ] },
  { id: 'bb', title: 'A summer on the floor', when: 'BigBasket · 2026', lines: [
    "In the summer of 2026 he interned at BigBasket. Strategy is easier, he says, when you've stacked the crates yourself.",
    'Stock was leaking through write-offs. Measure first, then fix, as his Six Sigma Green Belt taught him: first expiry, first out, every single day.',
    "Then he found a loss head office couldn't see, in returns to vendors, and put it on the daily report.",
    'By the end of the summer a live dashboard covered 22 cities, and about ₹20 L of losses had stopped.',
  ] },
  { id: 'ailab', title: 'Building things', when: 'AI Lab · now', lines: [
    'Somewhere along the way, he stopped only handing problems to others, and started building fixes too.',
    'Four ideas so far, made with friends and teammates: a transport marketplace, a delivery sim, a cool-roof concept, and FinBuddy, which is live.',
    'Go on, tap a screen. Each one opens the product.',
  ] },
  { id: 'curious', title: 'Off the clock', when: 'Still curious', lines: [
    'Off the clock, he is still curious: music, a game of pool, a cuisine he has never tried, a new place to see.',
    'A song, a new flavour, a new place. That is how he recharges.',
  ] },
  { id: 'team', title: 'Say hello', when: 'Thanks for watching', lines: [
    "That's Pratham's story so far, built brick by brick. Thank you for coming along.",
    "If you'd like to say hello, this is where to find him.",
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
