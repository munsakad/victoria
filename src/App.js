import { useEffect, useRef, useState } from 'react';
import Peer from 'peerjs';
import World from './World';

const worlds = ['Kingdom of Silence', 'Kingdom of Echoes'];
const runes = ['Moon', 'Rose', 'Star'];
const fresh = () => ({ count: 0, ready: false });
const roomId = code => 'until-we-find-each-other-' + code.toLowerCase();
const normalize = value => value.trim().toLowerCase().replace(/[.!?]+$/, '');
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), n => n.toString(16).padStart(2, '0')).join('');

export default function App() {
  const [panel, setPanel] = useState(window.location.hash.startsWith('#room=') ? 'join' : '');
  const [code, setCode] = useState(() => window.location.hash.startsWith('#room=') ? window.location.hash.slice(6) : '');
  const [status, setStatus] = useState('');
  const [mode, setMode] = useState('');
  const [role, setRole] = useState(0);
  const [connected, setConnected] = useState(false);
  const [players, setPlayers] = useState([fresh(), fresh()]);
  const [messages, setMessages] = useState([]);
  const [entry, setEntry] = useState('');
  const [answer, setAnswer] = useState('');
  const [guess, setGuess] = useState('');
  const [hint, setHint] = useState('');
  const [dedication, setDedication] = useState('');
  const [letter, setLetter] = useState('');
  const [letterOpen, setLetterOpen] = useState(false);
  const [prologue, setPrologue] = useState(false);
  const [copied, setCopied] = useState(false);
  const [near, setNear] = useState('');
  const [clues, setClues] = useState(() => [0, 0]);
  const peer = useRef(null);
  const link = useRef(null);
  const remotePosition = useRef(null);
  const touch = useRef({});
  const answerRef = useRef('');
  const lastPosition = useRef(0);
  const game = Boolean(mode);
  const reunion = players.every(player => player.ready);
  const me = players[role];
  const partner = players[1 - role];
  const sent = messages.filter(message => message.from === role).length;
  const send = data => { if (link.current?.open) link.current.send(data); };

  useEffect(() => () => peer.current?.destroy(), []);

  function reset() {
    peer.current?.destroy();
    peer.current = null;
    link.current = null;
    remotePosition.current = null;
    touch.current = {};
    setMode('');
    setPanel('');
    setConnected(false);
    setPlayers([fresh(), fresh()]);
    setMessages([]);
    setEntry('');
    setGuess('');
    setHint('');
    setCode('');
    setStatus('');
    setCopied(false);
    setLetter('');
    setLetterOpen(false);
    setPrologue(false);
    setNear('');
    if (window.location.hash.startsWith('#room=')) window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }

  function updatePlayer(index, change) {
    setPlayers(current => current.map((player, i) => i === index ? { ...player, ...change } : player));
  }

  function connect(host) {
    const key = host ? newCode() : code.trim().toLowerCase();
    if (!/^[0-9a-f]{24}$/.test(key)) {
      setStatus('Enter the full invitation code.');
      return;
    }
    if (host && !normalize(answer)) {
      setStatus('Write a memory answer before creating the room.');
      return;
    }
    peer.current?.destroy();
    link.current = null;
    setStatus(host ? 'Creating your room…' : 'Finding your room…');
    setCode(key);
    setRole(host ? 0 : 1);
    answerRef.current = normalize(answer);
    const symbols = Array.from(crypto.getRandomValues(new Uint8Array(2)), n => n % 3);
    setClues(symbols);
    const client = host ? new Peer(roomId(key)) : new Peer();
    peer.current = client;

    function bind(connection) {
      if (link.current) { connection.close(); return; }
      link.current = connection;
      connection.on('open', () => {
        setConnected(true);
        setMode('online');
        setPrologue(true);
        setPanel('');
        setStatus('');
        if (host) connection.send({ type: 'setup', symbols, dedication: dedication.trim() });
        setLetter(host ? dedication.trim() : '');
      });
      connection.on('data', data => {
        if (!data || typeof data !== 'object') return;
        const other = host ? 1 : 0;
        switch (data.type) {
          case 'setup':
            if (!host && Array.isArray(data.symbols)) {
              setClues(data.symbols);
              setLetter(String(data.dedication || '').slice(0, 500));
            }
            break;
          case 'message':
            if (typeof data.text === 'string') setMessages(current => [...current, { from: other, text: data.text.slice(0, 160) }]);
            break;
          case 'progress': updatePlayer(other, { count: Math.min(3, Math.max(0, Number(data.count) || 0)) }); break;
          case 'ready': updatePlayer(other, { ready: true }); break;
          case 'position':
            if (Number.isFinite(data.x) && Number.isFinite(data.z)) remotePosition.current = { x: data.x, z: data.z };
            break;
          case 'guess':
            if (host && typeof data.value === 'string') connection.send({ type: 'result', ok: normalize(data.value) === answerRef.current });
            break;
          case 'result':
            if (!host) {
              setHint(data.ok ? 'The gate remembers.' : 'That memory did not open the gate. Ask for a hint.');
              if (data.ok) { updatePlayer(1, { ready: true }); connection.send({ type: 'ready' }); }
            }
            break;
          default: break;
        }
      });
      const disconnected = () => {
        if (link.current !== connection) return;
        setConnected(false);
        link.current = null;
        setStatus('The connection ended. Return to the title to start a new room.');
      };
      connection.on('close', disconnected);
      connection.on('error', disconnected);
    }

    client.on('open', () => {
      if (host) setStatus('Share this private invitation with Victoria.');
      else bind(client.connect(roomId(key), { reliable: true }));
    });
    client.on('connection', connection => {
      if (host && !link.current) bind(connection);
      else connection.close();
    });
    client.on('error', () => setStatus('Could not reach the room. Check the code and make sure the host is online, then try again.'));
  }

  function practice() {
    setClues([0, 2]);
    setPlayers([fresh(), fresh()]);
    setRole(0);
    setLetter(dedication.trim());
    setMode('practice');
    setPrologue(true);
    setPanel('');
    setStatus('');
  }

  function collect(count) {
    updatePlayer(role, { count });
    send({ type: 'progress', count });
  }

  function openGate() {
    if (mode === 'online' && role === 1) {
      if (normalize(guess)) send({ type: 'guess', value: guess.slice(0, 120) });
      return;
    }
    updatePlayer(role, { ready: true });
    send({ type: 'ready' });
    setHint('Your gate is open.');
  }

  function sendMessage(event) {
    event.preventDefault();
    const body = entry.trim();
    if (!body || sent >= me.count) return;
    setMessages(current => [...current, { from: role, text: body }]);
    send({ type: 'message', text: body });
    setEntry('');
  }

  const invite = code ? `${window.location.origin}${window.location.pathname}#room=${code}` : '';
  const openPanel = name => { setPanel(name); setStatus(''); };
  const position = (x, z) => {
    const now = performance.now();
    if (now - lastPosition.current > 80) {
      lastPosition.current = now;
      send({ type: 'position', x, z });
    }
  };

  if (game) return (
    <main className={`game ${reunion ? 'haven' : role ? 'echoes' : 'silence'}`}>
      <World key={`${role}-${reunion}`} role={role} reunion={reunion} progress={me.count}
        onCollect={collect} onNear={setNear} onPosition={position}
        remotePosition={remotePosition} touch={touch} online={mode === 'online'} paused={prologue || letterOpen} />
      <header className="game-header">
        <button className="quiet" onClick={reset}>← Title</button>
        <span>{mode === 'practice' ? 'Pass & play' : connected ? '● Connected' : '○ Disconnected'}</span>
      </header>
      <section className="objective">
        <p className="eyebrow">{reunion ? 'EPILOGUE' : 'CHAPTER I · A SIGN OF LIFE'}</p>
        <h1>{reunion ? 'Haven' : worlds[role]}</h1>
        <p>{reunion ? 'Follow the path to the cottage and find your letter.' : me.ready ? 'Wait for the other traveler to open their gate.' : me.count < 3 ? 'Gather three glowing fragments to empower the gate.' : 'Find the stone arch and choose the rune marked in your partner’s world.'}</p>
        {!reunion && <><div className="fragments" aria-label={`${me.count} of 3 fragments`}>{[1, 2, 3].map(n => <span key={n} className={n <= me.count ? 'lit' : ''}>◆</span>)}</div>
          <p className="rune">The rune for your partner is <strong>{runes[clues[1 - role]]}</strong>.</p></>}
        {mode === 'practice' && !reunion && <button className="quiet" onClick={() => { setRole(1 - role); setHint(''); setNear(''); setGuess(''); }}>Switch to {role === 0 ? 'Victoria' : 'the traveler'} ↔</button>}
      </section>
      {!reunion && <aside className="stone">
        <h2>Whisperstone</h2>
        <p>{partner.count}/3 companion fragments · {me.count - sent} message energy</p>
        <div className="messages" aria-live="polite">{messages.length ? messages.map((message, i) => <p key={i}><strong>{message.from === 1 ? 'Victoria' : 'Traveler'}</strong> {message.text}</p>) : <p>Each fragment powers one message.</p>}</div>
        <form onSubmit={sendMessage}>
          <input aria-label="Whisperstone message" placeholder="Send a whisper…" maxLength={160} value={entry} onChange={event => setEntry(event.target.value)} />
          <button type="submit" aria-label="Send whisper" disabled={sent >= me.count || !entry.trim() || (mode === 'online' && !connected)}>↗</button>
        </form>
      </aside>}
      {status && <p className="connection-note" role="status">{status}</p>}
      {prologue && <div className="overlay"><section className="dialog letter" role="dialog" aria-modal="true" aria-label="The Shattering">
        <p className="eyebrow">HAVEN</p><h2>The Shattering</h2>
        <p>One night beneath the stars, Victoria asked, “If we ever lost each other, how would you find me?”</p>
        <p className="story-beat">Before you could answer, the sky broke. You awoke in different worlds with a Whisperstone and one reason to find your way home.</p>
        <button className="primary" autoFocus onClick={() => setPrologue(false)}>Begin Chapter I →</button>
      </section></div>}
      {near === 'gate' && !me.ready && <div className="interaction">
        <h2>The memory gate</h2>
        {me.count < 3 ? <p>Collect all three fragments first.</p> : <>
          <div className="runes">{runes.map((rune, i) => <button key={rune} onClick={() => {
            if (i !== clues[role]) { setHint('The rune fades. Check with your partner.'); return; }
            if (mode === 'online' && role === 1) setHint('memory');
            else openGate();
          }}>{rune}</button>)}</div>
          {mode === 'online' && role === 1 && hint && hint !== 'The rune fades. Check with your partner.' && <form className="memory" onSubmit={event => { event.preventDefault(); openGate(); }}>
            <label htmlFor="memory">What is something about me that you noticed before I noticed it myself?</label>
            <input id="memory" maxLength={120} value={guess} onChange={event => setGuess(event.target.value)} />
            <button disabled={!connected || !guess.trim()}>Offer memory</button>
          </form>}
          {hint && hint !== 'memory' && <p role="status">{hint}</p>}
        </>}
      </div>}
      {reunion && near === 'home' && <button className="primary read-letter" onClick={() => setLetterOpen(true)}>♡ Read Victoria’s letter</button>}
      {letterOpen && <div className="overlay"><section className="dialog letter" role="dialog" aria-modal="true" aria-label="Letter for Victoria">
        <button className="close" aria-label="Close letter" onClick={() => setLetterOpen(false)}>×</button>
        <p className="eyebrow">HOME IS YOU</p><h2>My Victoria,</h2>
        <p>{letter || 'You asked how I would find you if we ever lost each other. No matter how far apart we are or how difficult the road becomes, I will always make the effort to find my way back to you. Home was never a place. Home was you.'}</p>
        <span className="heart">♡</span>
      </section></div>}
      <div className="game-controls">
        <span>WASD / ARROWS / CLICK TO MOVE</span>
        <div className="dpad">{[['↑','w'],['←','a'],['↓','s'],['→','d']].map(([label, key]) =>
          <button key={key} aria-label={`Move ${label}`} onPointerDown={event => {
            event.currentTarget.setPointerCapture(event.pointerId); touch.current[key] = true;
          }} onPointerUp={() => { touch.current[key] = false; }} onLostPointerCapture={() => { touch.current[key] = false; }}>{label}</button>)}</div>
      </div>
    </main>
  );

  return (
    <main className="title-screen">
      <div className="art" aria-hidden="true" />
      <header className="site-header"><div className="brand"><span>♡</span> HAVEN</div><button className="quiet" onClick={() => openPanel('help')}>How to play <span>↗</span></button></header>
      <section className="title-content">
        <p className="eyebrow dedication"><i /> MADE FOR VICTORIA <i /></p>
        <h1>Until We Find<br /><em>Each Other</em></h1>
        <p className="promise">Two souls. Two worlds. One promise.</p>
        <div className="title-actions">
          <button className="primary" onClick={() => { setCode(''); openPanel('host'); }}>♡ &nbsp; Create a room</button>
          <button className="secondary" onClick={() => openPanel('join')}>Join a room &nbsp; ↗</button>
        </div>
        <button className="quiet practice" onClick={practice}>Play on one device <span>→</span></button>
      </section>
      <footer className="site-footer"><span>CHAPTER I <b>·</b> A SIGN OF LIFE</span><span>AN ADVENTURE FOR TWO <b>♡</b></span></footer>
      {panel && <div className="overlay"><section className="dialog" role="dialog" aria-modal="true" aria-label={panel === 'host' ? 'Create a room' : panel === 'join' ? 'Join a room' : 'How to play'}>
        <button className="close" onClick={reset} aria-label="Close">×</button>
        <span className="heart">♡</span>
        <h2>{panel === 'host' ? 'Create a room' : panel === 'join' ? 'Join a room' : 'How to play'}</h2>
        {panel === 'help' ? <p>Gather three fragments in each world. Send messages with your Whisperstone to share the rune your partner needs. Meet at the gates to find your way back to Haven. Move with WASD, the arrow keys, or the touch controls. You can also click or tap the ground to walk there.</p> :
          panel === 'host' && invite ? <>
            <label htmlFor="invite">Private invitation</label><input id="invite" value={invite} readOnly onFocus={event => event.target.select()} />
            <button className="primary" onClick={async () => { try { await navigator.clipboard.writeText(invite); setCopied(true); } catch { document.getElementById('invite')?.select(); } }}>{copied ? 'Link copied' : 'Copy invitation'}</button>
            <button className="quiet" onClick={() => { setCode(''); setStatus(''); peer.current?.destroy(); link.current = null; }}>Create a new invitation</button>
          </> : <form onSubmit={event => { event.preventDefault(); connect(panel === 'host'); }}>
            {panel === 'host' ? <>
              <label htmlFor="answer">What did you notice about Victoria before she noticed it herself?</label>
              <input id="answer" value={answer} maxLength={120} required onChange={event => setAnswer(event.target.value)} />
              <label htmlFor="dedication">A letter to Victoria (optional)</label>
              <textarea id="dedication" value={dedication} maxLength={500} onChange={event => setDedication(event.target.value)} />
            </> : <><label htmlFor="room-code">Invitation code or link</label>
              <input id="room-code" autoComplete="off" value={code} required onChange={event => setCode(event.target.value.split('#room=').pop())} /></>}
            <button className="primary">{panel === 'host' ? 'Create invitation' : 'Enter the room'}</button>
          </form>}
        {status && <p role="status">{status}</p>}
      </section></div>}
    </main>
  );
}

