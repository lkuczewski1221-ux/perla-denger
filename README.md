# Perła Dangerous

2D side-scrolling action-platformer w stylu retro (*Rick Dangerous* / Amiga) zbudowany w **Vanilla HTML5 Canvas + JavaScript (ES Modules)** bez żadnych zależności ani bundlera (gotowy na **GitHub Pages**). Główne postacie (**Perła** oraz **Królik Welma** w trybie 2P Co-op) i **Pudełka Ochronne/Transportowe** pochodzą z prawdziwych zdjęć z wyciętym tłem, natomiast 35 poziomów, 7 Super Bossów, Sklep Wiewiórki, Mapa Świata, Tablica Wyników oraz muzyka i SFX (Web Audio API) działają w 100% lokalnie w przeglądarce.

---

## Uruchomienie gry

### Windows (najprościej — ZERO instalacji, bez Pythona!)
Wystarczy **kliknąć dwa razy plik [`GRAJ_PERLA.bat`](GRAJ_PERLA.bat)**.
- **Nie trzeba instalować Pythona, Node.js ani żadnych dodatkowych programów** — skrypt korzysta z wbudowanego w każdy Windows PowerShell (`tools/win_server.ps1`), uruchamia lokalny serwer na `http://127.0.0.1:8765/` i sam otwiera grę w przeglądarce.
- Możesz zrobić dziecku **skrót na Pulpicie** do `GRAJ_PERLA.bat` (Prawy przycisk myszy → *Wyślij do → Pulpit (utwórz skrót)*).
- **Wskazówka:** podczas gry nie zamykaj czarnego okna w tle (zamknij je dopiero po zakończeniu zabawy).

### macOS / Linux (lub ręcznie)
Gra używa natywnych modułów ES (`type="module"`), dlatego można ją uruchomić lokalnym serwerem HTTP (lub bezpośrednio z **GitHub Pages** — wtedy nie trzeba nic uruchamiać lokalnie!):

```bash
python3 -m http.server 8000
```

Następnie otwórz w przeglądarce: `http://localhost:8000`

---

## Sterowanie (1P &amp; 2P Co-op — bez klawiatury numerycznej!)

### Gracz 1 — Perła (wspinaczka po ścianach + celowanie myszą)
| Akcja | Klawisz / Mysz |
| :--- | :--- |
| Ruch w lewo / w prawo | `A` / `D` *(w 1P także `←` / `→`)* |
| Wspinaczka po ścianach / Lot | `W` *(w 1P także `↑`)* |
| Kucanie / **Ukrycie w Pudełku** | `S` |
| Sprint | `Lewy Shift` |
| Skok / Wall-Jump / Lot (ze Skrzydłami) | `W` lub `Spacja` *(Wall-Jump: `Spacja`, w 1P także `↑`)* |
| Strzał (celowanie myszą przy LPM) | `F` lub `LPM` |
| Zmiana broni (7 slotów) | `1`–`7` lub rolka myszy (`Scroll`) |
| Rzut Kotem-Bombą / Super Granatem | `G` lub `PPM` (przytrzymaj = mocniejszy rzut) |
| Przełącz Amunicję Czosnkową (`3×` wampiry/nietoperze) | `Q` |
| Aktywuj Snak Nieśmiertelności (`6 s`) | `E` |

### Gracz 2 — Królik Welma (wyższy skok `1.35×` + podwójny skok!)
| Akcja | Klawisz |
| :--- | :--- |
| Dołączenie Co-op w trakcie gry | `Enter` |
| Ruch w lewo / w prawo | `←` / `→` |
| Skok / **Podwójny Skok** | `↑` |
| Kucanie / **Ukrycie w Pudełku** | `↓` |
| Strzał | `Prawy Shift` lub `L` |
| Rzut Kotem-Bombą / Super Granatem | `Enter` lub `K` |
| Zmiana broni (poprzednia / następna) | `,` / `.` |
| Przełącz Amunicję Czosnkową | `/` lub `M` |
| Aktywuj Snak Nieśmiertelności (`6 s`) | `U` |

### Obsługa Padów (Gamepad API — Xbox / PlayStation / Switch / USB)
| Akcja | Przycisk na Padzie (Pad 1 = Perła, Pad 2 = Welma) |
| :--- | :--- |
| Ruch / Wspinaczka / Kucanie / Pudełko / **Celowanie 360°** | Lewa gałka *(z celownikiem!)* lub D-Pad |
| Skok / Wall-Jump / Podwójny Skok | `A` / `×` (lub góra) |
| Strzał | `X` / `□` lub `R2` |
| Rzut Kotem-Bombą / Super Granatem | `B` / `○` lub `L2` |
| Zmiana broni (poprzednia / następna) | `L1` / `R1` |
| Przełącz Czosnek / Snak Nieśmiertelności | `Y` / `△` oraz `Select` / `Back` |
| Pauza / Dołącz jako P2 (na Padzie 2) | `Start` |

### Skróty globalne
| Akcja | Klawisz |
| :--- | :--- |
| Pauza / Pomoc / Restart | `P` lub `Esc` / `H` / `R` |
| Kocimiętka na żądanie (tryb Freeplay) | `C` |
| Pełny ekran (Fullscreen) | `F11` |
| Pomiń cutscenkę | `Spacja` / `Esc` / `Enter` |
| Debug: skok do areny bossa / następnego poziomu | `N` |

---

## Zawartość gry — 35 Poziomów &amp; 7 Super Bossów

