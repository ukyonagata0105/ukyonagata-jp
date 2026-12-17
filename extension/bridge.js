function granted() {
  try {
    const pref = JSON.parse(localStorage.getItem("ukyo.research.v1"));
    return (
      pref?.allowed === true &&
      pref.until > Date.now() &&
      localStorage.getItem("ukyo.history.until") === String(pref.until)
    );
  } catch {
    return false;
  }
}
let queried = false;
async function update() {
  if (!granted()) {
    queried = false;
    return;
  }
  if (queried) return;
  queried = true;
  const topics = await chrome.runtime.sendMessage("topics").catch(() => null);
  if (granted())
    window.dispatchEvent(new CustomEvent("ukyo:topics", { detail: topics }));
}
window.addEventListener("ukyo:request", update);
window.dispatchEvent(new Event("ukyo:ready"));
