"use strict";
{
// Dati: foglio Google aggiornato dal gestionale. Se non risponde si usa dati.json.
const $ = s => document.querySelector(s);
const e = x => String(x ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let D = null, V = null, giorno = null;

const oggi = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const data = (q, lunga) => /^\d{4}-\d\d-\d\d$/.test(q) ? new Date(q + "T12:00:00").toLocaleDateString("it-IT", lunga ? {weekday:"long", day:"numeric", month:"long"} : {weekday:"short", day:"numeric", month:"short"}) : "";
const nome = k => D.squadre[k] || k;
const stemma = (k, z) => /^[A-Z]{3}$/.test(k) ? `<img src="stemmi/${k}.png" alt="" width="${z}" height="${z}" loading="lazy" onerror="this.remove()">` : "";
const reti = (m, l) => {
  const c = new Map();
  m.filter(x => x[0] === l).forEach(x => { const k = e(x[1]) + (x[2] === "r" ? " (rig.)" : x[2] === "a" ? " (aut.)" : ""); c.set(k, (c.get(k) || 0) + 1); });
  return [...c].map(([k, n]) => k + (n > 1 ? " ×" + n : "")).join("<br>");
};
const gol = m => m && m.length ? `<div class="gol"><div>${reti(m, "h")}</div><div>${reti(m, "a")}</div></div>` : "";
const noi = g => g.h === "CAM" || g.a === "CAM";
const nostre = () => D.giornate.flatMap(G => G.g.filter(noi).map(g => ({...g, id: "C" + G.d, titolo: `${G.d}ª giornata`, nh: nome(g.h), na: nome(g.a)})))
  .concat(D.coppa.flatMap(T => T.g.flatMap(c => (c.noi || []).map(x => {
    const k = Object.keys(D.squadre).find(k => D.squadre[k] === x.s) || "";
    return {h: x.c ? "CAM" : k, a: x.c ? k : "CAM", nh: x.c ? nome("CAM") : x.s, na: x.c ? x.s : nome("CAM"), q: x.q, o: "", r: x.r, m: x.m, titolo: `Coppa, ${T.n.toLowerCase()}${x.l ? " " + x.l.toLowerCase() : ""}`};
  })))).sort((a, b) => a.q < b.q ? -1 : a.q > b.q ? 1 : 0);
const scheda = g => `<section class="gara"><p class="quando">${e(g.titolo)}, ${data(g.q, true)}${!g.r && g.o ? " alle " + e(g.o) : ""}</p>
  <div class="sfida"><div>${stemma(g.h, 64)}${e(g.nh)}</div><div class="ris${g.r ? "" : " poi"}">${g.r ? e(g.r) : "contro"}</div><div>${stemma(g.a, 64)}${e(g.na)}</div></div>${g.r ? gol(g.m) : ""}${g.t ? '<p class="quando">A tavolino</p>' : ""}</section>`;
const tabella = (righe, pos) => `<table><thead><tr><th></th><th class="n">Squadra</th><th>Pt</th><th>G</th><th>V</th><th>N</th><th>P</th><th class="m">Fatti</th><th class="m">Subiti</th><th>Diff.</th></tr></thead><tbody>${righe.map(([i, r]) => `<tr class="${r[0] === "CAM" ? "noi" : ""}"><td>${i}</td><td class="n"><span>${stemma(r[0], 24)}${e(nome(r[0]))}</span></td><td class="p">${+r[1]}</td>${[2,3,4,5].map(j => `<td>${+r[j]}</td>`).join("")}<td class="m">${+r[6]}</td><td class="m">${+r[7]}</td><td>${r[6] - r[7] > 0 ? "+" : ""}${r[6] - r[7]}</td></tr>`).join("")}</tbody></table>`;

const pagine = {
  home() {
    const N = nostre(), fatte = N.filter(g => g.r), ultima = fatte[fatte.length - 1], altra = g => !g.r && !(V && (g.id === V.id || g.q === V.q)), pross = N.find(g => altra(g) && g.q >= oggi()) || N.find(altra);
    const forma = fatte.slice(-5).map(g => { const [x, y] = g.r.split("-").map(Number), d = g.h === "CAM" ? x - y : y - x; return d > 0 ? "V" : d < 0 ? "P" : "N"; });
    const cl = D.classifica.map((r, i) => [i + 1, r]), p = cl.findIndex(x => x[1][0] === "CAM"), da = Math.max(0, Math.min(p - 2, cl.length - 5));
    return `${V ? schedaViva(V) : ""}<h2>${pross ? "Prossima partita" : "Ultima partita"}</h2>${pross ? scheda(pross) : scheda(ultima)}
      ${pross && ultima ? `<h2>Ultimo risultato</h2><div>${scheda(ultima)}</div>` : ""}
      ${forma.length ? `<h2>Ultime ${forma.length} partite</h2><ul class="forma">${forma.map(f => `<li class="${f}" title="${{V:"Vittoria",N:"Pareggio",P:"Sconfitta"}[f]}">${f}</li>`).join("")}</ul>` : ""}
      ${p >= 0 ? `<h2>${p + 1}° posto in classifica</h2>${tabella(cl.slice(da, da + 5))}` : ""}`;
  },
  calendario() {
    const G = D.giornate, giocate = G.filter(x => x.g.some(g => g.r));
    if (giorno === null || !G.some(x => x.d === giorno)) giorno = giocate.length ? giocate[giocate.length - 1].d : G[0].d;
    const i = G.findIndex(x => x.d === giorno), g = G[i];
    return `<div class="scelta"><button data-g="${i - 1}" ${i ? "" : "disabled"} aria-label="Giornata precedente">‹</button><select id="giornata" aria-label="Giornata">${G.map(x => `<option value="${+x.d}" ${x.d === giorno ? "selected" : ""}>${+x.d}ª giornata</option>`).join("")}</select><button data-g="${i + 1}" ${i < G.length - 1 ? "" : "disabled"} aria-label="Giornata successiva">›</button></div><p class="nota">${g.g.every(m => m.r) ? "Giocata" : "Si gioca"} ${[...new Set(g.g.map(m => m.q))].sort().map(q => data(q, true)).filter(Boolean).join(" e ")}</p>
      ${g.g.map(m => { const riga = `<div class="riga"><span>${e(nome(m.h))}</span><b>${m.r ? e(m.r) : e(m.o)}</b><span>${e(nome(m.a))}</span></div>`, c = `giorno${noi(m) ? " noi" : ""}`;
        return m.m && m.m.length ? `<details class="${c}" ${noi(m) ? "open" : ""}><summary>${riga}</summary>${gol(m.m)}</details>` : `<div class="${c}">${riga}${m.t ? '<p class="nota" style="text-align:center;margin:0 0 8px">A tavolino</p>' : ""}</div>`; }).join("")}
      ${g.g.some(m => m.m && m.m.length) ? '<p class="nota">Tocca un risultato sottolineato per vedere i marcatori.</p>' : ""}`;
  },
  classifica() {
    const pen = Object.entries(D.penal || {}).filter(([, n]) => +n);
    return `<h2>Classifica</h2>${tabella(D.classifica.map((r, i) => [i + 1, r]))}${pen.length ? `<p class="nota">${pen.map(([k, n]) => `${e(nome(k))}: ${+n} ${Math.abs(n) === 1 ? "punto" : "punti"} di ${n < 0 ? "penalizzazione" : "aggiunta"}`).join(". ")}.</p>` : ""}`;
  },
  marcatori() {
    let pos = 0, prima = null;
    return `<h2>Marcatori del campionato</h2><table><thead><tr><th></th><th class="n">Giocatore</th><th class="n">Squadra</th><th>Gol</th><th>Rig.</th></tr></thead><tbody>${D.marcatori.map((r, i) => { if (r[2] !== prima) { pos = i + 1; prima = r[2]; } return `<tr class="${r[1] === nome("CAM") ? "noi" : ""}"><td>${pos}</td><td class="n">${e(r[0])}</td><td class="n">${e(r[1])}</td><td class="p">${+r[2]}</td><td>${+r[3] || ""}</td></tr>`; }).join("")}</tbody></table>`;
  },
  coppa() {
    if (!D.coppa.length) return `<p class="vuoto">La coppa non è ancora iniziata.</p>`;
    return D.coppa.slice().reverse().map(T => `<h2>${e(T.n)}</h2>${T.g.map(c => { const s = (x, i) => x ? e(x.split("-")[i]) : "";
      const riga = (n, i) => `<div class="${c.w === i ? "w" : ""}"><span>${e(n)}</span><span>${s(c.an, i)}</span><span>${s(c.ri, 1 - i)}</span><span>${c.dc ? "(" + s(c.dc, i) + ")" : ""}</span></div>`;
      return `<div class="coppia${c.noi ? " noi" : ""}">${riga(c.a, 0)}${riga(c.b, 1)}</div>`; }).join("")}`).join("") + `<p class="nota">In colonna: andata, ritorno e, tra parentesi, i rigori. In grassetto chi passa il turno.</p>`;
  },
  squadra() {
    const R = [["Portiere","Portieri"],["Difensore","Difensori"],["Centrocampista","Centrocampisti"],["Attaccante","Attaccanti"]];
    return R.map(([r, t]) => { const L = D.rosa.filter(p => p[1] === r).sort((a, b) => (+a[2] || 99) - (+b[2] || 99)); return L.length ? `<h2>${t}</h2><table><thead><tr><th style="width:44px">N.</th><th class="n">Giocatore</th><th>Presenze</th><th style="width:52px">Gol</th><th style="width:58px">Assist</th></tr></thead><tbody>${L.map(p => `<tr><td>${e(p[2])}</td><td class="n">${e(p[0])}</td><td>${+p[3]}</td><td>${r === "Portiere" ? "" : +p[4]}</td><td>${+p[5]}</td></tr>`).join("")}</tbody></table>` : ""; }).join("") + `<p class="nota">Campionato e coppa.</p>`;
  }
};
function mostra(su) {
  if (!D) return;
  const k = pagine[location.hash.slice(1)] ? location.hash.slice(1) : "home";
  document.querySelectorAll("nav a").forEach(a => { if (a.hash === "#" + k) { a.setAttribute("aria-current", "page"); if (su) a.scrollIntoView({block:"nearest", inline:"center"}); } else a.removeAttribute("aria-current"); });
  $("#pagina").innerHTML = pagine[k]();
  $("#stagione").textContent = "Promozione, girone B, stagione " + D.stagione;
  $("#quando").textContent = D.quando ? "Aggiornato il " + new Date(D.quando).toLocaleString("it-IT", {day:"numeric", month:"long", hour:"2-digit", minute:"2-digit"}) : "";
  if (su) scrollTo(0, 0);
}
// Diretta: vale la più recente tra gestionale e collaboratori, finché non c'è il risultato ufficiale.
function viva(x, v) {
  const prima = D; D = x;
  try {
    const L = [];
    if (x.live) L.push({...x.live, t: x.quando});
    if (v && v.v === 1 && v.g && Array.isArray(v.m)) L.push({...v.g, f: v.f, m: v.m.map(y => [y.l, y.n || "Non indicato", y.x]), t: v.t});
    return L.filter(l => { const eta = Date.now() - new Date(l.t); return ["1", "I", "2", "F"].includes(l.f) && eta < (l.f === "F" ? 48 : 3) * 36e5 && !nostre().some(g => g.r && (g.id === l.id || g.q === l.q)); }).sort((a, b) => a.t < b.t ? 1 : -1)[0] || null;
  } finally { D = prima; }
}
const FASI = {1: "Primo tempo", I: "Intervallo", 2: "Secondo tempo"};
const schedaViva = l => { const c = k => l.m.filter(y => y[0] === k).length; return `<h2>${l.f === "F" ? "Partita finita" : "Si sta giocando"}</h2><section class="gara viva"><p class="quando">${l.f === "F" ? "" : "<b>In diretta</b>"}${e(l.titolo)}${FASI[l.f] ? ", " + FASI[l.f].toLowerCase() : ""}</p><div class="sfida"><div>${stemma(l.h, 64)}${e(l.nh)}</div><div class="ris">${c("h")}-${c("a")}</div><div>${stemma(l.a, 64)}${e(l.na)}</div></div>${gol(l.m)}<p class="ora">${l.f === "F" ? "Risultato da confermare" : "Ultimo aggiornamento alle " + new Date(l.t).toLocaleTimeString("it-IT", {hour: "2-digit", minute: "2-digit"})}</p></section>`; };
function valido(x) { return x && x.v === 1 && Array.isArray(x.giornate) && x.giornate.length && Array.isArray(x.classifica) && Array.isArray(x.marcatori) && Array.isArray(x.coppa) && Array.isArray(x.rosa) && x.squadre; }
let testo = "";
function usa(x, v) { if (!valido(x)) return false; const t = JSON.stringify([x, v, x.live && viva(x, v) ? 1 : 0, !!viva(x, v)]); if (t === testo) return true; const prima = !D; testo = t; D = x; V = viva(x, v); try { mostra(prima); } catch (err) { console.error(err); } return true; }
async function carica() {
  try { const r = await leggiFoglio(); if (usa(r.dati, r.diretta)) return; } catch (err) { console.warn(err.message); }
  if (!D) try { usa(await (await fetch("dati.json")).json(), null); } catch { }
  if (!D) $("#pagina").innerHTML = '<p class="vuoto">Non riesco a caricare i dati. Controlla la connessione e riprova.</p>';
}
addEventListener("hashchange", () => mostra(true));
document.addEventListener("click", x => { const b = x.target.closest("[data-g]"); if (b && D) { giorno = D.giornate[+b.dataset.g].d; mostra(); } });
document.addEventListener("change", x => { if (x.target.id === "giornata") { giorno = +x.target.value; mostra(); } });
document.addEventListener("visibilitychange", () => { if (!document.hidden) carica(); });
const giro = async () => { if (!document.hidden) await carica(); setTimeout(giro, V && V.f !== "F" ? 30000 : D && nostre().some(g => !g.r && g.q === oggi()) ? 60000 : 180000); };
giro();
}
