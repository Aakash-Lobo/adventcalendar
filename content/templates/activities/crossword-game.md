---
day: 1
id: day-01
status: draft
title: "[[Optional title]]"
game:
  # Crossword — the answers, in order, form a sentence. 4 to 12 words; 2-12 letters each.
  # The grid is laid out automatically; if some words can't cross, the validator says so.
  # Words of one letter (like "I") can't be in the grid: put them in `sentence`, e.g. "I {1} you {2}".
  type: crossword
  title: "A crossword"
  words:
    - { answer: "[[WORD]]", clue: "[[Clue]]" }
    - { answer: "[[WORD]]", clue: "[[Clue]]" }
    - { answer: "[[WORD]]", clue: "[[Clue]]" }
    - { answer: "[[WORD]]", clue: "[[Clue]]" }
  sentence: "[[Optional: {1} {2} {3} {4}.]]"
  afterword: "[[Text shown after the finished sentence]]"
---
[[The message shown after the game.]]
