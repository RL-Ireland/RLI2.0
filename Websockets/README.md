# RL to SOS Converter

RL to SOS Converter is a Windows/Electron broadcast control app for Rocket League.

Repository: <https://github.com/PollieDev/sos-rl-converter>

Rocket League now exposes gameplay data through its own Stats API. Many existing overlays were built for the older SOS/BakkesMod WebSocket format. The app combines match control, overlay and series setup, and connection monitoring in one Electron window. It connects to the Rocket League Stats API, converts known events into SOS-compatible payloads, and broadcasts them over the local WebSocket servers.

Match operations and broadcast lineup setup are integrated into one side-by-side control room. The connection dock at the bottom monitors the Rocket League TCP API, the SOS game-events WebSocket, and the overlay-controls WebSocket; its Activity log shows connection messages.

The **Settings** tab provides configurable OBS transition and series-rotation delays, plus scoreboard team, game-marker, and background colors. These preferences are saved locally on the computer running the app. On-air scoreboard colors are sent to connected browser-source overlays and requested again when an overlay connects. The sponsor manager uploads logos to the app's local relay; connected overlays rotate through them at the configured interval and show `Images/rli_logo.png` when none are configured.

## Install and Start

For Windows users, download and run **RL to SOS Converter Setup** from the release. The installer creates Start Menu and desktop shortcuts. Launch the app from either shortcut; it starts the Rocket League converter, SOS WebSocket server, and overlay-controls relay together. No Node.js installation or separate relay window is required.

The installer creates an **Overlay Pages** folder in the installation folder. It contains the six OBS pages, their CSS/JavaScript/image assets, and a `README.txt` user guide. The guide opens automatically when installation finishes. In OBS, add the appropriate HTML page from this folder as a local browser source. Keep the application running while using the broadcast pages; uploaded team and sponsor logos are stored in the current Windows user's app data so they remain available after updates and reinstalls.

Windows may display a SmartScreen warning because release executables are currently unsigned.

## What It Does

```text
Rocket League Stats API
raw TCP JSON on 127.0.0.1:49123
        |
        v
RL to SOS Converter
event mapping only
        |
        v
SOS-compatible WebSocket
plain JSON on 0.0.0.0:49122
```

The converter is intentionally lightweight. It does not keep game state, replay history, or player history. Each incoming event is parsed, mapped, and forwarded.

## Ports

These are currently hardcoded:

- Rocket League input: `127.0.0.1:49123`
- SOS-compatible WebSocket output: `0.0.0.0:49122`
- Overlay controls relay: `127.0.0.1:49322` (started by the Electron app)

Local overlays can connect to:

```text
ws://localhost:49122
```

Other devices on the same network can connect to:

```text
ws://<this PC's LAN IP>:49122
```

Windows Firewall may ask for permission before other devices can connect.

## Rocket League Setup

Rocket League must have the Stats API enabled before launching the game.

Edit:

```text
<Rocket League Install Dir>\TAGame\Config\DefaultStatsAPI.ini
```

Typical settings:

```ini
PacketSendRate=60
Port=49123
```

`PacketSendRate` must be greater than `0`. Rocket League only reads this configuration at startup, so restart the game after changing it.

## Event Mapping

Known Rocket League events are mapped into SOS event names:

| Rocket League event | SOS event |
| --- | --- |
| `MatchCreated` | `game:match_created` |
| `MatchInitialized` | `game:initialized` |
| `CountdownBegin` | `game:pre_countdown_begin`, `game:post_countdown_begin` |
| `UpdateState` | `game:update_state` |
| `BallHit` | `game:ball_hit` |
| `ClockUpdatedSeconds` | `game:clock_updated_seconds` |
| `StatfeedEvent` | `game:statfeed_event` |
| `GoalScored` | `game:goal_scored` |
| `GoalReplayStart` / `ReplayStart` | `game:replay_start` |
| `GoalReplayWillEnd` / `ReplayWillEnd` | `game:replay_will_end` |
| `GoalReplayEnd` / `ReplayEnd` | `game:replay_end` |
| `MatchEnded` | `game:match_ended` |
| `PodiumStart` | `game:podium_start` |
| `MatchDestroyed` | `game:match_destroyed` |

Unknown or Rocket-League-only events are forwarded with the original event name and original data:

```json
{
  "event": "CrossbarHit",
  "data": {
    "MatchGuid": "...",
    "BallSpeed": 870.3
  }
}
```

## Player IDs

SOS player IDs are generated as:

```text
Name_Shortcut
```

Example:

```text
Jester_7
```

Rocket League's `PrimaryId` is exposed separately as `primary_id`.

This matters because bots may report the same `PrimaryId`, such as `Unknown|0|0`. The generated SOS-style ID is more useful as the player object key.

## Observed Rocket League API Quirks

These are behaviors observed while testing against the live Rocket League Stats API:

- The API is raw TCP, not WebSocket, even though some documentation wording mentions WebSocket.
- The outer message is JSON, but `Data` may itself be a JSON-encoded string. The converter parses this automatically.
- `UpdateState.Game.Ball` may include speed/team but not ball location. When location is absent, the converter emits `{ "X": 0, "Y": 0, "Z": 0 }` for SOS compatibility.
- `MatchCreated` may arrive with an empty `MatchGuid`; `MatchInitialized` later contains the real match guid.
- Real replay events may be named `ReplayWillEnd` instead of `GoalReplayWillEnd`.
- `GoalScored` can sometimes arrive with an empty scorer and zero speed/time around replay or transition moments. Empty player names are mapped to an empty SOS id.
- `StatfeedEvent.SecondaryTarget` is often absent. In that case the converter emits the SOS-compatible empty target with `team_num: -1`.

## Development

Requirements:

- Windows
- Node.js `24.15.0` or newer
- npm `11.13.0` or newer

Install dependencies:

```powershell
npm install
```

Run tests:

```powershell
npm test
```

Start the app locally:

```powershell
npm start
```

Run the Electron app locally:

```powershell
npm start
```

The development app also starts the overlay-controls relay automatically. `start_sos.bat` is only needed when testing legacy browser-source pages without the Electron app; do not run it at the same time as the app because both use port `49322`.

The desktop app uses one native control-room page and packages its shared overlay scripts, pages, styles, and image assets in `resources/legacy-ui`.

Build Windows release artifacts:

```powershell
npm run dist
```

The OBS scene archive is not stored in Git. Obtain `scenes.zip` separately and place it at `Assets/scenes.zip` in the repository root before building; the release package includes this file.

Release output is written to:

```text
release/
```

The Windows build creates both an NSIS installer and a portable executable. The installer is recommended for most users; the portable build can be run without installation.

## Notes on Releases

Current builds are unsigned. Windows SmartScreen may warn users when opening downloaded `.exe` files.

The application window, tray, and Windows executable use `../Images/rli_logo.ico`.

## License

MIT. See [LICENSE](LICENSE).
