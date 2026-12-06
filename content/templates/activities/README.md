# Day templates

Copy the template you want into `content/private/days/NN.md` (replacing the
blank file for that day), then:

1. Set `day:` to the file's number and `id:` to `day-NN` (keep the id forever
   once published: progress is linked to it).
2. Replace every `[[...]]` placeholder. A day still containing `[[` cannot be
   published as ready.
3. Write the message under the second `---` line as ordinary paragraphs.
4. Change `status: draft` to `status: ready` when the day is finished.

| Template | What the day shows |
|---|---|
| `message.md` | A message only (optionally with a title) |
| `message-photo.md` | A message with one photo and an optional caption |
| `message-audio.md` | A message with a short audio clip (a voice note or song) |
| `letter.md` | A long letter with headings, e.g. Christmas Eve |
| `memory.md` | Memory matching: four pairs from photos or built-in illustrations |
| `trivia.md` | Three multiple-choice questions with optional hints |
| `word.md` | Arrange the words of a short phrase |
| `hidden.md` | Find six things hidden in the built-in village picture |
| `picture.md` | A 3×3 sliding-swap picture puzzle (photo or illustration) |
| `tree.md` | Decorate a tree with five heart ornaments |
| `letter-game.md` | A sealed envelope that opens to a short letter (optional cow drawing), then the message |
| `cassette-game.md` | A retro tape player for one recording (optional sweater drawing), then the message |
| `jigsaw-game.md` | A photo cut into jigsaw pieces to put back together, then the message |
| `photo-memory-game.md` | Memory matching with 4–8 of your photos (8–16 cards), then the message |
| `loves-me-game.md` | Pick daisy petals; the last always says "loves me", then the message |
| `love-calculator-game.md` | Two names and some very serious "science" that lands on your score, then the message |
| `spin-wheel-game.md` | A "random" wheel that lands on your slices in order, then the message |
| `love-quiz-game.md` | Funny and romantic questions where "No" can't be chosen, then the message |
| `newspaper-game.md` | A special-edition newspaper with a stop-press note inside (optional photo), then the message |
| `escape-room-game.md` | A cozy room of riddles; each answer gives part of the door code, then the message |
| `tarot-game.md` | A fortune-teller whose cards always come out in your order, then the message |
| `bouquet-game.md` | A bouquet where each flower's tag has your message, then the day's message |
| `crossword-game.md` | A crossword built from your answers, which make a sentence, then the message |
| `fortune-cookies-game.md` | A jar of cookies with your fortunes in order, the last one golden, then the message |
| `whack-a-mole-game.md` | Your photos pop up; bop each one for its message, then the day's message |
| `password-vault-game.md` | Answer each lock and a password to open a vault, then the message |

Games are always followed by the day's message, and can be skipped. See
`docs/CREATOR-GUIDE.md` for every field.
