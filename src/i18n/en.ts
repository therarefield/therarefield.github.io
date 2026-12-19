import type { Outcome } from '../game/stats.ts'

const count = (n: number, one: string) => `${n.toLocaleString('en')} ${one}${n === 1 ? '' : 's'}`
const metres = (m: number) => `${m.toLocaleString('en')} m`

/** The reference dictionary: every other language must match its shape. **Double stars** mark bold text. */
export const en = {
  metres,
  date: (date: string) =>
    new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }),

  language: 'Language',
  mute: 'Mute sound',
  tagline: 'The rarer your answer, the higher you fly.',
  daily: 'Daily Ascent',
  endless: 'Endless Sky',
  survival: 'Survival',
  free: 'Free Flight',
  logbook: 'Logbook',
  howToPlay: 'How to play',
  home: 'Home',
  back: 'Back',
  streak: (days: number) => `Streak: **${count(days, 'day')}**`,

  tiers: {
    pigeon: { name: 'Pigeon', meaning: 'Everyone says this' },
    kite: { name: 'Kite', meaning: 'Still pretty common' },
    cloudbreaker: { name: 'Cloudbreaker', meaning: 'Decent pick' },
    jetstream: { name: 'Jetstream', meaning: 'Few people get here' },
    aurora: { name: 'Aurora', meaning: 'Seriously rare' },
    outOfThisWorld: { name: 'Out of This World', meaning: 'The rarest answers' },
    turbulence: { name: 'Turbulence', meaning: 'No climb this time' },
  } satisfies Record<Outcome, { name: string; meaning: string }>,

  ground: 'Still on the grass',
  /** Keyed by the names in game/places.ts: a short label, and where you are. */
  places: {
    'Meadow': ['Meadow', 'Over the meadow'],
    'Cloud tops': ['Cloud tops', 'Above the clouds'],
    'Indigo': ['Indigo', 'In the deep indigo'],
    'Auroras': ['Auroras', 'Among the auroras'],
    'Space': ['Space', 'In outer space'],
    'The Moon': ['The Moon', 'Passing the Moon'],
    'Mars': ['Mars', 'Close to Mars'],
    'Asteroids': ['Asteroids', 'In the asteroid belt'],
    'Jupiter': ['Jupiter', 'Passing Jupiter'],
    'Saturn': ['Saturn', "Beside Saturn's rings"],
    'Uranus': ['Uranus', 'Passing Uranus'],
    'Neptune': ['Neptune', 'Passing Neptune'],
    'Lantern Nebula': ['Lantern Nebula', 'In the Lantern Nebula'],
    'Thistle Nebula': ['Thistle Nebula', 'In the Thistle Nebula'],
  } as Record<string, [name: string, where: string]>,
  /** Deep space, made up from each sector's number. */
  sector: (i: number, name: string): [name: string, where: string] => [name, i % 2 ? `In the ${name}` : `Crossing the ${name}`],

  homeCard: {
    intro: '7 prompts, 25 seconds each, one attempt.',
    underWay: (m: number, left: number) => `You're at ${metres(m)} with ${left} to go.`,
    done: (m: number, clock: string) => `You reached **${metres(m)}**. Next in ${clock}.`,
    takeOff: 'Take off',
    resume: (prompt: number) => `Continue with prompt ${prompt}`,
    seeFlight: "See today's flight",
  },

  flight: {
    prompt: (n: number, of?: number) => (of ? `Prompt ${n} of ${of}` : `Prompt ${n}`),
    balloons: (left: number, of: number) => `${left} of ${of} balloons left`,
    noLimit: 'No time limit',
    fuelLeft: (seconds: number) => `${seconds} seconds of fuel left`,
    /** Shown in the empty answer box. */
    hint: '',
    answer: 'Answer',
    whichOne: 'Which one did you mean?',
    didYouMean: 'Did you mean this?',
    noneOfThese: 'None of these',
    no: 'No',
    repeated: (answer: string) => `You've already used ${answer} on this flight. Try another.`,
    rejected: (guess: string) => `"${guess}" isn't on our charts. One more try.`,
    unknown: (guess: string) => `"${guess}" isn't on our charts`,
    outOfFuel: 'Out of fuel',
    up: (climb: string) => `Up ${climb}`,
    lastBalloon: 'That was your last balloon',
    burst: (left: number) => `A balloon bursts: ${count(left, 'balloon')} left`,
    mended: (now: number, full: boolean) => `Balloon mended: ${full ? 'all ' : ''}${now} flying`,
    skip: 'Skip',
    next: 'Next prompt',
    seeFlight: 'See your flight',
    land: 'Land',
    landSure: 'Press again to land here',
  },

  results: {
    crossed: 'You crossed the edge of space!',
    short: (m: number) => `${metres(m)} short of space.`,
    points: (n: number, of: number) => `**${n}** of ${of} points`,
    newDay: "Today's flight is ready",
    nextFlight: (clock: string) => `Next flight in **${clock}**`,
    keepFlying: 'Keep flying in Endless Sky',
    noAnswer: 'No answer',
    rarest: 'Rarest answers:',
    alsoRare: 'Also rare:',
    path: (m: number, steps: string[]) => `Flight path, climbing to ${metres(m)}: ${steps.join(', ')}.`,
    after: (where: string, answers: number) => `${where}, after ${count(answers, 'answer')}.`,
    bestAltitude: (m: number) => `New best altitude, up from ${metres(m)}`,
    firstAltitude: 'Your first altitude to beat',
    longestRun: (n: number) => `Longest run yet, up from ${count(n, 'answer')}`,
    record: (m: number, answers: number) => `Best altitude **${metres(m)}**, longest run **${count(answers, 'answer')}**`,
    rarestThisFlight: 'Rarest answers this flight',
    allPrompts: (n: number) => `All ${count(n, 'prompt')}`,
    again: 'Fly again',
  },

  share: {
    share: 'Share result',
    save: 'Save picture',
    promise: 'Neither gives away the prompts or answers.',
    copied: 'Copied. Paste it anywhere.',
    byHand: "Your browser won't let us copy. Copy the text above.",
    saved: 'Picture saved.',
    failed: "The picture couldn't be made. Try again.",
    text: 'Your result',
    endless: (mode: string, answers: number) => `Endless Sky, ${mode}, ${count(answers, 'answer')}`,
    rareFinds: (list: string) => `Rare finds: ${list}`,
    streak: (days: number) => `Streak: ${count(days, 'day')}`,
  },

  hangar: {
    intro: 'Past the Moon, past the planets, and on for as long as you can think of answers.',
    survival: (from: number, to: number) =>
      `3 balloons. Turbulence bursts one; Aurora or better mends one. Fuel starts at ${from} seconds and shrinks to ${to}.`,
    free: 'Nothing to lose. Land whenever you like.',
    resume: (m: number) => `Continue at ${metres(m)}`,
    flySurvival: 'Fly Survival',
    flyFree: 'Fly free',
    timed: 'Burn fuel: 25 seconds a prompt',
    finds: 'Rarest finds',
  },

  log: {
    empty: 'Finish a Daily Ascent and it will be logged here.',
    flights: 'Flights',
    streak: 'Streak',
    longestStreak: 'Longest streak',
    best: 'Best altitude',
    average: 'Average altitude',
    space: 'Reached space',
    days: (n: number) => count(n, 'day'),
    times: (n: number) => (n === 0 ? 'not yet' : n === 1 ? 'once' : `${n} times`),
    answers: 'Your answers',
    endless: (mode: string, m: number, answers: number) =>
      `${mode}: ${answers ? `**${metres(m)}** best, **${count(answers, 'answer')}** longest` : 'not flown yet'}`,
    note: 'The logbook lives in this browser. Clearing its data clears your flights.',
  },

  help: {
    intro: 'Type any answer that fits the prompt. The less obvious it is, the higher your balloon climbs.',
    rules: [
      'A wrong answer gets one more try. Miss again or run out of fuel and you hit **Turbulence**: no climb. Small typos are fine.',
      '**Daily Ascent** is 7 prompts with 25 seconds each, the same for everyone, and you get one attempt. Space begins at 100,000 m, so reaching it takes a near-perfect flight. New prompts arrive at midnight UTC.',
      '**Endless Sky** goes as far as you can. In Survival, Turbulence bursts one of your 3 balloons, Aurora or better mends one, and fuel gets shorter as you go. Free Flight has no balloons to lose: land when you like. When prompts come round again, you need a new answer.',
    ],
    note: "Rarity is our own estimate of how often people would say each answer. It isn't measured from other players. Past the edge of space, distances are storybook ones too.",
    close: 'Got it',
  },

  loading: {
    title: 'Filling the balloon',
    text: 'Fetching the prompts.',
    failedTitle: 'Lost the wind',
    failedText: "The prompts didn't load. Check your connection and try again.",
    retry: 'Try again',
  },
}

export type Messages = typeof en
