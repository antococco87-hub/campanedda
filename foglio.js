"use strict";
// Lettura del foglio Google: celle |...| = dati scritti dal gestionale.
const FOGLIO = "1vNc2s_IuZkyN1ONh4x8--A8vgjWwjth8IvlEBjSRMOs";
function leggiFoglio() {
  return new Promise((ok, ko) => {
    const f = "cdDati" + Date.now() + Math.floor(Math.random() * 1e6), s = document.createElement("script");
    const via = () => { clearTimeout(fine); s.remove(); window[f] = () => {}; };
    const fine = setTimeout(() => { via(); ko(new Error("tempo scaduto")); }, 12000);
    window[f] = r => {
      via();
      try {
        ok(JSON.parse(r.table.rows.map(z => String(z.c && z.c[0] && z.c[0].v || "")).filter(z => /^\|[\s\S]*\|$/.test(z)).map(z => z.slice(1, -1)).join("")));
      } catch (err) { ko(err); }
    };
    s.onerror = () => { via(); ko(new Error("foglio non raggiungibile")); };
    s.src = `https://docs.google.com/spreadsheets/d/${FOGLIO}/gviz/tq?tqx=out:json;responseHandler:${f}&headers=0&range=A1:A12&_=${Date.now()}`;
    document.head.append(s);
  });
}
