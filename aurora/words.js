// The words under the photos. They live in their own small locked file, words.bin,
// so they can be changed on the site without packing the photos again.
//
// Anyone with the passphrase can read them. Saving needs the owner's GitHub key,
// which stays in this browser and goes nowhere but api.github.com.
const Words = (() => {
  const API = "https://api.github.com/repos/JUNO0304/juno0304.github.io/contents/aurora/words.bin";
  const FILE = new URL("words.bin", document.currentScript.src);
  const SLOT = "aurora-key";

  const key = () => { try { return localStorage.getItem(SLOT); } catch (e) { return null; } };
  const setKey = (k) => (k ? localStorage.setItem(SLOT, k) : localStorage.removeItem(SLOT));
  const call = (options = {}) => fetch(API, { cache: "no-store", ...options, headers: { Authorization: `Bearer ${key()}`, Accept: "application/vnd.github+json" } });

  async function read() {
    if (key()) { // the owner sees a change at once, before the site has caught up
      try {
        const r = await call();
        if (r.ok) return Uint8Array.from(atob((await r.json()).content), (c) => c.charCodeAt(0)).buffer;
        if (r.status === 404) return null;
      } catch (e) { /* fall back to the site's copy */ }
    }
    const r = await fetch(FILE, { cache: "no-cache" });
    return r.ok ? r.arrayBuffer() : null;
  }

  // put the latest words on an opened album; words for an older album are left out
  async function apply(items, album, pass) {
    try {
      const file = await read();
      if (!file) return items;
      const w = JSON.parse(new TextDecoder().decode(await Lock.unseal(file, pass)));
      return w.album === album && w.items.length === items.length ? items.map((m, i) => ({ ...m, ...w.items[i] })) : items;
    } catch (e) { return items; }
  }

  async function save(items, album, pass) {
    const plain = new TextEncoder().encode(JSON.stringify({ album, items: items.map(({ date, text, group }) => ({ date, text, group })) }));
    const bytes = new Uint8Array(await (await Lock.seal(plain, pass)).arrayBuffer());
    const now = await call();
    if (!now.ok && now.status !== 404) throw Object.assign(new Error("read"), { status: now.status });
    const r = await call({
      method: "PUT",
      body: JSON.stringify({ message: "Update the words", content: btoa(String.fromCharCode(...bytes)), sha: now.ok ? (await now.json()).sha : undefined }),
    });
    if (!r.ok) throw Object.assign(new Error("save"), { status: r.status });
  }

  return { key, setKey, apply, save };
})();
