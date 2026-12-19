import type { Messages } from './en.ts'

/** Czech counts in three forms: 1 den, 2–4 dny, 5 and more (and 0) dní. */
export const plural = (n: number, one: string, few: string, many: string): string =>
  n === 1 ? one : n >= 2 && n <= 4 ? few : many
const number = (n: number) => n.toLocaleString('cs')
const count = (n: number, one: string, few: string, many: string) => `${number(n)} ${plural(n, one, few, many)}`
const days = (n: number) => count(n, 'den', 'dny', 'dní')
const answers = (n: number) => count(n, 'odpověď', 'odpovědi', 'odpovědí')
const metres = (m: number) => `${number(m)} m`

// All feminine, so any pair agrees. The lengths match the lists in game/places.ts.
const FIRST = [
  'Měděná', 'Sametová', 'Tichá', 'Jantarová', 'Papírová', 'Stříbrná', 'Zimní', 'Měsíčková', 'Hodinářská', 'Náprstková',
  'Šafránová', 'Jalovcová', 'Dutá', 'Porcelánová', 'Půlnoční', 'Toulavá', 'Pozlacená',
]
const SECOND = ['dálava', 'závěj', 'zahrada', 'stezka', 'alej', 'harfa', 'lucerna', 'pláň', 'přikrývka', 'křižovatka', 'věž']

