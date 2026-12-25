/**
 * The city and the Twin add a history entry of their own. On an iPhone, going
 * Back from one jumps to the `#section` in the address, not to where the
 * visitor was. These two put the page back.
 */
let place = 0;

export function markPlace() {
  place = window.scrollY;
}

/** Call only while handling the Back that closes the city or the Twin. */
export function returnToPlace() {
  const top = place;
  const hold = () => {
    if (Math.abs(window.scrollY - top) > 1) {
      window.scrollTo({ top, behavior: "instant" });
    }
  };
  // The browser's own scroll starts a few frames after this event. It can't be
  // the visitor's: they have only just pressed Back.
  window.addEventListener("scroll", hold);
  setTimeout(() => window.removeEventListener("scroll", hold), 250);
  hold();
}
