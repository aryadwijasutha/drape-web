# Drape design system

**Private web edition · 27 December 2026**

Drape helps someone decide what to wear using clothes they already have. A successful session might take ten seconds. Someone picks a shirt, sees a few combinations, saves one and leaves. Another person might spend time adjusting a collar or changing the avatar. Both people need the clothes to stay easy to find.

## 1. Product decisions

1. **Make the clothes the focal point.** Keep the entire piece visible, including shoes, thin straps, sleeves and hems. Use a soft neutral background that separates white garments from the page. Use a fallback illustration when a photo cannot load and label the substitution.
2. **Offer a useful starting point.** An empty closet gets an upload action and three wearable sample outfits. Show counts, category charts and wardrobe insights once the selected collection has pieces. Keep sample counts separate from ownership.
3. **Keep the user in control.** Present the inferred type and color as editable suggestions. Complete look retains pinned pieces, or all selected pieces when none are pinned. Shuffle starts a fresh outfit. Undo should be within reach.
4. **Put the outcome beside the action.** Show an invalid link beside its field. Show a failed save in the open dialog. Reserve temporary confirmations for outcomes the user can safely miss.
5. **Describe the limits of fitting.** A preview helps judge styling. Side and rear views may be estimated. Treat garment measurements as stronger evidence than a label. Never promise an exact physical fit.

## 2. Visual language

Use clean white space, dark type and one cobalt action color. Let garment photography provide most of the variety. The signature hanger, short blue rays and drawn underline belong on primary headings or the landing page. Keep forms quiet.

### Tokens

| Role | CSS variable or value | Application |
| --- | --- | --- |
| Canvas | `--bg` · `#FFFFFF` | Main page, dialogs and controls |
| Ink | `--ink` · `#19191D` | Headings, selected category and main navigation |
| Supporting text | `--ink-sub` · `#565D70` | Instructions, counts and quiet labels |
| Muted | `--muted` · `#6B6C74` | Secondary information on white |
| Primary | `--blue` · `#415BEA` | Main action, current destination, selected item outline |
| Accent | `--accent` · `#324BDA` | Links on pale surfaces and focus rings |
| Selection | `--soft` · `#EEF1FF` | Active piece or contextual advice |
| Garment surface | `--wash` · `#F5F5F7` | Thumbnail wells and secondary tools |
| Divider | `--line` · `#E5E5EA` | Separators and quiet borders |
| Error | `--error` · `#A12636` on `--danger-soft` · `#FFF2F3` | Actionable error plus text |
| Caution | `#824705` on `#FFF5E5` | Sync interruption and review guidance |
| Confirmation | White on `#22232A` | Short, nonblocking status |

Use the bundled DM typeface with Arial and sans-serif fallbacks. Use regular for reading and bold for actions, headings and essential numbers. Keep body text at 16 px and helper text around 14–15 px. Use 16 px input text on phones. Treat 12–13 px as a compact metadata size. Use sentence case and explicit verbs.

| Element | Desktop target | Phone target |
| --- | --- | --- |
| Main workspace heading | 40–52 px, tighter tracking | 26–32 px, fit actions without clipping |
| Daily prompt | 26–34 px | 26 px with room for two lines |
| Section heading | 20–26 px | 18–22 px |
| Primary button | 44–48 px tall | Prefer 44 px or more |
| Radius | 12–18 px for wells, 20–25 px for dialogs | 12–18 px for wells, about 21 px for dialogs |

Use 4, 8, 12, 16, 24 and 32 px spacing as the basic rhythm. Use compact gaps within a single control and larger breaks between decisions. Keep high elevation for menus, dialogs and interruptions. Use subtle garment shadows so white cutouts remain visible.

## 3. Screen structure

