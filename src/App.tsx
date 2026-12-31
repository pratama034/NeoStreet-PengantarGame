import React, { useEffect, useRef, useState } from 'react';
import { ARENA_THEMES, type ArenaLightingTheme } from './data/arenaConfig';
import { NBA_CHARACTERS, type NBACharacterData } from './data/characters';
import {
  CAMPAIGN_COSMETICS,
  createEmptyRoundMetrics,
  evaluateCampaignRoundOutcome,
  getDifficultyMeta,
  resolveRivalCharacter,
  validateRivalRunCatalog,
  type CampaignDifficultyId,
  type RivalRunRoundConfig,
  type RoundEvaluationSummary,
} from './data/rivalRunData';
import {
  createFreshRun,
  loadRivalRunSave,
  persistRivalRunSave,
  recordRivalRunRoundResult,
  type AccessibilityPreferences,
  type RecordedRoundSaveResult,
  type RivalRunSaveData,
} from './data/rivalRunStorage';
import {
  GameEngine,
  type CameraShowcaseView,
  type EngineTelemetry,
  type MatchHUDStateSnapshot,
} from './engine/GameEngine';
import type { AIDifficultyTier } from './engine/AIOpponent';
import type { CharacterAnimState } from './engine/CharacterRig';
import { TitleScreen } from './components/TitleScreen';
import {
  CharacterSelect,
  type OpponentSelectionMode,
} from './components/CharacterSelect';
import { MatchHUD } from './components/MatchHUD';
import { BoxScoreModal } from './components/BoxScoreModal';
import { PauseModal } from './components/PauseModal';
import { ControlsOverlay } from './components/ControlsOverlay';
import { RivalRunHub } from './components/RivalRunHub';
import { RivalRunBriefingModal } from './components/RivalRunBriefingModal';
import { RivalRunResultModal } from './components/RivalRunResultModal';
import { audioManager } from './audio/AudioManager';

type ScreenState = 'TITLE' | 'CHARACTER_SELECT' | 'RIVAL_RUN_HUB' | 'MATCH';
type ActivePlayMode = 'CLASSIC' | 'RIVAL_RUN';

const INITIAL_MATCH_HUD: MatchHUDStateSnapshot = {
  phase: 'TIPOFF_READY',
  remainingSeconds: 120,
  isOvertime: false,
  isClutchTime: false,
  possession: 'player',
  playerZone: 'PAINT_1PT',
  playerPointsValue: 1,
  canDunkNow: false,
  playerCombat: {
    guard: 100,
    stamina: 100,
    overdrive: 0,
    overdriveActive: false,
    isStaggered: false,
    staggerReason: 'NONE',
    isSlowed: false,
  },
  aiCombat: {
    guard: 100,
    stamina: 100,
    overdrive: 0,
    overdriveActive: false,
    isStaggered: false,
    staggerReason: 'NONE',
    isSlowed: false,
  },
  playerStats: {
    score: 0,
    onePtMade: 0,
    onePtAtt: 0,
    twoPtMade: 0,
    twoPtAtt: 0,
    dunks: 0,
    rebounds: 0,
    steals: 0,
    blocks: 0,
    guardBreaks: 0,
  },
  aiStats: {
    score: 0,
    onePtMade: 0,
    onePtAtt: 0,
    twoPtMade: 0,
    twoPtAtt: 0,
    dunks: 0,
    rebounds: 0,
    steals: 0,
    blocks: 0,
    guardBreaks: 0,
  },
  shotMeter: {
    visible: false,
    value: 0,
    greenStart: 0.66,
    greenEnd: 0.82,
    screenX: 400,
    screenY: 300,
    shotPoints: 1,
    contestLevel: 'OPEN',
    lastGrade: null,
    lastGradeTimer: 0,
  },
  callout: null,
  winner: null,
  roundMetrics: createEmptyRoundMetrics(),
  arenaEvent: null,
};

