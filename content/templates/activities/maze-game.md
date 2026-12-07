---
day: 1
id: day-01
status: draft
title: "[[Optional title]]"
game:
  # Find your way to me — 1 to 4 objects stand in the maze's gates; you can't avoid them.
  # Objects: cat, snowman, laundry, puppy, reindeer, mistletoe, cake, gift.
  # effect: shuffle (the rest of the maze rearranges), flip (it mirrors), fog (the lights go out).
  # Leave out `line` and `effect` for the built-in ones. Hidden traps in dead ends cost a heart.
  # size: small, medium or large. traps: 0–4 per section.
  type: maze
  title: "Find your way to me"
  size: medium
  traps: 2
  lives: 3
  gates:
    - object: cat
    - object: mistletoe
      line: "[[Optional funny line]]"
    - object: snowman
      effect: flip
  ending: "[[What you say when they reach you]]"
---
[[The message shown after the game.]]
