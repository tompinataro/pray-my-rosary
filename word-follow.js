import { prayerTiming } from "./prayer-timing.js";
export function wordAtTime(words, time) {
  let lo = 0,
    hi = words.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (words[mid].start <= time) lo = mid + 1;
    else hi = mid;
  }
  const i = lo - 1;
  return i >= 0 && time < words[i].end ? i : -1;
}
// Timing is tied to checksum-verified Bella assets, never personal recordings.
export function followWords(container, player, currentKey) {
  let spans = [],
    timing = null,
    highlighted = -1,
    frame = 0,
    lastScroll = -Infinity;
  function clear() {
    if (highlighted >= 0) spans[highlighted]?.classList.remove("spoken-word");
    highlighted = -1;
  }
  function update() {
    cancelAnimationFrame(frame);
    const item = player.items[player.index];
    const enabled =
      timing &&
      item?.source === "bella" &&
      item.sha256 === timing.audioSha256 &&
      `${item.version}:${item.id}` === currentKey() &&
      !player.audio.paused;
    const index = enabled
      ? wordAtTime(timing.words, player.audio.currentTime)
      : -1;
    if (index !== highlighted) {
      clear();
      highlighted = index;
      if (index >= 0) {
        const span = spans[index];
        span?.classList.add("spoken-word");
        const scroll =
          container.id === "session-prayer-text"
            ? container
            : container.closest("dialog") || container;
        const box = scroll.getBoundingClientRect(),
          rect = span?.getBoundingClientRect();
        if (
          rect &&
          (rect.top < box.top + box.height * 0.15 ||
            rect.bottom > box.top + box.height * 0.8) &&
          performance.now() - lastScroll > 400
        ) {
          lastScroll = performance.now();
          scroll.scrollTo({
            top: Math.max(
              0,
              scroll.scrollTop + rect.top - box.top - box.height * 0.4,
            ),
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
              ? "instant"
              : "smooth",
          });
        }
      }
    }
    if (enabled) frame = requestAnimationFrame(update);
  }
  for (const event of [
    "play",
    "playing",
    "pause",
    "ended",
    "seeking",
    "seeked",
    "timeupdate",
    "emptied",
  ])
    player.audio.addEventListener(event, update);
  return function render(text, key, enabled) {
    clear();
    spans = [];
    timing = enabled ? prayerTiming[key] : null;
    const normalized = text.trim().replace(/\s+/g, " ");
    if (!timing || normalized !== timing.words.map((w) => w.word).join(" ")) {
      timing = null;
      container.textContent = text;
      return;
    }
    const f = document.createDocumentFragment();
    let cursor = 0;
    for (const word of timing.words) {
      const at = text.indexOf(word.word, cursor);
      if (at < cursor) {
        timing = null;
        container.textContent = text;
        return;
      }
      f.append(document.createTextNode(text.slice(cursor, at)));
      const span = document.createElement("span");
      span.textContent = word.word;
      spans.push(span);
      f.append(span);
      cursor = at + word.word.length;
    }
    f.append(document.createTextNode(text.slice(cursor)));
    container.replaceChildren(f);
    update();
  };
}
