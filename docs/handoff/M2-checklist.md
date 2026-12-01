# M2 dashboard: manual checklist

For Nisa, then Claude Code at integration review. Written from
[`M2-frontend.md`](M2-frontend.md) section 5 by OpenCode (DeepSeek V4.1 Flash).

## Setup

1. `npm run dev` in one PowerShell window and leave it running.
2. In a second window: `npm run db:migrate:local`, `npm run seed:local`, `npm run sample:local`.
   The sample week is loaded relative to **the week you run it in**; the dates below assume the
   week that starts on the Monday of that week. Today may be empty: plan tasks onto it from the
   sample week or with quick add.
3. Open <http://localhost:8787> in Chrome at 1440 px wide. Later repeat the layout checks at about
   900 px (DevTools device toolbar is fine).
4. Keep DevTools open on **Console**. Every step below expects **no console errors**.

## 1. Shell, routing and health

- [ ] Opening `/` lands on `#/today`; the top bar shows the long date and ISO week from the server.
- [ ] **Today / Week / Projects / Review** highlight the current view and update the URL hash.
- [ ] `#/week` shows this week; `#/week/<previous>` shows that week; **Previous / This week / Next**
      follow the server's `previous_week` / `next_week`.
- [ ] The **Next** card reads "Time blocks arrive in M3".
- [ ] The connection dot is green ("API connected"). Stop `npm run dev` and reload: the dot is red
      and the view offers **Retry**; start the server and Retry loads the view.
- [ ] **Projects** and **Review** say "Coming in M4".
- [ ] Reloading any hash keeps that view (the route is in the URL).

## 2. Quick add (`/` or Ctrl+K)

- [ ] Press `/` on Today: focus jumps to the quick-add field. Press Escape, then Ctrl+K: same.
- [ ] Type `prod: SOP template 45m tue !` and press Enter. The preview shows chips for the
      workstream, `45m`, the day and **Priority**, in that order.
- [ ] Click a chip's `×`: the field is cleared and its word returns to the title.
- [ ] Pick a project with the **Project** select; **New project…** opens a small title + workstream
      form and creates the project, then selects it.
- [ ] **Create task** shows "Saved" with **Undo**; the task appears on the chosen day. Undo removes it.
- [ ] Add a task with the same title and project as an existing open task: a dialog offers
      **Open existing**, **Create anyway** and **Cancel**. Open existing opens that task's editor.
- [ ] Typing with no workstream disables **Create task** and shows the local warning.

## 3. Today

- [ ] The header shows today's long date and `Draft` (or `Committed` with a time).
- [ ] Star tasks until three are priorities. Starring a fourth shows the server's refusal in a
      toast and the fourth star stays off.
- [ ] Unstar a priority; the row disappears from the Priorities strip after the refresh.
- [ ] Check a task's checkbox: it is struck through, a "Saved" toast appears, Undo restores it.
- [ ] Star, then Undo, from a task row: the priority returns.
- [ ] The Time-block timeline panel says it arrives in M3 and holds no controls.
- [ ] The capacity bar shows `planned` and `of available`; the word (On track / High / Over) matches
      the colour; unestimated tasks add "+N unestimated" to the summary.
- [ ] **Day settings**: choose **Light day** and 120 minutes, Apply. The header meta says
      `light day · override`, the capacity bar uses 2h, and the week header for that day agrees.
      **Reset to template** (from either view) returns it to `work · template` and 7h.
- [ ] **Commit plan** turns the chip into `Committed HH:MM` and the footer into an **Uncommit** link.
      Reload: the committed time is still there. Uncommit returns to Draft.
- [ ] Commit is disabled while there are no priorities.

## 4. Week

- [ ] Seven day headers, Mon–Sun, each with date, `planned / available`, a load word and a chip.
- [ ] Sunday is a narrow column. Drag a task onto Sunday: it widens. Move it away: Sunday narrows.
- [ ] Days over their available minutes turn red (`Over`) and show the red value; days above 90%
      turn amber (`High`).
- [ ] A day whose type is leave or sick (`Off`) is muted.
- [ ] Click a day header: the same day-settings form opens in a dialog; Apply and Reset work and the
      grid updates.
- [ ] Three outcome slots: click a title to edit it and its project; **Save** keeps it. Click the
      status chip to cycle Open → Met → Partly → Missed; each change shows "Saved" and Undo.
- [ ] Each lane shows the workstream name (core workstreams have a dot), its weekly meter and
      `planned / weekly target`. A lane with no target and no work reads `Off`.
