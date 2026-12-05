#!/usr/bin/env node
// Vergleicht die IDs der Spec (docs/spec/INDEX.md + docs/spec/ZUSATZ.md) mit den IDs in Testnamen.
// Aufruf: node scripts/spec-abdeckung.js [--json]
// Weitere Repos (Geschwister-Ordner) einbeziehen: SPEC_REPOS="../RepoA:../RepoB"
// ID-Präfixe anpassen: unten ID_PRAEFIXE (oder SPEC_PRAEFIXE="FA,WP,NFA,UI,ZUS").
"use strict";
const fs = require("fs");
const path = require("path");

const HAUPT = path.join(__dirname, "..");
const repos = (process.env.SPEC_REPOS || "")
  .split(":").filter(Boolean).map((r) => path.resolve(HAUPT, r)).filter((r) => fs.existsSync(r));
repos.unshift(HAUPT);

// Präfixe der Website-Planer-Spec: FA Funktion, WP WordPress, NFA nicht-funktional, UI Oberfläche, ZUS Zusatz. Regeln mit Buchstaben-Zusatz (z. B. R-11a) werden mitgezählt.
const ID_PRAEFIXE = (process.env.SPEC_PRAEFIXE || "FA,WP,NFA,UI,ZUS").split(",").map((p) => p.trim()).filter(Boolean);
const ID_RE = new RegExp(`\\b(?:${ID_PRAEFIXE.join("|")})-\\d+[a-z]?\\b`, "g");

const lies = (datei) => (fs.existsSync(datei) ? fs.readFileSync(datei, "utf8") : "");
// HTML-Kommentare (Vorlagen-Hinweise) zählen nicht als Spec
const ohneKommentare = (t) => t.replace(/<!--[\s\S]*?-->/g, "");
const specText = ohneKommentare(lies(path.join(HAUPT, "docs/spec/INDEX.md")) + "\n" + lies(path.join(HAUPT, "docs/spec/ZUSATZ.md")));
const specIds = new Set(specText.match(ID_RE) || []);

const IGNORIER = new Set(["node_modules", ".git", "dist", "release", "artefakte"]);
const TEST_DATEI = /\.(test|spec)\.(m?[jt]sx?|cjs)$/;
const TEST_AUFRUF = /\b(?:test|it|describe)(?:\.\w+)?\(\s*(["'`])([\s\S]*?)\1/g;

function* dateien(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORIER.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* dateien(p);
    else if (TEST_DATEI.test(e.name)) yield p;
  }
}

const gefunden = new Map(); // id -> [datei]
for (const repo of repos) {
  for (const datei of dateien(repo)) {
    const text = fs.readFileSync(datei, "utf8");
    for (const m of text.matchAll(TEST_AUFRUF)) {
      for (const id of m[2].match(ID_RE) || []) {
        if (!gefunden.has(id)) gefunden.set(id, []);
        gefunden.get(id).push(path.relative(path.dirname(HAUPT), datei));
      }
    }
  }
}

const sortiere = (a, b) => {
  const [pa, na] = a.split("-"), [pb, nb] = b.split("-");
  return pa === pb ? parseInt(na, 10) - parseInt(nb, 10) || na.localeCompare(nb) : pa.localeCompare(pb);
};
const fehlend = [...specIds].filter((id) => !gefunden.has(id)).sort(sortiere);
const abgedeckt = specIds.size - fehlend.length;

if (process.argv.includes("--json")) {
  console.log(JSON.stringify({ gesamt: specIds.size, abgedeckt, fehlend }, null, 2));
} else {
  console.log(`Spec-Abdeckung: ${abgedeckt}/${specIds.size} IDs haben mindestens einen Test (Repos: ${repos.map((r) => path.basename(r)).join(", ")})`);
  if (fehlend.length) console.log(`Fehlend (${fehlend.length}): ${fehlend.join(" ")}`);
  else console.log("Keine fehlenden IDs.");
}
process.exitCode = fehlend.length ? 1 : 0;
