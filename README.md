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

Pełny opis sterowania i zasad jest też w grze: przycisk **INSTRUKCJA** w prawym dolnym rogu ekranu startowego (dwie zakładki – STEROWANIE i ZASADY – każda mieści się na ekranie bez przewijania; na dole planszy jest przycisk GRAJ).

| | Komputer | Dotyk |
|---|---|---|
| Ruch | WSAD / strzałki | joystick (prawy dolny róg) |
| Grzmotanie kur | SPACJA / Enter / E | okrągły przycisk (lewy dolny róg) |
| KUKURYKU | C / Q | żółty przycisk nad GRZMOT (odnawia się 15 s) |
| SKOK | J / X / Shift | niebieski przycisk obok GRZMOT |
| Pełny ekran | ⛶ w HUD (włącza się sam po kliknięciu GRAJ) | |
| Ucieczka z akcji | dowolny ruch | ruch joystickiem |
| Karcer | szybko klikaj SPACJĘ | szybko stukaj przycisk |
| Pauza | Esc / P | ⏸ |

## Etapy

- **Etap 1** – pierwsze podwórko (`bg_farm.png`). Kończy się, gdy obsłużysz **3 kury**. Lisa jeszcze nie ma. Postęp widać w HUD („ETAP 1 · 🐔 2/3”).
- Po osiągnięciu celu pojawia się plansza końca etapu: mały napis „ETAP N UKOŃCZONY”, duży hasłowy tytuł z krótkim tekstem (`clear` etapu w `LEVELS`), statystyki i zapowiedź kolejnego etapu z obrazkiem (`preview`) oraz przycisk **DALEJ** (albo SPACJA / Enter). Punkty, serduszka i statystyki przechodzą dalej. Tytuły: etap 1 „PODWÓRKO ZALICZONE!”, etap 2 „LIS PRZEGONIONY!”, etap 3 „KRÓL OBEJŚCIA!”.
- **Etap 2** – to samo podwórko co etap 1. Pojawia się **lis** (pierwsza wizyta po ok. 22 s), a gospodarz od razu jest **czujniejszy**: widzi dalej i szerzej, przychodzi częściej, zostaje dłużej i trudniej go zgubić w pościgu. Cel: **7 kur** – tyle zwykle zajmuje ok. 1,5–2 minuty, więc lis zdąży zakraść się mniej więcej dwa razy.
- **Etap 3** – nowe podwórko ze stodołą, studnią i wozem (`bg_farm2.jpg`). Lis przychodzi częściej (`foxEveryK` 0,85), gospodarz jeszcze czujniejszy. Karcer stoi obok stodoły, a jego podstawa sięga tylnej granicy wybiegu, żeby nie dało się wejść za niego. Kury wychodzą z bocznych drzwi stodoły. Cel: **10 kur**. To na razie ostatni etap: po nim plansza „CIĄG DALSZY NASTĄPI” i przycisk **GRAJ DALEJ** – gra toczy się dalej bez końca, co 400 pkt nowa fala.
- Etapy opisuje tablica `LEVELS` w `config.js`. Układ planszy (stałe `FARM1`, `FARM2`: tło, granica wybiegu, przeszkody, okluzory, kurnik, karcer, gniazda, trasa gospodarza, wejścia lisa) może być wspólny dla kilku etapów; etap dodaje cel (`goalHens`), obecność i tempo lisa (`fox`, `foxFirst`, `foxEveryK`), czujność gospodarza (`vigilance`), napis końca (`clear`) i obrazek zapowiedzi (`preview`). Dopisanie kolejnego obiektu do tablicy dodaje następny etap.
- Do testów: `index.html?etap=2` (albo `?etap=3`) startuje od razu od danego etapu, a `?debug=1` rysuje granice wybiegu, kolizje i okluzory.

## Zasady