Kampania podzielona jest na **7 Rozdziałów po 5 poziomów (łącznie 35 poziomów)** dostępnych na interaktywnej **Mapie Świata w stylu Angry Birds** z systemem gwiazdek (`1–3 ★`, łącznie `105 ★`). **Co piąty poziom** kończy się walką z unikalnym **SUPER BOSSEM** inspirowanym słynnymi wrogami kotów i królików z bajek i filmów:

1. **Rozdział 1 (Poziomy 1–5): Wioska** → **Poziom 5 SUPER BOSS: Hrabia Dracula** *(podatny 3× na Czosnek!)*
2. **Rozdział 2 (Poziomy 6–10): Las** → **Poziom 10 SUPER BOSS: Czarny Rycerz** *(potwór ze Scooby-Doo)*
3. **Rozdział 3 (Poziomy 11–15): Jaskinia** → **Poziom 15 SUPER BOSS: Zielone Widmo** *(zjawa ze Scooby-Doo, podatny na Czosnek)*
4. **Rozdział 4 (Poziomy 16–20): Wielkie Miasto** → **Poziom 20 SUPER BOSS: Gargamel &amp; Klakier**
5. **Rozdział 5 (Poziomy 21–25): Farma Cebulowa** → **Poziom 25 SUPER BOSS: Kapitan Cutler** *(duch nurka ze Scooby-Doo)*
6. **Rozdział 6 (Poziomy 26–30): Port Piracki** → **Poziom 30 SUPER BOSS: Elmer &amp; Tom** *(kreskówkowi łowcy)*
7. **Rozdział 7 (Poziomy 31–35): Złota Wieża** → **Poziom 35 FINAŁOWY SUPER BOSS: Król Donald Trump**

### Nowe kluczowe mechaniki
- **Sklep Wiewiórki Kryski:** dostępny po każdym poziomie oraz z Mapy Świata. Za **PKT** kupisz Paczkę Amunicji, Amunicję Czosnkową (`+15`), Snaki Nieśmiertelności (`6 s`), oraz **6 stałych ulepszeń broni** (*RPG Namierzanie*, *AK-47 Złoty Magazynek*, *Shotgun Podwójna Lufa*, *Minigun Turbo*, *Flamethrower Niebieski Płomień*, *Revolver Przebicie Pancerza*). Za **1 Skarb** kupisz **+3 Super Kocie Granaty** (`160 px`, `220 dmg` + 4 wtórne eksplozje).
- **Cebula (`OnionEnemy`) i Pudełka Ochronne (`assets/box.png`):** Cebule uwalniają żrący gaz łzawiący (`90 px`, `3.5 s`). Wciśnięcie `S` / `↓` przy Pudełku chowa bohatera, daje **100% odporności na gaz**, ukrywa przed zwykłymi wrogami i powoli leczy (`+8 HP/s`, do `40 HP/pudełko`).
- **Okna Nieśmiertelności Bossów:** przy przejściu w Fazę II (50% HP) oraz cyklicznie co ~11.5 s boss aktywuje tarczę obronną (`ODPORNY!` + dźwięk rykoszetu).
- **Tablica Wyników (`TOP 10`):** zapisywana lokalnie w `localStorage` z imieniem gracza, wynikiem, maksymalnym poziomem (`1–35`), gwiazdkami, trybem (`1P`/`2P`/`Freeplay`) i poziomem trudności.
- **Podmiana własnych grafik:** wystarczy podmienić pliki `assets/perla.png`, `assets/welma.png` lub `assets/box.png` (przezroczyste PNG) — gra wczyta je automatycznie.

---

## Zawartość gry

### 7 unikalnych map (`116×22` kafelków), rosnący poziom trudności i Bossowie
1. **Mapa 1: Wioska** — dachy stodół, płoty, piwnice z sekretami za pękniętymi ścianami (`B`).  
   - **Boss:** *Gruby Kot* (320 HP) — szarże, wysoki skok ze zgnieceniem + dwie fale uderzeniowe + okno zmęczenia.  
   - **Skarb:** *Złoty Kłębek*.
2. **Mapa 2: Las** — pionowe pnie drzew do wspinaczki, zapadające się mosty (`X`), ukryty sekretny **Flamethrower**, pająki i ogórki.  
   - **Boss:** *Wielki Ogórek* (420 HP) — salwy wybuchających mini-ogórków i przyzywanie pomocników (maks. 3 naraz).  
   - **Skarb:** *Bursztynowa Ryba*.
3. **Mapa 3: Jaskinia** — ciasne tunele, kolce naciskowe, skalne szyby, ucieczka przed toczącym się Wielkim Ogórkiem, pająki i mini-nietoperze.  
   - **Boss:** *Nietoperz* (480 HP) — lot po ósemkach, pikowanie, zrzut bomb i przyzywanie pająków (maks. 3 naraz).  
   - **Skarb:** *Kryształowy Pazurek*.
4. **Mapa 4: Wielkie Miasto** — wysokie wieżowce (skoki między dachami, wspinaczka po elewacjach), podziemne kanały z pająkami, otyłe koty, skrzydła i skarbiec.  
   - **Boss:** *Cyber-Ogórek / Król Ogórków* (650 HP) — skoki z falami uderzeniowymi, salwy mini-bomb oraz naprzemienne przyzywanie pająków i ogórków w Fazie II.  
   - **Skarb:** *Diamentowa Korona Perły*.
5. **Mapa 5: Farma Cebulowa** — silosy, pola z otyłymi kotami, mini-nietoperze, podziemna piwnica cebulowa i pościg.  
   - **Boss:** *Wielka Cebula* (740 HP) — szybkie turlanie, wybuchające cebulki zostawiające obłoki gazu łzawiącego, skoki z falami uderzeniowymi oraz przyzywanie otyłych kotów i pająków w Fazie II.  
   - **Skarb:** *Złoty Czosnek*.
