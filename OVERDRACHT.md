# Overdracht: Sudokumaker en Puzzelpret

Stand van zaken op 19 december 2026 (eerste bouwsessie: 24 november 2026).
Lees dit voordat je verder bouwt. `README.md` beschrijft het product voor gebruikers; dit document beschrijft hoe het in elkaar zit en wat er besloten is.

## In het kort

- **Sudokumaker** (`index.html`): sudoku's van 4×4, 6×6 en 9×9 in vier niveaus, met cijfers. Voor volwassenen.
- **Puzzelpret** (`kids.html`): de kinderversie voor **Evi** (5 tot 8 jaar). Plaatjes in plaats van cijfers, 4×4 en 6×6, drie niveaus (★ tot ★★★), een uiltje dat helpt, een stickerboek met een eigen kaft, en een ouderscherm dat meet of ze het weet of gokt.
- Puzzelpret heeft sinds december 2026 ook drie andere puzzels: **nonogram**, **torenpuzzel** en **logigram**, elk met eigen stickerbladzijden. Ze zitten op slot tot Evi genoeg sudoku's heeft opgelost (zie "Andere puzzels").
- Alles is statische HTML/CSS/JS zonder build-stap en zonder dependencies. Beide pagina's gebruiken dezelfde generator `sudoku.js`; Puzzelpret gebruikt daarnaast `puzzels.js`.
- De opdrachtgever is Bastiaan (de vader). Hij schrijft Nederlands; antwoord in het Nederlands.

## Waar alles staat

| Wat | Waar |
|---|---|
| Branch | `main`; werk gaat via een `claude/...`-branch en een pull request |
| Puzzelpret online | https://claude.ai/artifact/AVAazgAjGyJeGG4yeXMkPx (privé artifact van Bastiaan) |
| Sudokumaker online | https://claude.ai/artifact/RW6UevvC3q7egpsp7uVQPF (privé artifact van Bastiaan) |
| Generator | `sudoku.js` |
| Generators andere puzzels | `puzzels.js` (nonogram, torenpuzzel, logigram) |
| Kinderversie | `kids.html` (± 1900 regels: CSS, HTML en JS in één bestand) |
| Volwassenversie | `index.html` |
| Kaftplaatje | `assets/kaft-evi.webp` (72 KB) en `assets/kaft-evi.jpg` (reserve), 1000×1241 |
| Unit tests | `node test.js` (180 puzzels: uniek, geldig, juiste niveaus) en `node test-puzzels.js` (246 andere puzzels: uniek en zonder gokken op te lossen, plus 180 rekenrondjes) |
| Browsertests | `tests/e2e/` (zie de README daar) |
| Online versies klaarmaken | `python3 tools/build_artifacts.py <map>` |

## De online versies bijwerken

De artifacts krijgen bij publiceren zelf een `<head>`/`<body>`-skelet. Daarom publiceer je niet de bestanden uit de repo, maar een gestripte kopie:

1. `python3 tools/build_artifacts.py <scratchpad>/build`
2. Lees eerst de artifact (`get_artifact`/`read_artifact`/`list_files`) voor het actuele versienummer.
3. Sinds december 2026 publiceer je met `publish_files`. Die wil een `index.html` die met `<!doctype html>` begint. Zet daarom de skeletregel van de live versie (de eerste regel van `read_artifact`: `<!doctype html><html><head>…</head><body>`) voor de gestripte pagina en `\n</body></html>\n` erachter, en sla dat op als `<build>/kids/index.html` of `<build>/site/index.html`. Zo kun je ook controleren of de live versie nog gelijk is aan de vorige build (zelfde sha256 als in `list_files`).
   - Puzzelpret: `files` = `index.html`, `sudoku.js` en `puzzels.js` uit `<build>/kids/`. De kaftplaatjes (`assets/kaft-evi.webp`/`.jpg`) staan er al en blijven staan.
   - Sudokumaker: `files` = `index.html` en `sudoku.js` uit `<build>/site/`.
