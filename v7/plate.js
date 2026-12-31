// Turns a number plate over: it swings up to its edge, changes there, and comes down on the other side.
export const still = matchMedia('(prefers-reduced-motion: reduce)');

export async function turn(plate, change) {
  if (still.matches || !plate.animate) return change();
  for (const a of plate.getAnimations()) a.finish();
  const at = (deg) => ({ transform: `perspective(900px) rotateX(${deg}deg)` });
  await plate.animate([at(0), at(90)], { duration: 170, easing: 'cubic-bezier(.5, 0, .9, .5)' }).finished;
  change();
  await plate.animate([at(-90), at(0)], { duration: 380, easing: 'cubic-bezier(.23, 1, .32, 1)' }).finished;
}
