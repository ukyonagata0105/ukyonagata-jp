import weights from "./questions.json";

// One hidden layer, constrained to Japanese clauses from the editorial corpus.
export function localQuestion([first, second = first]: string[]) {
  const { inputs, outputs, topics, vocab, slots } = weights;
  let prev = 0;
  return slots
    .map((ids, i) => {
      const a = inputs[topics.indexOf(i === 0 ? first : second)],
        b = inputs[topics.length + prev];
      const h = a.map((v, j) => Math.tanh(v + b[j]));
      const ranked = ids
        .map((id) => ({
          id,
          score: outputs[id].reduce((sum, v, j) => sum + v * h[j], 0),
        }))
        .sort((x, y) => y.score - x.score);
      // Keep plausible alternatives in the first clause; use the most likely continuation.
      const choices =
        i === 0
          ? ranked.filter((x) => x.score >= ranked[0].score - 1.2)
          : ranked.slice(0, 1);
      prev = choices[Math.floor(Math.random() * choices.length)].id;
      return vocab[prev];
    })
    .join("");
}
