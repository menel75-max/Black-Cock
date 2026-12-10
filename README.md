# 🐓 BLACK COCK

Komiksowa gra zręcznościowa 2.5D w przeglądarce (HTML5 + **PixiJS 7** + **Web Audio API**).
Steruj szalonym czarnym kogutem, odwiedzaj kury na gniazdach i nie daj się złapać gospodarzowi!

## Uruchomienie

Gra korzysta z modułów ES i tekstur WebGL, więc trzeba ją serwować przez HTTP (nie przez `file://`):

```bash
python3 -m http.server 8000
# albo: npx serve .
```

Potem otwórz <http://localhost:8000>.

Przydatne parametry URL:

| Parametr | Działanie |
|---|---|
| `?placeholders=1` | wymusza kolorowe placeholdery zamiast plików PNG |
| `?debug=1` | rysuje granice wybiegu, przeszkody i okluzory (do strojenia `config.js`) |

## Sterowanie

| | Komputer | Dotyk |
|---|---|---|
| Ruch | WSAD / strzałki | joystick (prawy dolny róg) |
| Grzmotanie kur | SPACJA / Enter / E | okrągły przycisk (lewy dolny róg) |
| KUKURYKU | C / Q | żółty przycisk nad GRZMOT (odnawia się 15 s) |
| Pełny ekran | ⛶ w HUD (włącza się sam po kliknięciu GRAJ) | |
| Ucieczka z akcji | dowolny ruch | ruch joystickiem |
| Karcer | szybko klikaj SPACJĘ | szybko stukaj przycisk |
| Pauza | Esc / P | ⏸ |

## Zasady

1. Na wybiegu losowo rozstawione są puste gniazda (część w ustronnych miejscach). Z kurnika co chwilę wychodzi kura (brązowa albo biała), po drodze dziobie ziarno, idzie do wolnego gniazda i siada na nim (nad nią pojawia się ♥).
2. Podejdź do niej i włącz akcję specjalną. Trwa ona ok. 2,5 s. Kura zrywa się z gniazda, a w gnieździe zostają jajka. Po chwili jajka się trzęsą, wyskakują z gniazda, pękają (kurczak w skorupce) i wybiegają z nich kurczaki (punkty!). Dotknięcie biegającego kurczaka daje bonus.
3. **KUKURYKU!** Kogut pieje z zachwytu: kury w zasięgu podskakują, siedzące czekają dłużej, a idące biegną szybciej do gniazda najbliżej koguta. Z kurnika od razu wybiega nowa kura. Ale uwaga: gospodarz na wybiegu słyszy pianie i idzie sprawdzić, co się dzieje.
4. Co kilkanaście sekund na wybieg wchodzi **gospodarz**. Ma stożek wzroku (żółty). Jeśli przyłapie cię w trakcie akcji, zaczyna się pościg (stożek robi się czerwony, nad głową pojawia się „!”).
5. Uciekaj i kluczyj. Stóg siana, taczka i karcer zasłaniają widok. Po ok. 7,5 s albo po ok. 2,8 s bez kontaktu wzrokowego gospodarz odpuszcza.
6. Złapany kogut ląduje w **karcerze**: tracisz życie. Klikaj, żeby szybciej się wyrwać. Po 3 odsiadkach gra się kończy.
7. Co 400 punktów zaczyna się nowa **fala**: dodatkowe gniazdo, więcej kur, częstsze wizyty, szybszy i bardziej czujny gospodarz.
8. Kura, która za długo czeka na gnieździe, obraża się i wraca do kurnika (♥ zaczyna migać na pomarańczowo).

## Struktura projektu