4. Geen `icon` meegeven bij bijwerken (de artifacts houden hun icoon: Puzzelpret "star", Sudokumaker "puzzle").
5. Let op: `kids.html` mag niets op de `<body>`-tag zetten (geen attributen). Het script haalt de tag weg; zet zulke dingen met JavaScript.
6. Controleer altijd de bovenkant van de gebouwde pagina in de browser. In december 2026 stond er twee versies lang CSS als tekst bovenaan Puzzelpret, omdat een CSS-opmerking het woord met de body-tag bevatte. Het script zoekt nu de echte `</head>`+`<body>` en stopt als de opbouw niet klopt.
7. Bastiaan (of Claude via een opmerking op de artifact) kan de online versie ook rechtstreeks aanpassen. Kijk daarom voor elke publicatie of de live versie nog gelijk is aan je vorige build. Is die anders, neem de wijzigingen dan eerst over in de repo. Zo is de canvas-sneeuw van 20 december in de repo gekomen.

Het script vervangt de onderlinge links: in de repo linken de pagina's naar `index.html`/`kids.html`, online naar elkaars artifact-URL.

## sudoku.js (generator)

- Werkt in de browser (globale `Sudoku`) en in Node (`require('./sudoku.js')`).
- API: `generate(size, level, seed)` geeft `{size, level, seed, code, boxRows, boxCols, puzzle, solution, clues, grade}`. Verder `geometry(size)` (rows/cols/boxes/units/peers), `solve`, `countSolutions`, `grade`, `parseCode`, `toText`, `CLUES`, `LEVELS`, `LEVEL_LABELS`.
- Niveaus: `makkelijk`, `gemiddeld`, `moeilijk`, `expert` (Puzzelpret gebruikt alleen de eerste drie).
- Blokken: 4×4 = 2×2, 6×6 = 2 rijen × 3 kolommen, 9×9 = 3×3.
- Werkwijze: een willekeurige oplossing maken, dan cijfers weghalen (puntsymmetrische paren) zolang de puzzel uniek blijft. Makkelijk en gemiddeld moeten met singles op te lossen blijven, moeilijk met pointing/claiming/naked pairs. Uit een aantal pogingen kiest hij de best passende puzzel.
- Deterministisch per seed: de **puzzelcode** `9-expert-482113` geeft altijd dezelfde puzzel. Wijzig je de generator, dan veranderen bestaande codes (en de opgeslagen spellen in browsers). Doe dat dus alleen bewust.

## kids.html (Puzzelpret): opbouw

Het script staat in één IIFE. De onderdelen in volgorde (zoek op de `// ----`-kopjes):

1. **Gegevens:** `THEMES` (dieren/fruit/sprookjes/kerst/cijfers), `STICKER_SETS`, `LEVEL_NAMES`, `CHEERS`.
2. **Opslag:** `settings`, `stickers`, `persist()`, `normalizeStickers()`.
3. **Zetten bijhouden (voor ouders):** `logStart`, `logPlace`, `logMove`, `logEnd`.
4. **Geluid:** WebAudio, met tonen en ruis; alleen na een tik van de gebruiker.
5. **Instellingen:** grootte/niveau kiezen start meteen een nieuwe puzzel (`requestNew` → vraagt eerst als je bezig bent).
6. **Spel:** `startGame`, `buildBoard` (DOM per blok, dus `data-index` ≠ DOM-volgorde), `render`, `tapCell`/`tapPick`, `place`, `erase`, `hint`, `afterChange`, `win`.
7. **Stickerboek:** `PAGES`, `renderBook`, `applyPages`, `flipTo` (3D-omslaan), `coverScene()` (getekende reservekaft in SVG).
8. **Plakken en feest:** `stickIt`, `pageJustFilled`, `megaParty`, `startFireworks`. Een eigen rAF-"camera" scrollt mee terwijl de sticker zweeft. Daarna bladert het boek en vliegt de sticker naar zijn plekje, midden in beeld.
9. **Ouderscherm:** `renderParent`, `openParent` (met een rekensommetje als poort), `summarize`. Heeft Evi andere puzzels gespeeld, dan komen er tabbladen (`parentTabsHtml`, `bindParentTabs`, `parentTab`): het sudokurapport plus per puzzel `altReportHtml(g)` (conclusie over de laatste 10, tabel per niveau, hartjes per puzzel, `playNotes`, `levelAdvice`, `GAME_TIPS`). Voor de sommen is er een uitgebreider rapport (`sommenReportHtml`), op basis van `rec.sums`. De instellingen en demo's staan onder de tabbladen.
10. **Start:** `boot()` en `window.claude.hot` voor live updates in de viewer.

