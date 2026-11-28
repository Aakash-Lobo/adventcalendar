---
day: 1            # ← this file's day number
id: day-01        # ← day-NN; never change it after publishing
status: draft     # draft | ready
title: "[[Optional title]]"
game:
  type: memory
  title: "[[Optional game title, e.g. Our little memories]]"
  intro: "[[Optional instructions; delete for the default]]"
  # Exactly four cards; each appears twice on the board. Use a photo from
  # content/private/media/ (with alt text) or a built-in illustration:
  # heart-ornament, candle, gift, snowflake, dove, heart-tree, bell,
  # mistletoe, winter-village.
  cards:
    - file: "[[photo-1.jpg]]"
      alt: "[[What photo 1 shows]]"
    - file: "[[photo-2.jpg]]"
      alt: "[[What photo 2 shows]]"
    - illustration: heart-ornament
    - illustration: candle
---
[[The message shown after the game (or when it is skipped).]]
