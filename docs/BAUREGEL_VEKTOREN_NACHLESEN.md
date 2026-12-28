# Bauregel: Vektoren der Bedeutungssuche → steht jetzt in Sage

Die einzige Quelle ist **Sage `docs/BAUREGEL_BEDEUTUNGSSUCHE.md` @ `77bce5d3`**:
<https://github.com/lausiklauskn-png/Sage-Protokol/blob/77bce5d360a0dee95245acdb76709a285a3b55b3/docs/BAUREGEL_BEDEUTUNGSSUCHE.md>

Sage hat sie am 28.12.2026 aus dieser Datei (Stand `bdd7bbee`) übernommen. Die frühere Fassung liegt in der Git-Geschichte.
Die Messwerte, die nur hier standen (Abgleich von 2800 Einträgen, Einbettung je Text, Abbruch mitten im Lesen), liegen in Kimhub
`forschung/messungen/kuechenkern-bedeutungssuche-2026-12.md`.

Vorbild im Code bleibt `kern/suche/vektorspeicher.mjs` (Küchen-Kern), benutzt in `neu/sinn-lesen.mjs`.
Proben hier: `tests/smoke_neu_vektoren.mjs`, `test/kern-vektorspeicher.test.js`, `tests/gegenprobe_vektoren.mjs`.
