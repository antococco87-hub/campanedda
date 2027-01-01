"use strict";
{
// Dati: foglio Google aggiornato dal gestionale. Se non risponde si usa dati.json.
const $ = s => document.querySelector(s);
const e = x => String(x ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let D = null, V = null, giorno = null, tipoCl = "tot", tipoCal = "giornata", filtro = "", tipoRosa = "giocatori", dove = "tutto";
const pila = [];

const oggi = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const data = (q, lunga) => /^\d{4}-\d\d-\d\d$/.test(q) ? new Date(q + "T12:00:00").toLocaleDateString("it-IT", lunga ? {weekday:"long", day:"numeric", month:"long"} : {weekday:"short", day:"numeric", month:"short"}) : "";
const nome = k => D.squadre[k] || k;
const stemma = (k, z) => /^[A-Z]{3}$/.test(k) ? `<img src="stemmi/${k}.png" alt="" width="${z}" height="${z}" loading="lazy" onerror="this.remove()">` : "";
const senza = n => !n || n === "Non indicato" || n === "Avversario" || n === "Campanedda";
const urlG = (k, n) => `#giocatore/${k}/${encodeURIComponent(n)}`;
const gioc = (k, n) => k && !senza(n) ? `<a href="${e(urlG(k, n))}">${e(n)}</a>` : e(n);
const club = (k, n) => D.squadre[k] ? `<a href="#club/${k}">${e(n || nome(k))}</a>` : e(n);
// "liscio": senza collegamenti, per le schede che sono già tutte un collegamento.
const reti = (m, l, k, liscio) => {
  const c = new Map();
  m.filter(x => x[0] === l).forEach(x => { const t = (liscio || x[2] === "a" ? e(x[1]) : gioc(k, x[1])) + (x[2] === "r" ? " (rig.)" : x[2] === "a" ? " (aut.)" : ""); c.set(t, (c.get(t) || 0) + 1); });
  return [...c].map(([t, n]) => t + (n > 1 ? " ×" + n : "")).join("<br>");
};
const gol = (g, liscio) => g.m && g.m.length ? `<div class="gol"><div>${reti(g.m, "h", g.h, liscio)}</div><div>${reti(g.m, "a", g.a, liscio)}</div></div>` : "";
const noi = g => g.h === "CAM" || g.a === "CAM";
const campionato = () => D.giornate.flatMap(G => G.g.map(g => ({...g, id: "C" + G.d, d: G.d, u: `#partita/${G.d}-${g.h}`, titolo: `${G.d}ª giornata`, nh: nome(g.h), na: nome(g.a)})));
const coppaNostra = () => D.coppa.flatMap((T, i) => T.g.flatMap((c, j) => (c.noi || []).map((x, y) => {
  const k = Object.keys(D.squadre).find(k => D.squadre[k] === x.s) || "";
  return {id: "K" + i + j + y, u: `#partita/K-${i}-${j}-${y}`, h: x.c ? "CAM" : k, a: x.c ? k : "CAM", nh: x.c ? nome("CAM") : x.s, na: x.c ? x.s : nome("CAM"), q: x.q, o: "", r: x.r, m: x.m, coppa: 1, titolo: `Coppa, ${T.n.toLowerCase()}${x.l ? " " + x.l.toLowerCase() : ""}`};
})));
const perData = (a, b) => a.q < b.q ? -1 : a.q > b.q ? 1 : 0;
const nostre = () => campionato().filter(noi).concat(coppaNostra()).sort(perData);
const numeri = r => r.split("-").map(Number);
const esito = (g, k) => { const [x, y] = numeri(g.r), d = g.h === k ? x - y : y - x; return d > 0 ? "V" : d < 0 ? "P" : "N"; };
const tag = g => g.coppa ? '<i class="tag cop">Coppa</i>' : '<i class="tag">Campionato</i>';
const sotto = (g, t) => `${tag(g)}${t ? t + (t.startsWith("<") ? " " : ", ") : ""}${e(g.titolo.replace(/^Coppa, /, ""))}, ${data(g.q)}`;
const cart = (r, n) => `<span class="cart${r ? " ro" : ""}" role="img" aria-label="${r ? "rossi" : "gialli"}"></span>${n}`;
const PAROLA = {V: "Vittoria", N: "Pareggio", P: "Sconfitta"};
const pallini = (L, k) => `<ul class="forma">${L.map(g => `<li><a class="${esito(g, k)}" href="${g.u}" title="${e(g.nh)}-${e(g.na)} ${e(g.r)}" aria-label="${PAROLA[esito(g, k)]}: ${e(g.nh)}-${e(g.na)} ${e(g.r)}">${esito(g, k)}</a></li>`).join("")}</ul>`;
const inCorso = g => V && V.f !== "F" && !g.r && (g.id === V.id || V.q === g.q && noi(g));
const scheda = g => `<a class="gara" href="${g.u}"><p class="quando">${e(g.titolo)}, ${data(g.q, true)}${!g.r && g.o ? " alle " + e(g.o) : ""}</p>
  <div class="sfida"><div>${stemma(g.h, 64)}${e(g.nh)}</div><div class="ris${g.r ? "" : " poi"}">${g.r ? e(g.r) : "contro"}</div><div>${stemma(g.a, 64)}${e(g.na)}</div></div>${g.r ? gol(g, true) : ""}${g.t ? '<p class="quando">A tavolino</p>' : ""}<span class="apri">Apri la partita ›</span></a>`;
const punti = g => { const c = k => V.m.filter(y => y[0] === k).length; return `${c("h")}-${c("a")}`; };
const riga = (g, sotto) => `<a class="giorno riga${noi(g) ? " noi" : ""}" href="${g.u}"><span class="sq casa"><span>${e(g.nh)}</span>${stemma(g.h, 26)}</span><b class="${inCorso(g) ? "ora-viva" : g.r ? "" : "ora"}">${inCorso(g) ? punti(g) : g.r ? e(g.r) : e(g.o) || "-"}</b><span class="sq">${stemma(g.a, 26)}<span>${e(g.na)}</span></span>${sotto ? `<small>${sotto}</small>` : ""}</a>`;
const scelte = (nomeS, L, v) => `<div class="scelte" role="group">${L.map(([k, t]) => `<button data-${nomeS}="${k}" aria-pressed="${k === v}">${t}</button>`).join("")}</div>`;
const tessere = L => `<dl class="tessere">${L.filter(Boolean).map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join("")}</dl>`;
const ZONE = {promo: "Promozione diretta", playoff: "Spareggi promozione", playout: "Spareggi salvezza", rel: "Retrocessione"};
const tabella = (righe, zone) => `<table><thead><tr><th></th><th class="n">Squadra</th><th>Pt</th><th>G</th><th>V</th><th>N</th><th>P</th><th class="m">Fatti</th><th class="m">Subiti</th><th>Diff.</th></tr></thead><tbody>${righe.map(([i, r]) => `<tr class="${r[0] === "CAM" ? "noi" : ""}"><td class="${zone && ZONE[zone[i - 1]] ? "z " + zone[i - 1] : ""}">${i}</td><td class="n"><a href="#club/${r[0]}">${stemma(r[0], 24)}${e(nome(r[0]))}</a></td><td class="p">${+r[1]}</td>${[2,3,4,5].map(j => `<td>${+r[j]}</td>`).join("")}<td class="m">${+r[6]}</td><td class="m">${+r[7]}</td><td>${r[6] - r[7] > 0 ? "+" : ""}${r[6] - r[7]}</td></tr>`).join("")}</tbody></table>`;
// Classifica calcolata da una lista di partite (casa, trasferta, ultime 5).
function conta(scelta) {
  const P = campionato().filter(g => g.r);
  return Object.keys(D.squadre).filter(k => D.classifica.some(r => r[0] === k)).map(k => {
    const r = [k, 0, 0, 0, 0, 0, 0, 0];
    scelta(P.filter(g => g.h === k || g.a === k), k).forEach(g => { const [x, y] = numeri(g.r), c = g.h === k, s = esito(g, k); r[2]++; r[6] += c ? x : y; r[7] += c ? y : x; r[s === "V" ? 3 : s === "N" ? 4 : 5]++; r[1] += s === "V" ? 3 : s === "N" ? 1 : 0; });
    return r;
  }).sort((a, b) => b[1] - a[1] || (b[6] - b[7]) - (a[6] - a[7]) || b[6] - a[6] || nome(a[0]).localeCompare(nome(b[0]))).map((r, i) => [i + 1, r]);
}
const posto = k => D.classifica.findIndex(r => r[0] === k) + 1;
const giocate = k => campionato().filter(g => g.r && (g.h === k || g.a === k)).sort(perData);
const indietro = '<button class="indietro" data-indietro>← Indietro</button>';
const assente = `${indietro}<p class="vuoto">Questa pagina non c'è più. Torna alla <a href="#home">Home</a>.</p>`;
// Gol di un giocatore, partita per partita (gli autogol non contano).
const golDi = (k, n) => campionato().concat(coppaNostra()).filter(g => g.r && g.m).map(g => ({g, L: g.m.filter(x => g[x[0]] === k && x[1] === n && x[2] !== "a")})).filter(x => x.L.length).sort((a, b) => perData(b.g, a.g));
function confronto(g) {
  const R = k => D.classifica.find(r => r[0] === k), A = R(g.h), B = R(g.a);
  if (!A || !B) return "";
  const riga = (t, x, y, meglio) => `<tr><td class="${meglio * (x - y) > 0 ? "p" : ""}">${x}</td><th>${t}</th><td class="${meglio * (y - x) > 0 ? "p" : ""}">${y}</td></tr>`;
  const cinque = k => giocate(k).filter(x => x.u !== g.u && (!g.r || x.q < g.q)).slice(-5);
  return `<h2>Le due squadre oggi</h2><table class="confronto"><thead><tr><td>${club(g.h)}</td><th></th><td>${club(g.a)}</td></tr></thead><tbody>${riga("Posizione", posto(g.h), posto(g.a), -1)}${riga("Punti", +A[1], +B[1], 1)}${riga("Vittorie", +A[3], +B[3], 1)}${riga("Gol fatti", +A[6], +B[6], 1)}${riga("Gol subiti", +A[7], +B[7], -1)}</tbody></table>
    <h2>${g.r ? "Come ci arrivavano" : "Come ci arrivano"}</h2>${[g.h, g.a].map(k => { const L = cinque(k); return `<div class="arrivo"><span>${e(nome(k))}</span>${L.length ? pallini(L, k) : '<span class="nota">Nessuna partita prima</span>'}</div>`; }).join("")}`;
}

const pagine = {
  home() {
    const N = nostre(), fatte = N.filter(g => g.r), ultima = fatte[fatte.length - 1], altra = g => !g.r && !(V && (g.id === V.id || g.q === V.q)), pross = N.find(g => altra(g) && g.q >= oggi()) || N.find(altra);
    const cl = D.classifica.map((r, i) => [i + 1, r]), p = cl.findIndex(x => x[1][0] === "CAM"), da = Math.max(0, Math.min(p - 2, cl.length - 5));
    const B = D.rosa.filter(x => +x[4] > 0 && x[1] !== "Portiere").sort((a, b) => b[4] - a[4]).slice(0, 3);
    return `${V ? schedaViva(V) : ""}${pross ? `<h2>Prossima partita</h2>${scheda(pross)}` : ""}
      ${ultima ? `<h2>Ultimo risultato</h2>${scheda(ultima)}` : ""}
      ${fatte.length ? `<h2>Ultime partite</h2>${pallini(fatte.slice(-5), "CAM")}<p class="nota">Tocca un pallino per aprire la partita.</p>` : ""}
      ${p >= 0 ? `<h2>${p + 1}° posto in classifica</h2>${tabella(cl.slice(da, da + 5), D.zone)}<p><a href="#classifica">Tutta la classifica ›</a></p>` : ""}
      ${B.length ? `<h2>I nostri marcatori</h2><div class="rosa">${B.map(p => carta(p)).join("")}</div><p><a href="#squadra">Tutta la squadra ›</a></p>` : ""}`;
  },
  calendario() {
    const sc = scelte("cal", [["giornata", "Per giornata"], ["noi", "Solo Campanedda"]], tipoCal);
    if (tipoCal === "noi") return sc + nostre().map(g => riga(g, sotto(g))).join("");
    const G = D.giornate, fatte = G.filter(x => x.g.some(g => g.r));
    if (giorno === null || !G.some(x => x.d === giorno)) giorno = fatte.length ? fatte[fatte.length - 1].d : G[0].d;
    const i = G.findIndex(x => x.d === giorno), L = campionato().filter(g => g.d === giorno);
    return `${sc}<div class="scelta"><button data-g="${i - 1}" ${i ? "" : "disabled"} aria-label="Giornata precedente">‹</button><select id="giornata" aria-label="Giornata">${G.map(x => `<option value="${+x.d}" ${x.d === giorno ? "selected" : ""}>${+x.d}ª giornata</option>`).join("")}</select><button data-g="${i + 1}" ${i < G.length - 1 ? "" : "disabled"} aria-label="Giornata successiva">›</button></div>
      <p class="nota">${L.every(m => m.r) ? "Giocata" : "Si gioca"} ${[...new Set(L.map(m => m.q))].sort().map(q => data(q, true)).filter(Boolean).join(" e ")}. Tocca una partita per aprirla.</p>${L.map(g => riga(g)).join("")}`;
  },
  classifica() {
    const pen = Object.entries(D.penal || {}).filter(([, n]) => +n), tot = tipoCl === "tot";
    const righe = tot ? D.classifica.map((r, i) => [i + 1, r]) : conta((L, k) => tipoCl === "casa" ? L.filter(g => g.h === k) : tipoCl === "fuori" ? L.filter(g => g.a === k) : L.sort(perData).slice(-5));
    const Z = tot && D.zone ? Object.keys(ZONE).filter(z => D.zone.includes(z)) : [];
    return `${scelte("cl", [["tot", "Totale"], ["casa", "In casa"], ["fuori", "Fuori"], ["cinque", "Ultime 5"]], tipoCl)}${tabella(righe, tot && D.zone)}
      ${Z.length ? `<ul class="legenda">${Z.map(z => `<li class="${z}">${ZONE[z]}</li>`).join("")}</ul>` : ""}<p class="nota">Tocca una squadra per vedere il suo cammino.${tot ? "" : " Questa classifica conta solo le partite scelte, senza penalizzazioni."}</p>
      ${tot && pen.length ? `<p class="nota">${pen.map(([k, n]) => `${e(nome(k))}: ${Math.abs(n)} ${Math.abs(n) === 1 ? "punto" : "punti"} di ${n < 0 ? "penalizzazione" : "aggiunta"}`).join(". ")}.</p>` : ""}`;
  },
  marcatori() {
    const sq = [...new Set(D.marcatori.map(r => r[1]))].sort((a, b) => a.localeCompare(b)), cod = n => Object.keys(D.squadre).find(k => D.squadre[k] === n) || "";
    if (filtro && !sq.includes(filtro)) filtro = "";
    let pos = 0, prima = null;
    const R = D.marcatori.map((r, i) => { if (r[2] !== prima) { pos = i + 1; prima = r[2]; } return [pos, r]; }).filter(x => !filtro || x[1][1] === filtro);
    return `<h2>Marcatori del campionato</h2><div class="scelta"><select id="filtro" aria-label="Squadra"><option value="">Tutte le squadre</option>${sq.map(n => `<option ${n === filtro ? "selected" : ""}>${e(n)}</option>`).join("")}</select></div>
      <table><thead><tr><th></th><th class="n">Giocatore</th><th class="n">Squadra</th><th>Gol</th><th>Rig.</th></tr></thead><tbody>${R.map(([p, r]) => `<tr class="${r[1] === nome("CAM") ? "noi" : ""}"><td>${p}</td><td class="n">${gioc(cod(r[1]), r[0])}</td><td class="n">${club(cod(r[1]), r[1])}</td><td class="p">${+r[2]}</td><td>${+r[3] || ""}</td></tr>`).join("")}</tbody></table>`;
  },
  coppa() {
    if (!D.coppa.length) return `<p class="vuoto">La coppa non è ancora iniziata.</p>`;
    return D.coppa.map((T, i) => ({T, i})).reverse().map(({T, i}) => `<h2>${e(T.n)}</h2>${T.g.map((c, j) => { const s = (x, n) => x ? e(x.split("-")[n]) : "";
      const r = (n, l) => `<div class="${c.w === l ? "w" : ""}"><span>${e(n)}</span><span>${s(c.an, l)}</span><span>${s(c.ri, 1 - l)}</span><span>${c.dc ? "(" + s(c.dc, l) + ")" : ""}</span></div>`;
      return `<div class="coppia${c.noi ? " noi" : ""}">${r(c.a, 0)}${r(c.b, 1)}${(c.noi || []).length ? `<p class="due-link">${c.noi.map((x, y) => `<a href="#partita/K-${i}-${j}-${y}">Apri ${e((x.l || "la partita").toLowerCase())} ›</a>`).join("")}</p>` : ""}</div>`; }).join("")}`).join("") + `<p class="nota">In colonna: andata, ritorno e, tra parentesi, i rigori. In grassetto chi passa il turno.</p>`;
  },
  squadra() {
    const R = [["Portiere","Portieri"],["Difensore","Difensori"],["Centrocampista","Centrocampisti"],["Attaccante","Attaccanti"]];
    const viste = scelte("rosa", [["giocatori", "Giocatori"], ["cartellini", "Cartellini"]], tipoRosa);
    if (tipoRosa === "cartellini") return viste + cartellini();
    return viste + (D.rosa.every(p => p[6]) ? scelte("dove", [["tutto", "Tutto"], ["camp", "Campionato"], ["coppa", "Coppa"]], dove) : "") + `<p class="nota">Tocca un giocatore per la sua scheda. <a href="#club/CAM">Il cammino della squadra ›</a></p>` + R.map(([r, t]) => { const L = D.rosa.filter(p => p[1] === r).sort((a, b) => (+a[2] || 99) - (+b[2] || 99)); return L.length ? `<h2>${t}</h2><div class="rosa">${L.map(p => carta(p, dove)).join("")}</div>` : ""; }).join("") + `<p class="nota">${{tutto: "Presenze e gol di campionato e coppa insieme.", camp: "Solo campionato.", coppa: "Solo coppa."}[dove]}</p>`;
  },
  partita(id) {
    const g = campionato().concat(coppaNostra()).find(x => x.u === "#partita/" + id);
    if (!g) return assente;
    const viva = inCorso(g) || V && V.id === g.id && !g.r, altre = g.coppa ? coppaNostra().filter(x => x.u !== g.u && x.u.startsWith(g.u.replace(/\d+$/, ""))) : campionato().filter(x => x.u !== g.u && (x.h === g.a && x.a === g.h));
    return `${indietro}${viva ? schedaViva(V) : `<section class="gara grande"><p class="quando">${e(g.titolo)}<br>${data(g.q, true)}${g.o ? " alle " + e(g.o) : ""}</p><div class="sfida"><div>${stemma(g.h, 84)}${club(g.h, g.nh)}</div><div class="ris${g.r ? "" : " poi"}">${g.r ? e(g.r) : "contro"}</div><div>${stemma(g.a, 84)}${club(g.a, g.na)}</div></div>${g.t ? '<p class="quando">Risultato a tavolino</p>' : ""}</section>`}
      ${g.r && !g.t ? `<h2>Marcatori</h2>${g.m && g.m.length ? gol(g).replace('class="gol"', 'class="gol grandi"') : `<p class="vuoto">${g.r === "0-0" ? "Nessun gol." : "Marcatori non ancora inseriti."}</p>`}` : ""}
      ${g.coppa ? "" : confronto(g)}
      ${altre.length ? `<h2>${g.coppa ? "L'altra partita" : altre[0].q < g.q ? "All'andata" : "Al ritorno"}</h2>${altre.map(x => riga(x, `${e(x.titolo)}, ${data(x.q)}`)).join("")}` : ""}
      ${g.coppa ? "" : `<p class="spazio"><button data-vai="${g.d}">Tutta la ${g.d}ª giornata</button></p>`}`;
  },
  club(k) {
    const r = D.classifica.find(x => x[0] === k);
    if (!r) return assente;
    const P = giocate(k), tutte = campionato().filter(g => g.h === k || g.a === k).sort(perData), pross = tutte.find(g => !g.r && g.q >= oggi()) || tutte.find(g => !g.r);
    const parte = L => { const c = {V: 0, N: 0, P: 0}; L.forEach(g => c[esito(g, k)]++); return `${c.V} vinte, ${c.N} pari, ${c.P} perse`; };
    const gm = new Map(); P.forEach(g => (g.m || []).forEach(x => { if (g[x[0]] === k && x[2] !== "a" && !senza(x[1])) gm.set(x[1], (gm.get(x[1]) || 0) + 1); }));
    const B = [...gm].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])), noG = P.filter(g => numeri(g.r)[g.h === k ? 1 : 0] === 0).length;
    return `${indietro}<div class="capo">${stemma(k, 84)}<div><h2>${e(nome(k))}</h2><p>${posto(k)}° posto, ${+r[1]} punti</p></div></div>
      ${tessere([["Giocate", +r[2]], ["Gol fatti", +r[6]], ["Gol subiti", +r[7]], ["Partite senza subire gol", noG]])}
      <table class="parti"><tbody><tr><th>In casa</th><td>${parte(P.filter(g => g.h === k))}</td></tr><tr><th>Fuori</th><td>${parte(P.filter(g => g.a === k))}</td></tr></tbody></table>
      ${P.length ? `<h2>Il cammino</h2>${pallini(P, k)}<p class="nota">Dalla prima all'ultima giocata. Tocca un pallino per aprire la partita.</p>` : ""}
      ${pross ? `<h2>Prossima partita</h2>${riga(pross, `${e(pross.titolo)}, ${data(pross.q)}`)}` : ""}
      ${k === "CAM" ? '<p class="spazio"><a class="tasto" href="#squadra">Tutti i giocatori</a></p>' : ""}
      ${B.length ? `<h2>Chi ha segnato</h2><table><tbody>${B.map(([n, c]) => `<tr><td class="n">${gioc(k, n)}</td><td class="p">${c}</td></tr>`).join("")}</tbody></table><p class="nota">Gol in campionato.</p>` : ""}
      ${P.length ? `<h2>Tutti i risultati</h2>${P.slice().reverse().map(g => riga(g, `${g.d}ª giornata, ${data(g.q)}`)).join("")}` : ""}`;
  },
  giocatore(k, n) {
    const p = k === "CAM" && D.rosa.find(x => x[0] === n), m = D.marcatori.find(x => x[0] === n && x[1] === nome(k)), L = golDi(k, n);
    if (!p && !m && !L.length || !D.squadre[k]) return assente;
    const pos = m ? D.marcatori.findIndex(x => x[2] === m[2]) + 1 : 0, por = p && p[1] === "Portiere", x = p && p[6];
    const camp = L.filter(y => !y.g.coppa).reduce((s, y) => s + y.L.length, 0), media = p && +p[3] ? (p[4] / p[3]).toLocaleString("it-IT", {maximumFractionDigits: 2}) : "";
    const una = (c, g) => `${c} ${c === 1 ? "gol" : "gol"}${g.filter(y => y[2] === "r").length ? ` (${g.filter(y => y[2] === "r").length} su rigore)` : ""}`;
    return `${indietro}<div class="capo">${p && p[2] ? `<span class="maglia">${e(p[2])}</span>` : stemma(k, 84)}<div><h2>${e(n)}</h2><p>${p ? e(p[1]) + ", " : ""}${club(k)}</p></div></div>
      ${p ? tessere([["Presenze", +p[3]], x && ["Da titolare", +x[6]], !por && ["Gol", +p[4]], ["Assist", +p[5]], !por && +p[4] && ["Gol a partita", media], por && x && ["Partite senza subire gol", +x[7]], x && x.length > 8 && ["Cartellini gialli", cart(0, x[8] + x[10])], x && x.length > 8 && ["Cartellini rossi", cart(1, x[9] + x[11])]]) : tessere([["Gol in campionato", m ? +m[2] : camp], m && ["Su rigore", +m[3]], pos && ["Posto tra i marcatori", pos + "°"]])}
      ${x ? `<table class="divisa"><thead><tr><th class="n"></th><th>Presenze</th>${por ? "" : "<th>Gol</th>"}<th>Assist</th>${x.length > 8 ? `<th>${cart(0, "")}</th><th>${cart(1, "")}</th>` : ""}</tr></thead><tbody><tr class="rc"><td class="n">Campionato</td><td>${+x[0]}</td>${por ? "" : `<td>${+x[1]}</td>`}<td>${+x[2]}</td>${x.length > 8 ? `<td>${+x[8]}</td><td>${+x[9]}</td>` : ""}</tr><tr class="rk"><td class="n">Coppa</td><td>${+x[3]}</td>${por ? "" : `<td>${+x[4]}</td>`}<td>${+x[5]}</td>${x.length > 8 ? `<td>${+x[10]}</td><td>${+x[11]}</td>` : ""}</tr></tbody></table>` : ""}
      ${p && pos ? `<p>${pos}° tra i marcatori del campionato con ${+m[2]} gol.</p>` : ""}
      ${L.length ? `<h2>Partite in cui ha segnato</h2>${L.map(y => riga(y.g, sotto(y.g, una(y.L.length, y.L)))).join("")}` : ""}
      ${p && (p[7] || []).length ? `<h2>Cartellini, partita per partita</h2>${p[7].map(c => ({c, g: nostre().find(g => g.q === c[0] && !!g.coppa === !!c[3])})).filter(y => y.g).sort((a, b) => perData(b.g, a.g)).map(({c, g}) => riga(g, sotto(g, [+c[1] && cart(0, c[1] > 1 ? "×" + +c[1] : ""), +c[2] && cart(1, "")].filter(Boolean).join(" ")))).join("")}` : ""}`;
  }
};
const MADRE = {partita: "calendario", club: "classifica", giocatore: "marcatori"};
function carta(p, c) {
  const x = p[6], [q, g] = x && c === "camp" ? [x[0], x[1]] : x && c === "coppa" ? [x[3], x[4]] : [p[3], p[4]];
  return `<a class="carta" href="${e(urlG("CAM", p[0]))}"><b>${e(p[2]) || "·"}</b><span>${e(p[0])}<small>${+q} ${+q === 1 ? "presenza" : "presenze"}${p[1] !== "Portiere" && +g ? `, ${+g} gol` : ""}</small></span></a>`;
}
function cartellini() {
  if (!D.rosa.some(p => p[6] && p[6].length > 8)) return '<p class="vuoto">I cartellini compaiono dopo il prossimo aggiornamento dal gestionale.</p>';
  const L = D.rosa.filter(p => p[6] && p[6].length > 8).map(p => ({p, c: p[6].slice(8).map(Number)})).filter(r => r.c.some(Boolean)).sort((a, b) => (b.c[0] + b.c[2]) - (a.c[0] + a.c[2]) || (b.c[1] + b.c[3]) - (a.c[1] + a.c[3]) || a.p[0].localeCompare(b.p[0]));
  const T = [0, 1, 2, 3].map(i => L.reduce((s, r) => s + r.c[i], 0)), cella = (n, k) => `<td class="${k}${n ? " p" : " zero"}">${n}</td>`, G = cart(0, ""), R = cart(1, "");
  return `<h2>Cartellini</h2>${tessere([["Gialli in campionato", cart(0, T[0])], ["Rossi in campionato", cart(1, T[1])], ["Gialli in coppa", cart(0, T[2])], ["Rossi in coppa", cart(1, T[3])]])}
    ${L.length ? `<table class="cartellini"><thead><tr><th class="n" rowspan="2">Giocatore</th><th class="gc" colspan="2" scope="colgroup">Campionato</th><th class="gk" colspan="2" scope="colgroup">Coppa</th></tr><tr><th>${G}</th><th>${R}</th><th>${G}</th><th>${R}</th></tr></thead><tbody>${L.map(({p, c}) => `<tr><td class="n">${gioc("CAM", p[0])}</td>${cella(c[0], "cc")}${cella(c[1], "cc")}${cella(c[2], "ck")}${cella(c[3], "ck")}</tr>`).join("")}</tbody></table><p class="nota">Tocca un giocatore per vedere in quali partite. Contano solo i giocatori oggi in rosa.</p>` : '<p class="vuoto">Nessun cartellino.</p>'}`;
}
function mostra(su, alto) {
  if (!D) return;
  const parti = location.hash.slice(1).split("/").map(x => { try { return decodeURIComponent(x); } catch { return ""; } }), k = Object.hasOwn(pagine, parti[0]) ? parti[0] : "home";
  const voce = k === "giocatore" && parti[1] === "CAM" ? "squadra" : MADRE[k] || k;
  document.querySelectorAll("nav a").forEach(a => { if (a.hash === "#" + voce) { a.setAttribute("aria-current", "page"); if (su) { const n = a.parentElement; n.scrollLeft = a.offsetLeft - n.offsetLeft - (n.clientWidth - a.offsetWidth) / 2; } } else a.removeAttribute("aria-current"); });
  $("#pagina").innerHTML = pagine[k](...parti.slice(1));
  $("#stagione").textContent = "Promozione, girone B, stagione " + D.stagione;
  $("#quando").textContent = D.quando ? "Aggiornato il " + new Date(D.quando).toLocaleString("it-IT", {day:"numeric", month:"long", hour:"2-digit", minute:"2-digit"}) : "";
  if (su) scrollTo(0, alto || 0);
}
// Diretta scritta dal gestionale, finché non c'è il risultato ufficiale.
function viva(x) {
  const prima = D; D = x;
  try {
    const L = [];
    if (x.live) L.push({...x.live, t: x.quando});
    return L.filter(l => { const eta = Date.now() - new Date(l.t); return ["1", "I", "2", "F"].includes(l.f) && eta < (l.f === "F" ? 48 : 3) * 36e5 && !nostre().some(g => g.r && (g.id === l.id || g.q === l.q)); }).sort((a, b) => a.t < b.t ? 1 : -1)[0] || null;
  } finally { D = prima; }
}
const FASI = {1: "Primo tempo", I: "Intervallo", 2: "Secondo tempo"};
const schedaViva = l => { const c = k => l.m.filter(y => y[0] === k).length; return `<h2>${l.f === "F" ? "Partita finita" : "Si sta giocando"}</h2><section class="gara viva"><p class="quando">${l.f === "F" ? "" : "<b>In diretta</b>"}${e(l.titolo)}${FASI[l.f] ? ", " + FASI[l.f].toLowerCase() : ""}</p><div class="sfida"><div>${stemma(l.h, 64)}${club(l.h, l.nh)}</div><div class="ris">${c("h")}-${c("a")}</div><div>${stemma(l.a, 64)}${club(l.a, l.na)}</div></div>${gol(l)}<p class="ora">${l.f === "F" ? "Risultato da confermare" : "Ultimo aggiornamento alle " + new Date(l.t).toLocaleTimeString("it-IT", {hour: "2-digit", minute: "2-digit"})}</p></section>`; };
function valido(x) { return x && x.v === 1 && Array.isArray(x.giornate) && x.giornate.length && Array.isArray(x.classifica) && Array.isArray(x.marcatori) && Array.isArray(x.coppa) && Array.isArray(x.rosa) && x.squadre; }
let testo = "";
function usa(x) { if (!valido(x)) return false; const t = JSON.stringify([x, !!viva(x)]); if (t === testo) return true; const prima = !D; testo = t; D = x; V = viva(x); try { mostra(prima); } catch (err) { console.error(err); } return true; }
async function carica() {
  try { if (usa(await leggiFoglio())) return; } catch (err) { console.warn(err.message); }
  if (!D) try { usa(await (await fetch("dati.json")).json()); } catch { }
  if (!D) $("#pagina").innerHTML = '<p class="vuoto">Non riesco a caricare i dati. Controlla la connessione e riprova.</p>';
}
// Tornando indietro si ritrova il punto in cui si era.
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
pila.push({h: location.hash, y: 0});
addEventListener("scroll", () => { const u = pila[pila.length - 1]; if (u.h === location.hash) u.y = scrollY; }, {passive: true});
addEventListener("hashchange", () => {
  if (pila.length > 1 && pila[pila.length - 2].h === location.hash) pila.pop(); else pila.push({h: location.hash, y: 0});
  mostra(true, pila[pila.length - 1].y);
});
document.addEventListener("click", x => {
  const b = x.target.closest("button"); if (!b || !D) return;
  const d = b.dataset;
  if ("g" in d) { giorno = D.giornate[+d.g].d; mostra(); }
  if (d.cl) { tipoCl = d.cl; mostra(); }
  if (d.cal) { tipoCal = d.cal; mostra(); }
  if (d.rosa) { tipoRosa = d.rosa; mostra(); }
  if (d.dove) { dove = d.dove; mostra(); }
  if (d.vai) { giorno = +d.vai; tipoCal = "giornata"; location.hash = "#calendario"; }
  if ("indietro" in d) { if (pila.length > 1) history.back(); else location.hash = "#home"; }
});
document.addEventListener("change", x => { if (x.target.id === "giornata") { giorno = +x.target.value; mostra(); } if (x.target.id === "filtro") { filtro = x.target.value; mostra(); } });
document.addEventListener("visibilitychange", () => { if (!document.hidden) carica(); });
const giro = async () => { if (!document.hidden) await carica(); setTimeout(giro, V && V.f !== "F" ? 30000 : D && nostre().some(g => !g.r && g.q === oggi()) ? 60000 : 180000); };
giro();
}
