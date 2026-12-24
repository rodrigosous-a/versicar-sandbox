// The plate at the end of the headline. It starts foreign, turns over once for each thing Versicar does with the car,
// and stops for good as a Portuguese plate that reads "do resto."
import { turn, still } from '/versicar-sandbox/v4/plate.js';

const plate = document.querySelector('[data-word]');
const band = plate.querySelector('.plate__c');
const text = plate.querySelector('[data-word-text]');
const STEPS = [['D', 'da verificação.'], ['D', 'do transporte.'], ['P', 'da legalização.'], ['P', 'da entrega.'], ['P', 'do resto.']];
const FIRST = 1500, EACH = 1150; // ms: the first turn waits for the car to arrive

function set([code, words]) {
  band.textContent = code;
  band.classList.toggle('plate__c--eu', code !== 'P');
  text.textContent = words;
}
if (!still.matches) {
  set(STEPS[0]);
  STEPS.slice(1).forEach((step, i) => setTimeout(() => turn(plate, () => set(step)), FIRST + i * EACH));
}
