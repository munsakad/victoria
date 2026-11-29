import { act } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

jest.mock('./World', () => ({
  __esModule: true,
  CROSSINGS: 5,
  default: function PlayableWorld({ progress, unlocked, attempt, onCollect, onNear, onAim, onFinished }) {
    return <>
      <button onClick={() => onCollect(progress + 1)}>Pick up a fragment</button>
      <button onClick={() => onNear(unlocked ? 'bridge' : 'gate')}>Approach the gate</button>
      <button onClick={() => onFinished(attempt)}>Finish the jump</button>
      <button onClick={() => onNear('lantern')}>Approach a lantern</button>
      <button onClick={() => onNear('home')}>Approach the cottage</button>
      {['Left', 'Center', 'Right'].map((lane, index) =>
        <button key={lane} onClick={() => onAim(index)}>Line up {lane}</button>)}
    </>;
  },
}));

jest.mock('peerjs', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('./travelerModel', () => ({ preloadTraveler: () => Promise.resolve() }));
jest.mock('./BeachRun', () => ({ __esModule: true, default: ({ onFinish }) =>
  <button onClick={onFinish}>Reach high ground</button> }));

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
  const control = Array.from(container.querySelectorAll('button')).find(button =>
    (button.getAttribute('aria-label') || button.textContent.trim()) === label);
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
  click(`Line up ${lane}`);
  click('Jump');
  click('Finish the jump');
}

test('traces the stars, crosses both routes, and completes the lighthouse chapter', () => {
  click('Play on one device →');
  for (const star of ['The first star', 'The second star', 'The third star']) click(star);
  click('Take their hand');
  click('Run for high ground →');
  click('Reach high ground');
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
  expect(container.textContent).toContain('Your partner still has to cross');
  click('Switch to the traveler ↔');
  enterBridge('Moon');
  for (const lane of ['Left', 'Center', 'Right', 'Center', 'Left']) settle(lane);
  expect(container.querySelector('h1').textContent).toBe('Haven Lighthouse');
  click('Approach the cottage');
  expect(container.textContent).not.toContain('Read Victoria’s letter');
  for (const number of [1, 2]) {
    click('Approach a lantern');
    click(`Light lantern ${number}`);
  }
  click('Switch to Victoria ↔');
  for (const number of [1, 2]) {
    click('Approach a lantern');
    click(`Light lantern ${number}`);
  }
  click('Approach the cottage');
  click('♡ Read Victoria’s letter');
  expect(container.textContent).toContain('Home was you.');
  click('Finish adventure');
  expect(container.textContent).toContain('Until We Find');
});
