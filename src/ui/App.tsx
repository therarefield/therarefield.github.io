import { useEffect, useMemo, useRef, useState } from 'react'
import { setWind } from '../audio/sound.ts'
import { loadPrompts, promptsReady } from '../data/index.ts'
import { utcDate } from '../game/daily.ts'
import { isComplete, streak } from '../game/dailyRun.ts'
import type { EndlessMode } from '../game/endless.ts'
import { altitude } from '../game/scoring.ts'
import type { SkyView } from '../sky/scene.ts'
import { Sky } from '../sky/Sky.tsx'
import { useDailyRuns } from '../state/dailyStore.ts'
import { endlessStore } from '../state/endlessStore.ts'
import { advance, findJourney, takeOff, type Ticket } from '../state/journey.ts'
import { EndlessResults } from './EndlessResults.tsx'
import { Flight } from './Flight.tsx'
import { Hangar } from './Hangar.tsx'
import { Home } from './Home.tsx'
import { HowToPlay } from './HowToPlay.tsx'
import { useNow } from './hooks.ts'
import { LanguageSwitch } from './LanguageSwitch.tsx'
import { Loading } from './Loading.tsx'
import { Logbook } from './Logbook.tsx'
import { MuteButton } from './MuteButton.tsx'
import { Results } from './Results.tsx'
import { useReveal } from './useReveal.ts'

type View = { screen: 'home' | 'hangar' } | { screen: 'logbook'; back: View } | { screen: 'flight' | 'results'; ticket: Ticket }

const still = { reaction: null, suspense: false, climbMs: 0 } as const

export function App() {
  const runs = useDailyRuns()
  const endless = endlessStore.use()
  const today = utcDate(new Date(useNow(1000)))
  const [help, setHelp] = useState(false)
  const [loaded, setLoaded] = useState<boolean | 'failed'>(promptsReady)
  useEffect(() => {
    loadPrompts().then(() => setLoaded(true), () => setLoaded('failed'))
  }, [])
  const [view, setView] = useState<View>(() => {
    const daily: Ticket = { mode: 'daily', date: today }
    const run = runs[today]
    // A timer keeps running through a refresh, so go straight back in.
    if (run?.current) return { screen: 'flight', ticket: daily }
    for (const mode of ['survival', 'free'] as const) {
      const current = endless.runs[mode]?.current
      if (current && current.durationMs !== null && current.deadline > Date.now()) return { screen: 'flight', ticket: { mode } }
    }
    if (run && isComplete(run)) return { screen: 'results', ticket: daily }
    return { screen: 'home' }
  })
  const moved = useRef(false)
  // Screens can be scrolled; the next one starts at its top.
  useEffect(() => {
    // Braces matter: newer browsers return a promise here, which React would take for a cleanup.
    void scrollTo(0, 0)
    if (!moved.current) {
      moved.current = true
      return
    }
    // Keyboard and screen reader users start from the new screen's heading, unless it has a better place.
    if (document.activeElement && document.activeElement !== document.body) return
    const heading = document.querySelector<HTMLElement>('main h1')
    if (heading) heading.tabIndex = -1
    heading?.focus({ preventScroll: true })
  }, [view])

  // A flight keeps its own date, so one started before midnight can be finished.
  const ticket = 'ticket' in view ? view.ticket : undefined
  const run = useMemo(() => ticket && findJourney(ticket, runs, endless), [ticket, runs, endless])
  const reveal = useReveal(view.screen === 'flight' && loaded === true ? run : undefined)
  const days = streak(runs, today)
  const showHelp = () => setHelp(true)
  const goHome = () => setView({ screen: 'home' })
  const goLogbook = () => setView({ screen: 'logbook', back: view })
  const goHangar = () => setView({ screen: 'hangar' })
  const [waiting, setWaiting] = useState(false)
  const fly = (next: Ticket) => {
    const go = () => {
      advance(next)
      setView({ screen: 'flight', ticket: next })
      setWaiting(false)
    }
    if (loaded === true) return go()
    // The fuel starts burning only once the prompt can be shown.
    setWaiting(true)
    loadPrompts().then(go, () => {})
  }
  const start = (mode: EndlessMode, timed: boolean) => {
    takeOff(mode, timed)
    setView({ screen: 'flight', ticket: { mode } })
  }

  let sky: SkyView
  let screen
  if (loaded !== true && (waiting || (view.screen !== 'home' && view.screen !== 'logbook'))) {
    sky = { ...still, altitude: altitude(run?.rounds ?? []), screen: 'results' }
    screen = <Loading failed={loaded === 'failed'} />
  } else if (run && view.screen === 'flight') {
    const last = run.rounds.at(-1)
    // The sky and instruments learn the result only when the suspense is over.
    const shown = reveal.stage === 'suspense' ? run.rounds.slice(0, -1) : run.rounds
    const height = altitude(shown)
    sky = {
      altitude: height,
      screen: 'flight',
      reaction: reveal.stage === 'landed' ? (last?.kind === 'answered' ? last.tier : 'turbulence') : null,
      suspense: reveal.stage === 'suspense',
      climbMs: reveal.climbMs,
    }
    screen = (
      <Flight
        run={run}
        shown={shown}
        height={height}
        reveal={reveal}
        onFinish={() => setView({ screen: 'results', ticket: run.ticket })}
      />
    )
  } else if (run && view.screen === 'results') {
    sky = { ...still, altitude: altitude(run.rounds), screen: 'results' }
    const { ticket } = run
    if (ticket.mode === 'daily') {
      screen = (
        <Results
          run={runs[ticket.date]!} today={today} streak={days}
          onHome={goHome} onEndless={goHangar} onHelp={showHelp} onLogbook={goLogbook}
        />
      )
    } else {
      const flown = endless.runs[ticket.mode]!
      screen = <EndlessResults run={flown} onAgain={() => start(flown.mode, flown.timed)} onHangar={goHangar} />
    }
  } else if (view.screen === 'hangar') {
    sky = { ...still, altitude: 0, screen: 'results' }
    screen = <Hangar endless={endless} onStart={start} onContinue={(mode) => fly({ mode })} onHome={goHome} />
  } else if (view.screen === 'logbook') {
    sky = { ...still, altitude: altitude(runs[today]?.rounds ?? []), screen: 'results' }
    screen = <Logbook runs={runs} endless={endless} streak={days} onBack={() => setView(view.back)} />
  } else {
    sky = { ...still, altitude: altitude(runs[today]?.rounds ?? []), screen: 'home' }
    screen = (
      <Home
        today={today}
        run={runs[today]}
        streak={days}
        onHelp={showHelp}
        onLogbook={goLogbook}
        onEndless={goHangar}
        onFly={() => fly({ mode: 'daily', date: today })}
        onResults={() => setView({ screen: 'results', ticket: { mode: 'daily', date: today } })}
      />
    )
  }
  useEffect(() => setWind(sky.altitude), [sky.altitude])

  return (
    <>
      <Sky {...sky} />
      {screen}
      <LanguageSwitch inFlight={sky.screen === 'flight'} />
      <MuteButton inFlight={sky.screen === 'flight'} />
      {help && <HowToPlay onClose={() => setHelp(false)} />}
    </>
  )
}