### Kerstthema (december 2026)
- Thema `kerst`: 🎄 🎅 ⛄ 🔔 🎁 🦌. `applySeason()` zet dan `body.kerst`: sneeuw op een canvas in `#snow` met vlokken op drie dieptes (`startSnow`, stopt als het tabblad verborgen is; vóór de inhoud, `pointer-events: none`, onder de feest-lagen; uit bij "minder beweging"), een laagje sneeuw op de kaarten en het speelbord (`.kerst .card::before`) en een kerstmuts (SVG `.owl .hat`) op het uiltje.
- Bij kerst: winnen speelt `sounds.jingle()` (begin van Jingle Bells, publiek domein) en het uiltje zegt "Ho ho ho, opgelost!"; extra aanmoedigingen in `KERST_CHEERS`.
- **Alleen in de kersttijd** (`isKerstSeason()`: 1 december t/m 6 januari, Driekoningen). Daarbuiten is de knop Kerst weg en valt een opgeslagen thema `kerst` terug op `dieren`. Volgend jaar in december komt alles vanzelf terug. Zo besloten door Bastiaan ("na kerst verbergen").
- De kerstbladzijde (`pagesNow()`) is er in de kersttijd, en daarna alleen als er al kerststickers zijn: verdiende stickers verdwijnen nooit.
- Tot en met kerstavond (`isBeforeChristmas()`) tipt het uiltje bij het openen de kerstplaatjes, met een knop "Ja, kerst!" (niet als je midden in een puzzel zit of al kerst speelt).
- Test kersttijd: `node tests/e2e/seizoen-check.js <map>`. De kersttests zetten de klok op 15 december, zodat ze ook buiten de kersttijd slagen.
- **Kerststickers**: wie wint met het thema kerst krijgt een sticker uit `STICKER_SETS.kerst` (25, geen dubbele met andere sets), opgeslagen als `{s, level, size, set: 'kerst', t}`. `keyOf()` geeft dan `'kerst'`; dat is ook de laatste bladzijde in `PAGES`, met tabblad 🎄. `stickerLook()` geeft klassen en badge (❄, rood gestippeld), `pageWhat()` de naam in zinnen ("je kerstbladzijde"). Vanaf de kerstbladzijde gaan de sterren-tabbladen naar het deel waar je vandaan kwam (`kerstReturnSize`).
- Test kerststickers: `node tests/e2e/kerststickers-check.js <map>`.
- Test: `node tests/e2e/kerst-check.js <map>`.

### Bediening (zo besloten na testen)
- Eerst een leeg vakje en dan een plaatje: het plaatje komt in dat vakje.
- Eerst een plaatje: je "stempelt" het daarna op elk vakje dat je aantikt.
- De gum werkt op dezelfde twee manieren.
- "Fouten meteen laten zien" staat standaard aan. Ouders kunnen het in het ouderscherm vastzetten: `settings.mistakesLock` is `kind` (Evi mag kiezen), `aan` of `uit`. Bij `aan`/`uit` toont de knop onder de puzzel een slotje en zegt het uiltje dat papa of mama het heeft vastgezet. Omschakelen loopt via `applyShowMistakes`. Het uiltje legt dan uit waarom iets botst en laat het botsende vakje knipperen.

### Opslag in de browser (`localStorage`)
| Sleutel | Inhoud |
|---|---|
| `puzzelpret:v1` | `{settings, stickers, game, alt}`. Een sticker is `{s: emoji, level, size: 4\|6, t}`, of `{s, level, game: 'torens'\|'logigram'\|'nonogram', t}` voor de andere puzzels. `game` bevat de code en de voortgang van de sudoku, `alt` per puzzelsoort de code en de voortgang. Nieuw in `settings`: `mode`, `altLevel`, `gameLocks`, `earned`, `announced`, `nonoSeen`. |
| `puzzelpret:log` | `{games: [...]}`, de laatste 60 puzzels: `{code, size, level, start, end, solved, fb, moves}`. Een zet is `[ms sinds start, cel, waarde, soort, aantal mogelijke plaatjes, snelHerkans 0/1]`. `fb`: 1 = fouten getoond, 0 = niet, 2 = gewisseld tijdens de puzzel. |
| `puzzelpret:extra` | `{games: [...]}`, de laatste 60 andere puzzels: `{g, level, code, start, end, solved, mistakes, hints, resets}`. Bij sommen ook `sums`: per som `[soort, a, b, resultaat, foute antwoorden, ms]`, met soort `p` (erbij), `m` (eraf), `g` (gat) of `t` (vriendje van 10) en resultaat 0 (in één keer goed), 1 (na een fout) of 2 (met hulp). |
| `sudokumaker:v1` | Voortgang van de volwassenversie. |

