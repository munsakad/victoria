import { useEffect, useState } from 'react';
import BeachRun from './BeachRun';
import { preloadTraveler } from './travelerModel';

const stars = [
  { name: 'The first star', x: 50, y: 28 },
  { name: 'The second star', x: 66, y: 19 },
  { name: 'The third star', x: 79, y: 33 },
];

export default function Beach({ role, ready, partnerReady, connected, online, onReady, onContinue, onLocal, onExit }) {
  const [found, setFound] = useState([]);
  const [running, setRunning] = useState(false);
  const storm = ready && (partnerReady || !online);

  useEffect(() => { preloadTraveler(role).catch(() => {}); }, [role]);

  function trace(index) {
    if (found.includes(index) || storm) return;
    setFound([...found, index]);
  }

  if (running) return <BeachRun role={role} onFinish={onContinue} onExit={onExit} />;

  return (
    <main className={`beach ${storm ? 'beach-storm' : ''}`} aria-label="The beach prologue">
      <div className="beach-storm-image" aria-hidden="true" />
      <div className="beach-weather" aria-hidden="true" />
      <button className="quiet beach-exit" onClick={onExit}>← Title</button>
      {!storm && <>
        <svg className="beach-constellation" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {stars.slice(1).map((star, index) => found.includes(index) && found.includes(index + 1) &&
            <line key={star.name} x1={stars[index].x} y1={stars[index].y} x2={star.x} y2={star.y} />)}
        </svg>
        {stars.map((star, index) => <button className="beach-star" key={star.name} aria-label={star.name}
          aria-pressed={found.includes(index)} onClick={() => trace(index)}
          style={{ left: `${star.x}%`, top: `${star.y}%` }}>✦</button>)}
      </>}
      <section className="beach-story" aria-live="polite">
        <p className="eyebrow">{storm ? 'THE SHATTERING' : 'PROLOGUE · THE SHORE'}</p>
        <h1>{storm ? 'The sea took the stars' : 'A night with Victoria'}</h1>
        {storm ? <>
          <p>Thunder splits the sky. A wave tears your hands apart. Make for the two lights on high ground.</p>
          <button className="primary" onClick={() => setRunning(true)}>Run for high ground →</button>
        </> : <>
          <p>{found.length === 0 ? 'You and Victoria lie side by side on the sand, watching the stars and listening to the tide.' :
            found.length === 1 ? 'Victoria turns toward you. “If we ever lost each other, how would you find me?”' :
            '“Then let’s remember these three stars,” she says, taking your hand.'}</p>
          {ready ? <p className="beach-progress">Waiting for your partner…</p> :
            <button className="primary" onClick={onReady}>Take their hand</button>}
          {online && !connected && <button onClick={onLocal}>Continue on this device</button>}
        </>}
      </section>
    </main>
  );
}
