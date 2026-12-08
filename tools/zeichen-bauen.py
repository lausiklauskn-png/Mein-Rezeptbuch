# Baut die App-Zeichen neu: Strichzeichnung der PWA auf eigenem Hintergrund, mit Abstand zum Rand.
import sys, random, math
from PIL import Image, ImageDraw, ImageFilter
art, linie, ziel, hg_quelle = sys.argv[1], sys.argv[2], sys.argv[3], (sys.argv[4] if len(sys.argv) > 4 else '')
N = 1024
def wasserfarbe(basis, flecken, saat):
    random.seed(saat); im = Image.new('RGB', (N, N), basis)
    for farbe, n, r0, r1, alpha in flecken:
        lage = Image.new('L', (N, N), 0); d = ImageDraw.Draw(lage)
        for _ in range(n):
            x, y, r = random.randint(-100, N+100), random.randint(-100, N+100), random.randint(r0, r1)
            d.ellipse((x-r, y-r, x+r, y+r), fill=alpha)
        lage = lage.filter(ImageFilter.GaussianBlur(90))
        im = Image.composite(Image.new('RGB', (N, N), farbe), im, lage)
    return im
if hg_quelle: hg = Image.open(hg_quelle).convert('RGB').resize((N, N))
else: hg = wasserfarbe((250, 230, 186), [((243, 194, 118), 16, 110, 250, 150), ((248, 214, 150), 12, 140, 300, 140), ((255, 243, 215), 9, 120, 240, 130)], 7)
L = Image.open(linie).convert('RGBA'); L = L.crop(L.getchannel('A').point(lambda a: 255 if a > 16 else 0).getbbox())
def umkreis(img):   # Radius des kleinsten Kreises um die Mitte der Zeichnung (genähert: um die Mitte des Rahmens)
    a = img.getchannel('A'); w, h = img.size; cx, cy = w/2, h/2; px = a.load(); r = 0
    for y in range(0, h, 2):
        for x in range(0, w, 2):
            if px[x, y] > 16: r = max(r, math.hypot(x-cx, y-cy))
    return r
r0 = umkreis(L)
def setze(leinwand, faktor):
    z = L.resize((round(L.width*faktor), round(L.height*faktor)), Image.LANCZOS)
    leinwand.alpha_composite(z, ((N-z.width)//2, (N-z.height)//2)); return leinwand
# Android: sichtbar sind 683 px (72 von 108 dp). Gesetzt wird nach dem Rahmen der Zeichnung, nicht nach ihrem Umkreis:
# die längere Seite füllt 56 % der Kante (573 px, 84 % des Sichtbaren; Klaus' Wahl B aus der Vorschau, 08.12.2026). Nach dem Umkreis
# (Radius 300) blieb eine breite, flache Zeichnung bei 47 % der Kante – winzig neben anderen Apps; 63 % lief in der Squircle-Maske an den Rand.
ANTEIL = float(__import__('os').environ.get('ZEICHEN_ANTEIL', '0.56'))   # zum Vergleichen überschreibbar
vg = setze(Image.new('RGBA', (N, N), (0, 0, 0, 0)), ANTEIL * N / max(L.size))
# Einzelbild (Windows, ältere Android-Starter): abgerundetes Quadrat ohne Rand, die Zeichnung füllt höchstens 76 % der Kante.
maske = Image.new('L', (N, N), 0); ImageDraw.Draw(maske).rounded_rectangle((0, 0, N-1, N-1), radius=200, fill=255)
einzeln = Image.new('RGBA', (N, N), (0, 0, 0, 0)); einzeln.paste(hg, (0, 0), maske)
einzeln = setze(einzeln, 0.76 * N / max(L.size))
hg.save(f'{ziel}/icon-background.png'); vg.save(f'{ziel}/icon-foreground.png'); einzeln.save(f'{ziel}/icon-only.png')
print(art, 'Rahmen', L.size, '→', round(ANTEIL*N), 'px (Umkreis', round(r0*ANTEIL*N/max(L.size)), 'von 341) · Einzelbild', round(0.76*N), 'px')
