// Conditional next-clause network. Run from repo root. No visitor data.
import { readFileSync, writeFileSync } from "node:fs";
const corpus = JSON.parse(readFileSync("scripts/questions.json", "utf8"));
const topics = Object.keys(corpus),
  vocab = [""],
  slots = [[], [], []],
  samples = [];
for (const [topic, lines] of Object.entries(corpus)) {
  for (const line of lines) {
    let prev = 0;
    line.split("|").forEach((part, i) => {
      if (!vocab.includes(part)) vocab.push(part);
      const id = vocab.indexOf(part);
      if (!slots[i].includes(id)) slots[i].push(id);
      samples.push([topics.indexOf(topic), prev, id]);
      prev = id;
    });
  }
}
let seed = 2026;
const rand = () =>
  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
const matrix = (n) =>
  Array.from({ length: n }, () =>
    Array.from({ length: 16 }, () => rand() - 0.5),
  );
const inputs = matrix(topics.length + vocab.length),
  outputs = matrix(vocab.length);
for (let epoch = 0; epoch < 350; epoch++) {
  for (const [t, p, y] of samples) {
    const a = inputs[t],
      b = inputs[topics.length + p];
    const h = a.map((v, i) => Math.tanh(v + b[i]));
    const logits = outputs.map((row) =>
      Math.exp(row.reduce((sum, v, i) => sum + v * h[i], 0)),
    );
    const z = logits.reduce((x, y) => x + y, 0);
    const dh = h.map(() => 0);
    outputs.forEach((row, j) => {
      const delta = (Number(j === y) - logits[j] / z) * 0.035;
      row.forEach((v, i) => {
        dh[i] += v * delta;
        row[i] += h[i] * delta;
      });
    });
    dh.forEach((v, i) => {
      const d = v * (1 - h[i] * h[i]);
      a[i] += d;
      b[i] += d;
    });
  }
}
writeFileSync(
  "src/components/questions.json",
  JSON.stringify({ topics, vocab, slots, inputs, outputs }, (_, v) =>
    typeof v === "number" ? +v.toFixed(5) : v,
  ) + "\n",
);