1. Na wybiegu losowo rozstawione są puste gniazda (część w ustronnych miejscach). Z kurnika co chwilę wychodzi kura (brązowa albo biała), po drodze dziobie ziarno, idzie do wolnego gniazda i siada na nim (nad nią pojawia się ♥).
2. Podejdź do niej i włącz akcję specjalną. Trwa ona ok. 2,5 s. Kura zrywa się z gniazda, a w gnieździe zostają jajka. Po chwili jajka się trzęsą, wyskakują z gniazda, pękają (kurczak w skorupce) i wybiegają z nich kurczaki (punkty!). Dotknięcie biegającego kurczaka daje bonus.
3. **SKOK** – kogut przeskakuje niskie przeszkody (taczka, koryta, balie, kamienie; flaga `jumpable` w `OBSTACLES`). W locie gospodarz go nie złapie. Stogu siana, karceru i płotu nie przeskoczy.
4. **Lis** (od etapu 2) zakrada się zza płotu, gdy gospodarza nie ma w obejściu: przeskakuje płot, skrada się do kury na gnieździe, porywa ją w pysku i ucieka z powrotem za płot. KUKURYKU z bliska (`foxScareDist`) przegania lisa – puszcza kurę, a gracz dostaje punkty. Gdy wraca gospodarz, lis też ucieka. Miejsca wejścia lisa są w `foxGates` etapu (`LEVELS` w `config.js`).
5. **Wibracje:** GRZMOT wibruje telefonem przez cały czas akcji (Android; iPhone nie obsługuje wibracji ze stron WWW). Wyłączysz to w `TUNING.vibrate`.
6. **KUKURYKU!** Kogut pieje z zachwytu: kury w zasięgu podskakują, siedzące czekają dłużej, a idące biegną szybciej do gniazda najbliżej koguta. Z kurnika od razu wybiega nowa kura. Ale uwaga: gospodarz na wybiegu słyszy pianie i idzie sprawdzić, co się dzieje.
7. Co kilkanaście sekund na wybieg wchodzi **gospodarz**. Ma stożek wzroku (żółty). Jeśli przyłapie cię w trakcie akcji, zaczyna się pościg (stożek robi się czerwony, nad głową pojawia się „!”).
8. Uciekaj i kluczyj. Stóg siana, taczka i karcer zasłaniają widok. Po ok. 7,5 s albo po ok. 2,8 s bez kontaktu wzrokowego gospodarz odpuszcza.
9. Złapany kogut ląduje w **karcerze**. Klikaj, żeby szybciej się wyrwać.
10. **Życia = 3 serduszka** u góry ekranu. Serduszko pęka na pół, gdy kogut trafi do karceru albo lis ucieknie z kurą za płot (dopóki lis jest na podwórku, kurę można jeszcze uratować). Pęknięciu towarzyszy trzask (`_crack` w `SoundManager`), lekkie drżenie ekranu, wibracja telefonu i animacja rozłupania. Po 3 pęknięciach gra się kończy.
11. Po ukończeniu ostatniego etapu co 400 punktów zaczyna się nowa **fala**: dodatkowe gniazdo, więcej kur, częstsze wizyty, szybszy i bardziej czujny gospodarz.
12. Kura, która za długo czeka na gnieździe, obraża się i wraca do kurnika (♥ zaczyna migać na pomarańczowo).

## Struktura projektu

```
index.html          – strona, warstwa UI (HUD, joystick, ekrany)
css/style.css       – komiksowy wygląd interfejsu, skalowanie 16:9
lib/pixi.min.js     – PixiJS 7.4 (lokalnie, działa offline)
assets/             – grafiki (podmieniaj śmiało), assets/sfx/ – dźwięki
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
  Fox.js            – lis (wizyty pod nieobecność gospodarza, skradanie, porywanie kur, ucieczka)
  Farmer.js         – gospodarz (obchód, sypanie ziarna, stożek wzroku, pościg, niesienie do karceru)
  Particles.js      – kurz, pióra, serduszka, gwiazdki, pot, ziarno, skorupki
  SoundManager.js   – dźwięki: pliki + proceduralne SFX (Web Audio), kanał głosów bez nakładania
  Input.js          – klawiatura + wirtualny joystick
  UI.js             – HUD, przyciski, toasty, ekrany
```

## Podmiana grafik

Wrzuć pliki PNG (z przezroczystym tłem) do `assets/` pod tymi nazwami:

