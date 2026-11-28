import { useEffect, useRef, useState } from 'react';

const lanes = ['Left', 'Center', 'Right'];
const arrows = ['←', '↑', '→'];
const callLabels = {
  incoming: 'Incoming call',
  microphone: 'Requesting microphone…',
  connecting: 'Connecting…',
  ringing: 'Ringing…',
  active: 'Call connected',
};

export default function Phone({ partnerName, mode, connected, messages, role, route, partner, rune, onSend, call, onHangUp }) {
  const [entry, setEntry] = useState('');
  const [open, setOpen] = useState(() => window.innerWidth > 740 && window.innerHeight > 600);
  const [tab, setTab] = useState('chat');
  const [shared, setShared] = useState('');
  const history = useRef(null);
  const canSend = mode === 'practice' || connected;
  const latest = messages.at(-1);
  const unread = !open && latest?.from !== role && latest;

  useEffect(() => {
    if (history.current) history.current.scrollTop = history.current.scrollHeight;
  }, [messages, open, tab]);

  function send(event) {
    event.preventDefault();
    if (entry.trim() && canSend) {
      onSend(entry.trim());
      setEntry('');
    }
  }

  function share(text) {
    onSend(text);
    setShared(text);
  }

  return <>
    <audio ref={call.audio} autoPlay playsInline />
    <button className="phone-toggle" onClick={() => setOpen(value => !value)} aria-expanded={open}>
      <span aria-hidden="true">☎</span> {call.status === 'incoming' ? 'Incoming call' : call.status === 'active' ? 'On a call' : 'Phone'}
      {unread && <span className="phone-dot" aria-label="New message" />}
    </button>
    {(open || call.status === 'incoming') && <aside className="phone" aria-label="Field phone">
      <header className="phone-header">
        <div><strong>{partnerName}</strong><small>{mode === 'practice' ? 'Pass & play' : connected ? 'Connected' : 'Connection lost'}</small></div>
        <button aria-label="Hide phone" onClick={() => setOpen(false)}>−</button>
      </header>
      {mode === 'online' && <div className="phone-call">
        {call.status !== 'idle' && <span aria-live="polite">{callLabels[call.status]}</span>}
        {call.status === 'idle' && <button disabled={!connected} onClick={() => call.start(false)}>Voice call</button>}
        {call.status === 'incoming' && <button onClick={() => call.start(true)}>Answer</button>}
        {call.status === 'active' && <button onClick={call.mute}>{call.muted ? 'Unmute' : 'Mute'}</button>}
        {call.mutedOutput && <button onClick={call.play}>Enable audio</button>}
        {call.status !== 'idle' && <button className="end-call" onClick={onHangUp}>{call.status === 'incoming' ? 'Decline' : 'End'}</button>}
        {call.error && <small role="status">{call.error}</small>}
      </div>}
      <nav className="phone-tabs" aria-label="Phone screens">
        <button aria-pressed={tab === 'chat'} onClick={() => setTab('chat')}>Messages</button>
        <button aria-pressed={tab === 'route'} onClick={() => setTab('route')}>Guide</button>
      </nav>
      {tab === 'chat' ? <>
        <div className="phone-thread" ref={history} aria-live="polite">
          {messages.length ? messages.map((message, index) =>
            <p key={index} className={message.from === role ? 'outgoing' : ''}><small>{message.from === role ? 'You' : partnerName}</small>{message.text}</p>) :
            <p className="phone-empty">Send a message, share a clue, or tell them you’re still here.</p>}
        </div>
        <form className="phone-compose" onSubmit={send}>
          <input aria-label="Text message" placeholder="Text your partner…" maxLength={160} value={entry} onChange={event => setEntry(event.target.value)} />
          <button aria-label="Send text" disabled={!canSend || !entry.trim()}>↗</button>
        </form>
      </> : <div className="phone-guide">
        <button disabled={!canSend} onClick={() => share(`Your gate rune is ${rune}.`)}>Send gate rune · {rune}</button>
        <p>Only you can see your partner’s safe crossings. Tap a step to send it.</p>
        <ol>{route.map((lane, index) => <li key={index}>
          <button disabled={!canSend} className={partner.bridge > index ? 'crossed' : ''} onClick={() => {
            share(`Crossing ${index + 1}: ${lanes[lane]} ${arrows[lane]}`);
          }}><span>{index + 1}</span><strong>{lanes[lane]}</strong><span>{arrows[lane]}</span></button>
        </li>)}</ol>{shared && <p className="phone-receipt" role="status">Sent · {shared}</p>}
      </div>}
    </aside>}
  </>;
}