| Surface | First decision | Keep visible | Move into details |
| --- | --- | --- | --- |
| Landing | Try dressing room or planner | Selected sample, preview switch, demo reset terms | FAQ, help and privacy |
| Overview | Add an item or find a look | Collection scope, date, calendar and common tools | Filtered statistics, sizes and brands |
| Wardrobe | Find or add a piece | Search, category counts, active source and bulk add | Multi-select, pause and resume |
| Item editor | Supply a photo and confirm its type | Preview, photo mode, color, submit action and reason when blocked | Garment measurements, size references and cutout tools |
| Dressing room | Pick or swap clothes | Stable avatar, large gallery, category tabs, selected state, save and undo | Styling, comparison, pins, fit, graphics and pose |
| Save look | Check the pieces and name | Thumbnails, name and destination | Save a copy when editing |
| Calendar | Choose day and outfit | Selected date, planned or worn, remove and undo | Copy, edit and batch changes |
| Pack a trip | Choose dates and daily slots | Missing pieces and save status | Reuse, swaps, spares and packing checklist |

### Navigation

- Keep one Add item action in the personal header. On small screens keep both the plus symbol and the label visible at a 44 px touch height. Do not insert an upload tile in the wardrobe or a second action beside dressing room search.
- Choose the avatar and the visible clothing collections independently under Settings → Profile. A garment tag describes that item alone. An import never changes either profile preference. Demo settings apply only to the current sample session.
- Use the dressing room editor for appearance and measurements. Keep hair and face controls inside the editor. Menu search also finds specific tasks by name.

### Responsive behavior

- Use a centered shell up to 1240 px wide, with roughly 4–5% side margins. A phone must never require sideways page scrolling.
- On wide screens, the daily panel shares its row with four quick links. Below 961 px those links sit beneath the panel. At phone widths starter looks become compact rows.
- Above 690 px, reserve about 38% of the dressing workspace for the avatar. The remaining space belongs to the clothes and a single scrolling gallery. Keep the worn tray compact. Preserve the user’s large or dense photo choice.
- At 690 px and below, stack the preview, outfit controls and gallery. Preserve the avatar during browsing. Keep category tabs horizontally scrollable and bring the selected tab into view. A horizontal row needs a visible continuation or an obvious control.
- Keep thumb controls clear of the bottom navigation and system safe area. For small widths and the on-screen keyboard, verify the focused input and submit control can both be reached.
- Keep dialogs within 94% of viewport width and roughly 92% of dynamic viewport height. Use one clear scroll area per task. Place action bars inside it. Reserve space for error feedback above the body so the title and Close button remain visible.

## 4. Interaction, feedback and recovery

### State contract

Every new action should define idle, working, completed, blocked, failed and cancelled states before release. Disable repeated commits while a save is in flight. Show saving progress after 450 ms to avoid a flash during a fast write. Keep progress text meaningful with motion disabled.

| Situation | What users see | Recovery |
| --- | --- | --- |
| Missing photo, item type or invalid measurements | Short reason next to the disabled action | Supply the missing input or fix the labeled measurement |
| Invalid or private link | Field error requesting a public HTTPS image address | Correct the URL or upload from the device |
| Empty, unreadable or large file | Plain explanation and supported alternative | Choose a readable photo up to 30 MB, or a direct image link up to 4 MB |
| Worn photo or weak cutout | Refine controls, review warning and preview | Mark the garment and inspect the boundary before saving |
| Bulk import | Ready, saved and review counts with per-item reasons | Preview ready pieces, leave flagged items in review, skip saved rows on retry |
| No matches | Explain the empty result in the gallery | Clear filters or change a locked piece |
| Unavailable 3D | Show the 2D fallback and Retry 3D | Continue styling or retry rendering |
| Future date | Explain when an outfit may be marked worn | Save as planned |
| Unsaved item, renamed look or changed calendar form | Ask before discarding edits | Keep editing gets first priority |
| Offline before a write | Persistent message and the current form | Reconnect and save again |
| Interrupted or timed-out write | Say the save could not be confirmed | Check the wardrobe before retrying. Avoid automatic resubmission |
| Session expired or account changed | Clear the previous account view and explain what happened | Reopen Drape under the intended account |
| Unexpected rendering failure | Short recovery screen with reload and help | Warn that reloading may lose unsaved work |

A draft is held in the current page. Never imply that offline edits survive a reload or sign-out. Keep guest saves visibly scoped to the demo. A connection returning may refresh wardrobe data. A write with an unknown outcome must never silently repeat.

### Copy examples

