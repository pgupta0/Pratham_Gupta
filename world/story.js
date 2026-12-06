/* story.js: the chapters of the film and the narration for every shot.
   Edit any line here: it is spoken (if the visitor has sound on) and shown as a subtitle.
   Facts come from content.js; the voice lines in quotes there are Pratham's own words.

   Your own voice: record a line, save it as world/assets/voice/<scene>-<shot>.mp3 (for example
   dtu-0.mp3 for the first DTU shot, opening.mp3 for the opening) and add its name to VOICE_FILES.
   Recorded lines play instead of the browser's speech voice. */

export const VOICE_FILES = [
  // 'opening.mp3', 'dtu-0.mp3',
];

export const OPENING = "Hi, I'm Pratham. This little city is my story so far. Every block is a chapter. Let me show you around.";

// chapters in the order the film plays them (the city layout doesn't change)
export const CHAPTERS = [
  { id: 'dtu', title: 'Where it started', when: 'DTU, Delhi · graduated 2023', lines: [
    'It started in Delhi, at DTU, studying economics. Economics taught me to begin with one question: who gains, and who pays?',
    'Between classes there was always chai, and always an argument. Most ideas got tested at that table first.',
    'In the library I learned to make numbers argue honestly. I finished in the top 5% of 120 in applied econometrics.',
    'As Vice President of our Rotaract club, I led people who chose to follow, for the first time. We were ranked #1 of more than 60 clubs.',
    'In 2023 I graduated with 84.6%. And then I went to work at a bus depot.',
  ] },
  { id: 'htl', title: 'The depot years', when: 'Himanshu Travel Line · 2023–25', lines: [
    "For two years I ran operations and growth for a school and corporate bus fleet. Customers don't buy the cheapest seat. They buy the bus that shows up.",
    'Late buses were a routing and discipline problem, not a driver problem. Daily crew briefings and checklists cut departure delays by 28% in two months.',
    'When the roads jammed, GPS rerouting and live support for drivers got children to school on time. Service delays fell by 47%.',
    'Winning an account was half the job. Keeping it was the other half. I closed ₹2.5 Cr in new business deals.',
  ] },
  { id: 'bitsom', title: 'Back to class', when: 'BITS School of Management · Mumbai', lines: [
    'In 2025 I went back to class, for an MBA in Mumbai. A strategy is only as good as the plan that carries it out.',
    'Companies hand over real problems and rank the answers. Our team made the top 30, in the finals of the Tata Imagination Challenge.',
    "Sponsorship is sales with a deadline you can't move. We raised ₹12 L for the fest, with SBI as title sponsor.",
    "Then: two days, deans from some of the world's top schools, and no room for a missed detail. I ran operations and logistics for the All India Deans Conference.",
  ] },
  { id: 'lss', title: 'Learning the method', when: 'Six Sigma · 2026', lines: [
    'Along the way I earned a Lean Six Sigma Green Belt. Measure the leak, fix the cause, then make the fix stick.',
    'Define, measure, analyse, improve, control. Five steps I now run almost by reflex.',
    'And I kept going looking for learning: advanced data analytics with Google, and marketing and business foundations with Wharton.',
  ] },
  { id: 'bb', title: 'A summer on the floor', when: 'BigBasket · 2026', lines: [
    "In the summer of 2026 I interned at BigBasket. Strategy is easier when you've stacked the crates yourself.",
    'Stock was leaking through write-offs. First expiry, first out: simple rules, enforced daily. Write-off fell from 1.21% to 0.88% of sales.',
    "Then I found a loss head office couldn't see, in returns to vendors. Once it was on the daily report, it fell by 60%.",
    'A live dashboard took 22 cities from a two-day lag to same-day. In all, about ₹20 L of losses stopped.',
  ] },
  { id: 'lead', title: 'People follow clarity', when: 'Leadership', lines: [
    'Across all of it, one lesson kept coming back. People follow clarity.',
    'Seven roles, from Rotaract vice president to mentoring MBA aspirants. In every one, people had a choice whether to follow.',
    'Small fixes count too. An AI workflow I built for our operations committee saves 48 hours of work every week.',
  ] },
  { id: 'ailab', title: 'Building it myself', when: 'AI Lab · now', lines: [
    'I used to hand the fix to someone else. Now I build it myself.',
    'Four ideas so far: a transport marketplace, a delivery operations sim, a cool-roof concept, and FinBuddy, which is live.',
    'Go on, tap a screen. Each one opens the product.',
  ] },
  { id: 'curious', title: 'Off the clock', when: 'Still curious', lines: [
    "Off the clock, I'm still curious. Music, a game of pool, a cuisine I haven't tried, a new place to see.",
    'A song. Angles and patience on the pool table. A new flavour. That is how I recharge.',
  ] },
  { id: 'team', title: 'Say hello', when: 'Thanks for watching', lines: [
    "That's my story so far, built brick by brick. Thank you for coming along.",
    "If you'd like to say hello, you'll find me here.",
  ] },
];

export const ORDER = CHAPTERS.map(c => c.id);

// how a line is read aloud: rupee amounts and symbols the speech voices stumble on
export const speakable = t => t
  .replace(/₹\s?([\d.]+)\s?Cr\b/g, '$1 crore rupees').replace(/₹\s?([\d.]+)\s?L\b/g, '$1 lakh rupees').replace(/₹\s?([\d.,]+)/g, '$1 rupees')
  .replace(/#1\b/g, 'number one').replace(/~/g, 'about ').replace(/(\d)–(\d)/g, '$1 to $2');
export const chapterById = id => CHAPTERS.find(c => c.id === id);
