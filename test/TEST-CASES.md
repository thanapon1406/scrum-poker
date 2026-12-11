# Test Case Registry

Every automated test carries a stable identifier `TC-PLAN###`. The registry below is
generated from the test files (`node test/scripts/generate-test-cases.mjs`) and is the
single source of truth for the next free ID: **next free ID: TC-PLAN235**.
Never renumber or reuse existing IDs.

| Test Case ID | Description | File |
| --- | --- | --- |
| TC-PLAN001 | maps vote card value %s to its color class %s | `test/unit/lib/utils.test.ts` |
| TC-PLAN002 | generates a code of the default length (8) | `test/unit/lib/utils.test.ts` |
| TC-PLAN003 | generates a code of a custom length | `test/unit/lib/utils.test.ts` |
| TC-PLAN004 | only uses the unambiguous alphabet (no 0, O, I, l) | `test/unit/lib/utils.test.ts` |
| TC-PLAN005 | produces different codes across calls | `test/unit/lib/utils.test.ts` |
| TC-PLAN006 | returns null when there are no votes | `test/unit/lib/utils.test.ts` |
| TC-PLAN007 | returns null when only special cards were voted | `test/unit/lib/utils.test.ts` |
| TC-PLAN008 | ignores special cards mixed into numeric votes | `test/unit/lib/utils.test.ts` |
| TC-PLAN009 | returns the single vote as the mode | `test/unit/lib/utils.test.ts` |
| TC-PLAN010 | returns the most frequent vote | `test/unit/lib/utils.test.ts` |
| TC-PLAN011 | treats "1/2" as 0.5 | `test/unit/lib/utils.test.ts` |
| TC-PLAN012 | handles a tie by parsing the sorted joined string (documents current behaviour) | `test/unit/lib/utils.test.ts` |
| TC-PLAN013 | returns 0 when all votes are 0 | `test/unit/lib/utils.test.ts` |
| TC-PLAN014 | returns null when there are no numeric votes | `test/unit/lib/utils.test.ts` |
| TC-PLAN015 | returns the winning value as-is | `test/unit/lib/utils.test.ts` |
| TC-PLAN016 | keeps fractional values as their original string | `test/unit/lib/utils.test.ts` |
| TC-PLAN017 | joins tied values with " or ", sorted numerically | `test/unit/lib/utils.test.ts` |
| TC-PLAN018 | formats a timestamp as a readable date | `test/unit/lib/utils.test.ts` |
| TC-PLAN019 | returns an em dash for missing or invalid values | `test/unit/lib/utils.test.ts` |
| TC-PLAN020 | formats seconds below a minute | `test/unit/lib/utils.test.ts` |
| TC-PLAN021 | formats minutes with padded seconds | `test/unit/lib/utils.test.ts` |
| TC-PLAN022 | formats hours with padded minutes and drops seconds | `test/unit/lib/utils.test.ts` |
| TC-PLAN023 | clamps negative values to zero | `test/unit/lib/utils.test.ts` |
| TC-PLAN024 | rounds fractional seconds | `test/unit/lib/utils.test.ts` |
| TC-PLAN025 | returns "just now" for less than a minute | `test/unit/lib/utils.test.ts` |
| TC-PLAN026 | returns minutes ago | `test/unit/lib/utils.test.ts` |
| TC-PLAN027 | returns hours ago | `test/unit/lib/utils.test.ts` |
| TC-PLAN028 | returns days ago | `test/unit/lib/utils.test.ts` |
| TC-PLAN029 | resolves to true and writes to the clipboard on success | `test/unit/lib/utils.test.ts` |
| TC-PLAN030 | resolves to false when the clipboard write fails | `test/unit/lib/utils.test.ts` |
| TC-PLAN031 | always uses the primary bar color | `test/unit/lib/utils.test.ts` |
| TC-PLAN032 | creates a client from the public env vars with throttled realtime | `test/unit/lib/supabase.test.ts` |
| TC-PLAN033 | exports the created client | `test/unit/lib/supabase.test.ts` |
| TC-PLAN034 | throws a helpful error when the env vars are missing | `test/unit/lib/supabase.test.ts` |
| TC-PLAN035 | contains the full deck of story point cards | `test/unit/types/vote-values.test.ts` |
| TC-PLAN036 | has no duplicate card values | `test/unit/types/vote-values.test.ts` |
| TC-PLAN037 | inserts a room with the given invite code and returns the created row | `test/unit/services/rooms.service.test.ts` |
| TC-PLAN038 | propagates the query error | `test/unit/services/rooms.service.test.ts` |
| TC-PLAN039 | filters by the upper-cased invite code and expects a single row | `test/unit/services/rooms.service.test.ts` |
| TC-PLAN040 | registers participant, topic and vote listeners on a room channel | `test/unit/services/rooms.service.test.ts` |
| TC-PLAN041 | removes the given channel | `test/unit/services/rooms.service.test.ts` |
| TC-PLAN042 | selects all topics for the room, newest first | `test/unit/services/topics.service.test.ts` |
| TC-PLAN043 | embeds votes (with participant names) and filters to revealed topics | `test/unit/services/topics.service.test.ts` |
| TC-PLAN044 | inserts the topic payload as given | `test/unit/services/topics.service.test.ts` |
| TC-PLAN045 | propagates the query error | `test/unit/services/topics.service.test.ts` |
| TC-PLAN046 | updates the given fields scoped to the topic id | `test/unit/services/topics.service.test.ts` |
| TC-PLAN047 | sets is_active false for every topic in the room | `test/unit/services/topics.service.test.ts` |
| TC-PLAN048 | deletes the topic by id | `test/unit/services/topics.service.test.ts` |
| TC-PLAN049 | selects votes with the embedded participant | `test/unit/services/votes.service.test.ts` |
| TC-PLAN050 | inserts the vote payload | `test/unit/services/votes.service.test.ts` |
| TC-PLAN051 | updates only the vote value, scoped to the vote id | `test/unit/services/votes.service.test.ts` |
| TC-PLAN052 | deletes all votes for the topic | `test/unit/services/votes.service.test.ts` |
| TC-PLAN053 | selects all participants for the room, in join order | `test/unit/services/participants.service.test.ts` |
| TC-PLAN054 | fetches a single participant by id | `test/unit/services/participants.service.test.ts` |
| TC-PLAN055 | looks up id/status by room and display name, allowing no match | `test/unit/services/participants.service.test.ts` |
| TC-PLAN056 | counts only approved members so a waiting row cannot claim the host role | `test/unit/services/participants.service.test.ts` |
| TC-PLAN057 | defaults a new row to approved and returns the created row | `test/unit/services/participants.service.test.ts` |
| TC-PLAN058 | updates the display name, scoped to the participant id | `test/unit/services/participants.service.test.ts` |
| TC-PLAN210 | stores require_approval when the host opts into approval mode | `test/unit/services/rooms.service.test.ts` |
| TC-PLAN211 | turns the join-approval gate on for the room | `test/unit/services/rooms.service.test.ts` |
| TC-PLAN212 | reports the query error so the caller can roll the toggle back | `test/unit/services/rooms.service.test.ts` |
| TC-PLAN213 | filters a single status slice of the room, in join order | `test/unit/services/participants.service.test.ts` |
| TC-PLAN214 | keeps an explicit pending status for a gated room | `test/unit/services/participants.service.test.ts` |
| TC-PLAN215 | sets the status to approved, scoped to the participant id | `test/unit/services/participants.service.test.ts` |
| TC-PLAN216 | keeps the row and marks it rejected instead of deleting it | `test/unit/services/participants.service.test.ts` |
| TC-PLAN217 | moves a declined request back to pending with a fresh joined_at | `test/unit/services/participants.service.test.ts` |
| TC-PLAN218 | deletes the row so the display name is free again | `test/unit/services/participants.service.test.ts` |
| TC-PLAN219 | watches only this participant row for updates | `test/unit/services/participants.service.test.ts` |
| TC-PLAN220 | removes the given channel | `test/unit/services/participants.service.test.ts` |
| TC-PLAN221 | room channel reports every connection state without throwing | `test/unit/services/subscription-callbacks.test.ts` |
| TC-PLAN222 | participant status channel is row-scoped and logs its state | `test/unit/services/subscription-callbacks.test.ts` |
| TC-PLAN230 | selects only participant_id, so a score cannot appear in the response body | `test/unit/services/votes.service.test.ts` |
| TC-PLAN231 | reads the caller row only and requests id and value | `test/unit/services/votes.service.test.ts` |
| TC-PLAN232 | persists room_id so realtime frames can be filtered per room | `test/unit/services/votes.service.test.ts` |
| TC-PLAN059 | renders the value and the estimate time for numeric cards | `test/unit/components/VotingCard.test.tsx` |
| TC-PLAN060 | renders the "1/2" card with its fractional estimate | `test/unit/components/VotingCard.test.tsx` |
| TC-PLAN061 | hides the estimate for the unknown card | `test/unit/components/VotingCard.test.tsx` |
| TC-PLAN062 | hides the estimate for the break card | `test/unit/components/VotingCard.test.tsx` |
| TC-PLAN063 | calls onClick when clicked | `test/unit/components/VotingCard.test.tsx` |
| TC-PLAN064 | is disabled when isDisabled is set | `test/unit/components/VotingCard.test.tsx` |
| TC-PLAN065 | shows the selection badge when selected | `test/unit/components/VotingCard.test.tsx` |
| TC-PLAN066 | does not show the selection badge when unselected | `test/unit/components/VotingCard.test.tsx` |
| TC-PLAN067 | prompts to pick a topic when there is no active topic | `test/unit/components/HostControls.test.tsx` |
| TC-PLAN068 | offers enabled reveal and reset buttons when votes exist | `test/unit/components/HostControls.test.tsx` |
| TC-PLAN069 | disables reveal once votes are revealed | `test/unit/components/HostControls.test.tsx` |
| TC-PLAN070 | disables both actions and explains why when nobody has voted | `test/unit/components/HostControls.test.tsx` |
| TC-PLAN071 | renders the participant count and names | `test/unit/components/ParticipantList.test.tsx` |
| TC-PLAN072 | renders the avatar as the upper-cased first letter | `test/unit/components/ParticipantList.test.tsx` |
| TC-PLAN073 | marks hosts with a crown | `test/unit/components/ParticipantList.test.tsx` |
| TC-PLAN074 | marks the current user with "(You)" and gives them an edit button | `test/unit/components/ParticipantList.test.tsx` |
| TC-PLAN075 | shows who has voted and who is still waiting | `test/unit/components/ParticipantList.test.tsx` |
| TC-PLAN076 | saves a renamed participant and updates localStorage for the current user | `test/unit/components/ParticipantList.test.tsx` |
| TC-PLAN077 | rejects names shorter than 2 characters | `test/unit/components/ParticipantList.test.tsx` |
| TC-PLAN078 | alerts when the rename fails | `test/unit/components/ParticipantList.test.tsx` |
| TC-PLAN079 | cancels editing without saving | `test/unit/components/ParticipantList.test.tsx` |
| TC-PLAN080 | does not offer an edit button for other participants | `test/unit/components/ParticipantList.test.tsx` |
| TC-PLAN081 | shows the app name and invite code | `test/unit/components/RoomHeader.test.tsx` |
| TC-PLAN082 | shows the current display name when provided | `test/unit/components/RoomHeader.test.tsx` |
| TC-PLAN083 | shows the host badge for hosts | `test/unit/components/RoomHeader.test.tsx` |
| TC-PLAN084 | shows the observer badge for observers (over host) | `test/unit/components/RoomHeader.test.tsx` |
| TC-PLAN085 | copies the shareable invite link to the clipboard | `test/unit/components/RoomHeader.test.tsx` |
| TC-PLAN086 | shows a copied confirmation after copying | `test/unit/components/RoomHeader.test.tsx` |
| TC-PLAN087 | invokes onLeave when the leave button is clicked | `test/unit/components/RoomHeader.test.tsx` |
| TC-PLAN088 | shows the create form only for hosts | `test/unit/components/TopicManager.test.tsx` |
| TC-PLAN089 | disables the submit button while the title is empty | `test/unit/components/TopicManager.test.tsx` |
| TC-PLAN090 | creates a topic without a timer and resets the form | `test/unit/components/TopicManager.test.tsx` |
| TC-PLAN091 | creates a topic with a countdown when the timer is enabled | `test/unit/components/TopicManager.test.tsx` |
| TC-PLAN092 | rejects a timer value that is not greater than zero | `test/unit/components/TopicManager.test.tsx` |
| TC-PLAN093 | blocks invalid timer values through native form validation | `test/unit/components/TopicManager.test.tsx` |
| TC-PLAN094 | deletes a topic after confirmation and refreshes the list | `test/unit/components/TopicManager.test.tsx` |
| TC-PLAN095 | keeps the topic when the confirmation is dismissed | `test/unit/components/TopicManager.test.tsx` |
| TC-PLAN096 | alerts when the delete fails | `test/unit/components/TopicManager.test.tsx` |
| TC-PLAN097 | never renders delete buttons for non-hosts | `test/unit/components/TopicManager.test.tsx` |
| TC-PLAN098 | lets hosts select a topic by clicking its row | `test/unit/components/TopicManager.test.tsx` |
| TC-PLAN099 | ignores row clicks from non-hosts | `test/unit/components/TopicManager.test.tsx` |
| TC-PLAN100 | marks the active topic and shows its score when revealed | `test/unit/components/TopicManager.test.tsx` |
| TC-PLAN101 | marks an active overtime topic | `test/unit/components/TopicManager.test.tsx` |
| TC-PLAN102 | shows different empty-state copy for hosts and participants | `test/unit/components/TopicManager.test.tsx` |
| TC-PLAN103 | counts down while an active timed topic is running | `test/unit/components/TopicManager.test.tsx` |
| TC-PLAN104 | does not count down when the topic has no timer | `test/unit/components/TopicManager.test.tsx` |
| TC-PLAN105 | hides results until votes are revealed | `test/unit/components/ResultsPanel.test.tsx` |
| TC-PLAN106 | shows the topic title and the final result (mode) | `test/unit/components/ResultsPanel.test.tsx` |
| TC-PLAN107 | shows tied results joined with " or " | `test/unit/components/ResultsPanel.test.tsx` |
| TC-PLAN108 | renders the vote distribution with counts and percentages | `test/unit/components/ResultsPanel.test.tsx` |
| TC-PLAN109 | lists every individual vote with name and value | `test/unit/components/ResultsPanel.test.tsx` |
| TC-PLAN110 | marks overtime topics with a badge | `test/unit/components/ResultsPanel.test.tsx` |
| TC-PLAN111 | prefers the persisted discussion duration | `test/unit/components/ResultsPanel.test.tsx` |
| TC-PLAN112 | falls back to computing the duration from timestamps | `test/unit/components/ResultsPanel.test.tsx` |
| TC-PLAN113 | offers a placeholder button to hosts when no notes exist yet | `test/unit/components/ResultsPanel.test.tsx` |
| TC-PLAN114 | saves trimmed notes through the topics service | `test/unit/components/ResultsPanel.test.tsx` |
| TC-PLAN115 | stores whitespace-only notes as null | `test/unit/components/ResultsPanel.test.tsx` |
| TC-PLAN116 | alerts when saving notes fails | `test/unit/components/ResultsPanel.test.tsx` |
| TC-PLAN117 | cancels editing without saving | `test/unit/components/ResultsPanel.test.tsx` |
| TC-PLAN118 | shows existing notes to hosts with an edit affordance | `test/unit/components/ResultsPanel.test.tsx` |
| TC-PLAN119 | shows existing notes read-only to non-hosts | `test/unit/components/ResultsPanel.test.tsx` |
| TC-PLAN120 | never offers note editing to non-hosts | `test/unit/components/ResultsPanel.test.tsx` |
| TC-PLAN121 | captures the panel and writes a PNG to the clipboard | `test/unit/components/ResultsPanel.test.tsx` |
| TC-PLAN122 | alerts when the capture fails | `test/unit/components/ResultsPanel.test.tsx` |
| TC-PLAN123 | renders nothing while closed | `test/unit/components/SessionSummary.test.tsx` |
| TC-PLAN124 | shows a loading state while fetching | `test/unit/components/SessionSummary.test.tsx` |
| TC-PLAN125 | shows an empty state when no topics were completed | `test/unit/components/SessionSummary.test.tsx` |
| TC-PLAN126 | shows an empty state when the query fails | `test/unit/components/SessionSummary.test.tsx` |
| TC-PLAN127 | renders every revealed topic with its result, duration and votes | `test/unit/components/SessionSummary.test.tsx` |
| TC-PLAN128 | flags overtime topics in the list | `test/unit/components/SessionSummary.test.tsx` |
| TC-PLAN129 | copies a text summary of every topic to the clipboard | `test/unit/components/SessionSummary.test.tsx` |
| TC-PLAN130 | prints the summary in a new window | `test/unit/components/SessionSummary.test.tsx` |
| TC-PLAN131 | closes when the close action is used | `test/unit/components/SessionSummary.test.tsx` |
| TC-PLAN202 | describes the open policy and hides the request list when approval is off | `test/unit/components/AccessControlPanel.test.tsx` |
| TC-PLAN203 | reports the toggle value back to the page | `test/unit/components/AccessControlPanel.test.tsx` |
| TC-PLAN204 | cannot be toggled while the room row is being saved | `test/unit/components/AccessControlPanel.test.tsx` |
| TC-PLAN205 | shows an empty request list when nobody is waiting | `test/unit/components/AccessControlPanel.test.tsx` |
| TC-PLAN206 | lists every waiting participant with approve and reject actions | `test/unit/components/AccessControlPanel.test.tsx` |
| TC-PLAN207 | locks the buttons of the request currently being updated | `test/unit/components/AccessControlPanel.test.tsx` |
| TC-PLAN208 | badges the host with the number of pending requests | `test/unit/components/AccessControlPanel.test.tsx` |
| TC-PLAN223 | resets the copied indicator two seconds after a successful copy | `test/unit/components/RoomHeader.test.tsx` |
| TC-PLAN224 | copies the panel as an image, filters the capture button and clears the success flag | `test/unit/components/ResultsPanel.test.tsx` |
| TC-PLAN225 | reports a capture failure through alert and re-enables the control | `test/unit/components/ResultsPanel.test.tsx` |
| TC-PLAN132 | renders the hero and both actions | `test/unit/app/home-page.test.tsx` |
| TC-PLAN133 | normalizes the invite code to uppercase while typing | `test/unit/app/home-page.test.tsx` |
| TC-PLAN134 | refuses to join without an invite code | `test/unit/app/home-page.test.tsx` |
| TC-PLAN135 | navigates to the room with the upper-cased code | `test/unit/app/home-page.test.tsx` |
| TC-PLAN136 | creates a room and redirects to it | `test/unit/app/home-page.test.tsx` |
| TC-PLAN137 | shows a busy state while the room is being created | `test/unit/app/home-page.test.tsx` |
| TC-PLAN138 | shows an error when the room cannot be created | `test/unit/app/home-page.test.tsx` |
| TC-PLAN139 | shows a loading spinner while fetching the room | `test/unit/app/room-page.test.tsx` |
| TC-PLAN140 | shows the not-found state for an unknown room and navigates home | `test/unit/app/room-page.test.tsx` |
| TC-PLAN141 | asks for a display name and disables joining without one | `test/unit/app/room-page.test.tsx` |
| TC-PLAN142 | makes the first participant the host | `test/unit/app/room-page.test.tsx` |
| TC-PLAN143 | does not make late joiners the host | `test/unit/app/room-page.test.tsx` |
| TC-PLAN144 | rejects a display name that is already taken | `test/unit/app/room-page.test.tsx` |
| TC-PLAN145 | shows an error when joining fails | `test/unit/app/room-page.test.tsx` |
| TC-PLAN146 | joins as an observer without touching the database and without voting rights | `test/unit/app/room-page.test.tsx` |
| TC-PLAN147 | restores a returning participant from localStorage | `test/unit/app/room-page.test.tsx` |
| TC-PLAN148 | clears stale localStorage and falls back to the join screen | `test/unit/app/room-page.test.tsx` |
| TC-PLAN149 | inserts a new vote when the participant has not voted yet | `test/unit/app/room-page.test.tsx` |
| TC-PLAN150 | updates the existing vote instead of inserting a second one | `test/unit/app/room-page.test.tsx` |
| TC-PLAN151 | reveals votes with the calculated average and duration | `test/unit/app/room-page.test.tsx` |
| TC-PLAN152 | resets votes and clears the reveal state | `test/unit/app/room-page.test.tsx` |
| TC-PLAN153 | deactivates all topics and activates the selected one | `test/unit/app/room-page.test.tsx` |
| TC-PLAN154 | does not reset a revealed previous topic when switching | `test/unit/app/room-page.test.tsx` |
| TC-PLAN155 | flags overtime exactly once when the timer expires | `test/unit/app/room-page.test.tsx` |
| TC-PLAN156 | shows a countdown badge for a running timed topic | `test/unit/app/room-page.test.tsx` |
| TC-PLAN157 | offers the session summary once a topic has been revealed | `test/unit/app/room-page.test.tsx` |
| TC-PLAN158 | navigates back home from the header | `test/unit/app/room-page.test.tsx` |
| TC-PLAN159 | rejects requests without an authorization header | `test/unit/app/api/cron/keep-alive/route.test.ts` |
| TC-PLAN160 | rejects non-bearer authorization schemes | `test/unit/app/api/cron/keep-alive/route.test.ts` |
| TC-PLAN161 | rejects a wrong bearer token | `test/unit/app/api/cron/keep-alive/route.test.ts` |
| TC-PLAN162 | rejects a token of a different length (timing-safe comparison) | `test/unit/app/api/cron/keep-alive/route.test.ts` |
| TC-PLAN163 | rejects everything when CRON_SECRET is not configured | `test/unit/app/api/cron/keep-alive/route.test.ts` |
| TC-PLAN164 | returns row counts, the latest room and realtime reachability | `test/unit/app/api/cron/keep-alive/route.test.ts` |
| TC-PLAN165 | reports realtime as unreachable when the fetch fails | `test/unit/app/api/cron/keep-alive/route.test.ts` |
| TC-PLAN166 | reports realtime as unreachable when the env vars are missing | `test/unit/app/api/cron/keep-alive/route.test.ts` |
| TC-PLAN167 | returns 500 with the failing table when a query errors | `test/unit/app/api/cron/keep-alive/route.test.ts` |
| TC-PLAN183 | creates a room and redirects the host to the generated invite code | `test/unit/app/room-invite.test.tsx` |
| TC-PLAN184 | surfaces the error banner and stays put when room creation fails | `test/unit/app/room-invite.test.tsx` |
| TC-PLAN185 | uses the canned invite code returned by the stubbed generator | `test/unit/app/room-invite.test.tsx` |
| TC-PLAN186 | reports the failure through the real console.error collaborator | `test/unit/app/room-invite.test.tsx` |
| TC-PLAN187 | calls the mocked rooms.service exactly once with the generated code | `test/unit/app/room-invite.test.tsx` |
| TC-PLAN188 | joins a room using a randomly generated invite code | `test/unit/app/room-invite.test.tsx` |
| TC-PLAN190 | a gated room sends a request instead of entering the session | `test/unit/app/room-page.test.tsx` |
| TC-PLAN191 | keeps a restored pending row on the waiting screen | `test/unit/app/room-page.test.tsx` |
| TC-PLAN192 | enters the room the moment the row turns approved | `test/unit/app/room-page.test.tsx` |
| TC-PLAN193 | shows the host the request and approves it | `test/unit/app/room-page.test.tsx` |
| TC-PLAN194 | lets the host reject a request | `test/unit/app/room-page.test.tsx` |
| TC-PLAN195 | hides the access panel from an approved member | `test/unit/app/room-page.test.tsx` |
| TC-PLAN196 | switches the gate for the room | `test/unit/app/room-page.test.tsx` |
| TC-PLAN197 | rolls the toggle back when the room row cannot be saved | `test/unit/app/room-page.test.tsx` |
| TC-PLAN198 | a declined request can be sent again | `test/unit/app/room-page.test.tsx` |
| TC-PLAN199 | cancelling withdraws the request and frees the name | `test/unit/app/room-page.test.tsx` |
| TC-PLAN200 | re-opens this browser’s own pending row instead of a duplicate | `test/unit/app/room-page.test.tsx` |
| TC-PLAN201 | the first member still becomes host in a gated room | `test/unit/app/room-page.test.tsx` |
| TC-PLAN209 | creates a gated room when the approval checkbox is ticked | `test/unit/app/home-page.test.tsx` |
| TC-PLAN226 | renders an English document shell that contains its children | `test/unit/app/layout.test.tsx` |
| TC-PLAN227 | declares the application title and estimation keywords | `test/unit/app/layout.test.tsx` |
| TC-PLAN233 | no round-value query is issued while the topic stays unrevealed | `test/unit/app/room-page.test.tsx` |
| TC-PLAN234 | the reveal reads the full round before computing the consensus | `test/unit/app/room-page.test.tsx` |
| TC-PLAN168 | shows the hero and both actions | `test/e2e/home.spec.ts` |
| TC-PLAN169 | uppercases the invite code while typing | `test/e2e/home.spec.ts` |
| TC-PLAN170 | refuses to join without a code | `test/e2e/home.spec.ts` |
| TC-PLAN171 | navigates to the join screen for an existing room | `test/e2e/home.spec.ts` |
| TC-PLAN172 | creates a room and redirects to its join screen | `test/e2e/home.spec.ts` |
| TC-PLAN173 | shows the not-found state for an unknown code and navigates home | `test/e2e/room.spec.ts` |
| TC-PLAN174 | first joiner becomes the host with full controls | `test/e2e/room.spec.ts` |
| TC-PLAN175 | keeps a participant signed in across reloads | `test/e2e/room.spec.ts` |
| TC-PLAN176 | rejects a display name that is already taken | `test/e2e/room.spec.ts` |
| TC-PLAN177 | observers can watch but cannot vote | `test/e2e/room.spec.ts` |
| TC-PLAN178 | shows how many people are already in the room | `test/e2e/room.spec.ts` |
| TC-PLAN179 | host runs a full estimation cycle | `test/e2e/planning-session.spec.ts` |
| TC-PLAN180 | countdown flags overtime when the timer runs out | `test/e2e/planning-session.spec.ts` |
| TC-PLAN181 | leaving returns to the home page | `test/e2e/planning-session.spec.ts` |
| TC-PLAN182 | guest vote is combined into the revealed result | `test/e2e/planning-session.spec.ts` |
| TC-PLAN228 | an unapproved joiner receives no room content until the host approves | `test/e2e/host-approval.spec.ts` |
| TC-PLAN229 | a rejected joiner is told so and can ask again | `test/e2e/host-approval.spec.ts` |

**Total: 233 test cases**
