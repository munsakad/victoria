import { useEffect, useRef, useState } from 'react';
import Peer from 'peerjs';
import World, { CROSSINGS } from './World';
import Phone from './Phone';
import Beach from './Beach';
import { useRoomCall } from './useRoomCall';

const worlds = ['Kingdom of Silence', 'Kingdom of Echoes'];
const runes = ['Moon', 'Rose', 'Star'];
const lanes = ['Left', 'Center', 'Right'];
const fresh = () => ({ shore: false, count: 0, gate: false, bridge: 0, ready: false, lights: 0 });
const roomId = code => 'until-we-find-each-other-v3-' + code.toLowerCase();
const normalize = value => value.trim().toLowerCase().replace(/[.!?]+$/, '');
const practiceRoutes = [[0, 1, 2, 1, 0], [2, 0, 1, 2, 1]];
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), n => n.toString(16).padStart(2, '0')).join('');
const iceError = 'The peer connection timed out. Keep the host tab open, then try again or switch networks.';

async function peerOptions() {
  const endpoint = process.env.REACT_APP_TURN_ENDPOINT;
  if (!endpoint) return {};
  const response = await fetch(endpoint, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error('Relay credentials unavailable');
  const { iceServers } = await response.json();
  if (!Array.isArray(iceServers) || !iceServers.length) throw new Error('No relay configuration');
  return { config: { iceServers } };
}

export default function App() {
  const [panel, setPanel] = useState(window.location.hash.startsWith('#room=') ? 'join' : '');
  const [code, setCode] = useState(() => window.location.hash.startsWith('#room=') ? window.location.hash.slice(6) : '');
  const [status, setStatus] = useState('');
  const [mode, setMode] = useState('');
  const [role, setRole] = useState(0);
  const [connected, setConnected] = useState(false);
  const [players, setPlayers] = useState([fresh(), fresh()]);
  const [messages, setMessages] = useState([]);
  const [answer, setAnswer] = useState('');
  const [guess, setGuess] = useState('');
  const [hint, setHint] = useState('');
  const [dedication, setDedication] = useState('');
  const [letter, setLetter] = useState('');
  const [letterOpen, setLetterOpen] = useState(false);
  const [prologue, setPrologue] = useState(false);
  const [copied, setCopied] = useState(false);
  const [near, setNear] = useState('');
  const [aimedLane, setAimedLane] = useState(1);
  const [trail, setTrail] = useState('');
  const [attempt, setAttempt] = useState(null);
  const [routes, setRoutes] = useState(practiceRoutes);
  const [clues, setClues] = useState(() => [0, 0]);
  const peer = useRef(null);
  const link = useRef(null);
  const negotiation = useRef(0);
  const request = useRef(0);
  const remotePosition = useRef(null);
  const touch = useRef({});
  const answerRef = useRef('');
  const lastPosition = useRef(0);
  const game = Boolean(mode);
  const reunion = players.every(player => player.ready);
  const allLights = players.every(player => player.lights === 2);
  const me = players[role];
  const partner = players[1 - role];
  const call = useRoomCall(peer, link);
  const send = data => { if (link.current?.open) link.current.send(data); };

  useEffect(() => () => {
    request.current++;
    window.clearTimeout(negotiation.current);
    peer.current?.destroy();
  }, []);

  function closeRoom() {
    request.current++;
    window.clearTimeout(negotiation.current);
    const client = peer.current;
    peer.current = null;
    link.current = null;
    client?.destroy();
  }

  function reset() {
    call.stop();
    setTrail('');
    setAttempt(null);
    closeRoom();
    remotePosition.current = null;
    touch.current = {};
    setMode('');
    setPanel('');
    setConnected(false);
    setPlayers([fresh(), fresh()]);
    setMessages([]);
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

  async function connect(host) {
    const key = host ? newCode() : code.trim().toLowerCase();
    if (!/^[0-9a-f]{24}$/.test(key)) {
      setStatus('Enter the full invitation code.');
      return;
    }
    if (host && !normalize(answer)) {
      setStatus('Write a memory answer before creating the room.');
      return;
    }
    closeRoom();
    const connectionRequest = request.current;
    setStatus(host ? 'Creating your room…' : 'Finding your room…');
    setCode(key);
    setRole(host ? 0 : 1);
    answerRef.current = normalize(answer);
    const symbols = Array.from(crypto.getRandomValues(new Uint8Array(2)), n => n % 3);
    setClues(symbols);
    const numbers = crypto.getRandomValues(new Uint8Array(CROSSINGS * 2));
    const paths = [0, 1].map(i => Array.from(numbers.slice(i * CROSSINGS, (i + 1) * CROSSINGS), n => n % 3));
    setRoutes(paths);
    let options;
    try {
      options = await peerOptions();
    } catch {
      if (request.current === connectionRequest) setStatus('The game’s relay is unavailable. Try again in a moment.');
      return;
    }
    if (request.current !== connectionRequest) return;
    const client = host ? new Peer(roomId(key), options) : new Peer(options);
    peer.current = client;
    let joined = false;

    function bind(connection) {
      if (!connection) { setStatus(iceError); return; }
      if (link.current) { connection.close(); return; }
      link.current = connection;
      window.clearTimeout(negotiation.current);
      negotiation.current = window.setTimeout(() => {
        if (link.current !== connection || connection.open) return;
        link.current = null;
        connection.close();
        setStatus(host ? 'The last connection timed out. Victoria can try the same invitation again.' : iceError);
      }, 16000);
      connection.on('open', () => {
        if (peer.current !== client || link.current !== connection) return;
        window.clearTimeout(negotiation.current);
        joined = true;
        setConnected(true);
        setMode('online');
        setPrologue(true);
        setPanel('');
        setStatus('');
        if (host) connection.send({ type: 'setup', symbols, paths, dedication: dedication.trim() });
        setLetter(host ? dedication.trim() : '');
      });
      connection.on('data', data => {
        if (link.current !== connection || !data || typeof data !== 'object') return;
        const other = host ? 1 : 0;
        switch (data.type) {
          case 'setup':
            if (!host && Array.isArray(data.symbols)) {
              setClues(data.symbols);
              if (Array.isArray(data.paths) && data.paths.length === 2 && data.paths.every(path =>
                Array.isArray(path) && path.length === CROSSINGS && path.every(lane => Number.isInteger(lane) && lane >= 0 && lane < 3))) setRoutes(data.paths);
              setLetter(String(data.dedication || '').slice(0, 500));
            }
            break;
          case 'message':
            if (typeof data.text === 'string') setMessages(current => [...current.slice(-99), { from: other, text: data.text.slice(0, 160) }]);
            break;
          case 'progress': updatePlayer(other, { count: Math.min(3, Math.max(0, Number(data.count) || 0)) }); break;
          case 'crossing': updatePlayer(other, { bridge: Math.min(CROSSINGS, Math.max(0, Number(data.step) || 0)) }); break;
          case 'ready': updatePlayer(other, { ready: true }); break;
          case 'shore-ready': updatePlayer(other, { shore: true }); break;
          case 'lantern':
            if (data.count === 1 || data.count === 2) updatePlayer(other, { lights: data.count });
            break;
          case 'voice-ended': call.stop(); break;
          case 'position':
            if (Number.isFinite(data.x) && Number.isFinite(data.z)) remotePosition.current = { x: data.x, z: data.z };
            break;
          case 'guess':
            if (host && typeof data.value === 'string') connection.send({ type: 'result', ok: normalize(data.value) === answerRef.current });
            break;
          case 'result':
            if (!host) {
              setHint(data.ok ? 'The gate remembers.' : 'That memory did not open the gate. Ask for a hint.');
              if (data.ok) updatePlayer(1, { gate: true });
            }
            break;
          default: break;
        }
      });
      const disconnected = () => {
        if (link.current !== connection) return;
        window.clearTimeout(negotiation.current);
        call.stop();
        setConnected(false);
        link.current = null;
        if (joined) setStatus('The connection ended. Return to the title to start a new room.');
        else setStatus(host ? 'The connection failed. Victoria can try the same invitation again.' : iceError);
      };
      connection.on('close', disconnected);
      connection.on('error', disconnected);
    }

    client.on('call', call.receive);
    client.on('open', () => {
      if (peer.current !== client) return;
      if (host) setStatus('Share this private invitation with Victoria.');
      else bind(client.connect(roomId(key), { reliable: true }));
    });
    client.on('connection', connection => {
      if (peer.current === client && host && !joined && !link.current) bind(connection);
      else connection.close();
    });
    client.on('error', () => {
      if (peer.current !== client || joined) return;
      window.clearTimeout(negotiation.current);
      setStatus('Could not reach the room. Check the code and make sure the host is online, then try again.');
    });
  }

  function practice() {
    setClues([0, 2]);
    setRoutes(practiceRoutes);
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

  function finishStars() {
    updatePlayer(role, { shore: true });
    send({ type: 'shore-ready' });
  }

  function continueLocally() {
    call.stop();
    closeRoom();
    setMode('practice');
    setConnected(false);
    setStatus('');
  }

  function lightLantern() {
    if (!reunion || near !== 'lantern' || me.lights >= 2) return;
    const count = me.lights + 1;
    setNear('');
    updatePlayer(role, { lights: count });
    send({ type: 'lantern', count });
  }

  function switchTraveler() {
    setRole(1 - role);
    setAttempt(null);
    setTrail('');
    setHint('');
    setNear('');
    setAimedLane(1);
    setGuess('');
  }

  function openGate() {
    if (mode === 'online' && role === 1) {
      if (normalize(guess)) send({ type: 'guess', value: guess.slice(0, 120) });
      return;
    }
    updatePlayer(role, { gate: true });
    setHint('Your gate is open.');
  }

  function pickLane(lane) {
    if (attempt || me.ready || !me.gate || near !== 'bridge') return;
    setAttempt({ lane, step: me.bridge, safe: routes[role][me.bridge] === lane });
    setTrail('');
  }

  function finishCrossing(selection) {
    setAttempt(null);
    if (!selection.safe) {
      setTrail('That stone gave way. Ask your partner which lane is safe and try again.');
      return;
    }
    const step = selection.step + 1;
    const finished = step === CROSSINGS;
    updatePlayer(role, { bridge: step, ready: finished });
    send({ type: 'crossing', step });
    if (finished) send({ type: 'ready' });
    setTrail(finished ? '' : `Crossing ${step} secured.`);
  }

  function sendMessage(body) {
    if (mode === 'online' && !link.current?.open) return;
    setMessages(current => [...current.slice(-99), { from: role, text: body }]);
    send({ type: 'message', text: body });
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

  if (game && prologue) return <Beach role={role} ready={me.shore} partnerReady={partner.shore}
    connected={connected} online={mode === 'online'} onReady={finishStars}
    onContinue={() => setPrologue(false)} onLocal={continueLocally} onExit={reset} />;

  if (game) return (
    <main className={`game ${reunion ? 'haven' : role ? 'echoes' : 'silence'}`}>
      <World key={`${role}-${reunion}`} role={role} reunion={reunion} progress={me.count}
        onCollect={collect} onNear={setNear} onPosition={position}
        unlocked={me.gate} bridgeProgress={me.bridge}
        attempt={attempt} onPick={pickLane} onAim={setAimedLane} onFinished={finishCrossing}
        lights={players.map(player => player.lights)} allLights={allLights}
        remotePosition={remotePosition} touch={touch} online={mode === 'online'} paused={letterOpen} />
      <header className="game-header">
        <button className="quiet" onClick={reset}>← Title</button>
        <span>{mode === 'practice' ? 'Pass & play' : connected ? '● Connected' : '○ Disconnected'}</span>
      </header>
      <section className="objective">
        <p className="eyebrow">{reunion ? 'CHAPTER II · THE LIGHT WE KEEP' : 'CHAPTER I · A SIGN OF LIFE'}</p>
        <h1>{reunion ? 'Haven Lighthouse' : worlds[role]}</h1>
        <p>{reunion ? (allLights ? 'The lighthouse is lit. Follow the path to the cottage for Victoria’s letter.' :
          me.lights === 2 ? 'Your lanterns are lit. Help your partner find theirs.' : 'Find your next lantern by its beam and light it. You each have two.') :
          me.ready ? 'You reached the far shore. Your partner still has to cross. Open Phone → Guide to send their safe steps.' : me.gate ? 'Line up with the stone your partner calls out, then jump.' : me.count < 3 ? 'Gather three glowing fragments to empower the gate.' : 'Find the stone arch and choose the rune marked in your partner’s world.'}</p>
        {!reunion && !me.gate && <><div className="fragments" aria-label={`${me.count} of 3 fragments`}>{[1, 2, 3].map(n => <span key={n} className={n <= me.count ? 'lit' : ''}>◆</span>)}</div>
          <p className="rune">The rune for your partner is <strong>{runes[clues[1 - role]]}</strong>.</p></>}
        {!reunion && me.gate && <p className="crossing-status" aria-live="polite">{me.bridge}/{CROSSINGS} crossings · {trail || 'Keep to the lane your partner calls out.'}</p>}
        {reunion && <p className="crossing-status" aria-live="polite">Lanterns · You {me.lights}/2 · Partner {partner.lights}/2</p>}
        {mode === 'practice' && !allLights && <button className="quiet" onClick={switchTraveler}>Switch to {role === 0 ? 'Victoria' : 'the traveler'} ↔</button>}
        {mode === 'online' && !connected && <button className="quiet" onClick={continueLocally}>Continue on this device</button>}
      </section>
      <Phone partnerName={role ? 'Traveler' : 'Victoria'} mode={mode} connected={connected}
        messages={messages} role={role} route={routes[1 - role]} partner={partner}
        rune={runes[clues[1 - role]]} onSend={sendMessage} call={call} onHangUp={() => {
          send({ type: 'voice-ended' });
          call.stop();
        }} />
      {status && <p className="connection-note" role="status">{status}</p>}
      {near === 'gate' && !me.gate && <div className="interaction">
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
      {near === 'bridge' && me.gate && !me.ready && <section className="interaction bridge-controls" aria-label="River crossing">
        <p className="eyebrow">CROSSING {me.bridge + 1} OF {CROSSINGS}</p>
        <h2>{lanes[aimedLane]} lane</h2>
        <p>Move sideways or tap a stone to line up. Jump with Space.</p>
        <button className="primary bridge-jump" disabled={Boolean(attempt)} onClick={() => pickLane(aimedLane)}>Jump</button>
      </section>}
      {reunion && near === 'lantern' && !allLights && <button className="primary read-letter" onClick={lightLantern}>Light lantern {me.lights + 1}</button>}
      {reunion && near === 'home' && allLights && <button className="primary read-letter" onClick={() => setLetterOpen(true)}>♡ Read Victoria’s letter</button>}
      {letterOpen && <div className="overlay"><section className="dialog letter" role="dialog" aria-modal="true" aria-label="Letter for Victoria">
        <button className="close" aria-label="Close letter" onClick={() => setLetterOpen(false)}>×</button>
        <p className="eyebrow">HOME IS YOU</p><h2>My Victoria,</h2>
        <p>{letter || 'At the beach you asked how I’d find you if we ever lost each other. I looked for our stars, and when I couldn’t see them, I followed your voice. I’ll always make the effort to find my way back to you. Home was never a place. Home was you.'}</p>
        <p className="story-beat">The storm is over. You found each other.</p>
        <button className="primary" onClick={reset}>Finish adventure</button>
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
        {panel === 'help' ? <p>Start under the stars, then steer and jump to escape the tide. Use your phone’s Guide to share gate runes and safe river crossings. At each landing, line up and jump. At Haven, light all four lanterns and head for the cottage. Use WASD, arrow keys, or touch controls. Press Space or tap Jump to jump.</p> :
          panel === 'host' && invite ? <>
            <label htmlFor="invite">Private invitation</label><input id="invite" value={invite} readOnly onFocus={event => event.target.select()} />
            <button className="primary" onClick={async () => { try { await navigator.clipboard.writeText(invite); setCopied(true); } catch { document.getElementById('invite')?.select(); } }}>{copied ? 'Link copied' : 'Copy invitation'}</button>
            <button className="quiet" onClick={() => { closeRoom(); setCopied(false); setCode(''); setStatus(''); }}>Create a new invitation</button>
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

