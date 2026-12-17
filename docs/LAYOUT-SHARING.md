# Layout sharing

The live game's layout editor can copy a layout as a link that other players open to put it in one of their layout slots. Here each saved layout has a **Share** button, and the layouts panel has a **Shared layout** box that takes a link.

## Sharing

Share turns a saved slot into a link: `https://<host>/#layout=<code>`. A phone offers its share sheet (`navigator.share`). Elsewhere the link is copied to the clipboard. Where neither works (an insecure page, a denied permission), the link appears in the box to copy by hand.

The code lists every building's place by kind:

```
1.<town hall>.<kind>:<xy><xy>….<kind>:<xy>…
```

Each coordinate is one character of the URL-safe base-64 alphabet, since the field is 48 tiles. A starter village's 41 buildings make a 196-character code, and 300 walls add about 600. Building modes (an X-Bow's target, an Inferno's mode, an Air Sweeper's facing) are not in the code; each village keeps its own. The format is this game's: the original's links point at its servers, and this game has none.

## Receiving

Opening a layout link starts the game with the layouts panel open, and so does pasting one into the address of an open tab. The link is then dropped from the address, so a reload does not offer it again. Both hash links and `?layout=` links are consumed, while unrelated query flags are kept. A link can also be pasted into the box. The box names the Town Hall the layout was made at and how many buildings it places; a damaged link is reported, and its copy buttons stay disabled.

Broken URL escape sequences are reported as damaged layouts, including when a link opens
a new tab. They do not prevent the village from starting.

**Copy to Layout N** maps the layout onto this village and stores it in that slot. The village itself does not move until **Set as active** applies the slot, which Undo reverses as before. Copying over a filled slot can be undone from its card, as a save can.

The mapping works kind by kind. A village's buildings of each kind, in the order they were built, take that kind's places in the code in order. A building the code has no place for is set aside on the first free tiles, scanning from the top corner of the buildable field, clear of the other buildings and of obstacles; the original moves such buildings to its layout storage instead. This covers a village with more Cannons or walls than the layout's village, and a place now under an obstacle. A layout that leaves no room for every building is refused.

## Tests

`tests/layout-share.test.ts` checks:

- the code format and its round trip;
- the damaged codes it rejects: version, Town Hall, unknown kinds, odd coordinates, places off the field, overlaps;
- reading a link;
- the mapping by kind and id, and setting aside past an obstacle;
- a starter village's layout shared into another village with other ids, stored, restored, undone and saved.

`tests/browser/layout-share.spec.ts` runs at 390 × 844 and checks:

- a link pasted into an open tab, and a link opened in a new tab;
- the address cleared, the copy into Layout 2 and the restore;
- a Share falling back to the clipboard;
- refused sharing and clipboard access offering a selected link for manual copying,
  then successfully copying that layout into another slot;
- broken URL escapes on startup and in the pasted link, with recovery after a valid link;
- a damaged pasted link;
- the page's own width.

## Saved slot review

Select a village preview to see its actions. Portrait phones put the actions
under each preview. The active marker follows the village's building positions
and defense settings. When several slots match, the most recently activated
slot takes priority, including after a reload. Older saves without a slot
preference use the first match.

- **Save current** and **Overwrite** store the current village. **Undo overwrite**
  recovers the previous slot during this session.
- **Copy layout** duplicates the stored positions and modes into a different
  slot without moving the village. A filled destination requires confirmation.
  The active slot is protected from this operation.
- **Set as active** checks the whole village before moving any buildings.
  Edit mode can undo the move.
- **Edit layout** opens the chosen slot. Confirming **Save** updates that
  slot, including the defense settings. Editing the active slot also changes
  the home village. Saving an inactive slot returns to the village that was
  on the field when you entered the slot. Cancel leaves the slot unchanged.
- **Finish later** is available if an inactive slot still has unplaced buildings
  or traps. The game saves their IDs and settings in that slot. Its preview
  shows the inventory count and omits the unplaced buildings. Reopen the
  slot with **Edit layout** to put them back. The game disables activation,
  copying and sharing until placement is complete.
- A reload during an edit recovers the selected slot and the home positions.
  A reload after **Finish later** opens the normal village with the unfinished
  slot available in Saved layouts.

The shared-link preview uses the same fit calculation as importing a link.
It reports missing positions and free-tile placement. Invalid or unfittable
links disable copying. A delayed share fallback preserves newer text in the
link field.
