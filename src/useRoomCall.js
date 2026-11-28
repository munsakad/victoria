import { useCallback, useEffect, useRef, useState } from 'react';

export function useRoomCall(peer, link) {
  const [status, setStatus] = useState('idle');
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState('');
  const [mutedOutput, setMutedOutput] = useState(false);
  const call = useRef(null);
  const stream = useRef(null);
  const audio = useRef(null);
  const pending = useRef(false);
  const generation = useRef(0);

  useEffect(() => () => {
    generation.current++;
    stream.current?.getTracks().forEach(track => track.stop());
  }, []);

  const stop = useCallback(() => {
    generation.current++;
    const previous = call.current;
    call.current = null;
    previous?.close();
    stream.current?.getTracks().forEach(track => track.stop());
    stream.current = null;
    if (audio.current) audio.current.srcObject = null;
    setStatus('idle');
    setMuted(false);
    setMutedOutput(false);
    setError('');
  }, []);

  const bind = useCallback(connection => {
    call.current = connection;
    connection.on('stream', remote => {
      if (call.current !== connection || !audio.current) return;
      audio.current.srcObject = remote;
      audio.current.play().catch(() => setMutedOutput(true));
      setStatus('active');
    });
    connection.on('close', () => { if (call.current === connection) stop(); });
    connection.on('error', () => {
      if (call.current !== connection) return;
      stop();
      setError('Voice connection failed. You can still text.');
    });
  }, [stop]);

  function receive(connection) {
    if (!link.current?.open || connection.peer !== link.current.peer || call.current || pending.current) {
      connection.close();
      return;
    }
    setError('');
    bind(connection);
    setStatus('incoming');
  }

  async function start(answer) {
    if (!link.current?.open || pending.current || (answer ? !call.current : call.current)) return;
    pending.current = true;
    const current = generation.current;
    const data = link.current;
    setStatus('microphone');
    setError('');
    try {
      const microphone = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (current !== generation.current || !data.open) {
        microphone.getTracks().forEach(track => track.stop());
        return;
      }
      stream.current = microphone;
      if (answer) {
        call.current.answer(microphone);
        setStatus('connecting');
      } else {
        const outgoing = peer.current.call(data.peer, microphone);
        if (!outgoing) throw new Error('Call unavailable');
        bind(outgoing);
        setStatus('ringing');
      }
    } catch {
      if (current === generation.current) {
        stop();
        setError('Microphone unavailable. You can still text.');
      }
    } finally {
      pending.current = false;
    }
  }

  useEffect(() => {
    if (status === 'idle' || status === 'active' || status === 'microphone') return;
    const timer = window.setTimeout(() => {
      stop();
      setError('The call timed out.');
    }, 30000);
    return () => window.clearTimeout(timer);
  }, [status, stop]);

  function mute() {
    const next = !muted;
    stream.current?.getAudioTracks().forEach(track => { track.enabled = !next; });
    setMuted(next);
  }

  return { status, muted, mutedOutput, error, audio, receive, start, stop, mute,
    play: () => audio.current?.play().then(() => setMutedOutput(false)).catch(() => {}) };
}
