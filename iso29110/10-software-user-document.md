# Clear Vote Application — User Guide

| | |
| --- | --- |
| **Document** | ISO/IEC 29110 Basic profile — SI Delivery work product (Software User Document) |
| **Version / Date** | 1.1 — 2026-12-08 |

A free, sign-up-free planning poker app for agile teams. Everything happens in your
browser — nothing to install.

## 1. Start a session (host)

1. Open the app. Click **🎲 Create Room** — an invite code is generated automatically and
   you land on the room join screen. Tick **Require my approval to join** first if this
   session is sensitive (you can also switch it on later inside the room — see §4).
2. Enter your **display name** (at least 2 characters) and click **👤 Join as Participant**.
   As the first person in the room you automatically become the **host** 👑 — the approval
   gate never blocks you.
3. Copy the invite link from the room header (clipboard icon) and share it with your team,
   or simply tell them the **room code** shown in the header.

## 2. Join a session (participant or observer)

**With a code:** open the app, type the invite code into **Join Existing Session** (case
doesn't matter) and click **🚪 Join Room**. Then enter your display name and join.

**With a link:** just open the link your host shared.

**Watching only?** Enter your name and click **👁️ Join as Observer (View Only)** — you see
everything but cannot vote or change anything. An observer badge shows on your session.
Observers are not available in a room that requires host approval, because there would be
nothing for the host to approve.

> Names must be unique inside a room. If yours is taken, pick another one.

**If the room requires approval**, the join button reads **👤 Request to Join** and an amber
notice explains the gate. After you submit you see **Waiting for approval** — the topics,
the participant list and every score stay hidden until the host lets you in, and you enter
automatically the moment they do. From that screen you can **📨 Send the request again** or
**Cancel request** (canceling frees your display name). If the host declines, you see
**Request not approved** with the choice to ask again or leave.

## 3. Voting (participants)

1. The host selects a topic ("story"). The topic title appears in the middle of the screen
   with your card deck.
2. Click the card matching your estimate — 0 … 40 hours, **?** if you need more
   information, **☕** if you'd like a break. The participant list shows who has voted
   (✓) — not what they voted.
3. Changed your mind? Just click another card before the reveal; your vote is updated.

## 4. Running the session (host)

- **Room access:** the **Room Access** card at the top of the left column holds the
  *Require my approval to join* switch and the **Join requests** list. Each waiting person
  shows their name with **Approve** and **Reject**; a badge counts how many are waiting.
  Turning the switch on affects people who join afterwards — members already in the room are
  untouched. If saving the setting fails, the switch returns to its previous position and a
  dismissible error appears above the board.

- **Topics:** add a topic with a title and optional description in *Topics / Stories*.
  Click a topic in the list to make it the active one (marked **Active**). Delete a topic
  with the ✕ icon (asks for confirmation).
- **Countdown timer:** when adding a topic, tick *Enable countdown timer* and enter the
  discussion seconds. During discussion a countdown badge is shown; when time runs out the
  topic is marked **Overtime** and stays flagged in the results.
- **Reveal:** click **👁️ Reveal Votes** to show everyone's cards and the final result —
  the most voted card (ties are shown as "3.5 or 5").
- **Reset:** click **🔄 Reset Votes** to clear the votes and start the same topic again.
- **Notes:** after a reveal, add notes ("why we decided X") to the topic — helpful for
  conflicts. Everyone sees the notes; only you can edit them.
- **Copy the result image:** click **Copy Image** above the results to put a PNG snapshot
  in your clipboard (paste it into your meeting notes).
- **Session summary:** after any reveal, click **📊 View Session Summary** to see all
  completed topics with results, discussion time, overtime flags and every vote —
  **📋 Copy to Clipboard** or **🖨️ Print** it for your records.

## 5. Coming back / leaving

- If you reload or reconnect, the app remembers your session for that room (same browser).
- Click **Leave** in the header to exit to the home page. A room that nobody renews is
  cleaned up automatically after a period of inactivity.

## 6. Troubleshooting

| Symptom | What to do |
| --- | --- |
| "Room Not Found" | Check the code — extra spaces/typos, or the room no longer exists. Create a new one. |
| "This name is already taken" | Choose a different display name in that room. |
| Participant list/results don't update | Your connection may have dropped — reload the page; you'll rejoin automatically. |
| "Copy Image" fails | Your browser blocked clipboard access — use a screenshot instead, or try Chrome/Edge. |
| Timer shows "Overtime" | That's by design — the discussion ran over the allotted time. |
| Stuck on "Waiting for approval" | The host has not approved you yet — the screen updates by itself. Use **Send the request again** if the host missed it, or ask them in your team channel. |
| Join requests don't appear for the host | The host must be in the room with the tab open; the list updates over the realtime connection. Reload the host's page. |
| "Failed to change the access setting" | The write to the room row failed (network or an unapplied migration). Retry; if it repeats, apply migration `006_add_host_approval.sql` to the Supabase project. |

## 7. Privacy

No accounts, no personal data: rooms store only the invite code, display names, topics,
votes, timings and the approval setting (`require_approval`) plus each person's admission
status (`pending` / `approved` / `rejected`). Nothing identifying — e-mail, phone, employee
ID, IP address — is collected, and a rejected name stays reserved until its owner withdraws
the request. Rooms are removed after inactivity. Do not put sensitive information into
topic titles, descriptions, or notes.

> **What the approval mode does and does not do.** It decides who may *see the session in
> the app*. It is enforced by the application, not by the database, so it is a facilitation
> control for honest meetings — not a confidentiality boundary against a determined user who
> queries the data store directly. For genuinely sensitive material, use a private channel.
