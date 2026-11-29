<p align="center"><img src="docs/images/logo.png" alt="Retro Rush: Life is a Highway" width="520"></p>

An endless top-down highway racer with pixel art, drawn on a plain HTML canvas. It runs fully offline, with no build step and no dependencies.

<p align="center"><img src="docs/images/title.png" alt="Title screen with car selection" width="720"></p>

## Play

Download or clone this repository, then open `index.html` in your browser.

### As a Chrome extension

1. Open `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and choose the `extension` folder (or unzip `Retro Rush.zip` and choose the folder inside).
4. Click the Retro Rush icon in the toolbar to play.

### Updating to a new version

1. Get the latest files: pull the repository, or download the new `Retro Rush.zip`.
2. If you use the zip, unzip it and replace the old `extension` folder with the new one, in the same place.
3. Open `chrome://extensions` and click the reload button on Retro Rush.
4. Close any open game tab and open the game again.

If you play by opening `index.html`, just refresh the page.

## Controls

| Key | Action |
| --- | --- |
| Left / Right | Choose a car (title screen), steer |
| Up | Accelerate |
| Down | Brake |
| Enter, Space or Up | Start, restart |
| P or Esc | Pause, resume |
| M, or click the SOUND box | Mute, unmute |

## Your cars

Pick one on the title screen; your choice is remembered. All three drive the same.

![Red GT, Yellow Muscle and Green Rally](docs/images/cars-player.png)

## Traffic

Calm traffic early on. Police and rival racers become more common the further you go.

![Sedan, taxi, van, bike, truck and bus](docs/images/cars-traffic.png)

![Racer, speeder, police and ambulance](docs/images/cars-rivals.png)

| Vehicle | Behaviour |
| --- | --- |
| Sedan, taxi, van, truck, bus, ambulance | Hold their lane |
| Bike | Weaves gently |
| Police | Weaves widely |
| Racer | Cuts into your lane once |
| Speeder | Comes up from behind, swerves round you and cuts in front. A flashing arrow warns you |

## Scenes

The road changes every 5 km, then the cycle repeats.

| Town | Green Valley |
| --- | --- |
| ![Town](docs/images/zone-town.png) | ![Green Valley](docs/images/zone-valley.png) |
| **Desert** | **Rocky Canyons** |
| ![Desert](docs/images/zone-desert.png) | ![Rocky Canyons](docs/images/zone-canyon.png) |

### Day and night

Each 12 km cycle is 6 km of day, 1 km of dusk, 4 km of night and 1 km of dawn. At night, vehicles use headlights and tail lights.

<p align="center"><img src="docs/images/night.png" alt="Night driving with headlights" width="720"></p>

## Service trucks

![Fuel tanker and repair truck](docs/images/trucks-service.png)

Touch a service truck to use it. Each works once and is worth 500 points.

### Fuel tanker

- Adds 25 fuel.
- Only appears when your fuel is below 65.
- Honks so you can hear it coming.

<p align="center"><img src="docs/images/fuel-tanker.png" alt="Low fuel with a fuel tanker ahead" width="720"></p>

### Repair truck

- Repairs all damage to the car: dents, cracked windshield, smoke, side pull, fuel leak, reduced top speed and built-up scratches.
- Lost car lives stay lost until you start a new game.
- Only appears when your car is damaged, after a random wait.

<p align="center"><img src="docs/images/repair-truck.png" alt="Damaged car with a repair truck ahead" width="720"></p>

## Mechanics

### Dashboard

- **Speed:** needle, arc gauge and digital readout, up to 400 km/h.
- **Fuel:** ten bars that turn red and blink when low.
- **Car:** three lives, greyed out from right to left with each hit.
- **Gear:** automatic, shifting to gear 2 at 200 km/h.
- **Sound:** click to mute or unmute.

### Fuel

Fuel burns as you drive, faster at higher speed and when damaged. The run ends when the tank is empty or the third life is lost.

### Damage

Each hit costs one life for the rest of the run. The first two also damage the car until a repair truck fixes it.

| Damage since last repair | Top speed | Effect |
| --- | --- | --- |
| None | 400 km/h | None |
| 1 hit | 360 km/h | Pulls to one side, leaks fuel |
| 2 hits | 300 km/h | Pulls harder, leaks more |

Losing the third life wrecks the car and ends the game.

What counts as a hit:

- Running into the back of a vehicle with a large speed difference.
- Scraping the road edge at 160 km/h or more. Slower scrapes only make you skid.
- Several side swipes. Each costs speed, and hard ones cost up to 100 points.

### Scoring

Points build up with distance. Passing a vehicle adds 50, and using a service truck adds 500. Your high score is saved in the browser.

## Files

| File | Contents |
| --- | --- |
| `index.html` | Page that loads the game |
| `game.js` | Game logic and drawing |
| `sprites.js` | Pixel art and font |
| `audio.js` | Music and sound effects |
| `extension/` | Chrome extension build (a copy of the files above, plus manifest and icons) |
| `docs/images/` | Images used in this README |
