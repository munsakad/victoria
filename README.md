# Until We Find Each Other

A browser adventure made for Victoria and a companion. Begin together under the stars, survive the storm in separate 3D worlds, and relight the Haven lighthouse when you reunite.

## Play

Run `npm ci` and `npm start`, or open the [live game](https://munsakad.github.io/victoria/). Choose **Play on one device** if you want to take turns.

For online play choose **Create a room**. Enter your answer to the memory question and optionally write an ending letter for Victoria. Share the invitation and keep the host tab open. The second player opens the link and chooses **Enter the room**.

At the beach, look up at the stars and take your partner's hand. In an online room, both players do this before the storm begins. Run up the beach to the two lights. Steer with A/D, the left and right arrows, or the on-screen controls. Press Space or Jump to clear the marked driftwood. If the tide catches you, restart at the beach checkpoint.

Move with WASD, arrow keys, click-to-walk, or the touch controls. Collect three fragments, then use the **Guide** screen in the phone to send your partner their rune. Past each gate is a five-step river crossing. Each player can see the other player's route. Text or call out the safe lane before your partner jumps. Move sideways on the landing or tap a stone to line up, then press Space or Jump. A wrong step returns you to the last landing. In pass-and-play, use **Switch** to cross as the second traveler.

Once both travelers cross, Chapter II begins at Haven Lighthouse. Each traveler lights two marked lanterns on the trail. When all four are lit, head to the cottage to read Victoria’s letter and finish the adventure. After an online disconnect, **Continue on this device** keeps the current progress in pass-and-play.

## Phone

The in-game phone supports messages, one-tap directions, and optional browser-to-browser voice. Start or answer a call to grant microphone access. Ending a call stops microphone capture. Online rooms and voice use WebRTC with PeerJS Cloud signaling. Voice needs HTTPS or localhost. Text never requires microphone permission. Progress lasts for the current session.

Restrictive networks can require a TURN relay. To add one for GitHub Pages, set the repository Actions variable `VICTORIA_TURN_ENDPOINT` to an HTTPS endpoint that returns `{"iceServers": [...]}`. It should allow requests from the game origin and issue short-lived credentials. For a local build, use `REACT_APP_TURN_ENDPOINT`. Keep permanent TURN credentials on the credential server.

## Hosting

Run `npm run build` and upload the contents of `build/` to an HTTPS static host. The workflow in `.github/workflows/pages.yml` deploys successful builds from `main` to GitHub Pages.
