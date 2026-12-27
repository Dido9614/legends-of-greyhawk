# Legends of Greyhawk – сайтът за играчите

Хрониките на „Розовите фъстъци на Джафар“: сесии, герои, карта, задачи и уики.
Сайтът: https://dido9614.github.io/legends-of-greyhawk/

## Как работи
- `content/vault/` – бележките от трезора на играчите (само публикуваните, без `dg-publish: false`).
- `content/images/`, `content/portraits/` – картинките и портретите.
- `data/` – данни, които не са в бележките:
  - `places.json` – къде се е случила всяка сесия (за хрониката на картата);
  - `party.json` – залата на героите (нива, класове, портрети). „лагер“ казва къде е героят в общата картина `content/figures/lager.webp` на началната страница: място [ляво, горе, ширина, височина] и надпис [x, y], в проценти;
  - `markers.json` – местата на картите (от Атласа на ДМ-а);
  - `music.json` – музика за рекапа (по избор, файлът отива в `content/music/`);
  - `notes.json` – адресът на таблицата с бележките на играчите за чудовища, лица и места (кодът за нея е `tools/belezhki.gs`; поканата за писане се пази само в таблицата);
  - `mtimes.json` – кога е променена бележка (за значката „Ново“).
- `assets/tiles/` – картите, нарязани на плочки (`tools/tiles.py`).
- `site/` – кодът на сайта (HTML, CSS, JavaScript).
- `tools/build.py` – сглобява всичко в `_site/`.

При всяко качване в `main` GitHub Actions пуска `tools/build.py` и публикува сайта.

## Обновяване след сесия
Новите и променените бележки от трезора на играчите се копират в `content/vault/` (Claude го прави с „обнови сайта“), а при нова сесия се добавя ред в `data/places.json`.

При нова сесия се допълват и: `data/visited.json` (места), `data/faces.json` (лица), `data/factions.json`, `data/threats.json`, `data/gods.json` (хроника на боговете), `data/links.json` (шаблони за живите имена – `python tools/build.py -v` показва кое не е намерено) и `data/stats.json` (последни удари, загинали). „Какво пропуснах“ се пълни само.

## Локален преглед
```bash
pip install markdown-it-py
python tools/build.py
python -m http.server -d _site
```

`content\/mini\/` са малките копия на снимките за картите и списъците. `tools\/build.py` ги прави сам, ако има Pillow, и трябва да се качат в репото; GitHub само ги копира.
