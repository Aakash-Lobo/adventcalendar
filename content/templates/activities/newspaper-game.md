---
day: 1
id: day-01
status: draft
title: "[[Optional title]]"
game:
  # Newspaper — spins in like a breaking story. Funny articles, plus a romantic stop-press note inside.
  type: newspaper
  title: "Extra! Extra!"
  masthead: "The Daily Mistletoe"        # up to 40 characters
  edition: "Special Christmas edition"
  price: "Priceless"
  date: "[[Date line]]"                   # optional
  headline: "[[Funny headline]]"
  subhead: "[[Funny subhead]]"            # optional
  articles:                               # 1 to 3
    - headline: "[[Article headline]]"
      body: |
        [[Funny article. Plain text; a blank line starts a paragraph.]]
  photo:                                  # optional; the file goes in media/
    file: "[[photo.jpg]]"
    alt: "[[Describe the photo]]"
    caption: "[[Caption]]"
  stopPress:
    title: "Stop press"
    message: "[[The romantic message]]"
---
[[The message shown after the game.]]
