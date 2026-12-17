const rules = {
  bus: /バス|公共交通|鉄道|路線|運賃|transit|railway/i,
  maas: /maas|モビリティ|都市計画|まちづくり|mobility/i,
  ai: /生成AI|人工知能|機械学習|chatgpt|gemini|LLM/i,
  policy: /公共政策|ガバナンス|合意形成|自治体|governance/i,
};
async function topics() {
  const permission = { permissions: ["history"] };
  if (!(await chrome.permissions.contains(permission))) return null;
  const items = await chrome.history.search({
    text: "",
    startTime: Date.now() - 7 * 86400000,
    maxResults: 200,
  });
  const counts = {};
  for (const item of items) {
    if (!item.title || !item.url || !/^https?:/.test(item.url)) continue;
    const host = new URL(item.url).hostname;
    if (host === "ukyonagata.jp" || host.endsWith(".ukyonagata.jp")) continue;
    for (const [topic, re] of Object.entries(rules))
      if (re.test(item.title)) counts[topic] = (counts[topic] || 0) + 1;
  }
  if (!(await chrome.permissions.contains(permission))) return null;
  return Object.keys(counts)
    .sort((a, b) => counts[b] - counts[a])
    .slice(0, 2);
}
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (
    message !== "topics" ||
    sender.frameId !== 0 ||
    sender.origin !== "https://ukyonagata.jp" ||
    new URL(sender.url).pathname !== "/ja" ||
    sender.tab?.incognito
  )
    return;
  topics()
    .then(reply)
    .catch(() => reply(null));
  return true;
});
