# Rarefied

A trivia game where rarer answers fly higher. Every prompt has many right answers; the less obvious yours is, the
further your balloon climbs, from the meadow to the edge of space.

![A patchwork hot-air balloon flown by a red panda, high above a meadow](public/social.png)

- **Daily Ascent**: 7 prompts, 25 seconds each, the same for everyone each UTC day, one attempt.
- **Endless Sky**: Survival with 3 balloons and shrinking fuel, or Free Flight with nothing to lose.

It is a static site with no server and no accounts. Progress is kept in the player's browser.

## Run it

Needs Node 24 or newer.

```sh
npm install
npm run dev       # play while you edit
npm test          # game logic
npm run validate  # check the prompt data
npm run build     # validate, typecheck and build into dist/
npm run preview   # serve dist/
```

## Where things are

| Folder | What it holds |
| --- | --- |
| `src/game` | Rules, scoring, answer matching, daily selection. No UI, fully testable. |
| `src/state` | Saved progress in localStorage, and the moves that change it. |
| `src/ui` | React screens and styles. |
| `src/sky` | The canvas sky, the balloon and its pilot, the flight map. All art is drawn in code. |
| `src/audio` | Sounds, generated with Web Audio. |
| `src/data` | Prompts, and the releases that put them into the daily. |

## Adding prompts

Prompts live in `src/data/prompts/<category>.json`:

```json
{
  "id": "wild-cats",
  "text": "Name a kind of wild cat, big or small",
  "category": "animals",
  "answers": [
    { "name": "Lion", "tier": "pigeon" },
    { "name": "Cougar", "aliases": ["Puma", "Mountain lion"], "tier": "cloudbreaker" }
  ]
}
```

- Tiers, commonest first: `pigeon`, `kite`, `cloudbreaker`, `jetstream`, `aurora`, `outOfThisWorld`. They are our own
  estimates, not measured from players.
- Aim for every valid answer, however obscure. Turning down a correct answer is the worst thing the game can do.
- `shared` lists guesses that fit several answers, so the game asks which was meant. `optional` lists words that may be
  left out, such as "River".
- List the most interesting rare answers first: the results screen shows the first three.

Then add a release to the end of `src/data/releases.json`, dated **after** the day you publish it. Never edit or reorder
earlier releases: the daily is worked out by replaying them, so a change would alter past and present flights.

## Publishing

`.github/workflows/deploy.yml` tests, builds and publishes to GitHub Pages on every push to `main`. In the repository's
settings, under Pages, set the source to **GitHub Actions** first. The workflow fills in the site's address for link
previews. To host it elsewhere, build with `VITE_SITE_URL=https://example.com/` and upload `dist/`.

## Credits

Fonts: [Atkinson Hyperlegible](https://www.brailleinstitute.org/freefont/) and Sansita Swashed, both under the SIL Open
Font License (see `public/font-licences`). Prompt lists were checked against Wikipedia.

## Languages

English (`en`, the default) and Czech (`cs`). The choice is saved in `localStorage`.

- `src/i18n/en.ts` and `src/i18n/cs.ts` hold every piece of interface text. TypeScript fails the build if a Czech entry is missing.
- `src/i18n/prompts.cs.ts` holds the Czech prompt texts, by prompt id. A test fails if a prompt has no translation, so add one with every new prompt.
- Answers are typed and shown in English in both languages.

## Licence

The code, art and prompts are under the [MIT licence](LICENSE). The fonts are not ours: they keep their own licences, in `public/font-licences/`.