6. **Mapa 6: Port Piracki** — pirackie doki, wspinaczka po masztach i linach (ze Skrzydłami w bocianim gnieździe), zapadające się trapy, armaty i pościg po pokładzie.  
   - **Boss:** *Szczur Pirat* (840 HP) — błyskawiczne szarże szablą, odbijające się kule armatnie i przyzywanie pirackiej załogi (myszy + mini-nietoperze) w Fazie II.  
   - **Skarb:** *Skrzynia Pirackiego Tuńczyka*.
7. **Mapa 7: Złota Wieża** — finałowy szturm na luksusowy wieżowiec z kompletem wrogów, pułapek, kolców, skrzydeł, tarcz i oddziałem Czarnych Szczurów.  
   - **Boss:** *Donald Trump* (980 HP) — stawianie zniszczalnych złotych murów (`B`), odbijające się złote piłki golfowe, deszcz złotych bomb z sufitu, fale uderzeniowe i ochrona wieży w Fazie II.  
   - **Skarb:** *Złoty Puchar Perły*.
- **Tryb Freeplay (Arena Treningowa / Sandbox):** zamknięta jednowidokowa arena (`32×18`) z 6 asymetrycznymi platformami, nieskończonym spawnem wrogów (limit 11), okresowymi Snakami/amunicją, wszystkimi 7 broniami, Skrzydłami, Tarczą, 2 Czarnymi Szczurami oraz **Kocimiętką na żądanie** (klawisz `C` lub przycisk na HUD).

### Arsenał (7 broni)
1. **M1911** — pistolet półautomatyczny, 18 dmg, nielimitowana amunicja (`∞`).
2. **Revolver** — 45 dmg, przebija jednego słabego wroga na wylot (ulepszenie: 3 wrogów naraz), mocny odrzut.
3. **Shotgun** — 5 śrucin w stożku (ulepszenie: 7 śrucin + większy zasięg), przeładowanie 0.75 s.
4. **AK-47** — klasyczny automat na chrupki (20 dmg, ulepszenie: Złoty Magazynek +50% i szybszy ogień).
5. **Minigun** — 10 dmg/pocisk, ekstremalna szybkostrzelność (0.05 s), ulepszenie: Turbo Silnik (brak rozkręcania).
6. **RPG** — rakieta z dymnym śladem, 95 dmg obszarowo, niszczy pęknięte ściany (`B`), ulepszenie: system namierzania.
7. **Flamethrower (sekret)** — nielimitowany stożek ognia + podpalenie DoT (ulepszenie: Niebieski Płomień).

### Poziomy trudności
- **Łatwy (`0.75x`)** — mniejsze obrażenia i HP bossów, +30% czasu reakcji pułapek, dodatkowe zapasy, pełne podpowiedzi pułapek.
- **Średni (`1.0x`)** — wartości bazowe.
- **Trudny (`1.5x`)** — wyższe obrażenia i HP bossów, mniej przedmiotów leczących, brak wizualnych podpowiedzi kolców.

---

## Struktura projektu

```text
perla-denger/
├── index.html                           # Główny widok, canvas 1024x576, menu, pauza, pomoc, wyniki
├── style.css                            # Układ pełnoekranowy 16:9, style retro i CRT
├── GRAJ_PERLA.bat                       # Uruchamiacz Windows (kliknij 2× i graj bez Pythona!)
├── README.md                            # Dokumentacja projektu i pełny dziennik zmian
├── .gitignore                           # Wykluczenia dla czystego repozytorium GitHub Pages
├── assets/
│   ├── perla.png                        # Wycięty sprite Perły (prawdziwe zdjęcie, PNG)
│   ├── welma.png                        # Wycięty sprite Królika Welmy — Gracz 2 (PNG)
│   ├── box.png                          # Wycięte pudełko ochronne/transportowe (PNG)
│   └── sprites/                         # 64 sprite'y i kafelki 16-bit Amiga (PNG)
├── tools/
│   ├── win_server.ps1                   # Wbudowany serwer HTTP dla Windows (PowerShell .NET)
│   └── process_sprites.swift            # Narzędzie do usuwania tła #FF00FF i cięcia arkuszy
└── src/
    ├── assets.js                        # Centralny loader 67 grafik PNG z fallbackiem
    ├── main.js                          # Pętla fixed-timestep 60 Hz, Co-op 2P, maszyna stanów
    ├── config.js                        # Stałe fizyki, broni, sklepu, wrogów, 14 bossów
    ├── input.js                         # Sterowanie 1P + 2P (bez klawiatury numerycznej) + mysz
    ├── camera.js                        # Kamera 2D (środek drużyny 2P, lookahead, blokada areny, shake)
    ├── audio.js                         # Syntezator retro SFX + 11 motywów muzyki chiptune
    ├── weapons.js                       # Ekwipunek 7 broni i 6 stałych ulepszeń ze Sklepu
    ├── bosses.js                        # 7 bossów klasycznych + 7 Super Bossów + okna nieśmiertelności
    ├── entities/
    │   ├── Player.js                    # Perła (P1) i Welma (P2): ruch, 2× skok, pudełka, czosnek, snaki
    │   ├── Enemy.js                     # Mysz, Ogórek, Pająk, Mini-Nietoperz, Otyły Kot, Cebula, Czarny Szczur
    │   ├── Projectile.js                # Pociski, czosnek, namierzane RPG, Koty-Bomby, Super Granaty, gaz
    │   └── Pickup.js                    # Karma, Ryba, Kocimiętka, Tarcza, Skrzydła, Czosnek, Snaki, Skarby
    ├── world/
    │   ├── Level.js                     # Parser map, kolizje, pudełka ochronne/transportowe, tła parallax
    │   ├── Trap.js                      # Kolce naciskowe, zapadające się kafelki, toczący się Ogórek
    │   └── maps.js                      # 35 poziomów kampanii (7 rozdziałów) + Freeplay Arena
    └── ui/
        ├── HUD.js                       # HUD P1 + panel P2 Welmy, pasek 7 broni, pasek Super Bossa
        ├── WorldMap.js                  # Mapa Świata w stylu Angry Birds (35 poziomów, gwiazdki)
        ├── Cutscene.js                  # Pomijalne cutscenki Intro i Transport (PERŁA EXPRESS)
        ├── Shop.js                      # Sklep Wiewiórki Kryski (PKT + Skarby)
        └── Leaderboard.js               # Trwała Tablica Wyników TOP 10 (localStorage)
```

