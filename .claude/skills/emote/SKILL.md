---
name: emote
description: Invents, draws and animates a new icon in the style of the app's moving icons (Google's animated Noto emoji), or gives an existing drawing its movement. Use whenever a new food or thing needs a picture, or an icon has to move. Takes Google's own first, if there is one. One agent does all of it alone.
---

# A moving icon

## First ask Google

`node <skill>/scripts/google.mjs find <name> <other names>` asks Google live what it has and whether it moves (a burger is a `hamburger`), and `take <code> <name>` fetches it. Do it every time, and look at what you find.

| Google has it           | Then                                                                                                                                    |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| moving                  | Take it as it is, `dye.mjs <name>`. Nothing is made, and you are done                                                                   |
| only as a still drawing | That drawing is the rest pose, line for line, at its full size. Animate it: all four steps, but step 2 draws only the states of the act |
| not at all              | Think it up, draw it and animate it: all four steps                                                                                     |

It counts as found only if somebody who sees it would name your thing, and not only something like it.

## From nothing

You are the illustrator and the animator. You think of the act, draw every state of it, and make it move. **Never start another agent for this, neither to help nor to judge.** Your own eyes, a large picture and two scripts are enough, and the thinking cannot be handed on.

The work is a third thinking, a third drawing, a third moving. Whoever begins with the code gets a hopping potato.

| Step     | Read                                                              | It ends with                                                                                             |
| -------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| 1. Think | `references/ideas.md`, `references/acts.md`                       | The act in one sentence with a cause in every step, a list of the states to draw, a new row in `acts.md` |
| 2. Draw  | `references/drawing.md`                                           | The still icon, and every state of the act as good as it, side by side in one picture                    |
| 3. Move  | `references/moving.md`, and `references/kit.md` for the functions | The moving icon                                                                                          |
| 4. Look  | `references/never.md`                                             | Every stretch of the loop seen large, the whole of it seen small                                         |

Twenty-two of Google's films lie in `examples/`, each in its folder with a strip of pictures and how it is done. Before step 3 look at the two or three whose movement is nearest to yours. `examples/pomegranate/` is ours and shows how an icon is written.

What you would not put beside Google's goes back to the step where it went wrong, and that is mostly step 1. A fault that comes back after two rounds is not a fault of the hand: draw that state anew and plainer, or take the next act on your list.

A drawing by Google, or one made out of a part of one, stands in the project's notice of foreign work (Noto Emoji, by Google). Take nothing from sources that are paid or whose licence is unclear.