```
index.html          – strona, warstwa UI (HUD, joystick, ekrany)
css/style.css       – komiksowy wygląd interfejsu, skalowanie 16:9
lib/pixi.min.js     – PixiJS 7.4 (lokalnie, działa offline)
assets/             – grafiki (podmieniaj śmiało)
js/
  main.js           – punkt wejścia
  config.js         – ⚙️ WSZYSTKIE ustawienia: pliki, rozmiary, kolizje, gniazda, balans
  Game.js           – pętla gry, stany, punkty, fale, karcer
  World.js          – tło, budynki, kolizje, okluzory (Y-sorting), linia wzroku
  Entity.js         – baza postaci + animacja proceduralna (hop, squash & stretch, tilt, flip)
  Player.js         – kogut
  Hen.js            – kura brązowa/biała (wyjście → gniazdo → akcja → powrót)
  Nest.js           – gniazda i jajka (wyklucie: jajko → kurczak w skorupce → kurczak)
  Chick.js          – kurczak
  Farmer.js         – gospodarz (obchód, sypanie ziarna, stożek wzroku, pościg, niesienie do karceru)
  Particles.js      – kurz, pióra, serduszka, gwiazdki, pot, ziarno, skorupki
  SoundManager.js   – proceduralne SFX (Web Audio)
  Input.js          – klawiatura + wirtualny joystick
  UI.js             – HUD, przyciski, toasty, ekrany
```

## Podmiana grafik

Wrzuć pliki PNG (z przezroczystym tłem) do `assets/` pod tymi nazwami:

| Plik | Co to jest |
|---|---|
| `splash.png` | ekran tytułowy (16:9) |
| `bg_farm.png` | tło wybiegu (16:9, gra rysuje je w 1600×900) |
| `rooster.png` | czarny kogut |
| `hen_nest.png` | kura na gnieździe |
| `hen.png` | *(opcjonalnie)* kura w ruchu. Bez tego pliku gra wycina górę z `hen_nest.png` |
| `chick.png` | kurczak |
| `rooster_side.png` / `rooster_front.png` / `rooster_back.png` | *(opcjonalnie)* kogut bokiem (w prawo), przodem (ruch w dół), tyłem (ruch w górę) |
| `farmer_side1.png` + `farmer_side2.png` | *(opcjonalnie)* gospodarz idący bokiem, dwie klatki kroku na zmianę |
| `farmer_front.png` | *(opcjonalnie)* gospodarz idący przodem / stojący |
| `farmer_run.png` | *(opcjonalnie)* gospodarz w pościgu |
| `hen_brown_side/front/happy.png` | *(opcjonalnie)* brązowa kura: bokiem, przodem (dziobanie), zachwyt |
| `hen_white_side/peck/panic.png` | *(opcjonalnie)* biała kura: bokiem, dziobanie, trzepot |
| `nest_empty.png` / `nest_eggs.png` | puste gniazdo / gniazdo z jajkami |
| `egg.png` / `chick_egg.png` | jajko / kurczak w skorupce |
| `farmer.png` | gospodarz |
| `coop.png` | kurnik |
| `solitary.png` | karcer |

**Klatki animacji:** gra wybiera klatkę według kierunku ruchu (bok, przód, tył) i trybu (pościg, karmienie, zamykanie w karcerze). Kilka plików w jednym zestawie zmienia się co krok. Mapowanie jest w `ANIM` w `config.js`. Szalony `rooster.png` (rozłożone skrzydła) zostaje na akcję i chwilę złapania, a `farmer.png` (wyciągnięta ręka) na zamykanie w karcerze. Brak pliku klatki = użycie `rooster.png` / `farmer.png`.

Rozmiar plików nie ma znaczenia. Gra skaluje je do wysokości z `SIZES` w `config.js`. Grafiki postaci powinny „patrzeć” w prawo; odbicie lustrzane robi silnik. Brakujący plik zastępuje automatycznie wygenerowany placeholder.

Rodzaje kur (klatki, szansa pojawienia się, grafika na gnieździe) są w `HEN_TYPES` w `config.js`. Biała kura nie ma osobnej grafiki na gnieździe, więc gra składa ją z pustego gniazda i górnej połowy klatki bokiem.

**Zmiana tła:** jeśli wstawisz inne tło, otwórz grę z `?debug=1` i popraw w `config.js` wartości `WALK_POLY` (granica wybiegu), `OBSTACLES` (kolizje), `OCCLUDERS` (obiekty, za którymi chowają się postacie; to wycinki tła sortowane po Y), `NEST_SPOTS`, `COOP`, `SOLITARY` i `FARMER_GATE`.

## Podmiana dźwięków

Wszystkie dźwięki są generowane proceduralnie (pianie, gdakanie, sprężyna, bębenek, syrena, pomruki, tupot butów, kłódka…). Żeby użyć własnego pliku, wpisz ścieżkę w `SFX_FILES` w `config.js`, np.:

```js
crow: 'assets/sfx/crow.mp3',
```
