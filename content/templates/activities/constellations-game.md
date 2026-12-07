---
day: 1
id: day-01
status: draft
title: "[[Optional title]]"
game:
  # Connect our stars — 1 to 4 built-in constellations, one after another.
  # Shapes: heart, ring, key, dove, crown, cup, house, arrow. `name` is optional.
  # fillers: 0–6 loose stars mixed in. A wrong line costs a heart.
  type: constellations
  title: "Connect our stars"
  fillers: 4
  lives: 5
  constellations:
    - shape: heart
      message: "[[Message revealed by the heart]]"
    - shape: house
      name: "[[Optional name]]"
      message: "[[Message revealed by the house]]"
---
[[The message shown after the game.]]
