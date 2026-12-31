"use strict";
// Lettura del foglio Google: celle |...| = dati del gestionale, cella #...# = diretta dei collaboratori.
const FOGLIO = "1vNc2s_IuZkyN1ONh4x8--A8vgjWwjth8IvlEBjSRMOs";
// Indirizzo dell'applicazione Google che riceve la diretta dei collaboratori.
const RICEVITORE = "";
function leggiFoglio() {
  return new Promise((ok, ko) => {
    const f = "cdDati" + Date.now() + Math.floor(Math.random() * 1e6), s = document.createElement("script");
    const via = () => { clearTimeout(fine); s.remove(); window[f] = () => {}; };
    const fine = setTimeout(() => { via(); ko(new Error("tempo scaduto")); }, 12000);
    window[f] = r => {
      via();
      try {
        const celle = r.table.rows.map(z => String(z.c && z.c[0] && z.c[0].v || "")), prova = t => { try { return JSON.parse(t); } catch { return null; } };
        const g = celle.find(z => /^#[\s\S]*#$/.test(z));
        ok({dati: prova(celle.filter(z => /^\|[\s\S]*\|$/.test(z)).map(z => z.slice(1, -1)).join("")), diretta: g ? prova(g.slice(1, -1)) : null});
      } catch (err) { ko(err); }
    };
    s.onerror = () => { via(); ko(new Error("foglio non raggiungibile")); };
    s.src = `https://docs.google.com/spreadsheets/d/${FOGLIO}/gviz/tq?tqx=out:json;responseHandler:${f}&headers=0&range=A1:A20&_=${Date.now()}`;
    document.head.append(s);
  });
}