- **Missing step** — “Add a photo to continue.”
- **Recoverable error** — “This file is empty. Choose another photo.”
- **Unknown result** — “The save took too long to confirm. Check your wardrobe before trying again.”
- **Success** — “Outfit planned for 30 Dec 2026.”
- **Demo** — “Look saved in this demo.”

Avoid raw network responses, exception text, technical identifiers and blame. State the part that failed and one concrete next step. Never imply that an email, photo or outfit was saved until the operation succeeds.

### Settings and garment availability

Use one Settings dialog from both the account initials and Menu. Preserve the current page and outfit. Desktop has a section list beside the active editor. On small screens, open the list first and keep the back action and save controls in reach. Keep unsaved changes when switching sections and ask before closing a dirty dialog.

- The avatar and clothing filter are independent. Measurements, usual sizes and style choices belong to the selected avatar. The display name affects Drape only.
- Start with laundry off. Wardrobe selection, a single item, and the laundry list share the same availability state. A wear log never changes laundry. Turning the feature off keeps the list but immediately restores matching eligibility, subject to separate pauses. A manual outfit can still use any item.
- Recency is a separate ranking preference. Respect the device’s motion setting. Graphics quality is a device preference. Other saved settings follow the signed-in account.

### Garment backs

Keep a single front photo sufficient. Offer **Back detail** on tops, layers and the upper part of one-pieces. In the dressing room, target the visible outer garment. Keep this action beside rotation controls so the clothing grid stays available.

- **Match fabric** estimates the reverse with color and repeating patterns. **Plain** uses color. Both keep the front graphic on the front. Switching modes keeps a stored photo available until the user removes it.
- **Photo** shows a cutout on the torso. Check the back and both seams before saving. Scale and position affect only this panel. Name the active garment and make the scope clear before confirmation.
- Show **Estimated side** or **Estimated back** where appropriate. Only show **Back photo** after decoding the image. If it fails, offer Retry. Keep the item wearable.
- Sample changes stay in the current room. Real changes belong to the garment across looks. Offer Undo for a pending removal.

## 5. Motion

Use `cubic-bezier(.22,.76,.24,1)` for short entrances. Animate opacity, translation and scale without moving surrounding layout. Preserve garment rotation, avatar alignment and user-controlled zoom.

| Event | Motion | Duration |
| --- | --- | --- |
| Enter page, reveal advice, show outcome | Fade and rise 7 px | 240 ms |
| Open dialog | Rise within a fading backdrop | 220 ms, backdrop 180 ms |
| Choose a new sample | Bring each piece in from 10 px above with a small scale change | 330 ms, stagger by 40 ms up to 120 ms |
| Select, pin or favorite | Brief checkmark or thumbnail scale from 0.87 through 1.04 to 1 | 220 ms |
| Change gallery | Fade contents while keeping gallery dimensions | 200 ms |
| Hover with a pointer | Lift or enlarge the garment slightly | 210 ms |
| Landing underline | Draw once on entry | 550 ms |

Honor `prefers-reduced-motion: reduce`. Remove decorative animation, smooth scrolling and transition effects. Keep selection outlines, labels, progress text and keyboard behavior. Avoid autoplaying garment carousels. Keep 3D playback under user control.

## 6. Accessibility and release checks

Aim for 4.5 to 1 contrast for normal text and 3 to 1 for large text and meaningful control boundaries. Check selected, focused, paused, invalid and disabled states on their actual backgrounds. Pair color with text, a checkmark or a selected state. Give icon-only actions a name that describes their result.

Use a native dialog with a visible close action. Escape closes the active menu before the underlying dialog. Keep focus in the active dialog and return it to the trigger on exit. Announce confirmations through `role="status"` and actionable failures through `role="alert"`. Keep visual focus rings distinct from selection.

Before releasing a change, walk through the following cases with synthetic data.

- [ ] Open a new wardrobe and try a starter outfit. Its pieces appear in the dressing room and ownership counts stay unchanged.
- [ ] Search by brand, size and color. Clear a query with zero results. Category counts recover.
- [ ] Upload a garment, correct the type, try a bad link and enter an invalid measurement. Keep editing after a discard prompt.
- [ ] Mix ready and flagged photos in a batch. Interrupt a save and retry without duplicating confirmed items.
- [ ] Switch density, pin a piece, complete the look, undo, rotate, change pose and save. Test with 3D unavailable.
- [ ] Plan two outfits on one day. Remove a piece, undo it and confirm future dates cannot be marked worn.
- [ ] Test offline, slow network, expired session and changed account separately. Check whether the result of each write is known.
- [ ] Inspect 320, 360, 375, 390, 768, 1024 and 1366 px layouts, keyboard navigation, browser zoom and reduced motion. Include a physical phone and a screen reader in release testing.

