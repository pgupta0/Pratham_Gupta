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

export const OPENING = "This is Pratham. This little city is his story so far, and every block is a chapter. Come, let's take a walk through it.";

// chapters in the order the film plays them (the city layout doesn't change)
export const CHAPTERS = [
  { id: 'dtu', title: 'Where it started', when: 'DTU, Delhi · graduated 2023', lines: [
    'It begins in Delhi, at DTU, where Pratham studied economics. It taught him to start every problem with one question: who gains, and who pays?',
    'Between classes there was always chai, and always an argument. Most of his ideas were tested at that table first.',
    'In the library he learned to make numbers argue honestly, and finished in the top 5% of 120 in applied econometrics.',
    'As Vice President of the Rotaract club, he led people who chose to follow, for the first time. The club was ranked #1 of more than 60.',
    'In 2023 he graduated with 84.6%. And then, of all places, he went to work at a bus depot.',
  ] },
  { id: 'htl', title: 'The depot years', when: 'Himanshu Travel Line · 2023–25', lines: [
    "For two years he ran operations and growth for a school and corporate bus fleet. In his words: customers don't buy the cheapest seat. They buy the bus that shows up.",
    'Late buses, he found, were a routing and discipline problem, not a driver problem. Daily briefings and checklists cut departure delays by 28% in two months.',
    'When the roads jammed, GPS rerouting and live support for drivers got children to school on time. Service delays fell by 47%.',
    'Winning an account was half the job. Keeping it was the other half. He closed ₹2.5 Cr in new business.',
  ] },
  { id: 'bitsom', title: 'Back to class', when: 'BITS School of Management · Mumbai', lines: [
    'In 2025 he went back to class, for an MBA in Mumbai. A strategy, he believes, is only as good as the plan that carries it out.',
    'Companies hand over real problems and rank the answers. His team made the top 30, in the finals of the Tata Imagination Challenge.',
    "Sponsorship is sales with a deadline you can't move. For the fest, his team raised ₹12 L, with SBI as title sponsor.",
    "Then came two days, deans from some of the world's top schools, and no room for a missed detail. He ran operations and logistics for the All India Deans Conference.",
  ] },
  { id: 'lss', title: 'Learning the method', when: 'Six Sigma · 2026', lines: [
    'Along the way he earned a Lean Six Sigma Green Belt. Measure the leak, fix the cause, then make the fix stick.',
    'Define, measure, analyse, improve, control. Five steps he now runs almost by reflex.',
    'And he kept learning: advanced data analytics with Google, and marketing and business foundations with Wharton.',
  ] },
  { id: 'bb', title: 'A summer on the floor', when: 'BigBasket · 2026', lines: [
    "In the summer of 2026 he interned at BigBasket. Strategy is easier, he says, when you've stacked the crates yourself.",
    'Stock was leaking through write-offs. First expiry, first out: simple rules, kept every day. Write-off fell from 1.21% to 0.88% of sales.',
    "Then he found a loss head office couldn't see, in returns to vendors. Once it was on the daily report, it fell by 60%.",
    'A live dashboard took 22 cities from a two-day lag to same-day. In all, about ₹20 L of losses stopped.',
  ] },
  { id: 'lead', title: 'People follow clarity', when: 'Leadership', lines: [
    'Through all of it, one lesson kept coming back. People follow clarity.',
    'Seven roles, from Rotaract vice president to mentoring MBA aspirants. In every one, people had a choice whether to follow him.',
    'Small fixes count too. An AI workflow he built for his operations committee saves 48 hours of work every week.',
  ] },
  { id: 'ailab', title: 'Building it himself', when: 'AI Lab · now', lines: [
    'He used to hand the fix to someone else. Now he builds it himself.',
    'Four ideas so far: a transport marketplace, a delivery operations sim, a cool-roof concept, and FinBuddy, which is live.',
    'Go on, tap a screen. Each one opens the product.',
  ] },
  { id: 'curious', title: 'Off the clock', when: 'Still curious', lines: [
    'Off the clock, he is still curious. Music, a game of pool, a cuisine he has never tried, a new place to see.',
    'A song. Angles and patience on the pool table. A new flavour. That is how he recharges.',
  ] },
  { id: 'team', title: 'Say hello', when: 'Thanks for watching', lines: [
    "That's Pratham's story so far, built brick by brick. Thank you for coming along.",
    "If you'd like to say hello, this is where to find him.",
  ] },
];

export const ORDER = CHAPTERS.map(c => c.id);

// how a line is read aloud: rupee amounts and symbols the speech voices stumble on
export const speakable = t => t
  .replace(/₹\s?([\d.]+)\s?Cr\b/g, '$1 crore rupees').replace(/₹\s?([\d.]+)\s?L\b/g, '$1 lakh rupees').replace(/₹\s?([\d.,]+)/g, '$1 rupees')
  .replace(/#1\b/g, 'number one').replace(/~/g, 'about ').replace(/(\d)–(\d)/g, '$1 to $2');
export const chapterById = id => CHAPTERS.find(c => c.id === id);
