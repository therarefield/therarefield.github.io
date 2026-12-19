/** Shown while the prompts are on their way, which is seldom long. */
export function Loading({ failed }: { failed: boolean }) {
  return (
    <main className="page results loading">
      <div className="panel" role="status">
        <h1>{failed ? 'Lost the wind' : 'Filling the balloon'}</h1>
        <p>{failed ? "The prompts didn't load. Check your connection and try again." : 'Fetching the prompts.'}</p>
        {failed && <button className="primary" onClick={() => location.reload()}>Try again</button>}
      </div>
    </main>
  )
}