---

## Dziennik prac (podział na sesje)

### Sesja 0 — Materiały wyjściowe i prototyp (przed wdrożeniem modułowym)
- Przygotowano dokument specyfikacji [per_a_dangerous_game_specification.md](per_a_dangerous_game_specification.md).
- Dodano zdjęcie kota `PXL_20261225_135441778.jpg`.
- Istniał jednoplikowy prototyp w `index.html` zawierający jedną komnatę (*Wioska*) bez podziału na moduły, bez wyciętego sprite'a i bez pozostałych map.

### Sesja 1 — Pełna implementacja bazy gry i wycięcie Perły ze zdjęcia
- **Sprite Perły (`assets/perla.png`):** wycięto kota ze zdjęcia `PXL_20261225_135441778.jpg` za pomocą macOS Vision (`VNGenerateForegroundInstanceMaskRequest`) do przezroczystego PNG (`192×192`), zachowując fallback pixel-art.
- **Architektura ES Modules:** rozbito projekt na moduły `src/config.js`, `src/input.js`, `src/audio.js`, `src/main.js`, `src/entities/*`, `src/world/*`, `src/ui/HUD.js` oraz `style.css` + `index.html`.
- **Mechanika bazowa:**
  - Pętla gry `60 Hz` (fixed-timestep) + `requestAnimationFrame`.
  - Perła: ruch, sprint, kucanie, skok (z coyote time i jump buffer), wspinaczka po ścianach + wall-jump, i-frames, animacje proceduralne (oddech, przechył ±8° w biegu, squash & stretch, obrót 90° na ścianie).
  - Walka i destrukcja: AK-47 (chrupki) i Koty-Bomby niszczące pęknięte ściany.
  - Przeciwnicy i pułapki: Mysz, Ogórek (rzut po paraboli), kolce naciskowe, zapadające się kafelki, toczący się Wielki Ogórek uruchamiany linką, checkpointy.
  - Przedmioty i buffy: Karma, Ryba, Kocimiętka (8 s buff + tęczowy ślad), Amunicja, Koszyk Kociąt, Skarby.
  - 4 tematyczne mapy (*Wioska*, *Las*, *Jaskinia*, *Wielkie Miasto*), 3 poziomy trudności (*Łatwy*, *Średni*, *Trudny*), HUD i proceduralne dźwięki Web Audio API.
- Zweryfikowano poprawność składni i uruchomiono testy symulacyjne wszystkich 4 map.

### Sesja 2 — Rozbudowa gry (wg `gemini-code-1798233880339.md`)
- **Większe okno, skalowanie i Kamera 2D:**
  - Zwiększono viewport do `1024×576` wypełniającego niemal całe okno przeglądarki (16:9, `pixelated`).
  - Dodano przycisk i skrót pełnego ekranu (`F11`) oraz zwijaną pomoc (`H` / `?`), usuwając stały dolny pasek instrukcji.
  - Wydzielono klasę `Camera` (`src/camera.js`) z wyprzedzeniem kierunku ruchu (*lookahead*), ograniczeniem do granic mapy/areny i trzęsieniem ekranu.
- **Rozbudowa 4 map do `116×22` kafelków + areny bossów:**
  - Przebudowano wszystkie 4 mapy w `src/world/maps.js` na wielosekcyjne poziomy z odrębną architekturą (stodoły i piwnice, wspinaczkowe pnie drzew, ciasne tunele jaskini, wieżowce i podziemne kanały), minimum 2 checkpointami, sekretami za ścianami `B` i skrzynkami z bronią.
  - Dodano zamykane żelazną bramą areny bossów na końcu każdej mapy — skarb spawnuje się dopiero po pokonaniu bossa.
  - Naprawiono przejście w *Jaskini* wykryte automatycznym testem osiągalności (flood-fill od startu przez wszystkie checkpointy do areny bossa).
- **Arsenał 6 broni (`src/weapons.js`):**
  - Zaimplementowano: **M1911** (∞), **Revolver** (przebija słabych wrogów), **Shotgun** (5 śrucin), **AK-47**, **Minigun** (rozkręcanie 0.35 s + odrzut), **RPG** (rakieta z dymem, wybuch AoE niszczący ściany `B`).
  - Dodano przełączanie `1–6` i scrollem, pasek broni w HUD, proporcjonalne uzupełnianie amunicji, unikalne sprite'y i dźwięki każdej broni oraz opcję w menu odblokowującą cały arsenał w trybie testowym.
- **Rzucane granaty (Koty-Bomby):**
  - Przerobiono Koty-Bomby (`G` / `PPM`) na granaty rzucane po paraboli z ładowaniem siły, podglądem łuku lotu i odbijaniem się od ścian/podłogi (tłumienie `0.45`).
