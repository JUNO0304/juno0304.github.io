// Locks and opens the photo album. Everything happens in the browser: the
// passphrase and the photos are never sent anywhere.
//
// sealed file = "AUR1" + salt(16) + iv(12) + AES-GCM( contents )
// album.bin holds headerLength(4) + header JSON + photos
const Lock = (() => {
  const MAGIC = "AUR1";
  const ROUNDS = 600000;

  async function key(pass, salt, use) {
    const raw = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass.normalize("NFC").trim()), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: ROUNDS }, raw, { name: "AES-GCM", length: 256 }, false, [use]);
  }

  async function seal(plain, pass) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const sealed = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await key(pass, salt, "encrypt"), plain);
    return new Blob([MAGIC, salt, iv, sealed], { type: "application/octet-stream" });
  }

  // throws if the passphrase is wrong
  async function unseal(buffer, pass) {
    const b = new Uint8Array(buffer);
    if (new TextDecoder().decode(b.subarray(0, 4)) !== MAGIC) throw new Error("not an album");
    return crypto.subtle.decrypt({ name: "AES-GCM", iv: b.subarray(20, 32) }, await key(pass, b.subarray(4, 20), "decrypt"), b.subarray(32));
  }

  // every packing gets its own salt, so it also tells one album from the next
  const id = (buffer) => [...new Uint8Array(buffer).subarray(4, 20)].map((x) => x.toString(16).padStart(2, "0")).join("");

  // items: [{ date, text, group, blob }]
  async function pack(items, pass) {
    const header = new TextEncoder().encode(JSON.stringify(items.map((i) => ({ date: i.date, text: i.text, group: i.group, type: i.blob.type, size: i.blob.size }))));
    return seal(await new Blob([new Uint32Array([header.length]), header, ...items.map((i) => i.blob)]).arrayBuffer(), pass);
  }

  async function open(buffer, pass) {
    const plain = await unseal(buffer, pass);
    const n = new DataView(plain).getUint32(0, true);
    let at = 4 + n;
    return JSON.parse(new TextDecoder().decode(new Uint8Array(plain, 4, n))).map((i) => {
      const blob = new Blob([plain.slice(at, at + i.size)], { type: i.type });
      at += i.size;
      return { date: i.date, text: i.text, group: i.group, blob };
    });
  }

  return { pack, open, seal, unseal, id };
})();
