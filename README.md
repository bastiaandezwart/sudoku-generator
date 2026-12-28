# Sudokumaker

Een sudoku-generator voor **4×4**, **6×6** en **9×9** met vier niveaus: **Makkelijk**, **Gemiddeld**, **Moeilijk** en **Expert**. Je speelt de puzzels direct in de browser. Er zijn geen afhankelijkheden en er is geen build-stap.

## Gebruiken

Open `index.html` in je browser. Dat is alles.

- Kies een grootte en een niveau en klik op **Nieuwe puzzel maken**.
- Klik op een vakje en typ een cijfer, of gebruik het cijferpaneel.
- **Notities** (toets `N`) zet potloodstreepjes. Als je een cijfer invult, verdwijnt die notitie vanzelf uit de rij, de kolom en het blok.
- **Terug** (`Ctrl+Z`), **Wissen** (`Backspace`), **Hint**, **Controleren** en **Oplossing tonen**.
- Je voortgang en de tijd worden in de browser bewaard.
- Elke puzzel heeft een code, bijvoorbeeld `9-expert-482113`. Met dezelfde code krijgt iedereen precies dezelfde puzzel. De code staat ook in de adresbalk (`index.html#9-expert-482113`).
- Afdrukken kan met `Ctrl+P`. Dan wordt alleen het rooster afgedrukt.

## Puzzelpret: de kinderversie

Open `kids.html` voor een versie voor kinderen van 5 tot 8 jaar:

- Plaatjes in plaats van cijfers: dieren, fruit, sprookjes of (van 1 december tot en met 6 januari) kerst. Cijfers kan ook. Bij kerst valt er sneeuw, draagt het uiltje een kerstmuts en klinkt Jingle Bells als je de puzzel oplost.
- Alleen 4×4 en 6×6, met de moeilijkheid in sterren (★ tot ★★★).
- Twee manieren om te spelen: tik eerst een leeg vakje en dan een plaatje, of kies eerst een plaatje en "stempel" het op de vakjes.
- Een uiltje legt uit wat er mis is ("Er staat al een 🐱 in deze rij") en moedigt aan.
- **Help mij** legt een goed plaatje neer, het liefst op een plek waar maar één plaatje past.
- Na het oplossen: confetti, 1 tot 3 hartjes (minder fouten en hulp = meer hartjes) en een sticker voor in het stickerboek.
- Is een bladzijde vol (alle 25 stickers), dan volgt een groot feest: vuurwerk, een regen van confetti en "GOED GEDAAN EVI!". Met de knop **🏆 Vol!** op die bladzijde speel je het opnieuw af. In het ouderscherm staat een demoknop om het feest alvast te bekijken.
- Elke grootte en elk niveau heeft een eigen set van 25 stickers. De kleur en de sterren tonen het niveau (groen ★, blauw ★★, goud ★★★), de vorm toont de grootte: 4×4-stickers zijn rond, 6×6-stickers vierkant met ronde hoeken. Je krijgt pas een sticker dubbel als je de hele set hebt.
- Speel je met de **kerstplaatjes**, dan verdien je kerststickers (een eigen set van 25, rood gestippeld met een ❄). Die komen op de kerstbladzijde achter in het boek, met het tabblad 🎄.
- De kaft is een eigen plaatje (`assets/kaft-evi.webp`, met `kaft-evi.jpg` als reserve). Laadt het niet, dan verschijnt een getekende kaft.
- Het stickerboek is een boekje met een kaft en zeven bladzijden: 4×4 en 6×6, elk met ★, ★★ en ★★★, en een kerstbladzijde. Met de knopjes 4×4 | 6×6 wissel je van deel; als een andere puzzel open is, komt daar een knopje bij met zijn eigen drie bladzijden. Je bladert met de pijltjes, de tabbladen of door te vegen. Op elk plekje zie je vaag de schaduw van de sticker die daar hoort. Na het oplossen tik je op **Plak in mijn boek!**: het boekje bladert naar de goede bladzijde en de sticker vliegt naar zijn plekje.
- **Sommen**: met de tegel 🧮 Sommen oefent Evi erbij en eraf. ★ tot 5 met een verhaaltje en plaatjes, ★★ tot 10 met stippen in een tienveld, ★★★ tot 20 met alleen cijfers en soms een gat (9 + ? = 14). Bij ★★ en ★★★ oefent ze ook de vriendjes van 10 (7 + ? = 10). Tien sommen goed levert een sticker op. Help mij telt eerst mee en wijst daarna het antwoord aan. De sommen zijn altijd open.
- **Meer puzzels**: naast sudoku zijn er een **nonogram** (kleur vakjes tot er een plaatje verschijnt), een **torenpuzzel** (zet torens zo dat je vanaf de rand het goede aantal ziet) en een **logigram** (ontdek met aanwijzingen wie wat heeft). Ze zitten op slot: het nonogram gaat open na 10 sudoku's op ★★ of moeilijker, de torenpuzzel na 10 op ★★★ en het logigram na 10 sudoku's van 6×6 op ★★ of moeilijker. Elke puzzel heeft drie niveaus en eigen stickerbladzijden. Speelt Evi een puzzel vrij, dan volgt een groot feest: het slotje springt open, vuurwerk, confetti en "EVI, JE HEBT HET VERDIEND!". In het ouderscherm kun je een puzzel ook meteen openzetten of op slot houden, en het feest alvast bekijken.
- Geen timer. Het geluid en het meteen tonen van fouten kun je uitzetten. In het ouderscherm kun je "Fouten meteen laten zien" vastzetten op altijd aan of altijd uit; Evi ziet dan een knopje met een slotje.

