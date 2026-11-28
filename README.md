# Until We Find Each Other

A browser-based 3D adventure for Victoria and a companion. This first release follows Chapter I, *A Sign of Life*, and ends with a reunion in Haven.

## Play locally

Run `npm ci` and `npm start`. Open the address printed by the dev server. **Play on one device** lets two players take turns and complete the chapter without the online service.

## Play together

Choose **Create a room**, enter a short answer to the memory question, and optionally write a letter for Victoria. Copy the invitation and share it with her while keeping your tab open. Victoria opens the link on her device and chooses **Enter the room**.

Use WASD, the arrow keys, or the touch controls. Follow the light beams to collect three fragments. Each fragment lets you send one message with your Whisperstone. Exchange the runes shown in your worlds, then meet at your respective gates. When Victoria chooses the correct rune, she can offer the personal answer you shared with her.

The room uses a WebRTC data channel and PeerJS Cloud signaling. Room progress lasts for the current live session. Some network combinations require a TURN relay. Keep the invitation between the two players. The memory answer and letter are entered at runtime and are never included in the build.

## Put the game on your website

Run `npm ci` and `npm run build`, then upload the **contents** of `build/` to your static host, for example under `/victoria/`. Use HTTPS for the published site. Assets use relative paths, so the game also works under a GitHub Pages repository path. If using GitHub Pages with Actions, upload `build/` as the Pages artifact and deploy it through the Pages workflow.

[GitHub Pages workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
