# Sharing an army

Open **Edit Army** and select **Saved Recipes**. **Share current army** shares the
active composition; each saved slot also has **Share**. A phone's share sheet
opens where supported, otherwise the link is copied to the clipboard. If the
share sheet cannot open, copying to the clipboard is tried next. If copying also
fails, a selected link appears in the Army link
field for copying by hand. Dismissing a share sheet leaves the current draft
alone.

Open a local link, or paste a local/original-game army link or raw original-game
code into **Army link**, to preview its troop and spell
counts, siege reserves, ordered heroes, equipment and pets. Opening a link
scrolls to the preview and leaves the current army intact. The four counters
show troop spaces, spell spaces, Siege Machines and requested Castle troop
spaces. A long lineup uses two rows and scrolls sideways. **Copy** replaces
the prepared army after the village's normal housing, building unlock and
Super Troop checks pass. Locked or
oversized compositions explain the problem and cannot be used. The current
research levels remain in effect; links carry no research or potion levels.
Unavailable heroes, equipment and pets follow the same substitution rules and
preview notes as saved Quick armies. The resulting army can be saved in a slot.

The [squad character IDs](../reference/army-codes/README.md) work in the
troop section of original-game codes. A squad stays together through saving,
reloading, deployment and replay. Housing and ability levels come from the
receiving village. You can save a locked squad for later. The client data
disables donating squads, so Castle requests reject them.

A local Quick army restores the saved pet assignment for each listed hero,
including a hero saved without a pet. An older preset without hero data leaves
current assignments alone. An unavailable pet still follows the existing
substitution notice.

A link received during an attack waits for the player to return home and open
Saved Recipes. It does not interrupt or alter combat. A link received while
editing a recipe waits until you save or dismiss the draft. The link leaves the address
after being offered, so reloading does not offer it repeatedly. Hosted subpaths
are retained, while transient query parameters are omitted from outgoing links.

## Format and boundaries

`src/game/army-share.ts` owns the local version-1 composition format, carried by
`#army=1.…`. Outgoing shares are **Crown & Clan links**, using a separate format from the
live game’s army codes. Incoming original-game codes use their pinned roster
indices through a [dedicated adapter](../reference/army-codes/README.md). The link contains bounded UTF-8
JSON encoded as URL-safe base64. It includes a short name, known troop/spell
counts, optional hero loadouts and optional Clan Castle requests. No account, village balances, permanent
research, saved layouts or battle recordings are exported. **Save to recipes** preserves a shared Castle plan even if you cannot train the army yet. A full list requires a numbered replacement. The optional `castle` field holds troop and spell lists, with Siege Machines in the troop list. Older links and saves without this field still work. No donations or practice inventory transfer with the recipe. See [Castle practice](ARMY-RECIPES.md#trying-castle-troops-in-practice).

The decoder caps code length, rejects unsupported versions, malformed JSON/UTF-8,
unknown roster entries, repeated entries, invalid counts, more than three siege
reserves, repeated heroes/pets and foreign equipment. It reconstructs fresh
whitelisted objects, discarding unrelated fields. Import applies the existing
atomic preparation command; a refused army cannot partially replace the current
one. Save and combat versions do not change.

## Validation

Focused model checks cover real Cookbook loadouts, Unicode names, siege reserve
counts, bounded malformed inputs, whitelist behavior, housing/unlock/battle
refusals, saved/current export, hero order, equipment restoration and unavailable
hero/pet handling. Existing Quick army, Cookbook, save and icon checks exercise
the shared snapshot path. Browser scenarios cover real share/import buttons,
previews before application, phone/landscape/desktop layouts, share and clipboard
refusals, cancellation, new navigation and links received during an attack.
Screenshots stay in ignored `output/playtest/`.

Original-game imports use the pinned client's troop/spell GlobalIDs and original
hero, equipment and pet record order. Unknown or unsupported units are rejected.
Expand **Clan Castle · not used here** in an original-game preview to inspect
the excluded troop and spell counts. Clan Castle troops/spells and Grand Warden
ground/air mode appear as explicit
exclusions before using the army and in the completion message; they are not
silently applied or converted into ordinary troops. Newer original-game roster
entries may remain unsupported until this pinned client is updated.

### Capacity feedback before replacement

The pinned [Spell Factory rows](../reference/official-wiki/spells-siege-super/spell-factory.md)
separate spell housing from troop housing. Spell Factory levels 1 and 2
provide two and four spell spaces respectively. Quick Armies and shared
preparation report the required and available housing for each exceeded
limit. These messages are web UI. Original warning text and layout remain
unverified.

After packaging, `node scripts/preset-capacity-production-check.mjs` exercises
a spell-only refusal, an in-progress upgrade across reload, and replacement
once the upgrade completes. It verifies the loaded Balloon and Lightning
stock during Practice and replay.


The [Quick armies UI follow-up](history/UI-PAGE-ITERATIONS.md#16--quick-armies)
adds direct section jumps, the live troop/spell/siege capacities, named
composition strips, explicit saved-slot readiness and replacement
wording, and a Clear link action. The current overview and outgoing
links use the same prepared-army snapshot; queued preparation and
research are excluded. Sharing and importing retain the existing
atomic model and link formats. Dense original-code and local previews
stay inside the dialog, including their excluded Castle names.