export const App: React.FC = () => {
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [screen, setScreen] = useState<ScreenState>('TITLE');
  const [playMode, setPlayMode] = useState<ActivePlayMode>('CLASSIC');
  const [isPaused, setIsPaused] = useState(false);
  const [isControlsOpen, setIsControlsOpen] = useState(false);
  const [activeTheme, setActiveTheme] = useState<ArenaLightingTheme>(ARENA_THEMES[0]);
  const [cameraView, setCameraView] = useState<CameraShowcaseView>('orbit');

  // Classic Match States (preserved intact)
  const [selectedCharacter, setSelectedCharacter] = useState<NBACharacterData>(NBA_CHARACTERS[0]);
  const [opponentSelection, setOpponentSelection] = useState<OpponentSelectionMode>('RANDOM');
  const [resolvedOpponent, setResolvedOpponent] = useState<NBACharacterData>(NBA_CHARACTERS[1]);
  const [difficulty, setDifficulty] = useState<AIDifficultyTier>('pro');
  const [showcaseAnim, setShowcaseAnim] = useState<CharacterAnimState>('dribble');
  const [matchHUD, setMatchHUD] = useState<MatchHUDStateSnapshot>(INITIAL_MATCH_HUD);

  // Rival Run Campaign States (safe versioned persistence, isolated from Classic mode)
  const [rivalRunSave, setRivalRunSave] = useState<RivalRunSaveData>(() => loadRivalRunSave());
  const [campaignDifficulty, setCampaignDifficulty] = useState<CampaignDifficultyId>(
    () => loadRivalRunSave().activeDifficulty
  );
  const [campaignCharacter, setCampaignCharacter] = useState<NBACharacterData>(() => {
    const loaded = loadRivalRunSave();
    const run = loaded.runs[loaded.activeDifficulty];
    return NBA_CHARACTERS.find((c) => c.id === run?.playerCharacterId) ?? NBA_CHARACTERS[0];
  });
  const [briefingRound, setBriefingRound] = useState<RivalRunRoundConfig | null>(null);
  const [activeCampaignRound, setActiveCampaignRound] = useState<RivalRunRoundConfig | null>(null);
  const [campaignResultEval, setCampaignResultEval] = useState<RoundEvaluationSummary | null>(null);
  const [campaignSaveOutcome, setCampaignSaveOutcome] = useState<RecordedRoundSaveResult | null>(
    null
  );

  // Guards against duplicate round saves on re-renders
  const matchSessionIdRef = useRef(0);
  const savedMatchSessionRef = useRef(-1);

  const [telemetry, setTelemetry] = useState<EngineTelemetry>({
    fps: 60,
    activeThemeName: ARENA_THEMES[0].name,
  });

  useEffect(() => {
    const validation = validateRivalRunCatalog();
    if (!validation.valid) {
      console.warn('[RivalRun] Catalog validation issues:', validation.errors);
    }

    const container = canvasContainerRef.current;
    if (!container) return;

    const engine = new GameEngine(container, {
      onTelemetry: (data) => setTelemetry(data),
      onMatchHUDUpdate: (snapshot) => setMatchHUD(snapshot),
    });
    engineRef.current = engine;

    const initialSave = loadRivalRunSave();
    engine.setAccessibilityOptions(initialSave.accessibility);

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Sync accessibility preferences whenever updated
  useEffect(() => {
    engineRef.current?.setAccessibilityOptions(rivalRunSave.accessibility);
  }, [rivalRunSave.accessibility]);

  // Safely record Rival Run result ONCE when match transitions to FINISHED with a winner
  useEffect(() => {
    if (
      screen !== 'MATCH' ||
      playMode !== 'RIVAL_RUN' ||
      matchHUD.phase !== 'FINISHED' ||
      matchHUD.winner === null ||
      !activeCampaignRound
    ) {
      return;
    }

    if (savedMatchSessionRef.current === matchSessionIdRef.current) {
      return;
    }
    savedMatchSessionRef.current = matchSessionIdRef.current;

    const won = matchHUD.winner === 'player';
    const evaluation = evaluateCampaignRoundOutcome(
      activeCampaignRound,
      won,
      matchHUD.roundMetrics,
      campaignDifficulty
    );

    setCampaignResultEval(evaluation);
    setRivalRunSave((prev) => {
      const recorded = recordRivalRunRoundResult(
        prev,
        campaignDifficulty,
        campaignCharacter.id,
        activeCampaignRound,
        matchHUD.roundMetrics,
        evaluation
      );
      persistRivalRunSave(recorded.nextSave);
      setCampaignSaveOutcome(recorded);
      return recorded.nextSave;
    });
  }, [
    screen,
    playMode,
    matchHUD.phase,
    matchHUD.winner,
    matchHUD.roundMetrics,
    activeCampaignRound,
    campaignDifficulty,
    campaignCharacter.id,
  ]);

  // Global Escape key listener for Pause Menu, Briefing Modal, & Controls Modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Escape' || e.repeat) return;

      if (isControlsOpen) {
        audioManager.playUIHover();
        setIsControlsOpen(false);
        return;
      }

      if (screen === 'RIVAL_RUN_HUB' && briefingRound) {
        audioManager.playUIHover();
        setBriefingRound(null);
        return;
      }

      if (screen === 'MATCH' && matchHUD.phase !== 'FINISHED') {
        audioManager.playUIHover();
        setIsPaused((prev) => {
          const next = !prev;
          engineRef.current?.setPaused(next);
          return next;
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, matchHUD.phase, isControlsOpen, briefingRound]);

  const handleThemeChange = (theme: ArenaLightingTheme) => {
    setActiveTheme(theme);
    engineRef.current?.setArenaTheme(theme);
  };

  const handleCameraViewChange = (view: CameraShowcaseView) => {
    setCameraView(view);
    engineRef.current?.setCameraShowcaseView(view);
  };

  // ============================================================================
  // CLASSIC MODE HANDLERS (Preserved unchanged)
  // ============================================================================

  const handleEnterCharacterSelect = () => {
    setIsPaused(false);
    setPlayMode('CLASSIC');
    setActiveCampaignRound(null);
    setBriefingRound(null);
    setScreen('CHARACTER_SELECT');
    setShowcaseAnim('dribble');
    engineRef.current?.setSceneMode('CHARACTER_SELECT');
    engineRef.current?.setShowcaseCharacter(selectedCharacter, 'dribble');
  };

  const handleSelectCharacter = (char: NBACharacterData) => {
    audioManager.playThemeSwitch();
    setSelectedCharacter(char);
    engineRef.current?.setShowcaseCharacter(char, showcaseAnim);
  };

  const handleSelectAnimState = (anim: CharacterAnimState) => {
    setShowcaseAnim(anim);
    engineRef.current?.setShowcaseAnimation(anim);
  };

  const handleBackToTitle = () => {
    setIsPaused(false);
    setBriefingRound(null);
    setActiveCampaignRound(null);
    setCampaignResultEval(null);
    setCampaignSaveOutcome(null);
    setScreen('TITLE');
    setCameraView('orbit');
    engineRef.current?.setSceneMode('TITLE');
    engineRef.current?.setCameraShowcaseView('orbit');
    engineRef.current?.setArenaTheme(activeTheme);
  };

  const handleStartClassicMatch = () => {
    let rival: NBACharacterData;
    if (opponentSelection === 'RANDOM') {
      const candidates = NBA_CHARACTERS.filter((c) => c.id !== selectedCharacter.id);
      rival = candidates[Math.floor(Math.random() * candidates.length)] ?? NBA_CHARACTERS[1];
    } else {
      rival =
        NBA_CHARACTERS.find((c) => c.id === opponentSelection) ??
        NBA_CHARACTERS.find((c) => c.id !== selectedCharacter.id) ??
        NBA_CHARACTERS[1];
    }

    matchSessionIdRef.current += 1;
    setPlayMode('CLASSIC');
    setActiveCampaignRound(null);
    setMatchHUD(INITIAL_MATCH_HUD);
    setIsPaused(false);
    setResolvedOpponent(rival);
    setScreen('MATCH');
    engineRef.current?.startPlayableMatch(selectedCharacter, rival, difficulty);
  };

  // ============================================================================
  // RIVAL RUN CAMPAIGN HANDLERS
  // ============================================================================

  const handleOpenRivalRunHub = () => {
    setIsPaused(false);
    setBriefingRound(null);
    setCampaignResultEval(null);
    setCampaignSaveOutcome(null);
    setScreen('RIVAL_RUN_HUB');
    engineRef.current?.setSceneMode('TITLE');
    engineRef.current?.setCameraShowcaseView('orbit');
  };

  const handleSelectCampaignDifficulty = (diff: CampaignDifficultyId) => {
    setCampaignDifficulty(diff);
    const existingRun = rivalRunSave.runs[diff];
    if (existingRun) {
      const savedChar = NBA_CHARACTERS.find((c) => c.id === existingRun.playerCharacterId);
      if (savedChar) setCampaignCharacter(savedChar);
    }
    setRivalRunSave((prev) => {
      const next = { ...prev, activeDifficulty: diff };
      persistRivalRunSave(next);
      return next;
    });
  };

  const handleSelectCampaignCharacter = (char: NBACharacterData) => {
    setCampaignCharacter(char);
    setRivalRunSave((prev) => {
      const existingRun = prev.runs[campaignDifficulty];
      if (!existingRun) return prev;
      const next: RivalRunSaveData = {
        ...prev,
        runs: {
          ...prev.runs,
          [campaignDifficulty]: {
            ...existingRun,
            playerCharacterId: char.id,
            updatedAt: Date.now(),
          },
        },
      };
      persistRivalRunSave(next);
      return next;
    });
  };

  const handleStartFreshCampaignRun = (diff: CampaignDifficultyId, char: NBACharacterData) => {
    const fresh = createFreshRun(diff, char.id);
    setRivalRunSave((prev) => {
      const next: RivalRunSaveData = {
        ...prev,
        activeDifficulty: diff,
        runs: {
          ...prev.runs,
          [diff]: fresh,
        },
      };
      persistRivalRunSave(next);
      return next;
    });
  };

  const launchCampaignRound = (round: RivalRunRoundConfig) => {
    // Ensure a run record exists for the locked difficulty before starting
    if (!rivalRunSave.runs[campaignDifficulty]) {
      handleStartFreshCampaignRun(campaignDifficulty, campaignCharacter);
    }

    const diffMeta = getDifficultyMeta(campaignDifficulty);
    const rivalChar = resolveRivalCharacter(round, campaignCharacter.id);
    const equippedBall = CAMPAIGN_COSMETICS.find(
      (c) => c.id === rivalRunSave.equippedBallCosmeticId
    );

    matchSessionIdRef.current += 1;
    setPlayMode('RIVAL_RUN');
    setActiveCampaignRound(round);
    setBriefingRound(null);
    setCampaignResultEval(null);
    setCampaignSaveOutcome(null);
    setMatchHUD(INITIAL_MATCH_HUD);
    setResolvedOpponent(rivalChar);
    setIsPaused(false);
    setScreen('MATCH');

    engineRef.current?.startPlayableMatch(campaignCharacter, rivalChar, diffMeta.aiTier, {
      arenaEvent: round.arenaEvent,
      ballCosmeticHex: equippedBall?.accentHex ?? null,
      reduceFlashEffects: rivalRunSave.accessibility.reduceFlashEffects,
    });
  };

  const handleEquipBallCosmetic = (cosmeticId: string | null) => {
    setRivalRunSave((prev) => {
      const next: RivalRunSaveData = {
        ...prev,
        equippedBallCosmeticId: cosmeticId,
      };
      persistRivalRunSave(next);
      return next;
    });
  };

  const handleUpdateAccessibility = (nextAcc: AccessibilityPreferences) => {
    setRivalRunSave((prev) => {
      const next: RivalRunSaveData = {
        ...prev,
        accessibility: nextAcc,
      };
      persistRivalRunSave(next);
      return next;
    });
  };

  // ============================================================================
  // SHARED MATCH CONTROLS (PAUSE / RESUME / RESTART)
  // ============================================================================

  const handlePauseMatch = () => {
    if (matchHUD.phase === 'FINISHED') return;
    setIsPaused(true);
    engineRef.current?.setPaused(true);
  };

  const handleResumeMatch = () => {
    setIsPaused(false);
    engineRef.current?.setPaused(false);
  };

  const handleRestartCurrentMatch = () => {
    matchSessionIdRef.current += 1;
    setCampaignResultEval(null);
    setCampaignSaveOutcome(null);
    setMatchHUD(INITIAL_MATCH_HUD);
    setIsPaused(false);
    engineRef.current?.setPaused(false);
    engineRef.current?.rematchCurrent();
  };

  const activePlayerChar = playMode === 'RIVAL_RUN' ? campaignCharacter : selectedCharacter;
  const activeMatchDifficulty: AIDifficultyTier =
    playMode === 'RIVAL_RUN' ? getDifficultyMeta(campaignDifficulty).aiTier : difficulty;

  const activeRunForBadge = rivalRunSave.runs[rivalRunSave.activeDifficulty];
  const titleRivalRunBadge = activeRunForBadge
    ? `${activeRunForBadge.highestClearedRound}/50`
    : '50 RND';

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#1E2532]">
      {/* Live 3D Three.js Clean Urban Twilight Canvas */}
      <div
        ref={canvasContainerRef}
        className="absolute inset-0 w-full h-full"
        aria-label="Neo-Street Court 3D Canvas"
      />

      {/* 1. TITLE SCREEN */}
      {screen === 'TITLE' && (
        <TitleScreen
          telemetry={telemetry}
          activeTheme={activeTheme}
          activeCameraView={cameraView}
          onStartGame={handleEnterCharacterSelect}
          onOpenRivalRun={handleOpenRivalRunHub}
          rivalRunProgressLabel={titleRivalRunBadge}
          onOpenControls={() => setIsControlsOpen(true)}
          onChangeTheme={handleThemeChange}
          onChangeCameraView={handleCameraViewChange}
        />
      )}

      {/* 2. CLASSIC 3-COLUMN CHARACTER SELECT + 3D TURNTABLE */}
      {screen === 'CHARACTER_SELECT' && (
        <CharacterSelect
          selectedCharacter={selectedCharacter}
          opponentSelection={opponentSelection}
          difficulty={difficulty}
          activeAnimState={showcaseAnim}
          onSelectCharacter={handleSelectCharacter}
          onSelectOpponent={setOpponentSelection}
          onSelectDifficulty={setDifficulty}
          onSelectAnimState={handleSelectAnimState}
          onRotateTurntable={(delta) => engineRef.current?.rotateTurntableBy(delta)}
          onSetAutoRotate={(auto) => engineRef.current?.setTurntableAutoRotate(auto)}
          onBackToTitle={handleBackToTitle}
          onStartMatch={handleStartClassicMatch}
        />
      )}

      {/* 3. RIVAL RUN CAMPAIGN HUB (2 ARENAS x 25 ROUNDS) + ROUND BRIEFING */}
      {screen === 'RIVAL_RUN_HUB' && (
        <>
          <RivalRunHub
            saveData={rivalRunSave}
            selectedDifficulty={campaignDifficulty}
            selectedCharacter={campaignCharacter}
            onSelectDifficulty={handleSelectCampaignDifficulty}
            onSelectCharacter={handleSelectCampaignCharacter}
            onStartFreshRun={handleStartFreshCampaignRun}
            onOpenRoundBriefing={(round) => setBriefingRound(round)}
            onEquipBallCosmetic={handleEquipBallCosmetic}
            onUpdateAccessibility={handleUpdateAccessibility}
            onBackToTitle={handleBackToTitle}
          />

          <RivalRunBriefingModal
            isOpen={Boolean(briefingRound)}
            round={briefingRound}
            playerCharacter={campaignCharacter}
            rivalCharacter={
              briefingRound
                ? resolveRivalCharacter(briefingRound, campaignCharacter.id)
                : NBA_CHARACTERS[1]
            }
            difficulty={campaignDifficulty}
            existingRecord={
              briefingRound
                ? rivalRunSave.runs[campaignDifficulty]?.roundRecords[briefingRound.roundNumber]
                : undefined
            }
            onStartRound={() => {
              if (briefingRound) {
                launchCampaignRound(briefingRound);
              }
            }}
            onClose={() => setBriefingRound(null)}
          />
        </>
      )}

      {/* 4. CORE 3D MATCH HUD, PAUSE MENU, & MODE-APPROPRIATE RESULT MODAL */}
      {screen === 'MATCH' && (
        <>
          <MatchHUD
            player={activePlayerChar}
            opponent={resolvedOpponent}
            difficulty={activeMatchDifficulty}
            hud={matchHUD}
            rivalRunContext={
              playMode === 'RIVAL_RUN' && activeCampaignRound
                ? { round: activeCampaignRound, difficulty: campaignDifficulty }
                : null
            }
            exitButtonLabel={playMode === 'RIVAL_RUN' ? 'Tour Map' : 'Roster'}
            onPauseMatch={handlePauseMatch}
            onExitToCharacterSelect={
              playMode === 'RIVAL_RUN' ? handleOpenRivalRunHub : handleEnterCharacterSelect
            }
            onRestartMatch={handleRestartCurrentMatch}
          />

          <PauseModal
            isOpen={isPaused && matchHUD.phase !== 'FINISHED'}
            playerName={`#${activePlayerChar.jerseyNumber} ${activePlayerChar.shortName}`}
            opponentName={`#${resolvedOpponent.jerseyNumber} ${resolvedOpponent.shortName}`}
            exitLabel={
              playMode === 'RIVAL_RUN' ? 'Back to Tour Map' : 'Back to Character Select'
            }
            onResume={handleResumeMatch}
            onRestart={handleRestartCurrentMatch}
            onOpenControls={() => setIsControlsOpen(true)}
            onBackToCharacterSelect={
              playMode === 'RIVAL_RUN' ? handleOpenRivalRunHub : handleEnterCharacterSelect
            }
          />

          {/* Classic BoxScoreModal stays 100% intact for Classic mode */}
          {playMode === 'CLASSIC' && (
            <BoxScoreModal
              isOpen={matchHUD.phase === 'FINISHED'}
              winner={matchHUD.winner}
              isOvertime={matchHUD.isOvertime}
              player={selectedCharacter}
              opponent={resolvedOpponent}
              playerStats={matchHUD.playerStats}
              aiStats={matchHUD.aiStats}
              onRematch={handleRestartCurrentMatch}
              onChangeCharacter={handleEnterCharacterSelect}
              onReturnMainMenu={handleBackToTitle}
            />
          )}

          {/* Rival Run Result Modal with Medal, Target status, Rewards, & Progression */}
          {playMode === 'RIVAL_RUN' && (
            <RivalRunResultModal
              isOpen={matchHUD.phase === 'FINISHED' && Boolean(campaignResultEval)}
              round={activeCampaignRound}
              difficulty={campaignDifficulty}
              isOvertime={matchHUD.isOvertime}
              player={campaignCharacter}
              opponent={resolvedOpponent}
              playerStats={matchHUD.playerStats}
              aiStats={matchHUD.aiStats}
              evaluation={campaignResultEval}
              saveOutcome={campaignSaveOutcome}
              onNextRound={(nextRound) => {
                setScreen('RIVAL_RUN_HUB');
                engineRef.current?.setSceneMode('TITLE');
                setBriefingRound(nextRound);
              }}
              onRetryRound={handleRestartCurrentMatch}
              onBackToTourMap={handleOpenRivalRunHub}
              onReturnMainMenu={handleBackToTitle}
            />
          )}
        </>
      )}

      {/* Controls & Scoring Rules Modal */}
      <ControlsOverlay isOpen={isControlsOpen} onClose={() => setIsControlsOpen(false)} />
    </div>
  );
};

export default App;
