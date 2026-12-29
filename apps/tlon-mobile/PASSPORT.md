# Foldable layouts

Open **Settings → Experimental features → Foldable layout** in the native app. The selection applies immediately and is local to the current ship on this device. Choose **Standard** to return to the original list and conversation. All modes allow rotation and resizing. There is no hardware allowlist.

For the quickest comparison, pin a few chats in Workspaces and leave at least one unpinned. Pick a chat that already has replies. In a conversation the matching header button hides and restores the panel on a wide screen or brings up its compact control on the cover. The button can be hidden during an edit or if the chat does not permit that action.

The Android app appears as **Sato - Preview**. Use the same signing key to [build an in-place update](MULTI_SHIP.md#android). Uninstalling clears local profiles. The screenshots below use test conversations. The installable APK contains the regular app.

On a Galaxy Z Fold, check **Settings → Display → Continue apps on cover screen** and allow **Sato - Preview** if you want to keep using it when you close the phone. [Samsung controls which apps stay open on the cover](https://www.samsung.com/us/support/answer/ANS10003219/).

<details>
<summary>Find the layout selector on the cover</summary>

<img src="docs/passport/layout-choice.webp" alt="Experimental features with Standard, Inbox, Dock and Threads in one radio group" width="280">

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

- The React Native stack owns one conversation and composer. Adding, moving or hiding the side panel preserves that subtree. Switching ships still follows the [multi-ship lifecycle](MULTI_SHIP.md).
- At 600 usable points or dp, a flat window can fit a 240-unit list and a 360-unit conversation. Large type can require more room. The Dock needs 76 units. The keyboard changes the available height without deciding whether a two-column conversation fits.
- A native reserved-regions provider reports separating vertical divisions relative to the window. Each pane gets its own page with space around the hinge. If the pages are too narrow, use the compact controls. Ordinary windows and tabletop poses use the available width. Side safe areas, including the iPhone Duo rail, are excluded before sizing.
- Both native manifests support resizing. Android handles display, density and layout changes in the existing activity. The iOS targets allow landscape and the native message list remeasures its content. A new native build is required. The experimental settings add no ship requests, accounts or notification registrations.

### Keep a draft across displays

The same reply stays unsent in all three frames. The keyboard can dismiss during a display change. The reply and its parent should survive.

| Partly open | Folded | Reopened |
| --- | --- | --- |
| <img src="docs/passport/book-reply.webp" alt="Reply and keyboard on the left page with the discussion list to the right" width="330"> | <img src="docs/passport/cover-reply.webp" alt="The same unsent text on the compact display" width="170"> | <img src="docs/passport/open-reply.webp" alt="The draft and discussion list after reopening" width="330"> |

### iPhone rotation

These are iPhone 16e simulator screenshots. With Dock selected, rotate the chat from portrait to landscape. Check that the channel name stays readable between the buttons and that the shortcuts move from the top to the left. The lower landscape frame uses Threads with a 12-point center division supplied by the test fixture. It shows how the title and discussion list fit on opposite pages.

| Portrait, 390 × 844 | Landscape, 844 × 390 |
| --- | --- |
| <img src="docs/passport/ios-dock-portrait.webp" alt="Dark theme and the compact Dock below the full chat title" width="200"> | <img src="docs/passport/ios-dock-landscape.webp" alt="Dock aligned along the left safe edge after rotation" width="440"><br><img src="docs/passport/ios-simulated-fold.webp" alt="Conversation and its title on the left, discussion list on the right of a simulated fold" width="440"> |

## Device review

1. Start on Standard. Repeat the three flows above with the keyboard open, with large text, and in both rotation directions. Check the caret, the last message, Back and the sending identity. Try a partial fold as well as a fully open display.
2. Sweep from cover to inner display while searching, replying, sorting pins, editing a notebook and viewing a gallery. Check a long-press menu near the bottom edge. Try a workspace pinned to a bottom tab as well as a regular chat.
3. Select different layouts and themes on a hosted and a self-hosted ship. Restart, switch back and open the ship tray from both Workspaces and Settings. Verify the active palette and layout. Send only after confirming the current ship and conversation.
4. On iPhone Duo, build with the [iOS 27.1 SDK or newer](https://developer.apple.com/iphone-duo/prepare/) for native window behavior. The separate `duo-simulator` EAS profile targets the [Expo SDK 58 image](https://expo.dev/blog/supporting-iphone-duo). The regular release profiles retain their existing toolchain. Check the vertical tab rail on the cover and both sides of Split View, rotate into horizontal bars, and test a real keyboard, safe areas, native back gestures and image reflow. A simulator build cannot be installed on an iPhone.

### Test scope

Android instrumentation ran against an isolated build with local test data. The three layout comparisons use [Galaxy Z Fold8 display sizes](https://www.samsung.com/uk/support/mobile-devices/what-is-the-difference-between-the-galaxy-z-fold-models/) of 1248 × 1972 and 2448 × 1848 pixels at a test density of 450 dpi. The draft sequence uses a second configuration at 880 × 1392 and 1728 × 1304 with a separating fold.

Additional cases covered a short landscape window, larger text, pinned tabs, message actions, galleries, notebook editing, light and dark themes, and switching between discussions. A separate run covered the unseeded sign-in screens. A density-change test resized the chat with the keyboard open, moved an Inbox filter from the cover to the inner display, and checked the draft and Send button after reopening.

On iOS, the 16e simulator ran all three layouts in portrait and landscape. The test also opened the ship tray, gallery and notebook editor. For the book layout, the test injected a fold into the same context used for native window measurements.

Physical hardware, Samsung's display handoff policy, signed iPhone installs, live ship logins, network delivery and push notifications still need a device pass. The layout control does not change the [multi-ship notification policy](MULTI_SHIP.md#notification-delivery).
