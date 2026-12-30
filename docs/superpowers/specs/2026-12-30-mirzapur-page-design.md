# The small-town UP version, at /mirzapur/

A second version of the portfolio with its own address. The regular site stays as it is and stays the default.

## Decisions

- **Look:** an original small-town eastern UP look: painted signboards, a red bahi-khata, shop awnings, station boards. Nothing from any TV show: no logo, characters or dialogue.
- **Words:** headings are in Hinglish with the regular site's English directly underneath. Every fact, number and case study is word for word the same.
- **One source of facts:** the page imports `src/content.ts`. Edit a fact there and both versions change. Headings and the few lines that live in the React components are typed again in `mirzapur/index.html`.
- **Two-way link:** "Regular site" in this page's top bar and footer; "Jugaadganj version" in the regular site's footer.
- **Search engines:** the page's canonical address is the regular site, so it does not compete with it.

## How it is built

A second Vite entry, `mirzapur/index.html`, in plain TypeScript. No React, so it loads less.

| File | Job |
|---|---|
| `mirzapur/index.html` | Page structure and typed headings |
| `src/mirzapur/page.css` | All styles |
| `src/mirzapur/main.ts` | Fills the sections from `content.ts`; tabs, filters, deep dive |
| `src/mirzapur/hopper.ts` | The character who falls from topic to topic |
| `src/mirzapur/art/` | Scenes and character from Jugaadganj. `-s` files are the half-size ones for phones |

## The character

Lallan from the game, with his jetpack and a ledger, no weapon. He is drawn on one canvas that sits over the page and ignores clicks. `SPOTS` in `hopper.ts` lists where he can stand and which mishap happens there; `ACTS` holds the mishaps. They play on the way down the page. Going back up he makes plain jumps. If the visitor has asked for reduced motion he stands still at the current topic.

## Checks before publishing

- Wording matches the regular site.
- No sideways scrolling at 375, 800, 1280 and 1920 px.
- Tabs, filters, deep dive and email button work by mouse and keyboard.
- No console errors, on this page or the regular site.
