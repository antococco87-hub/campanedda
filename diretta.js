"use strict";
{
const $ = s => document.querySelector(s), M = localStorage;
const e = x => String(x ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let D = null, S = null, codice = M.getItem("cdCodice") || "", coda = [], invio = false, avviso = "", dentro = false, bozza = null;
try { coda = JSON.parse(M.getItem("cdCoda") || "[]"); } catch { }
const salva = () => { M.setItem("cdCoda", JSON.stringify(coda)); if (S) M.setItem("cdStato", JSON.stringify(S)); else M.removeItem("cdStato"); };
const oggi = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const data = q => new Date(q + "T12:00:00").toLocaleDateString("it-IT", {weekday:"long", day:"numeric", month:"long"});
const FASI = {"0":"Prima del fischio", "1":"Primo tempo", I:"Intervallo", "2":"Secondo tempo", F:"Finita"};
const PASSO = {"0":["1","Fischio d'inizio"], "1":["I","Fine primo tempo"], I:["2","Inizio secondo tempo"], "2":["F","Fine partita"]};
const MESSAGGI = {codice:"Codice sbagliato. Controllalo e riprova.", "in corso":"C'è già una diretta in corso.", "altra gara":"Un altro collaboratore ha chiuso o cambiato questa diretta.", occupato:"Un altro collaboratore sta scrivendo. Riprovo.", scrittura:"Google non ha salvato. Riprovo.", gara:"Dati della partita non validi.", richiesta:"Operazione non accettata."};

async function chiama(corpo) {
  const st = new AbortController(), t = setTimeout(() => st.abort(), 25000);
  try {
    const r = await fetch(RICEVITORE, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"}, body:JSON.stringify({codice, ...corpo}), signal:st.signal});
    return await r.json();
  } finally { clearTimeout(t); }
}
// Le azioni si applicano subito sul telefono e restano in coda finché Google non le conferma.
function locale(s, r) {
  if (r.azione === "inizia") return s && s.g.id === r.gara.id ? s : {v:1, g:r.gara, f:"0", m:[]};
  if (!s) return s;
  if (r.azione === "annulla") return null;
  s = JSON.parse(JSON.stringify(s));
  if (r.azione === "fase") s.f = r.fase;
  if (r.azione === "gol" && !s.m.some(x => x.i === r.id)) s.m.push({i:r.id, l:r.lato, n:r.nome, x:r.tipo});
  if (r.azione === "togli") s.m = s.m.filter(x => x.i !== r.id);
  return s;
}
const riapplica = s => coda.reduce(locale, s);
function fai(r) { r.gara = r.gara || {id:S.g.id}; coda.push(r); S = locale(S, r); avviso = ""; salva(); mostra(); spedisci(); }
async function spedisci() {
  if (invio || !dentro) return;
  invio = true;
  try {
    while (coda.length) {
      let r;
      try { r = await chiama(coda[0]); } catch { avviso = ""; break; }
      if (r.errore === "occupato" || r.errore === "scrittura") { avviso = MESSAGGI[r.errore]; break; }
      if (r.errore === "codice") { fuori(); break; }
      if (r.errore) { avviso = MESSAGGI[r.errore] || "Operazione non riuscita."; coda = r.errore === "in corso" || r.errore === "altra gara" ? [] : coda.slice(1); }
      else { coda.shift(); avviso = ""; }
      S = riapplica(r.stato || null); salva(); mostra();
    }
  } finally { invio = false; mostra(); }
}
function fuori() { dentro = false; codice = ""; M.removeItem("cdCodice"); avviso = MESSAGGI.codice; mostra(); }
async function aggiorna() {
  if (!dentro || invio || document.hidden) return;
  if (coda.length) return spedisci();
  try { const r = await chiama({azione:"leggi"}); if (invio || coda.length) return; if (r.errore === "codice") return fuori(); if (r.ok) { const p = JSON.stringify(S); S = r.stato; salva(); if (p !== JSON.stringify(S) && !$("#altra[open]")) mostra(); } } catch { }
}
async function entra(c) {
  codice = c; let r;
  try { r = await chiama({azione:"leggi"}); } catch { return "Google non risponde. Controlla la connessione e riprova."; }
  if (r.errore) { codice = ""; return MESSAGGI[r.errore] || "Riprova."; }
  M.setItem("cdCodice", c); S = riapplica(r.stato); dentro = true; salva(); return "";
}
function prossima() {
  if (!D) return null;
  const n = k => D.squadre[k] || k;
  for (const G of D.giornate) for (const g of G.g) if ((g.h === "CAM" || g.a === "CAM") && !g.r && g.q >= oggi()) return {id:"C" + G.d, q:g.q, h:g.h, a:g.a, nh:n(g.h), na:n(g.a), titolo:G.d + "ª giornata", o:g.o};
  return null;
}
const scaduta = () => S && (S.f === "F" || S.t && Date.now() - new Date(S.t) > 4 * 36e5);
function mostra() {
  const P = $("#pagina"), nota = avviso ? `<p class="avviso" role="alert">${e(avviso)}</p>` : "";
  if (!RICEVITORE) { P.innerHTML = '<p class="vuoto">La diretta dei collaboratori non è ancora attiva.</p>'; return; }
  if (!dentro) {
    if ($("#entra") && !avviso) return;
    P.innerHTML = `<form id="entra"><h2>Inserisci il codice</h2><p>Te lo dà il mister. Questo telefono lo ricorda.</p>${nota}<label for="cod">Codice</label><input id="cod" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="12" required><button class="forte">Entra</button></form>`; return;
  }
  const stato = coda.length ? `<p class="stato attesa" role="status">${navigator.onLine === false ? "Senza connessione" : "Invio in corso"}: ${coda.length === 1 ? "1 modifica" : coda.length + " modifiche"} da mandare. Non chiudere la pagina.</p>` : '<p class="stato" role="status">✓ Tutto inviato al sito</p>';
  if (!S || S.chiusa) {
    const g = prossima();
    P.innerHTML = `${nota}${g ? `<section class="gara"><p class="quando">${e(g.titolo)}, ${data(g.q)}${g.o ? " alle " + e(g.o) : ""}</p><div class="sfida"><div>${e(g.nh)}</div><div class="ris poi">contro</div><div>${e(g.na)}</div></div></section><button class="forte" data-f="avvia">Prepara questa diretta</button>` : '<p>Nessuna partita di campionato in calendario.</p>'}
      <details id="altra"><summary>Un'altra partita (coppa o amichevole)</summary><form id="fAltra"><label for="avv">Avversario</label><input id="avv" maxlength="40" required><label for="dove">Dove si gioca</label><select id="dove"><option value="c">In casa</option><option value="t">In trasferta</option></select><label for="tipo">Tipo</label><select id="tipo"><option>Coppa Italia</option><option>Amichevole</option></select><button class="forte">Prepara questa diretta</button></form></details>`; return;
  }
  const c = l => S.m.filter(x => x.l === l).length, noi = S.g.nh === "Campanedda" ? "h" : "a", loro = noi === "h" ? "a" : "h", p = PASSO[S.f], avv = loro === "h" ? S.g.nh : S.g.na;
  P.innerHTML = `${nota}<section class="gara"><p class="quando">${e(S.g.titolo)}, ${FASI[S.f]}</p><div class="sfida"><div>${e(S.g.nh)}</div><div class="ris">${c("h")}-${c("a")}</div><div>${e(S.g.na)}</div></div></section>${stato}
    ${S.f === "0" ? "<p>Il pubblico vede la diretta solo dopo il fischio d'inizio.</p>" : ""}
    ${S.f !== "0" && S.f !== "F" ? `<div class="due"><button class="forte verde" data-gol="${noi}">Gol Campanedda</button><button class="forte rosso" data-gol="${loro}">Gol ${e(avv)}</button></div>` : ""}
    ${p ? `<button class="forte" data-f="fase" data-v="${p[0]}">${p[1]}</button>` : `<p><b>Partita finita.</b> Il risultato resta sul sito finché il mister non salva quello ufficiale.</p><button class="forte" data-f="nuova">Prepara un'altra diretta</button>`}
    ${S.m.length ? `<h2>Gol</h2>${S.m.map((x, i) => `<div class="evento"><b>${S.m.slice(0, i + 1).filter(y => y.l === "h").length}-${S.m.slice(0, i + 1).filter(y => y.l === "a").length}</b><span>${e(x.n || "Non indicato")}${x.x === "r" ? " (rig.)" : x.x === "a" ? " (aut.)" : ""}<small>${e(x.l === "h" ? S.g.nh : S.g.na)}</small></span><button data-togli="${e(x.i)}" aria-label="Togli questo gol">Togli</button></div>`).join("")}` : ""}
    <p class="minori">${S.f === "F" ? '<button data-f="riapri">Riapri la partita</button>' : S.f !== "0" ? '<button data-f="indietro">Torna alla fase prima</button>' : ""}<button data-f="annulla">Cancella la diretta</button></p>`;
}
function dialogo(lato) {
  const noi = (S.g.nh === "Campanedda" ? "h" : "a") === lato, d = $("#scelta");
  const R = (D ? D.rosa : []).slice().sort((a, b) => (+a[2] || 99) - (+b[2] || 99));
  d.innerHTML = `<form method="dialog"><h2>${noi ? "Chi ha segnato?" : "Gol subito"}</h2><label class="spunta"><input type="checkbox" id="rig"> Su rigore</label>
    ${noi ? `<div class="nomi">${R.map(p => `<button type="button" data-n="${e(p[0])}"><b>${e(p[2])}</b> ${e(p[0])}</button>`).join("")}</div><button type="button" data-n="Avversario" data-t="a">Autogol avversario</button>` : `<label for="chi">Cognome di chi ha segnato (facoltativo)</label><input id="chi" maxlength="30" autocomplete="off"><button type="button" class="forte rosso" data-n="?">Segna il gol</button><button type="button" data-n="Campanedda" data-t="a">Autogol nostro</button>`}
    ${noi ? '<button type="button" data-n="">Non so chi</button>' : ""}<button value="no">Annulla</button></form>`;
  d.dataset.lato = lato; d.showModal();
}
const nuovoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
$("#scelta").addEventListener("click", x => {
  const b = x.target.closest("[data-n]"); if (!b) return;
  const n = b.dataset.n === "?" ? $("#chi").value.trim() : b.dataset.n, lato = $("#scelta").dataset.lato, tipo = b.dataset.t || ($("#rig").checked ? "r" : "");
  $("#scelta").close(); fai({azione:"gol", id:nuovoId(), lato, nome:n, tipo});
});
$("#scelta").addEventListener("submit", x => { if (!x.submitter || x.submitter.value !== "no") x.preventDefault(); });
document.addEventListener("click", x => {
  const b = x.target.closest("#pagina button"); if (!b) return;
  const d = b.dataset;
  if (d.gol) return dialogo(d.gol);
  if (d.togli) { if (confirm("Togliere questo gol?")) fai({azione:"togli", id:d.togli}); return; }
  if (d.f === "avvia") { const {o, ...g} = prossima(); fai({azione:"inizia", gara:g}); }
  if (d.f === "fase" && (d.v !== "F" || confirm("Chiudere la partita con questo risultato?"))) fai({azione:"fase", fase:d.v});
  if (d.f === "riapri") fai({azione:"fase", fase:"2"});
  if (d.f === "indietro") fai({azione:"fase", fase:{"1":"0", I:"1", "2":"I"}[S.f]});
  if (d.f === "annulla" && confirm("Cancellare tutta la diretta? Sparisce anche dal sito.")) fai({azione:"annulla"});
  if (d.f === "nuova") { S = {...S, chiusa:1}; mostra(); }
});
document.addEventListener("submit", async x => {
  if (x.target.id === "entra") { x.preventDefault(); const b = x.target.querySelector("button"); b.disabled = true; b.textContent = "Controllo…"; avviso = await entra($("#cod").value.trim().toUpperCase()); if (!dentro) { $("#entra").remove(); } mostra(); spedisci(); }
  if (x.target.id === "fAltra") { x.preventDefault(); const c = $("#dove").value === "c", v = $("#avv").value.trim(); fai({azione:"inizia", gara:{id:"X" + oggi() + v.slice(0, 8).replace(/[^\w]/g, ""), q:oggi(), h:c ? "CAM" : "", a:c ? "" : "CAM", nh:c ? "Campanedda" : v, na:c ? v : "Campanedda", titolo:$("#tipo").value}}); }
});
addEventListener("online", spedisci); document.addEventListener("visibilitychange", aggiorna);
setInterval(aggiorna, 15000);
(async () => {
  if (!RICEVITORE) return mostra();
  const dati = leggiFoglio().then(r => { if (r.dati) D = r.dati; }).catch(() => {}).then(async () => { if (!D) try { D = await (await fetch("dati.json")).json(); } catch { } });
  if (codice) { const err = await entra(codice); if (err && err !== MESSAGGI.codice) { codice = M.getItem("cdCodice"); try { S = JSON.parse(M.getItem("cdStato") || "null"); } catch { } dentro = true; avviso = coda.length ? "" : err; } else if (err) { M.removeItem("cdCodice"); avviso = err; } }
  await dati; mostra(); spedisci();
})();
}
