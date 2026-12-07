---
day: 1
id: day-01
status: draft
title: "[[Optional title]]"
game:
  # Escape room — a love-themed room. Each puzzle sits on one object (each object once, 2 to 9 puzzles).
  # Objects: record-player, music-box, photo-frame, ring-box, perfume, diary, roses, letters, teddy.
  # Kinds: answer (answers), dial (code: 3–4 digits), order (steps, in the right order), choice (options, correct from 0).
  # reward: one character of the door code (rewards in order make the code). Optional.
  # gives / needs: key, tiny-key, record, love-note, gem. A puzzle that `needs` something stays locked until
  # that thing is used on it. The door may need something too. Wrong answers and wrong items cost a heart.
  type: escape-room
  title: "Escape the room"
  lives: 5
  locks:
    - object: photo-frame
      kind: answer
      prompt: "[[Riddle or question]]"
      answers: ["[[answer]]", "[[another accepted answer]]"]
      clue: "[[Clue]]"
      reward: "[[one letter or digit]]"
      gives: tiny-key
    - object: ring-box
      kind: dial
      needs: tiny-key
      prompt: "[[A question whose answer is 3 or 4 digits, e.g. a date]]"
      code: "[[1402]]"
      clue: "[[Clue]]"
      reward: "[[one letter or digit]]"
    - object: record-player
      kind: order
      prompt: "[[Put these in order, e.g. our firsts]]"
      steps: ["[[First]]", "[[Second]]", "[[Third]]"]
      clue: "[[Clue]]"
      gives: key
    - object: letters
      kind: choice
      prompt: "[[Question]]"
      options: ["[[Right option]]", "[[Wrong option]]", "[[Funny wrong option]]"]
      correct: 0
      clue: "[[Clue]]"
      reward: "[[one letter or digit]]"
  door:
    needs: key
    title: "[[You escaped!]]"
    message: "[[The romantic message behind the door]]"
---
[[The message shown after the game.]]