| Plik | Co to jest |
|---|---|
| `splash.png` | ekran tytułowy (16:9) |
| `bg_farm.png` | tło wybiegu etapu 1 (16:9, gra rysuje je w 1600×900) |
| `bg_farm2.jpg` | tło wybiegu etapu 3 (podwórko ze stodołą) |
| `rooster.png` | czarny kogut |
| `hen_nest.png` | kura na gnieździe |
| `hen.png` | *(opcjonalnie)* kura w ruchu. Bez tego pliku gra wycina górę z `hen_nest.png` |
| `chick.png` | kurczak |
| `rooster_side.png` / `rooster_front.png` / `rooster_back.png` | *(opcjonalnie)* kogut bokiem (w prawo), przodem (ruch w dół), tyłem (ruch w górę) |
| `rooster_crow.png` | *(opcjonalnie)* piejący kogut (KUKURYKU) |
| `rooster_jump.png` / `rooster_fly.png` / `rooster_fly_back.png` | *(opcjonalnie)* skok: odbicie i lądowanie, lot bokiem, lot w głąb ekranu |
| `farmer_side1.png` + `farmer_side2.png` | *(opcjonalnie)* gospodarz idący bokiem, dwie klatki kroku na zmianę |
| `farmer_front.png` | *(opcjonalnie)* gospodarz idący przodem / stojący |
| `farmer_run.png` | *(opcjonalnie)* gospodarz w pościgu |
| `farmer_back1.png` + `farmer_back2.png` | *(opcjonalnie)* gospodarz idący tyłem (w górę ekranu) |
| `fox_walk/lick/sneak/crouch/crawl/run1/run2/jump/land/touchdown.png` | lis: chód, oblizywanie, skradanie, przyczajenie, pełzanie, bieg (2 klatki), skok, odbicie, przyziemienie na łapach po skoku. Wysokości kadrów w `ANIM.fox` (`hs`) |
| `hen_brown_side/front/happy/curious.png` | *(opcjonalnie)* brązowa kura: bokiem, przodem (dziobanie), trzepot, zaciekawiona pianiem |
| `hen_white_side/peck/panic/curious.png` | *(opcjonalnie)* biała kura: bokiem, dziobanie, trzepot, zaciekawiona pianiem |
| `nest_empty.png` / `nest_eggs.png` | puste gniazdo / gniazdo z jajkami |
| `egg.png` / `chick_egg.png` | jajko / kurczak w skorupce |
| `farmer.png` | gospodarz |
| `coop.png` | kurnik |
| `solitary.png` | karcer zamknięty (kogut w środku) |
| `solitary_open.png` | karcer otwarty (pusty) – brak pliku = `solitary.png` |

**Klatki animacji:** gra wybiera klatkę według kierunku ruchu (bok, przód, tył) i trybu (pościg, karmienie, zamykanie w karcerze). Kilka plików w jednym zestawie zmienia się co krok. Mapowanie jest w `ANIM` w `config.js`. Szalony `rooster.png` (rozłożone skrzydła) zostaje na akcję i chwilę złapania, a `farmer.png` (wyciągnięta ręka) na zamykanie w karcerze. Brak pliku klatki = użycie `rooster.png` / `farmer.png`.

Rozmiar plików nie ma znaczenia. Gra skaluje je do wysokości z `SIZES` w `config.js`. Grafiki postaci powinny „patrzeć” w prawo; odbicie lustrzane robi silnik. Brakujący plik zastępuje automatycznie wygenerowany placeholder.

Rodzaje kur (klatki, szansa pojawienia się, grafika na gnieździe) są w `HEN_TYPES` w `config.js`. Biała kura nie ma osobnej grafiki na gnieździe, więc gra składa ją z pustego gniazda i górnej połowy klatki bokiem.

**Zmiana tła:** jeśli wstawisz inne tło, otwórz grę z `?debug=1` i popraw w `config.js` wartości `WALK_POLY` (granica wybiegu), `OBSTACLES` (kolizje), `OCCLUDERS` (obiekty, za którymi chowają się postacie; to wycinki tła sortowane po Y), `NEST_SPOTS`, `COOP`, `SOLITARY` i `FARMER_GATE`.

## Dźwięki

**Muzyka:** `assets/music/czarny_kogut.mp3` gra w pętli na ekranie tytułowym i na planszy instrukcji, a po kliknięciu GRAJ płynnie się wycisza (w trakcie gry muzyki nie ma). Przycisk **MUZYKA** w lewym dolnym rogu ekranu tytułowego włącza i wyłącza muzykę. Na starcie gry muzyka jest zawsze wyłączona (przycisk pokazuje „MUZYKA: WYŁ.”), a pierwsze kliknięcie przycisku ją włącza i przy okazji przełącza grę na pełny ekran z obrotem do poziomu (na telefonie). Gdy muzyka gra, nad przyciskiem GRAJ! wyświetla się tekst piosenki jak w karaoke, w trzech linijkach: poprzedni wiersz, bieżący w środku (śpiewane słowa wypełniają się na żółto) i następny. Tekst przewija się dopiero 0,15 s po pierwszym słowie następnego wiersza (`KARAOKE_HOLD` w `js/UI.js`), więc koniec wiersza zostaje podświetlony do końca. Tekst i czasy słów są w `js/lyrics.js`; czasy dopasowano do nagrania rozpoznawaniem mowy, więc przy wymianie utworu trzeba je przygotować na nowo. Plik, głośność i czas wyciszania są w `MUSIC` w `config.js`. Po wyciszeniu element `<audio>` nie jest zatrzymywany, tylko gra dalej z głośnością 0: zatrzymanie go na telefonie zmienia tryb dźwięku (iPhone zaczyna respektować przełącznik wyciszenia, Android oddaje fokus audio) i efekty gry cichły albo się rwały. Kontekst audio jest też wznawiany przy każdym dotknięciu i powrocie na kartę, gdy telefon go zawiesi (powiadomienie, rozmowa).