Soorten zetten: `L` wist het, `G` gegokt (goed, maar er waren meer plaatjes mogelijk), `P` goed na eerdere fout in hetzelfde vakje, `W` fout maar past volgens de regels, `B` fout en botst, `E` gegumd, `H` hulp, `R` opnieuw begonnen. "Zeker" betekent: een naked of hidden single op het bord zoals het kind het zag.

### Stickers
- Zes sets van 25: `4-makkelijk`, `4-gemiddeld`, `4-moeilijk`, `6-makkelijk`, `6-gemiddeld`, `6-moeilijk`, plus de set `kerst` (zie Kerstthema). Geen emoji komt dubbel voor.
- **Niveau** = kleur en sterren (groen ★, blauw ★★, goud ★★★). **Grootte** = vorm: 4×4 rond, 6×6 vierkant met ronde hoeken.
- Geen herhaling: een sticker komt pas dubbel als de hele set binnen is, en nooit twee keer dezelfde achter elkaar.
- Stickers zonder niveau (uit de allereerste versie) worden bij het laden opgeruimd; dat wilde Bastiaan zo. Stickers die eerder met een 6×6-puzzel verdiend werden maar uit een 4×4-set kwamen, staan op de 4×4-bladzijden.
- **Bladzijde vol** (`pageJustFilled`, alleen bij de 25e *verschillende* sticker): `megaParty(key)` toont een schermvullend feest met vuurwerk en confetti op een canvas (`startFireworks`, ± 9 s, max. ± 3300 deeltjes), "GOED GEDAAN EVI!", fanfare en knallen. Werkt via plakken én via "Puzzel bekijken". Op een volle bladzijde staat de knop "🏆 Vol!" om het opnieuw af te spelen. In het ouderscherm staat een demoknop (`megaParty(key, true)`): die sluit eerst het ouderscherm en toont een eigen tekst, zonder stickers, uiltje-tekst of meting. Bij "minder beweging" alleen de tekst, zonder vuurwerk.
- Vermijd emoji die vierkante plaatjes zijn (🎆 🎇 🌠). Hun schaduw op een leeg plekje wordt een blok.

### Boek en kaft
- Acht bladzijden: kaft, 4×4 ★ ★★ ★★★, 6×6 ★ ★★ ★★★, kerst. Daarna drie bladzijden per open andere puzzel. Er zijn knoppen per deel (4×4 | 6×6 | puzzels) en tabbladen per niveau; bladeren kan ook door te vegen.
- De kaft is Evi's eigen plaatje (gemaakt met Gemini, met de titel "Het stickerboek van Evi" erin). De getekende SVG-kaft eronder verschijnt alleen als het plaatje niet laadt.

## Sommen (december 2026)

Evi (groep 2) vindt sommen leuk. Daarom staat er een tegel **🧮 Sommen** in Puzzelpret. Die is altijd open: `GAMES.sommen.need` is `null`, en `LOCKED_GAMES` (alleen spellen met een `need`) bepaalt het slot, het vrijspeelfeest en de ouderinstellingen.

- Generator: `generate('sommen', level, seed)` in `puzzels.js` geeft een rekenrondje van 10 sommen `{a, b, op, ans, c, missing, thing}`. Instellingen per niveau staan in `SOM_SETUP` (`tien` = aantal vriendjes van 10, `a + ? = 10`, met `tien: true` op het item):
  - ★: erbij en eraf tot 5 (6 + en 4 −), met een verhaaltje ("Er zijn 3 🐤. Er komen er 2 bij…") en plaatjes; doorgestreepte plaatjes bij eraf; knoppen 0 tot 5 met stipjes;
  - ★★: tot 10 (4 +, 4 − en 2 vriendjes van 10) in een tienveld (vijfstructuur): roze = eerste getal, blauw = erbij, doorgestreept = eraf, gestippeld = wat er mist;
  - ★★★: tot 20 met alleen cijfers (ook over de 10 heen; 3 +, 2 −), 2 sommen met een gat (9 + ? = 14), 3 vriendjes van 10 (7 + ? = 10) en hooguit één uitkomst 0. Bij Help mij verschijnen twee tienvelden onder elkaar; knoppen 0 tot 20. Het deel dat erbij komt, eraf gaat of mist, is hooguit 10. Bij een fout over de 10 heen tipt het uiltje: maak eerst de 10 vol.
  - Geen dubbele sommen in een rondje; het rondje begint altijd met een erbij-som. `'sommen'` staat achteraan in `GAMES` van `puzzels.js`, zodat de codes van de andere puzzels niet veranderden.
