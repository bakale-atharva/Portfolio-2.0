/** Shows the page from the top, or from this section if it wouldn't all fit. */
export function showSection(heading: HTMLElement | null) {
  if (!heading) return;
  heading.focus({ preventScroll: true });
  window.scrollTo(0, 0);
  const section = heading.closest("section");
  if (section && section.getBoundingClientRect().bottom > window.innerHeight) {
    section.scrollIntoView({ block: "start" });
  }
}
