// Turns a stream of wheel events into gestures: one flick, however long it glides, is one gesture.
// Times are the events' own timestamps, so a slow frame in the page cannot split a flick in two.
export const QUIET = 280; // ms of silence that ends a gesture
export const LONG = 700; // silence this long ends one even on a page that is always slow

export function gestures() {
  let last = -1e9, way = 0, speed = 0, low = Infinity, rising = 0, start = 0;
  // true when this event begins a new gesture. t in ms, delta in px. busy: how many ms the page was frozen since the last
  // event; a browser holds events back meanwhile, so that silence says nothing about the hand
  return (t, delta, busy = 0) => {
    const dt = t - last, dir = Math.sign(delta), size = Math.abs(delta), before = speed;
    last = t; speed = size / Math.max(8, Math.min(dt, 60));
    const begin = () => { way = dir; low = Infinity; rising = 0; start = t; return true; };
    if (dt - busy > QUIET || dt > LONG || dir !== way && size > 3) return begin();
    // A second flick during the glide of the first: the speed climbs for several events in a row, well above where it had
    // sunk to. Glides only sink, apart from noise. Wheel notches come further apart than 40 ms and never count here.
    rising = dt < 40 && speed > before * 1.04 ? rising + 1 : 0;
    if (!rising) low = Math.min(low, speed);
    return t - start > 350 && rising >= 3 && speed > 1 && speed > low * 3 ? begin() : false;
  };
}