- Spel: `Alt.UI.sommen` in `kids.html`. Een fout geeft een tip (bijvoorbeeld "Er komen er juist bij, dus het worden er méér dan 3!") en het geprobeerde getal wordt vaag. **Help mij** werkt in twee stappen: eerst telt het uiltje mee (genummerde rondjes met tikjes), daarna wijst het het antwoord aan. Evi tikt het antwoord altijd zelf in.
- Stippen bovenaan: ⭐ = in één keer goed, ✓ = met een fout of hulp. Hartjes zoals bij de andere puzzels: fouten plus hulp.
- Stickers: `sommen-makkelijk` (eten), `sommen-gemiddeld` (voertuigen en vakantie), `sommen-moeilijk` (weer en spelletjes); vorm `.sticker.game-sommen`.
- Test: `node tests/e2e/sommen-check.js <map>`.

## Andere puzzels (december 2026)

Bastiaan vroeg om puzzels naast sudoku. Evi leest goed en mag uitgedaagd worden; daarom deze drie, die alle drie met logisch nadenken op te lossen zijn, zonder gokken.

- **Generators** in `puzzels.js` (globale `Puzzels`, ook `require`-baar): `generate(game, level, seed)`, `parseCode`, en mensachtige oplossers die controleren dat elke puzzel uniek is en zonder gokken lukt. Codes zoals `torens-moeilijk-4821`. Deterministisch per seed, net als `sudoku.js`.
  - **Torenpuzzel**: ★ 4×4 met alle 16 aanwijzingen en 3 gegeven torens; ★★ 4×4 met minder aanwijzingen (minstens 8); ★★★ 5×5 (minstens 9 aanwijzingen). Een getal aan de rand zegt hoeveel torens je vanaf daar ziet.
  - **Logigram**: ★ 3 kinderen en 1 soort (huisdier, trui of hobby); ★★ 3 kinderen en 2 soorten; ★★★ 4 kinderen en 2 soorten. Zinnen zoals "Liv of Saar zit op ⚽ voetbal." Evi vult een ✔/✘-raster in; bij een ✔ worden de rest van de rij en kolom vanzelf vaag ✘.
  - **Nonogram**: getekende plaatjes (`PICTURES`): ★ 12 plaatjes van 5×5, ★★ 11 van ongeveer 7×7, ★★★ 10 tot 10×10. Elk plaatje is met alleen de getallen op te lossen (anders krijgt het een paar vakjes cadeau). Een plaatje komt pas terug als ze alle plaatjes van dat niveau gehad heeft (`settings.nonoSeen`). Opgelost: het plaatje krijgt kleur.
- **Op slot** (`GAMES` in `kids.html`). Een puzzel gaat open als Evi genoeg sudoku's heeft opgelost, geteld met haar stickers (kerststickers tellen mee):
  - nonogram: 10 sudoku's op ★★ of moeilijker;
  - torenpuzzel: 10 sudoku's op ★★★;
  - logigram: 10 sudoku's van 6×6 op ★★ of moeilijker.
  - Als een puzzel opengaat, volgt één keer een groot feest, net zo groot als een volle bladzijde (`openUnlock` in `kids.html`, in `#unlock`). Eerst rammelt een slotje op het grijze icoon van de puzzel; na 1,2 s klikt het open (`sounds.unlock`), krijgt het icoon kleur en volgen "EVI, JE HEBT HET VERDIEND!" in springende regenboogletters, een lange fanfare (`sounds.bigFanfare`), schermvullend vuurwerk met confetti (`startFireworks(canvas)`) en 15 van de 75 nieuwe stickers. Knoppen: "Probeer het nu!" en "Straks". Bij "minder beweging" meteen open, zonder vuurwerk. In het ouderscherm staat het feest bij de demo's ("… vrijgespeeld"); de demo verandert niets. In het ouderscherm kan elke puzzel op **Vanzelf**, **Nu al open** of **Op slot** (`settings.gameLocks`).
