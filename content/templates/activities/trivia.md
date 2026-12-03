---
day: 1            # ← this file's day number
id: day-01        # ← day-NN; never change it after publishing
status: draft     # draft | ready
title: "[[Optional title]]"
game:
  type: trivia
  title: "[[Optional game title]]"
  # Exactly three questions, each with 2–4 options. `answer` is the position
  # of the right option, counting from 0 (0 = first, 1 = second, ...).
  # `hint` is optional.
  # skippable: false   # hide Skip to message; the message opens only when all three are right
  questions:
    - question: "[[First question?]]"
      options: ["[[Option A]]", "[[Option B]]", "[[Option C]]"]
      answer: 0
      hint: "[[An optional hint]]"
    - question: "[[Second question?]]"
      options: ["[[Option A]]", "[[Option B]]"]
      answer: 1
    - question: "[[Third question?]]"
      options: ["[[Option A]]", "[[Option B]]", "[[Option C]]", "[[Option D]]"]
      answer: 2
      hint: "[[An optional hint]]"
---
[[The message shown after the game (or when it is skipped).]]
