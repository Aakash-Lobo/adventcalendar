---
day: 1
id: day-01
status: draft
title: "[[Optional title]]"
game:
  # Password vault — answer each layer, then the password, to open it.
  # Answers ignore case, spaces and punctuation; list every answer you would accept. 1 to 6 layers.
  # A wrong answer costs a heart and bolts on the next penalty question (each once). Leave
  # `penalties` out for five built-in funny ones, or write `penalties: []` for none.
  type: password-vault
  title: "The vault"
  lives: 3
  layers:
    - question: "[[Question]]"
      answers: ["[[answer]]"]
      clue: "[[Clue]]"
    - question: "[[Question]]"
      answers: ["[[answer]]"]
      clue: "[[Clue]]"
  password:
    clue: "[[Clue to the password]]"
    answers: ["[[password]]"]
  # penalties:
  #   - question: "[[Penalty question]]"
  #     answers: ["[[answer]]"]
  message:
    title: "[[Unlocked]]"
    body: "[[The heartfelt message]]"
---
[[The message shown after the game.]]
