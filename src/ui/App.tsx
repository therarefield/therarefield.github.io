import { useEffect, useState } from 'react'
import { setWind } from '../audio/sound.ts'
import { utcDate } from '../game/daily.ts'
import { isComplete, streak } from '../game/dailyRun.ts'
import { altitude } from '../game/scoring.ts'
import type { SkyView } from '../sky/scene.ts'
import { Sky } from '../sky/Sky.tsx'
import { advance } from '../state/dailyActions.ts'
import { useDailyRuns } from '../state/dailyStore.ts'
import { Flight } from './Flight.tsx'
import { Home } from './Home.tsx'
import { HowToPlay } from './HowToPlay.tsx'
import { useNow } from './hooks.ts'
import { MuteButton } from './MuteButton.tsx'
import { Results } from './Results.tsx'
import { useReveal } from './useReveal.ts'

type View = { screen: 'home' } | { screen: 'flight' | 'results'; date: string }

export function App() {
  const runs = useDailyRuns()
  const today = utcDate(new Date(useNow(1000)))
  const [help, setHelp] = useState(false)
  const [view, setView] = useState<View>(() => {
    const run = runs[today]
    if (run && isComplete(run)) return { screen: 'results', date: today }
    // The timer kept running through the refresh, so go straight back in.
    if (run?.current) return { screen: 'flight', date: today }
    return { screen: 'home' }
  })

  // A flight keeps its own date, so one started before midnight can be finished.
  const run = view.screen === 'home' ? undefined : runs[view.date]
  const todaysRun = runs[today]
  const reveal = useReveal(view.screen === 'flight' ? run : undefined)
  const days = streak(runs, today)
  const showHelp = () => setHelp(true)

  let sky: SkyView
  let screen
  if (run && view.screen === 'flight') {
    const last = run.rounds.at(-1)
    const tier = last?.kind === 'answered' ? last.tier : 'turbulence'
    // The sky learns the new altitude only when the suspense is over.
    const height = altitude(reveal.stage === 'suspense' ? run.rounds.slice(0, -1) : run.rounds)
    sky = {
      altitude: height,
      screen: 'flight',
      reaction: reveal.stage === 'landed' ? tier : null,
      suspense: reveal.stage === 'suspense',
      climbMs: reveal.climbMs,
    }
    screen = (
      <Flight
        run={run}
        height={height}
        reveal={reveal}
        onFinish={() => setView({ screen: 'results', date: run.date })}
      />
    )
  } else {
    const landed = run ?? (todaysRun && isComplete(todaysRun) ? todaysRun : undefined)
    const shown = landed ?? todaysRun
    sky = { altitude: altitude(shown?.rounds ?? []), screen: landed ? 'results' : 'home', reaction: null, suspense: false, climbMs: 0 }
    screen = landed ? (
      <Results run={landed} today={today} streak={days} onHome={() => setView({ screen: 'home' })} onHelp={showHelp} />
    ) : (
      <Home
        today={today}
        run={todaysRun}
        streak={days}
        onHelp={showHelp}
        onFly={() => {
          advance(today)
          setView({ screen: 'flight', date: today })
        }}
      />
    )
  }
  useEffect(() => setWind(sky.altitude), [sky.altitude])

  return (
    <>
      <Sky {...sky} />
      {screen}
      <MuteButton inFlight={sky.screen === 'flight'} />
      {help && <HowToPlay onClose={() => setHelp(false)} />}
    </>
  )
}
