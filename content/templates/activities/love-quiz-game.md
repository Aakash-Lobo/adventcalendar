---
day: 1
id: day-01
status: draft
title: "[[Optional title]]"
game:
  # Love quiz. 3 to 12 questions, in order. "No" can never be chosen.
  #   kind: choice  — question + 2-4 options (optional reply each; optional correct: index from 0)
  #   kind: yes-no  — question; no: run | plead | shrink | same; optional pleas and yesReply
  type: love-quiz
  title: "A very serious quiz"
  questions:
    - kind: choice
      question: "[[A funny question]]"
      options:
        - label: "[[Option]]"
          reply: "[[Reply]]"
        - label: "[[Option]]"
          reply: "[[Reply]]"
    - kind: yes-no
      question: "[[Do you ...?]]"
      no: run
    - kind: yes-no
      question: "[[Will you ...?]]"
      no: plead
      pleas: ["Are you sure?", "Really sure?", "Think again!", "Fine. Yes then."]
      yesReply: "[[Reply after yes]]"
  final:
    title: "[[Final title]]"
    message: "[[The romantic final message]]"
---
[[The message shown after the game.]]