## 7. Implementation references

Maintain the base typography and palette in `app/globals.css`, gallery geometry in `app/dressing.css` and shared motion, responsive overrides and feedback layout in `app/experience.css`. Reuse `app/feedback-ui.tsx` for save errors, status messages and rendering recovery. Put user-facing validation rules in `app/messages.ts` and cover new cases in `tests/messages.ts`. Update this document with any intentional change to the interaction rules.

## Phone dressing room

At 690 CSS pixels and below, keep the main stage for the clothes and avatar. Avatar opens editing and personal-photo actions. The view sheet groups camera, rotation, display, pose and graphics. Keep front/back and size comparison available directly. A single grid button swaps between two and three columns. Restore the user's chosen density on return. Let the page scroll on short screens. Reserve space for the phone's bottom inset.

Menu groups plans, clothes, avatar and account help. Search crosses groups and primary destinations. Only show Laundry when enabled. Menu search supports the arrow keys, Enter and Escape. Test with the keyboard open, at 320, 375 and 412 CSS pixels, and with unavailable photos.

## Help and recovery

- Keep actions ahead of related Help links in Menu. Up to two guides can follow a focused search. Help opens separately so the current outfit remains in the editor. Use a stable answer link with a fragment. Keep query text out of the URL.
- Group answers by task. Show compact topic buttons on phones. Support common Indonesian queries in addition to English. Preserve a single visible focus indicator on the search field and an escape from empty results.
- In the photo editor, Preview hides drawing tools. Offer three contrast backgrounds plus Keep or Restore and Remove or Erase shortcuts. Never export a review background as part of a cutout.

## Comparing by measurement

- Keep Size, Cut and cm together. The left input is the comparison. The right input changes the avatar. Swapping both keeps the item, look and camera unchanged.
- Use the saved garment value where available. Label example values, drawing references, label conversions and personal measurements separately. A drawing estimate never replaces the body profile.
- Accept a decimal comma or point. Invalid entries restore the original preview with a specific correction. Closing a comparison leaves the wardrobe untouched.
- Offer applicable dimensions only. Hide inseam for skirts and sleeve length for bare shoulders or rolled sleeves. Use separate comparisons for shoes and accessories.

- On phones, a size comparison can scroll past the main avatar. Keep the angle selector in reach over the pair. Respect the compact clothes-first layout when selected.
- Draw only the selected view by default. Auto compares the same garment at the same scale across three angles. Show which angle it chose, explain identical outlines, and leave shoe and accessory controls specialized.

## Comparing fabrics

- Keep the garment, measurements, cut and camera fixed. The left fabric is a reference. The right fabric changes the temporary preview. Original and Done clear the trial.
- Show the stored or estimated fabric explicitly. Let people review a changed fabric on their own item before saving. Sample links open only preset outfits and never write to the wardrobe.
- For close comparisons, keep Show changes and detail zoom available. Treat an unchanged outline as a normal result, since surface folds can differ without moving the silhouette.


## Saving a fitting change

- Keep all comparisons temporary until the user explicitly chooses Save to item. Show the item, current and proposed values, including both insole dimensions if changed. Ask people to verify example measurements against the real piece.
- Update only the reviewed measurements or fabric. Size labels, cuts, sample pieces and guest previews cannot be saved here. A conflict keeps the current stored version.
- For widths, show how each full circumference compares with a measured or estimated body reference. Keep the distinction visible when the numbers match. Avoid promises about comfort.

## Selecting types in uploads

- Pair the native type select with By picture. Offer all 88 supported types independently of the wardrobe filter. Search accepts common English and Indonesian names.
- Group changes must preview their count, affect only shown unsaved photos and respect later corrections on undo. Relabeling a batch clears example flags on changed photos.
