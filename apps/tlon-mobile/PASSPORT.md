# Split view for foldable phones

Open **Settings → Experimental features → Split view**. This switch is saved per ship on this device. Turn it off for the standard layout. If you previously enabled any foldable layout, the update selects Split view. Existing installations with no experiment enabled stay on the standard layout.

The Android app appears as **Sato - Preview**. Use the same signing key to [build an in-place update](MULTI_SHIP.md#android). Uninstalling clears local profiles. The screenshots below use test conversations. The installable APK contains the regular app.

On a Galaxy Z Fold, check **Settings → Display → Continue apps on cover screen** and allow **Sato - Preview** if you want to keep using it when you close the phone. [Samsung controls which apps stay open on the cover](https://www.samsung.com/us/support/answer/ANS10003219/).

## Split view

<details>
<summary>Find the switch in Experimental features</summary>

<img src="docs/passport/layout-choice.webp" alt="Experimental features with the single Split view switch on" width="220">

</details>

Choose Split view to keep the inbox on the left as you move between workspaces. Home shows individual conversations that need attention, including unpinned channels inside a workspace. The bell takes you to the full notification feed.

1. **Compare Home and Activity.** Unfold with no chat open. Try **With others** and **Messages** in the inbox. These filters affect only the left pane. Tap an unread channel in Home to go straight to its messages. Home also shows up to eight recent conversations below the unread list. The bell opens **All**, **Mentions** and **Replies** and marks the feed as seen.
2. **Find a message.** Select a group on the left. Pins and ordinary rows use the same rounded highlight. The magnifier above the chat searches that workspace. The one above the inbox searches the ship. Check the scope below the search bar, then use Back to return to the chat. In a gallery or notebook, use the magnifier in **Channels** for a workspace search.
3. **Switch channels.** The chat shows messages from the selected channel. To see summaries from other channels, open workspace Activity. Swipe the shortcuts below the title. On a sibling channel the first shortcut takes you back to the main chat. The strip hides while typing. Tap the rightmost panel button or swipe left on messages to open **Channels**. Pick a channel, or close the sidebar with **×**, a tap on the exposed chat, a rightward swipe or Android Back. With Channels open, the header bell shows activity just for that workspace.
4. **Catch up on threads.** Tap the reply arrow by the channel button. A dot indicates new activity. Choose an unread or past thread, or dismiss with **Done**, a tap outside or Android Back. Start a reply, close the phone and reopen it. Verify the same parent and draft.
5. **Make room.** Tap the panel icon beside the ship name. Navigation stays at bottom left when the inbox collapses. Tap the icon again to expand it. Home also expands the inbox. If a physical gap divides the display, each pane stays on its own page. The cover shows one pane with the same channel shortcuts and drawers.
6. **Try a form without sending anything.** Tap **+ → New custom workspace → Basic workspace** and type a name. Fold, unfold and check the name. Dismiss the form. Repeat with a search under **+ → New Message**. The sheet stays open with the same search text and results.

| Home | Bell |
| --- | --- |
| <img src="docs/passport/split-home.webp" alt="Unread and recent conversations beside the inbox" width="420"> | <img src="docs/passport/split-activity.webp" alt="Activity with All, Mentions and Replies beside the same inbox" width="420"> |
| **Selected group in the list** | **Selected pinned group** |
| <img src="docs/passport/split-row.webp" alt="Garden group selected in the inbox" width="420"> | <img src="docs/passport/split-chat.webp" alt="Field notes selected in the grid with the same rounded fill" width="420"> |
| **Channel sidebar** | **Collapsed inbox** |
| <img src="docs/passport/split-channel-menu.webp" alt="Narrow Channels sidebar at the right edge with the chat still visible" width="420"> | <img src="docs/passport/split-rail.webp" alt="Chat with navigation tucked into the lower left" width="420"> |
| **Workspace search** | **Workspace activity** |
| <img src="docs/passport/split-search.webp" alt="Results for trail across three channels in Field notes" width="420"> | <img src="docs/passport/split-workspace-activity.webp" alt="Activity for Field notes with the inbox still available" width="420"> |

### Check thread scrolling

| Short list | Unread first | Scrolled past 32 |
| --- | --- | --- |
| <img src="docs/passport/split-threads.webp" alt="Four discussions in Field notes" width="300"> | <img src="docs/passport/split-unread.webp" alt="New activity in Studio above the past discussions" width="300"> | <img src="docs/passport/split-history.webp" alt="Proof sets 32 and 33 in one continuous list" width="300"> |

Open a channel that has more than 32 discussions. Drag vertically starting on a thread preview, then flick through **Past threads**. The drawer should stay open and older rows should appear without a page change. Try a short swipe on the first and last row, including in a channel with too few threads to scroll. A tap should still open the correct discussion. Use Back to return to the channel.

The drawer reads the local thread index in batches of 32, unread first. A reaction can count as new activity with zero replies. Visible rows subscribe to edits and hides. When an unread refers to a missing group message, the drawer requests up to four originals on opening and another batch as you scroll. Failed requests can be retried at the bottom. For DMs and group DMs the unread index lacks the author's ID required by the server, so missing originals wait for normal message sync.

<details>
<summary>Compare swiping the shortcuts with opening the channel menu</summary>

Swipe left on the shortcuts until the last channel appears. The conversation stays in place, even if you swipe again at the end. Press and hold a shortcut to see its actions. Then swipe left on the messages. Channels slides in from the right, leaving part of the chat available to dismiss it. A workspace with a channel called **General** uses that name in both places.

| Scrolled to Reading list | Channel sidebar on the cover |
| --- | --- |
| <img src="docs/passport/split-scrolled.webp" alt="Last channel visible with the same messages below" width="420"> | <img src="docs/passport/split-cover-menu.webp" alt="Channel sidebar over part of the cover chat" width="190"> |

</details>

<details>
<summary>Check the cover and follow one unsent reply across displays</summary>

| Cover inbox | Cover chat |
| --- | --- |
| <img src="docs/passport/split-cover.webp" alt="Compact grid of pinned workspaces above recent chats on the cover" width="220"> | <img src="docs/passport/split-cover-chat.webp" alt="Cover chat with the channel strip above the messages and the composer at the bottom" width="220"> |

In **Field notes**, the reply “Save a seat for me.” stays under the same parent message from the first keystroke through closing and reopening the phone.

| Typing | Folded | Reopened |
| --- | --- | --- |
| <img src="docs/passport/split-typing.webp" alt="Unsent reply above the keyboard in the right pane" width="330"> | <img src="docs/passport/split-cover-reply.webp" alt="Same reply in a single pane on the cover" width="170"> | <img src="docs/passport/split-reply.webp" alt="The inbox and same unsent reply after unfolding" width="330"> |

</details>

## What changes on a fold

- Home reuses the inbox query for readable channels and DMs. It skips pending invitations, keeps unread channels first and sorts the eight recent rows by last post time. The notification feed and its seen marker belong to Activity.
- Channels slides over the conversation without moving the composer. It takes about half of a typical inner pane, caps its usable width at 336 points or dp, and leaves at least 56 for tapping the exposed chat on a narrow cover.
- The React Native stack owns one conversation and composer. Adding, moving or hiding the side panel preserves that subtree. Switching ships still follows the [multi-ship lifecycle](MULTI_SHIP.md).
- At 600 usable points or dp, a flat window can fit a 240-unit list and a 360-unit conversation. Large type can require more room. The keyboard changes the available height without deciding whether a two-column conversation fits.
- A native reserved-regions provider reports separating vertical divisions relative to the window. Each pane gets its own page with space around the hinge. If the pages are too narrow, use the compact controls. Ordinary windows and tabletop poses use the available width. Side safe areas, including the iPhone Duo rail, are excluded before sizing.
- Both native manifests support resizing. Android handles display, density and layout changes in the existing activity. The iOS targets allow landscape and the native message list remeasures its content. A new native build is required. Changing the layout adds no accounts or notification registrations. Split view uses the existing thread sync to recover missing group threads.

### iPhone rotation

In earlier iPhone 16e simulator checks, the same native text field kept “I can bring coffee.” throughout seven Split view checks. The editor and Send button stayed inside the safe area and above the keyboard when it was visible. The test covered both landscape directions, returning to portrait, changing themes and placing a 12-point simulated gap between the panes.

| Split view with Activity | Split view with an unsent message |
| --- | --- |
| <img src="docs/passport/ios-split-activity.webp" alt="iPhone landscape with the inbox beside Activity" width="420"> | <img src="docs/passport/ios-split-chat.webp" alt="Same landscape window with Field notes and an unsent draft" width="420"> |

These frames predate the final header adjustment. In light mode, messages could show through the title when the strip was visible. The iOS header now requests the theme background and uses the space between the back button and the two right actions. On a new iOS build, scroll long messages behind the title and check that **Field notes** fits in portrait and stays legible in both themes. Also repeat the channel swipes, drawer paging and in-progress form checks on iOS. The latest iOS JavaScript bundle compiled with Hermes and the title sizing tests passed. The simulator run covered an earlier revision.

## Device review

1. Test with Split view off and on. Try both rotation directions, large text, a partial fold and a fully open display. Check the caret, the last message, Back and the sending identity.
2. Fold and unfold while searching, replying, sorting pins, editing a notebook and viewing a gallery. Check a long-press menu near the bottom edge. Try a workspace pinned to a bottom tab as well as a regular chat.
3. Use different Split view and theme settings on a hosted and a self-hosted ship. Restart and switch back. Verify the active palette and layout. Send only after confirming the current ship and conversation.
4. Test iOS separately with a signed device build. Verify the safe areas, native Back gestures, the software keyboard during rotation, and the thread drawer. The screenshots above come from previous simulator work. The latest Android changes still need an iOS pass.

### Test scope

Android instrumentation used an isolated app with sample conversations at 1248 × 1972 and 2000 × 1510. A short swipe, a drag back to the starting point and repeated swipes through 38 visible discussions left the drawer open. Tapping “Proof set 37” then opened that thread. The test also preserved a draft across displays. The same workspace showed five activity summaries with Split view off and zero with it on, including on the cover.

The selected pin and list row matched in both Gruvbox and light mode. The offline sample verified the retry state for a missing parent. Recovering that message from a live ship still needs a device test.

Previous runs also exercised the transition from 599 to 600 dp, large text, a simulated separating fold and preserving a draft during a density change.

Physical hardware, Samsung's display handoff policy, signed iPhone installs, live ship logins, network delivery and push notifications still need a device pass. The layout control does not change the [multi-ship notification policy](MULTI_SHIP.md#notification-delivery).
