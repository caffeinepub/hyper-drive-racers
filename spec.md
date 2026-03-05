# Hyper Drive Racers

## Current State
New project — no existing code.

## Requested Changes (Diff)

### Add
- Full 2D top-down racing game rendered on HTML Canvas
- Player car controlled by W/A/S/D keys
- Shift for Turbo, Space for drift (builds turbo bar), E for special power, C to change camera, R to restart, ESC to pause
- 4 car types: Rocket Car, Tank Car, Flying Car, Robot Car — each with unique stats
- 4 special powers: Rocket Turbo (speed burst), Ice Trail (enemies slip), Electric Ray (stuns enemy), Shield (blocks attacks)
- Drift mechanic: holding Space during turns builds the turbo bar; full bar enables Shift turbo
- AI opponent cars (3 opponents) racing on the same track
- Coins scattered on track — collect to earn currency
- 3 unlockable tracks: Volcano, Space, City (with ramps/jumps)
- Track obstacles: ramps (speed boost), teleport portals (teleport car), traps (slow down)
- HUD: speedometer, turbo bar, power indicator, lap counter, position display, coin count
- Pause menu with resume/restart/quit options
- Main menu: car selection, track selection, start race
- Backend stores: player coins, unlocked cars, unlocked tracks, best lap times

### Modify
- Nothing (new project)

### Remove
- Nothing (new project)

## Implementation Plan
1. Backend (Motoko): player profile with coins, unlocked cars/tracks, best lap times — save/load per user
2. Frontend Canvas game engine:
   - Game loop with requestAnimationFrame
   - Car physics: acceleration, braking, steering, drift with slip angle
   - Turbo bar filled by drifting, consumed by Shift
   - Special power system with cooldown timers
   - AI cars with basic pathfinding along waypoints
   - Coin spawning and collection detection
   - Obstacle system: ramps (boost velocity), portals (teleport), traps (slow)
   - Lap/checkpoint detection
3. Three track layouts defined by waypoints and rendered as colored paths
4. Main menu screen (car + track selection with previews)
5. In-game HUD overlay (React components over canvas)
6. Pause overlay (ESC)
7. End-race screen (position, coins earned, best lap)
8. Wire backend calls: save coins and unlock state after each race
