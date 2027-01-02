---
version: alpha
name: Легенди от Грейхоук
description: Сайтът за играчите на домашна D&D кампания. Изглежда като стара приключенска книга, не като приложение.
colors:
  primary: "#58180d"
  link: "#8a2a12"
  accent: "#9c2b1b"
  ink: "#1f1a14"
  ink-soft: "#4a3e30"
  page: "#fbf7ea"
  parchment: "#eee5ce"
  parchment-deep: "#e4d6b0"
  gold: "#c9ad6a"
  note: "#e0e5c1"
typography:
  title:
    fontFamily: Cormorant SC
    fontSize: 50px
    fontWeight: 700
    lineHeight: 1.1
  section:
    fontFamily: Cormorant SC
    fontSize: 25px
    fontWeight: 700
    lineHeight: 1.2
  body:
    fontFamily: EB Garamond
    fontSize: 20px
    fontWeight: 400
    lineHeight: 1.5
  reference:
    fontFamily: Alegreya Sans
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: Alegreya Sans
    fontSize: 15px
    fontWeight: 500
    lineHeight: 1.3
rounded:
  none: 0px
  sm: 2px
  full: 999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 20px
  xl: 32px
components:
  sheet:
    backgroundColor: "{colors.page}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: 32px
  page-title:
    backgroundColor: "{colors.page}"
    textColor: "{colors.primary}"
    typography: "{typography.title}"
  background:
    backgroundColor: "{colors.parchment}"
    textColor: "{colors.ink-soft}"
  header:
    backgroundColor: "{colors.parchment-deep}"
    textColor: "{colors.primary}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.page}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    height: 44px
  link:
    backgroundColor: "{colors.page}"
    textColor: "{colors.link}"
  badge-new:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.page}"
    rounded: "{rounded.sm}"
  note-box:
    backgroundColor: "{colors.note}"
    textColor: "{colors.ink}"
    typography: "{typography.reference}"
  timeline-line:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.ink}"
---

# Дизайнът на сайта

## Overview

Страница от приключенска книга на пергамент. Картините и картите носят настроението, а всичко останало е тихо около тях. Сайтът се чете най-често от телефон, по време на игра.

## Colors

- Тъмночервено `primary` за заглавия, избран раздел и главния бутон. Не се ползва за украса.
- Пергаментът е фон, светлата страница е листът върху него.
- Зеленото `note` е само за кутии с правила и бележки.
- Златното е само за тънки линии.
- Цветовете на групите лица (съюзник, враг и т.н.) значат нещо и не се ползват другаде.

## Typography

- Заглавията са с Cormorant SC, разказът с EB Garamond, справките и правилата с Alegreya Sans.
- В едно заглавие има един шрифт и един цвят.
- Курсив само за четива и цитати.

## Layout

- На телефон: 400px широчина без хоризонтално плъзгане, таблиците са до 3 колони, бутоните са поне 44px високи.
- Подравняване вляво. Центрираното е само за хронологията и надписите под портретите.

## Elevation & Depth

Сянката показва лист върху пергамент. Една мека сянка стига. Без светещи сенки и без замъглено стъкло.

## Shapes

Ъглите са прави или с 2px. Кръгли са само точките на картата, кабарчетата и лицата във „Връзки“.

## Components

- Сгъваемите раздели са за дълги справки, в които се търси едно нещо. Не са за кратък текст.
- Картите със задачи са листчета с кабарче, без цветна ивица.
- „Ново“ стои само в съдържанието, не и до заглавието.
- Големите плочки с числа са само в „Кампанията в числа“ (по желание на собственика).

## Do's and Don'ts

- Avoid unnecessary secondary labels and descriptions. Let the layout do the explaining.
- Never invent testimonials, logos, user counts or stats. Всяко число идва от хрониката и ако не е точно, пише „приблизително“.
- Без емоджи никъде на сайта. `tools/build.py` ги маха при сглобяването, защото в бележките някои служат като белези.
- Без подзаглавие, което повтаря заглавието.
- Без лилави и сини преливки, без преливащ текст и без значка над заглавието.
- Без ред от три еднакви кутии с икона.
- Преди качване: `python3 tools/build.py`, после Design Slop Cop и преглед на 400px и 1280px.
