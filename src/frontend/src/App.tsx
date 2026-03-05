import React, { useState, useCallback, useRef } from "react";
import Game from "./Game";
import MainMenu from "./components/MainMenu";
import PauseMenu from "./components/PauseMenu";
import RaceEnd from "./components/RaceEnd";
import type { CarType, GameScreen, RaceResult, TrackId } from "./game/types";
import { useActor } from "./hooks/useActor";
import { useInternetIdentity } from "./hooks/useInternetIdentity";

const DEFAULT_UNLOCKED_CARS: CarType[] = ["rocket"];
const DEFAULT_UNLOCKED_TRACKS: TrackId[] = ["volcano"];

export default function App() {
  const { identity, login } = useInternetIdentity();
  const { actor } = useActor();
  const isLoggedIn = !!identity;

  // Game state
  const [screen, setScreen] = useState<GameScreen>("menu");
  const [selectedCar, setSelectedCar] = useState<CarType>("rocket");
  const [selectedTrack, setSelectedTrack] = useState<TrackId>("volcano");
  const [playerCoins, setPlayerCoins] = useState(0);
  const [unlockedCars, setUnlockedCars] = useState<CarType[]>(
    DEFAULT_UNLOCKED_CARS,
  );
  const [unlockedTracks, setUnlockedTracks] = useState<TrackId[]>(
    DEFAULT_UNLOCKED_TRACKS,
  );
  const [isPaused, setIsPaused] = useState(false);
  const [raceResult, setRaceResult] = useState<RaceResult | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [gameKey, setGameKey] = useState(0); // Force remount on restart

  // Load profile on login
  React.useEffect(() => {
    if (!actor || !identity) return;

    const principal = identity.getPrincipal();
    actor
      .getProfile(principal)
      .then((profile) => {
        setPlayerCoins(Number(profile.coins));
        setUnlockedCars([
          "rocket",
          ...profile.unlockedCars.filter((c): c is CarType =>
            ["tank", "flying", "robot"].includes(c),
          ),
        ]);
        setUnlockedTracks([
          "volcano",
          ...profile.unlockedTracks.filter((t): t is TrackId =>
            ["space", "city"].includes(t),
          ),
        ]);
      })
      .catch(() => {
        // Profile not found yet, use defaults
      });
  }, [actor, identity]);

  const handleStart = useCallback(() => {
    setIsPaused(false);
    setRaceResult(null);
    setScreen("race");
  }, []);

  const handlePause = useCallback(() => {
    setIsPaused((prev) => !prev);
    setScreen((prev) => (prev === "race" ? "pause" : "race"));
  }, []);

  const handleResume = useCallback(() => {
    setIsPaused(false);
    setScreen("race");
  }, []);

  const handleRestart = useCallback(() => {
    setIsPaused(false);
    setRaceResult(null);
    setGameKey((k) => k + 1);
    setScreen("race");
  }, []);

  const handleQuitToMenu = useCallback(() => {
    setIsPaused(false);
    setRaceResult(null);
    setScreen("menu");
  }, []);

  const handleRaceEnd = useCallback(
    async (result: RaceResult) => {
      setRaceResult(result);
      setScreen("endrace");

      // Update local coins
      const earned = result.coinsEarned;
      setPlayerCoins((prev) => prev + earned);

      // Save to backend if logged in
      if (actor && identity) {
        setIsSaving(true);
        try {
          await actor.saveRaceResult(
            result.trackId,
            BigInt(earned),
            BigInt(Math.round(result.lapTime * 1000)), // ms
          );

          // Check for new unlocks
          const newCars: CarType[] = [];
          const newTracks: TrackId[] = [];
          const totalCoins = playerCoins + earned;

          if (totalCoins >= 100 && !unlockedCars.includes("tank")) {
            newCars.push("tank");
            setUnlockedCars((prev) => [...prev, "tank"]);
          }
          if (totalCoins >= 200 && !unlockedCars.includes("flying")) {
            newCars.push("flying");
            setUnlockedCars((prev) => [...prev, "flying"]);
          }
          if (totalCoins >= 300 && !unlockedCars.includes("robot")) {
            newCars.push("robot");
            setUnlockedCars((prev) => [...prev, "robot"]);
          }
          if (totalCoins >= 150 && !unlockedTracks.includes("space")) {
            newTracks.push("space");
            setUnlockedTracks((prev) => [...prev, "space"]);
          }
          if (totalCoins >= 400 && !unlockedTracks.includes("city")) {
            newTracks.push("city");
            setUnlockedTracks((prev) => [...prev, "city"]);
          }

          if (newCars.length > 0 || newTracks.length > 0) {
            await actor.checkAndApplyUnlocks(newCars, newTracks);
          }
        } catch (e) {
          console.error("Failed to save race result", e);
        } finally {
          setIsSaving(false);
        }
      }
    },
    [actor, identity, playerCoins, unlockedCars, unlockedTracks],
  );

  const handleContinue = useCallback(() => {
    setRaceResult(null);
    setScreen("menu");
  }, []);

  return (
    <div
      className="w-screen h-screen overflow-hidden flex items-center justify-center"
      style={{ background: "oklch(0.04 0.01 260)" }}
    >
      {screen === "menu" && (
        <div className="w-full h-full overflow-y-auto">
          <MainMenu
            playerCoins={playerCoins}
            unlockedCars={unlockedCars}
            unlockedTracks={unlockedTracks}
            selectedCar={selectedCar}
            selectedTrack={selectedTrack}
            onSelectCar={setSelectedCar}
            onSelectTrack={setSelectedTrack}
            onStart={handleStart}
            onLogin={login}
          />
        </div>
      )}

      {(screen === "race" || screen === "pause" || screen === "endrace") && (
        <div className="relative" style={{ width: 1000, height: 750 }}>
          <Game
            key={gameKey}
            playerCarType={selectedCar}
            trackId={selectedTrack}
            onRaceEnd={handleRaceEnd}
            onPause={handlePause}
            isPaused={isPaused}
          />

          {screen === "pause" && (
            <PauseMenu
              onResume={handleResume}
              onRestart={handleRestart}
              onQuit={handleQuitToMenu}
            />
          )}

          {screen === "endrace" && raceResult && (
            <RaceEnd
              result={raceResult}
              isSaving={isSaving}
              isLoggedIn={isLoggedIn}
              onContinue={handleContinue}
            />
          )}
        </div>
      )}
    </div>
  );
}
