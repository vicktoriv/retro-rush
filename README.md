# Retro Rush

An endless top-down highway racer with pixel art, drawn on a plain HTML canvas. It runs fully offline, with no build step and no dependencies.

## Play

Download or clone this repository, then open `index.html` in your browser.

### As a Chrome extension

1. Open `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and choose the `extension` folder (or unzip `Retro Rush.zip` and choose the folder inside).
4. Click the Retro Rush icon in the toolbar to play.

## Controls

| Key | Action |
| --- | --- |
| Left / Right | Choose a car (title screen), steer |
| Up | Accelerate |
| Down | Brake |
| Enter, Space or Up | Start, restart |
| P or Esc | Pause, resume |
| M, or click the SOUND box | Mute, unmute |

## How it works

- **Fuel:** it burns as you drive. Touch a fuel tanker to top up. The run ends when the tank is empty.
- **Car lives:** each hard hit greys out one of the three car icons, makes the car pull to one side and leak fuel, and lowers its top speed.
- **Wrecks:** the third hit wrecks the car. You lose fuel and score, and restart with one life restored.
- **Repairs:** touch a repair tow truck to fix all damage.
- **Scrapes:** side swipes cost speed, hard ones cost score, and enough of them count as a hit.
- **Scenery:** the road passes through Town, Green Valley, Desert and Rocky Canyons, with a day and night cycle.
- **Saved locally:** your high score and chosen car are kept in the browser.

## Files

| File | Contents |
| --- | --- |
| `index.html` | Page that loads the game |
| `game.js` | Game logic and drawing |
| `sprites.js` | Pixel art and font |
| `audio.js` | Music and sound effects |
| `extension/` | Chrome extension build (a copy of the files above, plus manifest and icons) |