- **Nowy wróg — Pająki (`SpiderEnemy`) i zatrucie:**
  - Dodano pająki (25 HP) poruszające się po podłodze, pionowych ścianach i sufitach (owijanie wokół narożników) oraz plujące zieloną trucizną (8 dmg + 3 dmg/s przez 3 s, zielona poświata na Perle i pasku HP).
- **4 wielofazowi Bossowie (`src/bosses.js`):**
  - Zaimplementowano *Grubego Kota*, *Wielkiego Ogórka*, *Nietoperza* i *Cyber-Ogórka (Króla Ogórków)* — każdy z telegrafowaniem ataków (≥0.5 s), Fazą II poniżej 50% HP (+25% tempa), skalowaniem pod trudność, dolnym paskiem HP w HUD i nowymi dźwiękami Web Audio.
- **Narzędzia testowe i weryfikacja:**
  - Dodano debugowy klawisz `N` (teleport przed arenę bossa / przejście do następnej mapy).
  - Przeprowadzono automatyczne testy składni, symulacji wszystkich 6 broni, rzutów bombami, wszystkich 4 bossów (Faza I → Faza II → pokonanie → pojawienie się skarbu) oraz pełnej spójności ścieżek na wszystkich 4 mapach.

### Sesja 3 — Poprawka zawieszania na bossie (Mapa 4) i audyt skoków na wszystkich 4 poziomach
- **Naprawa zawieszania się gry podczas walki z bossem (`src/main.js`, `src/bosses.js`, `src/world/Level.js`):**
  - Zidentyfikowano i naprawiono krytyczny błąd: gdy pocisk bossa (np. mini-ogórek, fala uderzeniowa lub trucizna) albo wybuch rakiety/bomby zabił Perłę przy aktywnym checkpoincie, funkcja `_handlePlayerDeath()` zerowała tablice `enemyProjectiles` / `catBombs` w trakcie trwającej po nich pętli `for`, co rzucało `TypeError` i przerywało planowanie kolejnej klatki `requestAnimationFrame` (zamrażając grę).
  - Dodano flagę `_resetThisTick` przerywającą bezpiecznie bieżący tick po śmierci/respawnie, usuwanie pocisków przed wywołaniem `explodeAt()`, bezpieczną pętlę `requestAnimationFrame` na początku klatki z obsługą błędów, synchronizację tablicy `enemies` po resecie areny oraz poprawiono wysokość spawnu przyzywanych ogórków na arenie bossów (na podłodze zamiast wewnątrz bocznych platform).
- **Audyt skoków i wspinaczki na wszystkich 4 mapach (`src/world/maps.js`):**
  - Maksymalna wysokość skoku Perły wynosi ~84 px (`2.6` kafelka), więc wszystkie platformy o skoku 3–4 kafelków zostały obniżone do komfortowych kroków max `2` kafelków (`64 px`), w tym boczne platformy na wszystkich 4 arenach bossów oraz półka ucieczkowa przed Wielkim Ogórkiem na Mapie 4.
  - Otwarto naprzemienne półki w szybach wspinaczkowych (drzewny szyb na Mapie 2 wraz z przejściem na ukrytą gałąź z Shotgunem, skalny szyb na Mapie 3 oraz wieżowiec na Mapie 4), a także odblokowano przejście pod wieżowcem na Mapie 4 i pozycję amunicji na Mapie 1.
  - Zweryfikowano wszystkie 4 mapy fizycznym testem osiągalności (wszystkie checkpointy, skrzynki z bronią, sekrety i areny bossów są w pełni osiągalne) oraz testem wielokrotnych zgonów podczas salwy bossa na Mapie 4.

### Sesja 4 — Pełna oprawa graficzna 16-bit Amiga (wg `prompty_do_grafik_per_a_dangerous.md`)
- **Centralny system sprite'ów (`src/assets.js`) i integracja w całej grze:**
  - Dodano loader `src/assets.js` wczytujący 33 pliki PNG z `assets/sprites/` (z zachowaniem fallbacków proceduralnych).
  - Podpięto grafikę PNG we wszystkich modułach renderujących: `src/bosses.js`, `src/entities/Enemy.js`, `src/entities/Projectile.js`, `src/entities/Pickup.js`, `src/weapons.js`, `src/world/Trap.js`, `src/world/Level.js`.
- **Wygenerowane grafiki 16-bit Amiga (Nano Banana) + automatyczne wycinanie tła `#FF00FF` (`tools/process_sprites.swift`):**
  - Wszystkie 4 bossy (`boss_fat_cat.png`, `boss_giant_cucumber.png`, `boss_bat.png`, `boss_cyber_cucumber.png`).
  - Wszystkie 4 skarby (`treasure_yarn.png`, `treasure_amber_fish.png`, `treasure_crystal_claw.png`, `treasure_crown.png`).
  - Apteczki, kocimiętka, kot-bomba i legowisko checkpoint (`pickup_catfood.png`, `pickup_fish.png`, `pickup_catnip.png`, `cat_bomb.png`, `checkpoint_bed.png`).
  - Kafelki i pęknięte ściany dla Wioski, Lasu i Jaskini (`tile_village.png`, `cracked_village.png`, `tile_forest.png`, `cracked_forest.png`, `tile_cave.png`, `cracked_cave.png`).
- **Uzupełnienie brakujących 14 sprite'ów po wyczerpaniu limitu Nano Banana (`429 RESOURCE_EXHAUSTED`):**
  - Wygenerowano spójne, ostre piksel-artowe PNG (z konturem `1px` i paletą Amiga) dla wrogów i pocisków (`mouse.png`, `cucumber.png`, `mini_cucumber.png`, `giant_cucumber_boulder.png`, `spider.png`, `poison_spit.png`), 6 broni (`weapon_m1911.png` .. `weapon_rpg.png`) oraz kafelków Wielkiego Miasta (`tile_city.png`, `cracked_city.png`).
  - Zapisano narzędzie `tools/process_sprites.swift`, pozwalające w przyszłości podmienić dowolny plik wygenerowany na magencie `#FF00FF` jedną komendą.

