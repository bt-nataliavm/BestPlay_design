// ───────────────────────── the film: a pure function of t ─────────────────────────
function film(t) {
  if (t < 4.86) return sceneTickets(t);
  if (t < 8.98) return sceneVenue(t);
  if (t < 10.5) return sceneSoldOut(t);
  return sceneLogo(t);
}