export const cs: Messages = {
  metres,
  date: (date) =>
    new Date(`${date}T00:00:00Z`).toLocaleDateString('cs', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }),

  language: 'Jazyk',
  mute: 'Ztlumit zvuk',
  tagline: 'Čím vzácnější odpověď, tím výš vyletíš.',
  daily: 'Denní výstup',
  endless: 'Nekonečné nebe',
  survival: 'Přežití',
  free: 'Volný let',
  logbook: 'Palubní deník',
  howToPlay: 'Jak hrát',
  home: 'Domů',
  back: 'Zpět',
  streak: (n) => `Série: **${days(n)}**`,

  tiers: {
    pigeon: { name: 'Holub', meaning: 'To řekne každý' },
    kite: { name: 'Drak', meaning: 'Pořád dost běžné' },
    cloudbreaker: { name: 'Mrakolam', meaning: 'Slušná volba' },
    jetstream: { name: 'Tryskový proud', meaning: 'Sem se dostane málokdo' },
    aurora: { name: 'Polární záře', meaning: 'Opravdu vzácné' },
    outOfThisWorld: { name: 'Z jiného světa', meaning: 'Nejvzácnější odpovědi' },
    turbulence: { name: 'Turbulence', meaning: 'Tentokrát bez stoupání' },
  },

  ground: 'Zatím na trávě',
  places: {
    'Meadow': ['Louka', 'Nad loukou'],
    'Cloud tops': ['Nad mraky', 'Nad mraky'],
    'Indigo': ['Indigo', 'V hlubokém indigu'],
    'Auroras': ['Polární záře', 'Mezi polárními zářemi'],
    'Space': ['Vesmír', 'Ve vesmíru'],
    'The Moon': ['Měsíc', 'U Měsíce'],
    'Mars': ['Mars', 'Kousek od Marsu'],
    'Asteroids': ['Asteroidy', 'V pásu asteroidů'],
    'Jupiter': ['Jupiter', 'U Jupiteru'],
    'Saturn': ['Saturn', 'U prstenců Saturnu'],
    'Uranus': ['Uran', 'U Uranu'],
    'Neptune': ['Neptun', 'U Neptunu'],
    'Lantern Nebula': ['Mlhovina Lucerna', 'V mlhovině Lucerna'],
    'Thistle Nebula': ['Mlhovina Bodlák', 'V mlhovině Bodlák'],
  },
  sector: (i) => {
    const name = `${FIRST[(i * 5) % FIRST.length]} ${SECOND[(i * 3) % SECOND.length]}`
    return [name, `Na obzoru ${name}`]
  },

  homeCard: {
    intro: '7 otázek po 25 sekundách, jediný pokus.',
    underWay: (m, left) => `Výška ${metres(m)}, ${plural(left, 'zbývá', 'zbývají', 'zbývá')} ${count(left, 'otázka', 'otázky', 'otázek')}.`,
    done: (m, clock) => `Dnes **${metres(m)}**. Další let za ${clock}.`,
    takeOff: 'Vzlétnout',
    resume: (n) => `Pokračovat otázkou ${n}`,
    seeFlight: 'Zobrazit dnešní let',
  },

  flight: {
    prompt: (n, of) => (of ? `Otázka ${n} z ${of}` : `Otázka ${n}`),
    balloons: (left, of) => `Zbývající balónky: ${left} z ${of}`,
    noLimit: 'Bez časového limitu',
    fuelLeft: (s) => `Palivo na ${count(s, 'sekundu', 'sekundy', 'sekund')}`,
    hint: 'Anglicky…',
    answer: 'Odeslat',
    whichOne: 'Co z toho máš na mysli?',
    didYouMean: 'Máš na mysli tohle?',
    noneOfThese: 'Nic z toho',
    no: 'Ne',
    repeated: (answer) => `${answer} už na tomhle letu padlo. Zkus něco jiného.`,
    rejected: (guess) => `„${guess}“ v našich mapách není. Ještě jeden pokus.`,
    unknown: (guess) => `„${guess}“ v našich mapách není`,
    outOfFuel: 'Došlo palivo',
    up: (climb) => `Stoupáš o ${climb}`,
    lastBalloon: 'To byl poslední balónek',
    burst: (n) => `Balónek praskl, ${plural(n, 'zbývá', 'zbývají', 'zbývá')} ${number(n)}`,
    mended: (now, full) => (full ? `Balónek opraven, letí všechny ${now}` : `Balónek opraven, letí ${now}`),
    skip: 'Přeskočit',
    next: 'Další otázka',
    seeFlight: 'Zobrazit let',
    land: 'Přistát',
    landSure: 'Opravdu přistát? Klepni znovu',
  },

  results: {
    crossed: 'Hranice vesmíru je pokořena!',
    short: (m) => `Do vesmíru ${plural(m, 'chyběl', 'chyběly', 'chybělo')} ${metres(m)}.`,
    points: (n, of) => `**${n}** z ${count(of, 'bodu', 'bodů', 'bodů')}`,
    newDay: 'Dnešní let je připraven',
    nextFlight: (clock) => `Další let za **${clock}**`,
    keepFlying: 'Dál do Nekonečného nebe',
    noAnswer: 'Bez odpovědi',
    rarest: 'Nejvzácnější odpovědi:',
    alsoRare: 'Vzácné jsou i:',
    path: (m, steps) => `Dráha letu do výšky ${metres(m)}: ${steps.join(', ')}.`,
    after: (where, n) => `${where}, po ${number(n)} ${n === 1 ? 'odpovědi' : 'odpovědích'}.`,
    bestAltitude: (m) => `Nový výškový rekord, předtím ${metres(m)}`,
    firstAltitude: 'První výška k překonání',
    longestRun: (n) => `Zatím nejdelší let, předtím ${answers(n)}`,
    record: (m, n) => `Nejvyšší výška **${metres(m)}**, nejdelší let **${answers(n)}**`,
    rarestThisFlight: 'Nejvzácnější odpovědi letu',
    allPrompts: (n) => `Celý let: ${count(n, 'otázka', 'otázky', 'otázek')}`,
    again: 'Letět znovu',
  },

  share: {
    share: 'Sdílet výsledek',
    save: 'Uložit obrázek',
    promise: 'Otázky ani odpovědi se neprozradí.',
    copied: 'Zkopírováno. Teď to stačí vložit.',
    byHand: 'Prohlížeč kopírování nepovolil. Zkopíruj text výše.',
    saved: 'Obrázek uložen.',
    failed: 'Obrázek se nepovedlo vytvořit. Zkus to znovu.',
    text: 'Tvůj výsledek',
    endless: (mode, n) => `Nekonečné nebe, ${mode}, ${answers(n)}`,
    rareFinds: (list) => `Vzácné úlovky: ${list}`,
    streak: (n) => `Série: ${days(n)}`,
  },

  hangar: {
    intro: 'Za Měsíc, za planety a ještě dál, dokud ti nedojdou odpovědi.',
    survival: (from, to) =>
      `3 balónky. Turbulence jeden praskne, Polární záře nebo lepší odpověď jeden opraví. Paliva je nejdřív na ${count(from, 'sekundu', 'sekundy', 'sekund')}, postupně ubývá až na ${to}.`,
    free: 'O nic nejde. Přistát můžeš kdykoli.',
    resume: (m) => `Pokračovat ve výšce ${metres(m)}`,
    flySurvival: 'Letět o přežití',
    flyFree: 'Letět volně',
    timed: 'S palivem: 25 sekund na otázku',
    finds: 'Nejvzácnější úlovky',
  },

  log: {
    empty: 'Dokonči Denní výstup a zapíše se sem.',
    flights: 'Lety',
    streak: 'Série',
    longestStreak: 'Nejdelší série',
    best: 'Nejvyšší výška',
    average: 'Průměrná výška',
    space: 'Ve vesmíru',
    days,
    times: (n) => (n === 0 ? 'zatím ne' : `${number(n)}×`),
    answers: 'Tvoje odpovědi',
    endless: (mode, m, n) => `${mode}: ${n ? `nejvýš **${metres(m)}**, nejdéle **${answers(n)}**` : 'zatím bez letu'}`,
    note: 'Deník je uložený jen v tomto prohlížeči. Smazáním jeho dat smažeš i své lety.',
  },

  help: {
    intro: 'Napiš anglicky jakoukoli odpověď, která sedí k otázce. Čím méně je obvyklá, tím výš balón vystoupá.',
    rules: [
      'Po špatné odpovědi máš ještě jeden pokus. Když nevyjde ani ten nebo dojde palivo, čeká tě **Turbulence**: balón nestoupá. Drobné překlepy nevadí.',
      '**Denní výstup** má 7 otázek po 25 sekundách, pro všechny stejných, a jen jeden pokus. Vesmír začíná ve výšce 100\u00a0000\u00a0m, takže na něj potřebuješ skoro dokonalý let. Nové otázky přicházejí o půlnoci UTC.',
      '**Nekonečné nebe** vede tak daleko, jak to zvládneš. V Přežití ti Turbulence praskne jeden ze 3 balónků, Polární záře nebo lepší odpověď jeden opraví a paliva postupně ubývá. Ve Volném letu o balónky nepřijdeš a přistaneš, kdy chceš. Když se otázka vrátí, potřebuješ novou odpověď.',
    ],
    note: 'Vzácnost je náš vlastní odhad, jak často by lidé danou odpověď řekli. Neměříme ji podle ostatních hráčů. Za hranicí vesmíru jsou pohádkové i vzdálenosti.',
    close: 'Jasně',
  },

  loading: {
    title: 'Plníme balón',
    text: 'Načítáme otázky.',
    failedTitle: 'Došel vítr',
    failedText: 'Otázky se nenačetly. Zkontroluj připojení a zkus to znovu.',
    retry: 'Zkusit znovu',
  },
}
