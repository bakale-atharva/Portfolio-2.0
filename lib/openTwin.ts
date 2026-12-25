export const OPEN_TWIN_EVENT = "open-twin-drawer";

/** Opens whichever Twin the page has. */
export const openTwinDrawer = () =>
  window.dispatchEvent(new Event(OPEN_TWIN_EVENT));