### Sesja 5 — Tryb Freeplay, Flamethrower, Moce, Sojusznicy, Nowi Wrogowie i 3 Nowe Poziomy z Bossami (wg `gemini-code-1798288700370.md`)
- **Tryb Freeplay (Arena Treningowa / Sandbox):** dodano w menu i pasku rogu przycisk przełączania na zamkniętą arenę (`32×18`, 6 asymetrycznych platform) z nieskończonym spawnem potworów (limit 11), okresowymi Snakami/amunicją, 2 Czarnymi Szczurami, wszystkimi 7 broniami oraz **Kocimiętką na żądanie** (klawisz `C` lub przycisk).
- **Sekretna broń — Flamethrower (slot `7`):** ukryty za pękniętymi ścianami `B` na Mapie 2 i Mapie 3; nielimitowana amunicja, krótki/średni stożek ognia (6 dmg co 0.08 s) + efekt podpalenia DoT (4 dmg co 0.4 s przez 1.6 s) + szum ognia Web Audio.
- **Nowe moce i przedmioty:** **Tarcza Obronna** (`-50%` obrażeń przez cały poziom z niebiesko-złotą kopułą i ikoną przy HP), **Skrzydła** (swobodny lot przez cały poziom przy trzymaniu `Spacji`/`W`, machające pikselowe skrzydła, kolizje z granicami mapy/areny), **Snaki** (losowa nagroda z pływającym komunikatem: Kocimiętka, Tarcza, Skrzydła, +25 HP, amunicja lub +1 Kot-Bomba).
- **Sojusznik i nowi wrogowie:**
  - **Czarny Szczur (`BlackRatAlly`):** sojusznik Perły (60 HP, 15 dmg co 0.6 s) — priorytetowo poluje na szare myszy, a potem innych wrogów/bossów, nie rani i nie blokuje Perły.
  - **Mini-Nietoperz (`MiniBatEnemy`):** szybki latający wróg (18 HP, 10 dmg) pikujący w stronę Perły bez pocisków.
  - **Otyły Kot (`ObeseCatEnemy`):** ciężki wróg (75 HP, 25 dmg), po 0.5 s zwinięcia turla się szybko po podłodze z rotacją i 1 odbiciem od ściany.
- **3 dodatkowe, coraz trudniejsze poziomy i 3 nowi Bossowie:**
  - **Mapa 5: Farma Cebulowa** — Boss: **Wielka Cebula** (740 HP, turlanie, chmury gazu łzawiącego, skoki z falami, pomocnicy).
  - **Mapa 6: Port Piracki** — Boss: **Szczur Pirat** (840 HP, szarże szablą, odbijające się kule armatnie, piracka załoga).
  - **Mapa 7: Złota Wieża** — Boss: **Donald Trump** (980 HP, stawianie zniszczalnych złotych murów `B`, odbijające się złote piłki golfowe, deszcz złotych bomb, fale uderzeniowe i ochrona).
- **Nowa grafika i weryfikacja:** dodano 19 nowych 16-bitowych sprite'ów PNG (łącznie 52 sprite'y w `assets/sprites/`), dźwięki Web Audio dla wszystkich nowych mechanik oraz pozytywnie zweryfikowano osiągalność, walkę z każdym z 7 bossów i tryb Freeplay.

