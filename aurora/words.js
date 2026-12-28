// The comments under the photos. They are kept in a small store of their own, so
// they can be changed on the page. The store checks the editing password itself and
// only ever holds the comments locked with the album's passphrase.
const Words = (() => {
  const words = { home: "https://script.google.com/macros/s/AKfycbx7qYzhyCwzm54d9TiTjvZiSfPmRk7rLR9ZHglP1uaFwLAKaTuLutWJbVE26u_zy1dU-Q/exec" }; // the store's address
  let now = null; // what the store has: { v, items }

  // Photos that belong together: the same day, and words that start the same way.
  // Decided from the album itself, so changing a comment never splits a set.
  const opening = (m) => (m.text || "").replace(/[^\p{L}\p{N}\s]/gu, "").trim().split(/\s+/).slice(0, 3).join(" ");
  const same = (a, b) => (a.group != null && b.group != null ? a.group === b.group : !!opening(a) && opening(a) === opening(b) && a.date === b.date);
  function tie(items) {
    let group = 0;
    return items.map((m, i) => ({ ...m, group: i && same(items[i - 1], m) ? group : ++group }));
  }

  const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  async function unlock({ v, data }, album, pass) {
    if (!data) return { v, items: null };
    try {
      const w = JSON.parse(new TextDecoder().decode(await Lock.unseal(bytes(data).buffer, pass)));
      return { v, items: w.album === album ? w.items : null };
    } catch (e) { return { v, items: null }; }
  }
  // plain text, so the browser doesn't have to ask the store for permission first
  const post = async (o) => (await fetch(words.home, { method: "POST", body: JSON.stringify(o) })).json();

  // the latest comments for this album, or null
  words.load = async (album, pass) => {
    if (!words.home) return null;
    now = await unlock(await (await fetch(words.home)).json(), album, pass);
    return now.items;
  };
  words.check = (pin) => post({ pin });

  // all = every photo's { text, date }; mine = the ones changed here
  words.save = async (all, mine, album, pass, pin) => {
    for (let go = 0; go < 4; go++) {
      const items = all.map((m, i) => (mine.has(i) || !now || !now.items ? { text: m.text, date: m.date } : now.items[i]));
      const sealed = new Uint8Array(await (await Lock.seal(new TextEncoder().encode(JSON.stringify({ album, items })), pass)).arrayBuffer());
      let s = "";
      sealed.forEach((b) => { s += String.fromCharCode(b); });
      const r = await post({ pin, base: now ? now.v : 0, data: btoa(s) });
      if (r.ok) { now = { v: r.v, items }; return items; }
      if (!r.old) throw Object.assign(new Error("save"), r);
      now = await unlock(r, album, pass); // someone saved in between: add ours to theirs
    }
    throw new Error("busy");
  };
  words.tie = tie;
  return words;
})();