Głosy zwierząt to pliki w `assets/sfx/`:

| Plik | Kiedy |
|---|---|
| `crow.mp3` | pianie koguta – tylko po wciśnięciu KUKURYKU |
| `hens_ambient.mp3` | ciągłe tło podwórka: spokojnie gdaczące kury, zapętlone z płynnym przejściem końca w początek |
| `cluck_excited.mp3` | gdacząca kura (akcja, obrażona kura, kura porwana przez lisa, złapany kogut) |

Te dźwięki grają na **jednym kanale**: nigdy na siebie nie nachodzą, pierwszy włączony wybrzmiewa do końca, a kolejne w tym czasie są pomijane. Wyjątkiem jest **KUKURYKU gracza** – ma pierwszeństwo i ucina bieżące gdakanie, żeby wołanie o pomoc (np. na lisa) było zawsze słychać. Spokojne kury nie są osobnymi urywkami, tylko **ciągłym tłem** (`AMBIENT` w `config.js`): narasta na starcie gry, jest głośniejsze, gdy na podwórku jest więcej kur, a gdy odzywa się głos (pianie, gdacząca kura, lis), łagodnie cichnie i płynnie wraca – nic nie urywa się do zera. Ustawienia głosów są w `VOICE_SOUNDS` w `config.js`.

Pozostałe efekty (sprężyna, bębenek, syrena, pomruki, tupot butów, kłódka…) są generowane proceduralnie. Każdy można podmienić plikiem, wpisując ścieżkę w `SFX_FILES` w `config.js` (można podać tablicę plików – gra losuje jeden), np.:

```js
alarm: 'assets/sfx/alarm.mp3',
```

## Czcionka

Napisy na przyciskach i w HUD używają komiksowego kroju **Bangers** (licencja SIL OFL 1.1, plik licencji: `assets/fonts/OFL-Bangers.txt`). Krój jest dołączony do gry, więc wygląda tak samo na każdym telefonie. Obrys napisów skaluje się z rozmiarem ekranu (`--outline` w `css/style.css`).

## Udostępnianie (GitHub Pages)

Gra to statyczna strona, więc działa na GitHub Pages bez żadnego serwera:
Settings → Pages → Build and deployment → Source: **Deploy from a branch** → Branch: `claude/stoic-mendel-tux1xe`, folder `/ (root)` → **Save**.
Po 1–2 minutach gra jest pod adresem **https://menel75-max.github.io/Black-Cock/**. Każdy push na tę gałąź aktualizuje stronę.
Plik `.nojekyll` wyłącza przetwarzanie Jekyll (pliki trafiają na stronę bez zmian).

Podgląd linku (Messenger, WhatsApp, Facebook, X): tagi Open Graph w `<head>` pliku `index.html` – tytuł, opis i miniaturka `assets/og_image.jpg` (1200×630). Ikona karty i skrótu na ekranie telefonu: `assets/favicon.png`, `icon_192.png`, `apple_touch_icon.png`. Przy zmianie adresu strony trzeba poprawić pełne adresy w `og:url` i `og:image`.

## Teledysk

Po kliknięciu **MUZYKA** na ekranie tytułowym (włączenie muzyki + pełny ekran i obrót do poziomu) odtwarza się teledysk: `assets/video/teledysk_1.mp4` i `teledysk_2.mp4` (wyciszone, podzielone na 2 pliki po ok. 25 MB). Dźwięk daje zwykła muzyka gry, a film jest do niej synchronizowany, więc tekst karaoke w filmie trzyma się śpiewu. Dopóki film się nie wczyta, widać ekran tytułowy z karaoke. Przycisk **POMIŃ** albo wyłączenie muzyki kończy film; na końcu utworu film płynnie przechodzi w ekran tytułowy. Ustawienia: `MUSIC_VIDEO` w `config.js`.

Folder `video/` zawiera teledysk do piosenki z ekranu tytułowego zrobiony w Remotion (grafiki gry + tekst karaoke). Instrukcja renderowania: `video/README.md`.