- **Kiezen**: bovenaan de instellingen staat "Wat wil je spelen?" met een tegel per puzzel; een tegel op slot toont een balkje en "nog N". `body[data-mode]` bepaalt wat zichtbaar is (`.sudoku-only`, `.alt-only`).
- **Spel**: de controller `Alt` (zoek op `// ---- andere puzzels`) met per puzzel een `Alt.UI.<spel>` (bouwen, tekenen, hulp, uitleg). De knoppen Help mij, Opnieuw en Nieuwe puzzel en het uiltje werken net als bij sudoku. Winnen loopt via dezelfde `award()` als sudoku: hartjes, sticker, plakken.
- **Stickers**: negen eigen sets van 25 (`torens-*`, `logigram-*`, `nonogram-*`), met een eigen vorm per puzzel. Het boek heeft nu **delen** (`data-sec`): 4×4, 6×6 en een deel per open puzzel, elk met ★ ★★ ★★★.
- Tests: `node test-puzzels.js`, `node tests/e2e/puzzels-check.js <map>` (hele verloop: slot, openen, oplossen, plakken, ouderscherm) en `node tests/e2e/puzzels-moeilijk-check.js <map>` (★★★ op 360 px en op een breed scherm).

## Beslissingen en waarom

- Puzzelpret heeft **geen timer** (geen haast) en een **uiltje** in plaats van foutmeldingen.
- Na het oplossen geeft het spel **hartjes** voor hoe goed het ging (fouten plus hulp), geen sterren. Sterren betekenen overal het niveau, en twee soorten sterren was verwarrend.
- Een nieuwe puzzel krijgt duidelijke **feedback**: een schud-animatie, een geluidje, het uiltje meldt hem en de pagina scrolt naar het bord. Bastiaan vond het eerst raar dat er niets leek te gebeuren.
- **Plakken**: het scherm moet zichtbaar meebewegen. `scrollIntoView` was niet genoeg; daarom de eigen camera.
- **Ouderscherm**: Bastiaan vermoedde dat Evi meer gokt dan weet. Het scherm geeft een conclusie over de laatste 10 puzzels (≥ 70% "wist het" en ≤ 15% fout = "weet het meestal", ≥ 45% = "wisselt af", anders "gokt vaak"), opvallende dingen en tips. Het is bewust voorzichtig geformuleerd ("een aanwijzing, geen cijfer").
- Bastiaan wil dat dingen **getest worden** voordat ze online gaan: de unit tests en een browsertest per wijziging, met een screenshot om naar te kijken.

## Valkuilen

- **Artifact-viewer:** `window.print()`, `alert` en `confirm` werken daar niet. Bevestigingen zijn daarom "tik nog eens"-knoppen. Opslag in `localStorage` hoort bij één apparaat en browser.
- **Headless screenshots:** een element-screenshot van het boek toont soms de reservekaft, door de 3D-transforms. Een screenshot van de hele pagina toont het echt. Het kaftplaatje werkt wel.
- **Volgorde in de DOM:** de cellen staan per blok in de DOM. Gebruik `.cell[data-index="i"]`, niet `nth(i)`.
- In `index.html` zorgt `[hidden]{display:none!important}` ervoor dat de "bezig"-laag echt verdwijnt. Haal dat niet weg.
- **CLAUDE.md:** daarin staan afspraken over een "Regiebord" (gedeelde takenlijst in een artifact-database). Een andere sessie heeft dat bestand toegevoegd. In deze sessie is het Regiebord niet gelezen of bijgewerkt, omdat Bastiaan daar hier niet om vroeg. Vraag hem of hij dat wil.

## Open punten en ideeën

Aangeboden, maar nog niet gevraagd of gedaan:
- Evi's naam ook in de app gebruiken, bijvoorbeeld "Hallo Evi!" van het uiltje.
- Andere plaatjessets, bijvoorbeeld paarden of zeedieren.
- Opdrachten voorlezen voor als ze nog niet goed kan lezen.
- Meer puzzels naast de drie nieuwe, bijvoorbeeld een kakuro voor kinderen of een schuifpuzzel.
- Het ouderscherm heeft nog geen echte gegevens van Evi gezien. De drempels zijn getest met nagespeelde kinderen ("denker" 100%, "gokker" 6%). Zodra Bastiaan echte resultaten heeft, kun je de drempels en teksten bijstellen.