### Sesja 6 — Wspinający się sojusznik, obrażenia z Kocimiętki, friendly-fire granatów i muzyka w tle
- **Wspinaczka sojuszniczego Czarnego Szczura (`src/entities/Enemy.js`):** `BlackRatAlly` wspina się teraz po pionowych ścianach (z obrotem sprite'a o 90°), przeskakuje nad przerwami w podłodze i potrafi dogonić Perłę, jeśli ta odleci daleko ze Skrzydłami — dzięki czemu nie blokuje się na przeszkodach.
- **Obrażenia kontaktowe pod wpływem Kocimiętki (`src/config.js`, `src/main.js`):** w trakcie buffa Kocimiętki tęczowa aura Perły zadaje niewielkie obrażenia wrogom w kontakcie (`12 dmg` co `0.28 s`, bossom `10 dmg` co `0.35 s`) z efektem iskier i dźwiękiem `catnipZap`.
- **Friendly-fire wybuchających granatów (`src/entities/Projectile.js`, `src/main.js`, `src/bosses.js`):** granaty ogórków (oraz bomby bossów) detonują również przy zderzeniu z innymi przeciwnikami (np. Mini-Nietoperzami w locie) i zadają obrażenia obszarowe wszystkim pobliskim wrogom (ignorując rzucającego w ułamku sekundy po wyrzucie).
- **Dynamiczna muzyka chiptune w tle (`src/audio.js`, `src/world/Level.js`, `index.html`):** dodano 3-kanałowy syntezator muzyki 16-bit (melodia + bas + perkusja) z 9 unikalnymi motywami dopasowanymi do każdej z 7 map (*Wioska*, *Las*, *Jaskinia*, *Miasto*, *Farma Cebulowa*, *Port Piracki*, *Złota Wieża*), trybu *Freeplay* oraz osobnego dynamicznego motywu **walki z bossem** (przyspieszającego w Fazie II!). Dodano niezależny przycisk wyciszenia muzyki `🎵` w rogu ekranu.

### Sesja 7 — Tryb 2P Co-op (Królik Welma), 35 Poziomów, 7 Super Bossów, Sklep Wiewiórki, Mapa Świata, Cutscenki i Tablica Wyników
- **Realne wycinki ze zdjęć (`assets/welma.png`, `assets/box.png`):** wycięto Królika Welmę oraz kartonowe pudełko `"LARGE ONIONS"` do przezroczystych PNG i podpięto jako pełnoprawne obiekty gry (P2 + Pudełka Ochronne + Pudełko Transportowe `"PERŁA EXPRESS"`).
- **Lokalny Co-op 2 Graczy (`src/input.js`, `src/entities/Player.js`, `src/camera.js`, `src/ui/HUD.js`, `src/main.js`):** Perła (P1) + Królik Welma (P2, wyższy skok `1.35×` + podwójny skok), niezależne panele HUD, dołączanie w locie klawiszem `Enter`, kamera śledząca środek drużyny, teleportacja przy dużym dystansie oraz 5-sekundowy respawn obok żywego partnera.
- **Nowy wróg Cebula (`OnionEnemy`), rzadka Amunicja Czosnkowa (`Q`/`M`) i Pudełka Ochronne (`S`/`↓`):** żrące chmury gazu łzawiącego (przed którymi chroni i leczy Pudełko), pociski czosnkowe zadające `3×` obrażeń i ogłuszające nietoperze/wampiry (Mini-Nietoperze, Nietoperz, Dracula, Zielone Widmo).
- **35 Poziomów (7 Rozdziałów) i 7 Super Bossów co 5 poziom (`src/world/maps.js`, `src/bosses.js`):** Hrabia Dracula (5), Czarny Rycerz (10), Zielone Widmo (15), Gargamel &amp; Klakier (20), Kapitan Cutler (25), Elmer &amp; Tom (30), Król Donald Trump (35), wraz z 7 nowymi 16-bitowymi sprite'ami PNG (łącznie 62 zasoby graficzne), oknami nieśmiertelności bossów (`ODPORNY!`) i ulepszonym AI Czarnego Szczura (atakuje wszystkich wrogów naziemnych i bossów).
- **Mapa Świata, Cutscenki, Sklep Wiewiórki i Tablica Wyników (`src/ui/WorldMap.js`, `Cutscene.js`, `Shop.js`, `Leaderboard.js`):** ilustrowana mapa 35 poziomów z gwiazdkami i animowanym pudełkiem transportowym, dwie pomijalne cutscenki, Sklep Wiewiórki (10 pozycji, w tym 6 stałych ulepszeń broni i Super Koci Granat za 1 Skarb), trwała Tablica Wyników TOP 10 (`localStorage`) oraz przygotowanie repozytorium Git pod GitHub Pages.

### Sesja 8 — Uruchamiacz dla Windows bez instalacji Pythona (`GRAJ_PERLA.bat`)
- **Zero-install launcher Windows (`GRAJ_PERLA.bat`, `tools/win_server.ps1`):** dodano dwuklikowy skrypt startowy dla Windows (CRLF) korzystający z wbudowanego w każdy Windows PowerShella (`.NET TcpListener`), który uruchamia lokalny serwer na stałym porcie `http://127.0.0.1:8765/` (zachowując zapisy `localStorage`), sam otwiera grę w przeglądarce, wykrywa podwójne uruchomienie i nie wymaga instalacji Pythona ani uprawnień administratora.
- **Ikona karty przeglądarki (`index.html`):** podpięto `assets/perla.png` jako `favicon`.

### Sesja 9 — Pełna aktualizacja 26 grafik 16-bit Amiga (wg `dane/prompty_do_grafik_per_a_dangerous.md`)
- **4 nowe sprite'y wygenerowane i podpięte do gry:**
  - Wiewiórka sprzedawca (`assets/sprites/npc_squirrel.png`) za ladą w `src/ui/Shop.js`.
  - Super Koci Granat (`assets/sprites/super_cat_bomb.png`) w `src/entities/Projectile.js`.
  - Amunicja Czosnkowa (`assets/sprites/pickup_garlic.png`) oraz Snak Nieśmiertelności (`assets/sprites/pickup_invinc_snack.png`) w `src/entities/Pickup.js`.
- **22 sprite'y zastąpione pełnym pixel-artem 16-bit Amiga (wycięte z tła `#FF00FF`):** Czarny Szczur, Mysz, Ogórek, Mini-Ogórek, Gigantyczny Ogórek, Pająk, Plucie trucizną, Mini-Nietoperz, Otyły Kot, Cebula, wszystkie 7 broni (`M1911`–`Flamethrower`), Tarcza, Skrzydła, Snak losowy oraz kafelki Wielkiego Miasta (`tile_city.png`, `cracked_city.png`) — przy zachowaniu prawdziwych zdjęć Perły, Welmy i pudełka.
- **Poprawki narzędzi i loadera (`src/assets.js`, `tools/process_sprites.swift`):** dodano `perla` do manifestu `SPRITE_MANIFEST` (widoczna na pudełku na Mapie Świata i w cutscenkach), rozszerzono `process_sprites.swift` o tryb `tile_pair` i zweryfikowano wszystkie **67 zasobów PNG** oraz osiągalność **35 poziomów**.

### Sesja 10 — Sterowanie Perły: skok również pod klawiszem `W`
- **Skok pod `W` i `Spacja` (`src/input.js`, `src/entities/Player.js`):** Perła skacze teraz zarówno po naciśnięciu **`W`**, jak i **`Spacji`** (a w trybie 1P również strzałką **`↑`**). Przy ścianie `W` płynnie wspina Perłę w górę bez przypadkowego odbijania się, natomiast `Spacja` na ścianie wykonuje Wall-Jump. Poprawiono też `jumpHeld`, aby obie kombinacje (`W` i `Spacja`) obsługiwały lot ze Skrzydłami.
- **Dokumentacja (`index.html`, `README.md`):** zaktualizowano ekran pomocy (`H`) oraz tabelę sterowania i dziennik zmian.

### Sesja 11 — Pady (Gamepad API), Osiągnięcia, Ruchome Platformy, Trampoliny, Lawa z Wesołym Duszkiem, Eksport/Import Zapisu i CI
- **Obsługa Padów (`src/input.js`, `src/ui/HUD.js`, `index.html`):** pełne wsparcie przeglądarkowego **Gamepad API** dla 1 lub 2 kontrolerów USB/Bluetooth (Pad 1 = Perła, Pad 2 = Królik Welma, w tym dołączanie P2 przyciskiem `Start`/`A` oraz żywe etykiety `🎮 PAD 1 / PAD 2` w HUD).
- **Osiągnięcia — 12 odznak (`src/ui/Achievements.js`, `index.html`, `style.css`, `src/main.js`):** wyskakujący złoty baner na górze ekranu (`🏆 OSIĄGNIĘCIE ODBLOKOWANE!`) z fanfarą Web Audio, okno **🏅 Odznaki** w menu i pasku narzędzi oraz trwały zapis w `localStorage`.
- **Ruchome platformy, Trampoliny (`J`), Lawa (`L`) i Wesoły Duszek Kota i Królika (`src/world/Trap.js`, `Level.js`, `maps.js`, `audio.js`, `main.js`):**
  - Ruchome platformy (poziome i pionowe) płynnie wożące stojących graczy oraz sprężynowe trampoliny (`BOING!`).
  - Bulocząca lawa (`L`) w Freeplay i na poziomach kampanii: po wpadnięciu do lawy pojawia się animowany **Wesoły Duszek** (osobny uśmiechnięty duszek **Kota Perły** z uszkami i wąsikami oraz **Królika Welmy** z długimi króliczymi uszami, kręcącą się aureolką, machającymi łapkami i zabawnym dymkiem tekstu!).
- **Eksport i Import zapisu (`src/save.js`, `index.html`, `src/main.js`):** przyciski **💾 Eksportuj zapis (.json)** i **📂 Importuj zapis** w Menu Głównym przenoszące postęp 35 poziomów, gwiazdki, Sklep Wiewiórki, Tablicę Wyników i Osiągnięcia między komputerami.
- **Automatyczna weryfikacja i CI (`tools/verify_levels.mjs`, `.github/workflows/ci.yml`):** stały skrypt weryfikujący składnię wszystkich modułów JS, istnienie 67 PNG, osiągalność wszystkich 35 poziomów (BFS z pominięciem lawy) oraz symulację nowych mechanik — uruchamiany automatycznie przez GitHub Actions przy każdym `git push`.

### Sesja 12 — Poprawki trampolin i lawy (w zagłębieniu), celowanie lewym joyem na padzie oraz przebudowa Sklepu Wiewiórki (Drzewko Postaci + 7×3 ulepszeń broni)
- **Weryfikacja i korekta trampolin (`src/world/maps.js`, `tools/verify_levels.mjs`):** przeniesiono wszystkie trampoliny (`J`) w Freeplay i na 35 poziomach kampanii w całkowicie otwarte pasy (min. 4 kafelki wolnego nieba nad każdą trampoliną — już żadna nie leży pod platformą!) oraz dodano automatyczną kontrolę w CI.
- **Lawa w zagłębieniu w stylu Mario (`src/world/maps.js`, `src/world/Trap.js`, `tools/verify_levels.mjs`):** wszystkie baseny lawy (`L`) zostały wycięte bezpośrednio w podłodze (`floorRow`) jako wgłębienia z kamiennymi krawędziami i blaskiem magmy, z automatycznym testem w CI.
- **Celowanie 360° lewym analogiem na padzie (`src/input.js`, `src/entities/Player.js`, `src/main.js`):** lewa gałka pada (oraz 8-kierunkowy D-Pad) umożliwia celowanie we wszystkich kierunkach przy strzelaniu i rzucaniu Kotów-Bomb zarówno dla Perły (Pad 1), jak i Welmy (Pad 2), z wyraźnym pikselowym celownikiem wokół postaci.
- **Nowa ekonomia Sklepu Wiewiórki — 3 zakładki, Drzewko Postaci (6) i 21 ulepszeń broni (`src/config.js`, `src/weapons.js`, `src/ui/Shop.js`, `src/entities/Player.js`, `src/main.js`):**
  - **🛒 Zaopatrzenie:** obniżone, przystępne ceny (`120–300 PKT` + pełne leczenie drużyny za `150 PKT`, Super Granaty nadal `1 Skarb`).
  - **🌳 Drzewko Postaci (6 talentów dla P1 i P2):** *Wytrzymałość I (+25 Max HP)* → *Stalowe Życia II (+50 Max HP, razem 175 HP)*, *Sprężyste Łapki (+15% skok)* → *Wielki Plecak (+4 maks. bomby)*, *Kocie Turbo (+15% prędkości i wspinaczki)* → *Magnes na Znajdźki (135 px)*.
  - **🔫 Ulepszenia Broni (po 3 poziomy dla każdej z 7 broni = 21 ulepszeń):** m.in. podwójny strzał M1911, przebicie i Złota Magnum dla Revolvera, śrut zapalający dla Shotguna, stabilizator AK-47, przeciwpancerne pociski Miniguna, podwójna namierzana salwa RPG oraz 3-strumieniowy Smoczy Żar Flamethrowera (z pełną kompatybilnością wsteczną starych zapisów).