- [ ] Cards show title (two lines max), estimate (`30m?` when missing), project tag, done tick,
      `↻N` after the task has been moved twice, and a priority star.
- [ ] Drag a card to another day in the same lane: it moves, shows "Saved", and survives reload.
- [ ] Drag a card to another lane: lane and day both change.
- [ ] Drag a card to the **Backlog** tray: it leaves the grid and appears in the tray.
- [ ] Drag from the tray back to a cell: it becomes a scheduled task.
- [ ] While dragging, the source card is dimmed and the hovered cell or tray is highlighted.
- [ ] Double-click an empty cell, type a title, press Enter: the task is created in that lane and day.
      Escape cancels. A duplicate title opens the same dialog as quick add.
- [ ] Focus a card with Tab or a click, then use Arrow keys to move focus between cards, Space to
      toggle done (with Undo), and `[` / `]` to move the focused card one day earlier/later.
- [ ] Collapse and expand the backlog with **Hide / Show**; the state survives re-renders in the
      same visit.
- [ ] "N in backlog" in the header matches the tray count.

## 5. Project picker and the task editor

- [ ] Click a card or a task-row title: the task editor opens as a modal dialog (a deliberate
      choice: the week's scroll container would clip an anchored popover).
- [ ] Change the title, estimate, project and Deliverable, then Save: the card updates after reload.
- [ ] **Archive** removes the task; **Move to backlog** unschedules it. Both ask nothing but offer
      Undo in the toast; use Undo to put it back.
- [ ] Enter with a blank title marks the field invalid and does not save.
- [ ] Escape or the `×` closes the dialog without saving.
- [ ] **New project…** inside the editor creates the project and leaves it selected; Save then sets
      the task's project.

## 6. Settings (gear)

- [ ] The dialog shows the time zone, the seven planning-day checkboxes and the seven capacity rows.
- [ ] Change the time zone to a valid IANA name and Save: "Saved" and Undo. An invalid zone shows the
      server message in a toast and stays open.
- [ ] Untick a planning day and Save; that day's Today header says "not a planning day".
- [ ] Change one weekday's minutes and Save: that day's `available` changes on the week, while a day
      with an explicit override keeps its own value.
- [ ] Saving with nothing changed closes the dialog and shows "No change" (no Undo).
- [ ] Escape and the close `×` exit the dialog without writing.

## 7. Writes, undo and consistency

- [ ] Every write shows "Saved" plus Undo for about ten seconds; after that the toast goes away.
- [ ] "Undone" appears when Undo succeeds; a second Undo is impossible.
- [ ] An op that changed nothing shows "No change" and no Undo.
- [ ] Stop the server, then make a write: an error toast shows the message and stays until dismissed.
      Start the server and act again: the toast is replaced.
- [ ] In DevTools → Network, filter `ops`: every write is a `POST /api/ops/<name>`. There are no
      other non-GET requests.
- [ ] Reload after a series of changes (drag, star, complete, day settings, outcome, commit): the
      server state is what the views show. Nothing is stored only in the browser.

## 8. Layout and accessibility

- [ ] At 1440 px: no horizontal page scroll; the week grid fits with the backlog tray at its right.
- [ ] Below 900 px: Today stacks its columns; the week grid scrolls horizontally inside its own
      panel (the page itself does not); outcomes stack; the top bar keeps the brand, quick add, nav
      and gear, and hides the date.
- [ ] Every control is reachable with Tab and shows a visible focus ring.
- [ ] Colour is never the only signal: load also shows a word; core workstreams have a dot and a
      label; done tasks have a tick and a line-through.
- [ ] The toast region announces politely; errors use `role="alert"`.
- [ ] Zoom the page to 200%: no text is clipped in buttons or the top bar.

## 9. Repo checks

- [ ] `npm run check` passes (typecheck, `check:public`, Vitest including the new
      `test/frontend/dates.test.ts`, `load.test.ts`, `quickadd.test.ts`).
- [ ] DevTools shows no console errors on Today, Week, Projects, Review, quick add, both dialogs, or
      after a failed request.

## Notes for the reviewer

- The task edit surface is a modal `<dialog>`, not an anchored popover, because `.week__scroll`
  (overflow-x) would clip a positioned popover at the grid edge. Quick add and outcomes keep their
  inline forms.
- Drag and drop is native HTML5 (`public/js/dnd.js`); a drop is optimistic and re-fetches the week,
  and a failed move re-renders to roll back.
- Dates are handled as `YYYY-MM-DD` strings through `public/js/lib/dates.js`; no `new Date(day)`.
- The only module that calls `fetch()` is `public/js/api.js`.