### Voor ouders: weet ze het of gokt ze?

Onderaan Puzzelpret staat **"Voor ouders: hoe gaat het?"**. Je komt erin met een rekensommetje, zodat een kind er niet zomaar in komt. Elke zet wordt ingedeeld op basis van het bord zoals het kind het op dat moment zag:

- **Wist het**: in één keer goed, op een plek waar maar één plaatje kon.
- **Gegokt**: goed, maar er waren nog meer plaatjes mogelijk. **Geprobeerd**: goed, maar pas na een fout in hetzelfde vakje.
- **Fout, botst**: het plaatje stond al in de rij, kolom of het vak. **Fout, past wel**: het mocht volgens de regels, maar was niet goed.

Het scherm geeft een conclusie over de laatste 10 puzzels, de verdeling van alle zetten, het verloop per puzzel, opvallende dingen (zoals snel opnieuw proberen na een fout, of korter nadenken bij foute zetten) en tips. Per puzzel zie je elke zet als een gekleurd bolletje. De gegevens staan alleen in de browser van het apparaat (`localStorage`, sleutel `puzzelpret:log`).

Heeft Evi ook andere puzzels gespeeld, dan staan bovenaan tabbladen: een rapport per puzzel.

- **Sommen**: elke som wordt bijgehouden. Je ziet hoeveel procent ze in één keer goed had, per soort som (erbij, eraf, over de 10, met een gat, vriendjes van 10) en per rondje. Het rapport noemt ook opvallende fouten: precies 1 ernaast (telfout), opgeteld bij een min-som, het getal achter de = gegeven bij een som met een gat. Ook staat erbij welke vriendjes van 10 ze al kent, met tips die daarbij passen.
- **Nonogram, torenpuzzel en logigram**: een conclusie over de laatste 10 puzzels (opgelost, fouten en hulp), een tabel per niveau, de hartjes per puzzel, of ze sneller wordt of minder fouten maakt, advies over het niveau en tips voor die puzzel.

## Roosters

| Grootte | Blokken | Cijfers |
|---------|---------|---------|
| 4×4     | 2×2     | 1–4     |
| 6×6     | 2 rijen × 3 kolommen | 1–6 |
| 9×9     | 3×3     | 1–9     |

## Niveaus

Elke puzzel heeft precies één oplossing. Het niveau bepaalt hoeveel cijfers er gegeven zijn en welke technieken je nodig hebt.

| Niveau    | 4×4 | 6×6 | 9×9 | Wat je nodig hebt |
|-----------|-----|-----|-----|-------------------|
| Makkelijk | 10  | 20  | 38  | Alleen *singles* (een vakje of cijfer dat nog maar op één manier kan) |
| Gemiddeld | 8   | 16  | 32  | Alleen singles, maar met minder hulp |
| Moeilijk  | 6   | 13  | 28  | Op 9×9 ook *pointing/claiming* en *naked pairs* |
| Expert    | 5   | 11  | 24  | Meer dan dat: geavanceerde technieken of vooruitdenken |

De getallen zijn het aantal gegeven cijfers.

## Hoe het werkt (`sudoku.js`)

1. Een backtracking-solver met bitmaskers vult een leeg rooster in willekeurige volgorde. Dat wordt de oplossing.
2. Daarna worden cijfers weggehaald, eerst in puntsymmetrische paren zoals in de krant. Een cijfer blijft alleen weg als de puzzel nog steeds precies één oplossing heeft. Voor Makkelijk en Gemiddeld moet de puzzel bovendien met singles op te lossen blijven, en voor Moeilijk met de technieken tot en met naked pairs.
3. Een "menselijke" solver beoordeelt het resultaat. Uit een aantal pogingen wordt de puzzel gekozen die het best bij het niveau past.

Alles hangt af van een seed. Daardoor levert een code altijd dezelfde puzzel op.

De module werkt ook in Node:

```js
const Sudoku = require('./sudoku.js');
const p = Sudoku.generate(9, 'moeilijk', 42);
console.log(Sudoku.toText(p.puzzle, 9));
```

## Tests

```sh
node test.js
node test-puzzels.js
```

De tests controleren 180 puzzels: elke puzzel moet uniek oplosbaar en geldig zijn, de niveaus moeten kloppen en dezelfde code moet dezelfde puzzel geven. `test-puzzels.js` doet hetzelfde voor 246 nonogrammen, torenpuzzels en logigrammen: uniek, en op te lossen zonder te gokken. Daarnaast controleert het 180 rekenrondjes: tien verschillende sommen, juiste antwoorden en binnen het bereik van het niveau.
