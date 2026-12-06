---
day: 1
id: day-01
status: draft
title: "[[Optional title]]"
game:
  # Escape room — one cozy room. Each lock sits on an object; solving it reveals one character
  # of the door code (the rewards, in the order listed). 2 to 6 locks, each object once.
  # Objects: tree, fireplace, gift, clock, stocking, window, bookshelf.
  type: escape-room
  title: "Escape the room"
  locks:
    - object: tree
      prompt: "[[Riddle or question]]"
      answers: ["[[answer]]", "[[another accepted answer]]"]
      clue: "[[Clue]]"
      reward: "[[one letter or digit]]"
    - object: clock
      prompt: "[[Riddle or question]]"
      answers: ["[[answer]]"]
      clue: "[[Clue]]"
      reward: "[[one letter or digit]]"
  door:
    title: "[[You escaped!]]"
    message: "[[The romantic message behind the door]]"
---
[[The message shown after the game.]]
