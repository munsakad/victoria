import { act } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

jest.mock('./World', () => ({
  __esModule: true,
  CROSSINGS: 5,
  default: function PlayableWorld({ progress, unlocked, attempt, onCollect, onNear, onFinished }) {
    return <>
      <button onClick={() => onCollect(progress + 1)}>Pick up a fragment</button>
      <button onClick={() => onNear(unlocked ? 'bridge' : 'gate')}>Approach the gate</button>
      <button onClick={() => onFinished(attempt)}>Finish the jump</button>
      <button onClick={() => onNear('home')}>Approach the cottage</button>
    </>;
  },
}));

jest.mock('peerjs', () => ({ __esModule: true, default: jest.fn() }));

let container;
let root;

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => root.render(<App />));
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});

function click(label) {
  const control = Array.from(container.querySelectorAll('button')).find(button => button.textContent.trim() === label);
  expect(control).toBeDefined();
  expect(control.disabled).toBe(false);
  act(() => control.click());
}

function enterBridge(rune) {
  for (let i = 0; i < 3; i++) click('Pick up a fragment');
  click('Approach the gate');
  click(rune);
  click('Approach the gate');
}

function settle(lane) {
  click(lane);
  click('Finish the jump');
}

test('shares directions, preserves the last safe landing, and reunites after both crossings', () => {
  click('Play on one device →');
  click('Begin Chapter I →');
  click('Guide');
  click('1Right→');
  click('Switch to Victoria ↔');
  click('Messages');
  expect(container.textContent).toContain('Crossing 1: Right');
  enterBridge('Star');
  settle('Right');
  settle('Right');
  expect(container.textContent).toContain('1/5 crossings');
  expect(container.textContent).toContain('That stone gave way.');
  for (const lane of ['Left', 'Center', 'Right', 'Center']) settle(lane);
  expect(container.textContent).toContain('Wait at the far shore');
  click('Switch to the traveler ↔');
  enterBridge('Moon');
  for (const lane of ['Left', 'Center', 'Right', 'Center', 'Left']) settle(lane);
  expect(container.querySelector('h1').textContent).toBe('Haven');
  click('Approach the cottage');
  click('♡ Read Victoria’s letter');
  expect(container.textContent).toContain('Home was you.');
});
