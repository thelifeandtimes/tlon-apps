# Foldable layouts

Open **Settings → Experimental features → Foldable layout** in the native app. The selection applies immediately and is local to the current ship on this device. Choose **Standard** to return to the original list and conversation. All modes allow rotation and resizing. There is no hardware allowlist.

To try **Split view**, choose it here even if you previously used Inbox, Dock or Threads. Existing preferences survive an update. Pin a few workspaces, leave at least one unpinned and pick a channel with replies. Tap Home to see unread channels and recent conversations.

For comparison, **Inbox**, **Dock** and **Threads** each put a single panel beside the conversation. Their matching header button hides and restores the panel on a wide screen or brings up its compact control on the cover. While you edit a message, the app hides shortcuts that would replace the editor.

The Android app appears as **Sato - Preview**. Use the same signing key to [build an in-place update](MULTI_SHIP.md#android). Uninstalling clears local profiles. The screenshots below use test conversations. The installable APK contains the regular app.

On a Galaxy Z Fold, check **Settings → Display → Continue apps on cover screen** and allow **Sato - Preview** if you want to keep using it when you close the phone. [Samsung controls which apps stay open on the cover](https://www.samsung.com/us/support/answer/ANS10003219/).

<details>
<summary>Find the layout selector on the cover</summary>

<img src="docs/passport/layout-choice.webp" alt="Experimental features with Standard, Inbox, Dock, Threads and Split view in one radio group" width="280">

</details>

## Split view

Choose Split view to keep the inbox on the left as you move between workspaces. Home shows individual conversations that need attention, including unpinned channels inside a workspace. The bell takes you to the full notification feed.

1. **Compare Home and Activity.** Unfold with no chat open. Try **With others** and **Messages** in the inbox. These filters affect only the left pane. Tap an unread channel in Home to go straight to its messages. Home also shows up to eight recent conversations below the unread list. The bell opens **All**, **Mentions** and **Replies** and marks the feed as seen.
2. **Find a message.** Select a group on the left. The magnifier above the chat searches that workspace. The one above the inbox searches the ship. Check the scope below the search bar, then use Back to return to the chat. In a gallery or notebook, use the magnifier in **Channels** for a workspace search.
3. **Switch channels.** Swipe the shortcuts below the title. On a sibling channel the first shortcut takes you back to the main chat. The strip hides while typing. Tap the rightmost panel button or swipe left on messages to open **Channels**. Pick a channel, or close the sidebar with **×**, a tap on the exposed chat, a rightward swipe or Android Back. With Channels open, the header bell shows activity just for that workspace.
4. **Catch up on threads.** Tap the reply arrow by the channel button. A dot indicates new activity. Choose an unread or past thread, or dismiss with **Done**, a tap outside or Android Back. Start a reply, close the phone and reopen it. Verify the same parent and draft.
5. **Make room.** Tap the panel icon beside the ship name. Navigation stays at bottom left when the inbox collapses. Tap the icon again to expand it. Home also expands the inbox. If a physical gap divides the display, each pane stays on its own page. The cover shows one pane with the same channel shortcuts and drawers.
6. **Try a form without sending anything.** Tap **+ → New custom workspace → Basic workspace** and type a name. Fold, unfold and check the name. Dismiss the form. Repeat with a search under **+ → New Message**. The sheet stays open with the same search text and results.

| Home | Bell |
| --- | --- |
| <img src="docs/passport/split-home.webp" alt="Unread and recent conversations beside the inbox" width="420"> | <img src="docs/passport/split-activity.webp" alt="Activity with All, Mentions and Replies beside the same inbox" width="420"> |
| **Workspace chat** | **Channel sidebar** |
| <img src="docs/passport/split-chat.webp" alt="Search, Threads and Channels at the upper right of the chat" width="420"> | <img src="docs/passport/split-channel-menu.webp" alt="Narrow Channels sidebar at the right edge with the chat still visible" width="420"> |
| **Workspace search** | **Workspace activity** |
| <img src="docs/passport/split-search.webp" alt="Results for trail across three channels in Field notes" width="420"> | <img src="docs/passport/split-workspace-activity.webp" alt="Activity for Field notes with the inbox still available" width="420"> |
| **Unread and past threads** | **Collapsed inbox** |
| <img src="docs/passport/split-threads.webp" alt="On-demand discussions over the right side of the chat" width="420"> | <img src="docs/passport/split-rail.webp" alt="Chat with navigation tucked into the lower left" width="420"> |

The Threads drawer shows up to 32 discussions per page from the current channel's local history, with unread activity first. A reaction can count as new activity even if there are no replies. Use **Next** and **Previous** to page through older discussions. If the device is missing a group thread's original message, **Load older threads** requests up to four at a time. In a DM or group DM, fetching a missing message requires its author's identity, so those threads become available after the messages sync.

<details>
<summary>Compare swiping the shortcuts with opening the channel menu</summary>

Swipe left on the shortcuts until the last channel appears. The conversation stays in place, even if you swipe again at the end. Press and hold a shortcut to see its actions. Then swipe left on the messages. Channels slides in from the right, leaving part of the chat available to dismiss it. A workspace with a channel called **General** uses that name in both places.

| Scrolled to Reading list | Channel sidebar on the cover |
| --- | --- |
| <img src="docs/passport/split-scrolled.webp" alt="Last channel visible with the same messages below" width="420"> | <img src="docs/passport/split-cover-menu.webp" alt="Channel sidebar beside a draft on the cover" width="190"> |

</details>

<details>
<summary>Check the cover and follow one unsent reply across displays</summary>

| Cover inbox | Cover chat |
| --- | --- |
| <img src="docs/passport/split-cover.webp" alt="Compact grid of pinned workspaces above recent chats on the cover" width="220"> | <img src="docs/passport/split-cover-chat.webp" alt="Cover chat with the channel strip above the messages and a draft at the bottom" width="220"> |

In **Field notes**, the reply “Save a seat for me.” stays under the same parent message from the first keystroke through closing and reopening the phone.

| Typing | Folded | Reopened |
| --- | --- | --- |
| <img src="docs/passport/split-typing.webp" alt="Unsent reply above the keyboard in the right pane" width="330"> | <img src="docs/passport/split-cover-reply.webp" alt="Same reply in a single pane on the cover" width="170"> | <img src="docs/passport/split-reply.webp" alt="The inbox and same unsent reply after unfolding" width="330"> |

</details>

## Inbox

On the cover, pins form a compact grid so recent chats are still visible. Open a chat, tap the sidebar button, and search by name. Unfold with the search still open. The same results appear on the left. Fold again and tap the sidebar button to resume the search. Pick a second conversation and use Back to check the route. Selecting a chat or dismissing the picker clears the filter.

This favors people who recognize names, message previews and unread counts. It gives up some message width to keep the next destination visible. On Workspaces, pins take their own column only when there are other rows alongside them.

| Cover picker | Open conversation |
| --- | --- |
| <img src="docs/passport/inbox-cover.webp" alt="Inbox search sheet over the current chat" width="220"> | <img src="docs/passport/inbox-open.webp" alt="Search results and chat side by side" width="480"> |

## Dock

Open a chat and swipe through the avatars under its header. Start a draft on the cover, unfold with the keyboard up, then dismiss it. The draft stays in place. Tap the pin icon to compare the conversation with and without the Dock.

The narrow rail prioritizes reading width and quick switches by icon. Similar-looking workspaces are easier to distinguish in Inbox. The cover strip yields its space to the keyboard. On especially short windows the pin opens a picker. Across a separating hinge, a grid fills the left page.

| Cover shortcuts | Open conversation |
| --- | --- |
| <img src="docs/passport/dock-cover.webp" alt="A horizontal row of chat icons below the header" width="220"> | <img src="docs/passport/dock-open.webp" alt="Avatar rail next to a conversation and a draft" width="480"> |

## Threads

Use the reply arrow on the cover, open a discussion, and start a reply. Unfold and choose a sibling discussion on the right. Return to the first, verify its draft and use Back once to reach the chat. Pins appear as cards on Workspaces.

This layout keeps the discussion list beside the chat or its replies. It is a local index into the loaded page. Up to 32 eligible parent messages supply active discussions sorted by latest reply, plus up to eight starters if writing is permitted. The list updates from the ship's post cache. Invitations, blocked authors and hidden messages stay out. An older thread outside this page is still reachable from its message.

| Cover discussions | Open reader |
| --- | --- |
| <img src="docs/passport/threads-cover.webp" alt="Active threads in a sheet on the cover" width="220"> | <img src="docs/passport/threads-open.webp" alt="Selected discussion and adjacent thread index" width="480"> |

## What changes on a fold

- Home reuses the inbox query for readable channels and DMs. It skips pending invitations, keeps unread channels first and sorts the eight recent rows by last post time. The notification feed and its seen marker belong to Activity.
- Channels slides over the conversation without moving the composer. It takes about half of a typical inner pane, caps its usable width at 336 points or dp, and leaves at least 56 for tapping the exposed chat on a narrow cover.
- The React Native stack owns one conversation and composer. Adding, moving or hiding the side panel preserves that subtree. Switching ships still follows the [multi-ship lifecycle](MULTI_SHIP.md).
- At 600 usable points or dp, a flat window can fit a 240-unit list and a 360-unit conversation. Large type can require more room. The Dock needs 76 units. The keyboard changes the available height without deciding whether a two-column conversation fits.
- A native reserved-regions provider reports separating vertical divisions relative to the window. Each pane gets its own page with space around the hinge. If the pages are too narrow, use the compact controls. Ordinary windows and tabletop poses use the available width. Side safe areas, including the iPhone Duo rail, are excluded before sizing.
- Both native manifests support resizing. Android handles display, density and layout changes in the existing activity. The iOS targets allow landscape and the native message list remeasures its content. A new native build is required. Changing the layout adds no accounts or notification registrations. Split view uses the existing thread sync when you ask for missing group threads.

### Keep a draft across displays

The same reply stays unsent in all three frames. The keyboard can dismiss during a display change. The reply and its parent should survive.

| Partly open | Folded | Reopened |
| --- | --- | --- |
| <img src="docs/passport/book-reply.webp" alt="Reply and keyboard on the left page with the discussion list to the right" width="330"> | <img src="docs/passport/cover-reply.webp" alt="The same unsent text on the compact display" width="170"> | <img src="docs/passport/open-reply.webp" alt="The draft and discussion list after reopening" width="330"> |

### iPhone rotation

On the iPhone 16e simulator, the same native text field kept “I can bring coffee.” throughout seven Split view checks. The editor and Send button stayed inside the safe area and above the keyboard when it was visible. The test covered both landscape directions, returning to portrait, changing themes and placing a 12-point simulated gap between the panes.

| Split view with Activity | Split view with an unsent message |
| --- | --- |
| <img src="docs/passport/ios-split-activity.webp" alt="iPhone landscape with the inbox beside Activity" width="420"> | <img src="docs/passport/ios-split-chat.webp" alt="Same landscape window with Field notes and an unsent draft" width="420"> |

These frames predate the final header adjustment. In light mode, messages could show through the title when the strip was visible. The iOS header now requests the theme background and uses the space between the back button and the two right actions. On a new iOS build, scroll long messages behind the title and check that **Field notes** fits in portrait and stays legible in both themes. Also repeat the channel swipes, drawer paging and in-progress form checks on iOS. The latest iOS JavaScript bundle compiled with Hermes and the title sizing tests passed. The simulator run covered an earlier revision.

With Dock selected, rotate the chat from portrait to landscape. Check that the channel name stays readable between the buttons and that the shortcuts move from the top to the left. The lower landscape frame uses Threads with a 12-point center division supplied by the test fixture. It shows how the title and discussion list fit on opposite pages.

| Portrait, 390 × 844 | Landscape, 844 × 390 |
| --- | --- |
| <img src="docs/passport/ios-dock-portrait.webp" alt="Dark theme and the compact Dock below the full chat title" width="200"> | <img src="docs/passport/ios-dock-landscape.webp" alt="Dock aligned along the left safe edge after rotation" width="440"><br><img src="docs/passport/ios-simulated-fold.webp" alt="Conversation and its title on the left, discussion list on the right of a simulated fold" width="440"> |

## Device review

1. Start on Standard. Repeat all four layouts with the keyboard open, with large text, and in both rotation directions. Check the caret, the last message, Back and the sending identity. Try a partial fold as well as a fully open display.
2. Sweep from cover to inner display while searching, replying, sorting pins, editing a notebook and viewing a gallery. Check a long-press menu near the bottom edge. Try a workspace pinned to a bottom tab as well as a regular chat.
3. Select different layouts and themes on a hosted and a self-hosted ship. Restart, switch back and open the ship tray from both Workspaces and Settings. Verify the active palette and layout. Send only after confirming the current ship and conversation.
4. On iPhone Duo, build with the [iOS 27.1 SDK or newer](https://developer.apple.com/iphone-duo/prepare/) for native window behavior. The separate `duo-simulator` EAS profile targets the [Expo SDK 58 image](https://expo.dev/blog/supporting-iphone-duo). The regular release profiles retain their existing toolchain. Check the vertical tab rail on the cover and both sides of Split View, rotate into horizontal bars, and test a real keyboard, safe areas, native back gestures and image reflow. A simulator build cannot be installed on an iPhone.

### Test scope

Android instrumentation ran against an isolated build with local test data. The cover and inner screen comparisons use [Galaxy Z Fold8 display sizes](https://www.samsung.com/uk/support/mobile-devices/what-is-the-difference-between-the-galaxy-z-fold-models/) of 1248 × 1972 and 2448 × 1848 pixels at a test density of 450 dpi. The draft sequence uses a second configuration at 880 × 1392 and 1728 × 1304 with a separating fold.

Additional cases covered a short landscape window, larger text, pinned tabs, message actions, galleries, notebook editing, light and dark themes, and switching between discussions. A separate run covered the unseeded sign-in screens. A density-change test resized the chat with the keyboard open, moved an Inbox filter from the cover to the inner display, and checked the draft and Send button after reopening.

Split view checks included the transition from 599 to 600 dp, a 2000 × 1510 window at 385 dpi, 130% and 170% system text, and a simulated separating fold. The Activity badge stayed visible on Home and cleared on opening the bell. The thread checks covered an older page, hidden messages, new activity without a reply and an offline retry. The Android tests also checked swipes on the channel strip and in the chat, long presses, and preserving a workspace name and contact search across display changes.

An additional Android run started with an empty inbox, then populated it and changed unread counts without restarting the app. It checked that Home excludes pending invites and unavailable channels, hides blocked and hidden message text and keeps notification-only dots even without an unread count. Workspace search found matches in three channels. Switching to the inbox magnifier returned the scope to the whole ship.

On iOS, the 16e simulator ran Split view, Inbox, Dock and Threads in portrait and landscape. Tests also opened the ship tray, gallery and notebook editor. For the book layout, the test injected a fold into the same context used for native window measurements.

Physical hardware, Samsung's display handoff policy, signed iPhone installs, live ship logins, network delivery and push notifications still need a device pass. The layout control does not change the [multi-ship notification policy](MULTI_SHIP.md#notification-delivery).
