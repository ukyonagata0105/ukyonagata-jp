const button = document.querySelector("button");
const permission = { permissions: ["history"] };
let enabled = false;
async function refresh() {
  enabled = await chrome.permissions.contains(permission);
  button.textContent = enabled ? "履歴の権限を解除" : "履歴へのアクセスを許可";
}
button.onclick = async () => {
  if (enabled) await chrome.permissions.remove(permission);
  else await chrome.permissions.request(permission);
  await refresh();
};
refresh();
