// Fotky postavy. Leží jen v tomto telefonu (IndexedDB), nikam se neposílají a nejsou v běžné záloze.
const DB = 'hubnuti-fotky';
function otevri() {
  return new Promise((ok, ne) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('fotky', { keyPath: 'id' });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ne(r.error);
  });
}
async function proved(rezim, co) {
  const db = await otevri();
  try {
    return await new Promise((ok, ne) => {
      const t = db.transaction('fotky', rezim), r = co(t.objectStore('fotky'));
      t.oncomplete = () => ok(r?.result);
      t.onerror = t.onabort = () => ne(t.error);
    });
  } finally { db.close(); }
}
// Fotka: {id, d, kg, blob}
export const vsechny = async () => (await proved('readonly', (s) => s.getAll())).sort((a, b) => a.d.localeCompare(b.d) || (a.id > b.id ? 1 : -1));
export const uloz = (fotka) => proved('readwrite', (s) => s.put(fotka));
export const smaz = (id) => proved('readwrite', (s) => s.delete(id));
export const smazVse = () => proved('readwrite', (s) => s.clear());

const naText = (blob) => new Promise((ok, ne) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = () => ne(r.error); r.readAsDataURL(blob); });
export const doZalohy = async () => Promise.all((await vsechny()).map(async ({ blob, ...x }) => ({ ...x, jpg: await naText(blob) })));
export async function zeZalohy(fotky) {
  let n = 0;
  for (const x of fotky || []) {
    if (!/^\d{4}-\d\d-\d\d$/.test(x?.d) || typeof x.jpg !== 'string') continue;
    const b = atob(x.jpg), pole = Uint8Array.from(b, (z) => z.charCodeAt(0));
    if (pole[0] !== 0xff || pole[1] !== 0xd8) continue;   // jen JPEG
    await uloz({ id: String(x.id), d: x.d, kg: Number(x.kg) || null, blob: new Blob([pole], { type: 'image/jpeg' }) });
    n++;
  }
  return n;
}
