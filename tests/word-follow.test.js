import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { wordAtTime } from "../word-follow.js";
import { prayerTiming } from "../prayer-timing.js";
import { narratorClips } from "../narrator-manifest.js";
import { library } from "../core.js";
import { prayerText } from "../texts.js";
test("word clock respects gaps, pauses and seek positions", () => {
  const w = [
    { start: 0.2, end: 0.5 },
    { start: 1, end: 2 },
  ];
  assert.equal(wordAtTime(w, 0), -1);
  assert.equal(wordAtTime(w, 0.3), 0);
  assert.equal(wordAtTime(w, 0.7), -1);
  assert.equal(wordAtTime(w, 1), 1);
  assert.equal(wordAtTime(w, 2), -1);
});
test("every published timing matches canonical words and exact audio", () => {
  assert.deepEqual(
    Object.keys(prayerTiming).sort(),
    Object.keys(narratorClips).sort(),
  );
  for (const [key, t] of Object.entries(prayerTiming)) {
    const [v, id] = key.split(":");
    const clip = narratorClips[key];
    assert.equal(t.audioSha256, clip.sha256);
    assert.equal(
      createHash("sha256")
        .update(readFileSync(new URL("../" + clip.path, import.meta.url)))
        .digest("hex"),
      t.audioSha256,
    );
    assert.deepEqual(
      t.words.map((w) => w.word).join(" "),
      prayerText(
        library.find((p) => p.id === id),
        v,
      )
        .text.trim()
        .replace(/\s+/g, " "),
    );
    let last = 0;
    for (const w of t.words) {
      assert.ok(w.start >= last && w.end > w.start);
      last = w.end;
    }
  }
});
