# Browsertests (Playwright)

Losse scripts die Puzzelpret (`kids.html`) in headless Chromium doorspelen. Playwright en Chromium
staan klaar in de cloudomgeving (`require('playwright')` werkt overal; niet opnieuw installeren).

Draaien vanuit de root van de repository, met een map voor screenshots:

    node tests/e2e/parent-check.js /tmp/shots   # ouderscherm: "denker" vs "gokker"
    node tests/e2e/split-check.js /tmp/shots    # stickers 4x4/6x6, plakken, tabbladen, migratie
    node tests/e2e/follow-check.js /tmp/shots   # camera volgt de sticker tijdens het plakken
    node tests/e2e/fullpage-check.js /tmp/shots # bladzijde vol: vuurwerk, Vol-knop, geen feest bij dubbele sticker
    node tests/e2e/demo-check.js /tmp/shots     # demoknop in het ouderscherm, zonder stickers toe te voegen
    node tests/e2e/lock-check.js /tmp/shots     # ouderinstelling 'Fouten meteen laten zien': kiezen / altijd aan / altijd uit
    node tests/e2e/kerst-check.js /tmp/shots    # kerstthema: decembertip, sneeuw, kerstmuts, Jingle Bells-tekst bij winnen
    node tests/e2e/kerststickers-check.js /tmp/shots # kerststickers: kerstbladzijde, 🎄-tabblad, opslag, feest bij volle bladzijde
    node tests/e2e/puzzels-check.js /tmp/shots  # andere puzzels: slot, openen, nonogram/logigram/torens oplossen, stickers, ouderscherm
    node tests/e2e/puzzels-moeilijk-check.js /tmp/shots # andere puzzels op ★★★: past op 360 px en breed scherm, op te lossen met Help mij
    node tests/e2e/vrijspeelfeest-check.js /tmp/shots # vrijspeelfeest: slot rammelt en springt open, vuurwerk, past op 360×640, minder beweging, demo in ouderscherm
    node tests/e2e/boek-kop-check.js /tmp/shots # kop van elke stickerbladzijde netjes op 320/360/390/768 px (teller op één regel)
    node tests/e2e/sommen-check.js /tmp/shots   # sommen: tegel open, ★ plaatjes, ★★ tienveld, ★★★ gat, fout → tip, Help mij, sticker, herladen, ouderscherm
    node tests/e2e/rapport-check.js /tmp/shots  # ouderscherm: tabbladen, rapport sommen (typische fouten), torenpuzzel, te weinig gegevens, echt rondje vastgelegd
    node tests/e2e/seizoen-check.js /tmp/shots  # kersttijd: kerst alleen van 1 december t/m 6 januari, kerstbladzijde blijft als er stickers zijn

Elk script print zijn bevindingen en `errors []` als er geen paginafouten waren.
Let op: een *element*-screenshot van `#book` laat in headless soms de getekende reservekaft zien
in plaats van het kaftplaatje (3D-transforms). Gebruik dan een screenshot van de hele pagina.
