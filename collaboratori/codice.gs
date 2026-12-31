/**
 * Riceve la diretta dei collaboratori e la scrive nella cella A14 di questo foglio.
 * Il codice di accesso NON e' scritto qui: lo crea la funzione "prepara".
 * @OnlyCurrentDoc
 */
function prepara() {
  var alfabeto = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Utilities.getUuid());
  var c = "";
  for (var i = 0; i < 8; i++) c += alfabeto.charAt(b[i] & 31);
  PropertiesService.getScriptProperties().setProperty("codice", c);
  SpreadsheetApp.getActiveSpreadsheet().getName();
  console.log("CODICE PER I COLLABORATORI: " + c);
}

function doGet() { return rispondi({ok: true, attivo: true}); }

function doPost(e) {
  var r;
  try { r = JSON.parse(e.postData.contents); } catch (x) { return rispondi({errore: "richiesta"}); }
  var P = PropertiesService.getScriptProperties(), giusto = P.getProperty("codice");
  var dato = String(r && r.codice || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!giusto || dato !== giusto) { Utilities.sleep(1500); return rispondi({errore: "codice"}); }
  var L = LockService.getScriptLock();
  try { L.waitLock(15000); } catch (x) { return rispondi({errore: "occupato"}); }
  try {
    var s = JSON.parse(P.getProperty("stato") || "null");
    if (r.azione !== "leggi") {
      var n = applica(s, r);
      if (n.errore) return rispondi({errore: n.errore, stato: s});
      s = n.stato;
      if (s) s.t = new Date().toISOString();
      SpreadsheetApp.getActiveSpreadsheet().getSheets()[0].getRange("A14").setValue(s ? "#" + JSON.stringify(s) + "#" : "");
      SpreadsheetApp.flush();
      P.setProperty("stato", JSON.stringify(s));
    }
    return rispondi({ok: true, stato: s});
  } catch (x) {
    return rispondi({errore: "scrittura"});
  } finally { L.releaseLock(); }
}

function testo(v, n) { return String(v == null ? "" : v).replace(/[<>#|\u0000-\u001f]/g, " ").trim().slice(0, n); }

function applica(s, r) {
  var a = r.azione, g = r.gara || {}, id = testo(g.id, 20);
  if (!id) return {errore: "gara"};
  if (a === "inizia") {
    if (s && s.g.id === id) return {stato: s};
    if (s && s.f !== "F" && Date.now() - new Date(s.t).getTime() < 4 * 3600e3) return {errore: "in corso"};
    if (!/^\d{4}-\d\d-\d\d$/.test(g.q) || !testo(g.nh, 40) || !testo(g.na, 40)) return {errore: "gara"};
    return {stato: {v: 1, g: {id: id, q: g.q, h: testo(g.h, 3), a: testo(g.a, 3), nh: testo(g.nh, 40), na: testo(g.na, 40), titolo: testo(g.titolo, 40)}, f: "0", m: []}};
  }
  if (!s || s.g.id !== id) return {errore: "altra gara"};
  if (a === "fase") {
    if (["0", "1", "I", "2", "F"].indexOf(r.fase) < 0) return {errore: "richiesta"};
    s.f = r.fase;
  } else if (a === "gol") {
    var i = testo(r.id, 24);
    if (!i || (r.lato !== "h" && r.lato !== "a")) return {errore: "richiesta"};
    if (!s.m.some(function (x) { return x.i === i; })) {
      if (s.m.length >= 40) return {errore: "richiesta"};
      s.m.push({i: i, l: r.lato, n: testo(r.nome, 30), x: r.tipo === "r" || r.tipo === "a" ? r.tipo : ""});
    }
  } else if (a === "togli") {
    s.m = s.m.filter(function (x) { return x.i !== r.id; });
  } else if (a === "annulla") {
    return {stato: null};
  } else return {errore: "richiesta"};
  return {stato: s};
}

function rispondi(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
