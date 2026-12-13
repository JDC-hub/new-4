import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Anchor,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Coins,
  Compass,
  Crown,
  Flame,
  Gem,
  Hammer,
  Home,
  ListTree,
  Lock,
  Maximize2,
  Minimize2,
  Mountain,
  Navigation,
  PawPrint,
  RotateCcw,
  ScrollText,
  Shield,
  Ship,
  Skull,
  Snowflake,
  Sparkles,
  Swords,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { BossPortrait } from './GameArt';
import { ResourceSprite } from './ResourceArt';
import {
  MAX_HUB_UPGRADE_LEVEL,
  getHubUpgradeCost,
  getHubWagonRates,
  isHubConquered,
  isUpgradeableHubTier,
} from '../data/gameData';
import { ContinentDef, EquipSlot, GearItem, HeroClassId, SettlementDef } from '../types/game';
import {
  CONTINENTS,
  HIDDEN_CHAOS_CONTINENT,
  PELAGOS_CAMPAIGN,
  PELAGOS_CONTRACTS,
  PelagosCampaignStep,
  PelagosContractDef,
} from '../data/worldMapData';
import {
  BuiltLandmark,
  StoryAdvanceHandle,
  buildBiomeProps,
  buildContinentLandmark,
  buildContinuousTerrainMesh,
  buildHeroPawn,
  buildRoadAndBridgeNetwork,
  buildStoryAdvanceLine,
  createOceanShaderMaterial,
  createRouteCurve,
  disposeHeroPawn,
  getTerrainHeight,
} from '../three/worldTerrain';
import { formatCompact } from '../utils/format';
import { sound } from '../utils/sound';

interface WorldMap3DProps {
  currentContinentId: string;
  reclaimedContinents: string[];
  activatedShrines: string[];
  salvagedNodes: Record<string, number>;
  completedContracts: string[];
  clearedOutposts: string[];
  liberatedNodes: string[];
  discoveredLore: string[];
  smugglerUnlocked: boolean;
  heroClass: HeroClassId;
  outfitId?: string;
  equipped?: Record<EquipSlot, GearItem | null>;
  combatPower: number;
  gold: number;
  wood?: number;
  stone?: number;
  settlementLevels?: Record<string, number>;
  isExpanded?: boolean;
  isPaused?: boolean;
  onToggleExpand?: () => void;
  onEnterLocale?: (settlement: SettlementDef) => void;
  onTravelToContinent: (continentId: string) => void;
  onBattleContinent: (continent: ContinentDef) => void;
  onUseContinentFunction: (continent: ContinentDef) => void;
  onEnterDungeon: (settlement: SettlementDef) => void;
  onStartEscort: (settlement: SettlementDef) => void;
  onUseHubMarket: (settlement: SettlementDef) => void;
  onActivateShrine: (settlement: SettlementDef) => void;
  onSalvageWreck: (settlement: SettlementDef) => void;
  onInteractSmuggler: (action: 'unlock' | 'raid' | 'buy') => void;
  onRunContract: (contract: PelagosContractDef) => void;
  onRaidOutpost: (settlement: SettlementDef) => void;
  onLiberateNode: (settlement: SettlementDef) => void;
  onDefendPrologue: () => void;
  onReadLore: (settlement: SettlementDef) => void;
  onUpgradeSettlement?: (settlementId: string) => void;
}

type DirectoryFilter = 'all' | 'main' | 'camps' | 'towns' | 'sites';

const WRECK_COOLDOWN_MS = 90_000;
const _projVec = new THREE.Vector3();
const _curvePos = new THREE.Vector3();
const _dirVec = new THREE.Vector3();

function getBossShortName(bossName?: string): string {
  if (!bossName) return '';
  return bossName.split(',')[0].replace('Captain ', 'Capt. ').trim();
}

function getTierShortLabel(tier: SettlementDef['tier']): string {
  switch (tier) {
    case 'capital':
      return 'Capital';
    case 'city':
      return 'City';
    case 'dungeon':
      return 'Dungeon';
    case 'lore':
      return 'Lore';
    case 'outpost':
      return 'Camp';
    case 'settlement':
      return 'Town';
    case 'shrine':
      return 'Shrine';
    case 'wreck':
      return 'Wreck';
    case 'cove':
      return 'Cove';
  }
}

function renderTierIcon(
  tier: SettlementDef['tier'],
  className: string,
  isUnlocked = true
): React.ReactNode {
  switch (tier) {
    case 'capital':
      return <Crown className={className} />;
    case 'city':
      return <Anchor className={className} />;
    case 'dungeon':
      return <Mountain className={className} />;
    case 'lore':
      return <Snowflake className={className} />;
    case 'outpost':
      return <Skull className={className} />;
    case 'settlement':
      return <Home className={className} />;
    case 'shrine':
      return <Sparkles className={className} />;
    case 'wreck':
      return <Ship className={className} />;
    case 'cove':
      return isUnlocked ? <Anchor className={className} /> : <Lock className={className} />;
  }
}

export const WorldMap3D: React.FC<WorldMap3DProps> = ({
  currentContinentId,
  reclaimedContinents,
  activatedShrines,
  salvagedNodes,
  completedContracts,
  clearedOutposts,
  liberatedNodes,
  discoveredLore,
  smugglerUnlocked,
  heroClass,
  outfitId = 'blossom_noble',
  equipped,
  combatPower,
  gold,
  wood = 0,
  stone = 0,
  settlementLevels = {},
  isExpanded = false,
  isPaused = false,
  onToggleExpand,
  onEnterLocale,
  onTravelToContinent,
  onBattleContinent,
  onUseContinentFunction,
  onEnterDungeon,
  onStartEscort,
  onUseHubMarket,
  onActivateShrine,
  onSalvageWreck,
  onInteractSmuggler,
  onRunContract,
  onRaidOutpost,
  onLiberateNode,
  onDefendPrologue,
  onReadLore,
  onUpgradeSettlement,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelsRef = useRef<Record<string, HTMLDivElement | null>>({});
  const settlementLabelsRef = useRef<Record<string, HTMLDivElement | null>>({});

  // Chaos continent stays completely hidden until all 8 realms are built and reclaimed
  const chaosUnlocked =
    CONTINENTS.length >= 8 && CONTINENTS.every((c) => reclaimedContinents.includes(c.id));
  const visibleContinents = useMemo(
    () => (chaosUnlocked ? [...CONTINENTS, HIDDEN_CHAOS_CONTINENT] : CONTINENTS),
    [chaosUnlocked]
  );

  const initialValidId = visibleContinents.some((c) => c.id === currentContinentId)
    ? currentContinentId
    : visibleContinents[0].id;
  const [selectedId, setSelectedId] = useState<string>(initialValidId);
  const [selectedSettlementId, setSelectedSettlementId] = useState<string | null>(
    initialValidId === 'water' ? 'valenport' : null
  );
  const [overlayPanel, setOverlayPanel] = useState<'none' | 'directory' | 'contracts'>('none');
  const [dirFilter, setDirFilter] = useState<DirectoryFilter>('all');
  const [loreModal, setLoreModal] = useState<SettlementDef | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [hudCollapsed, setHudCollapsed] = useState<boolean>(false);
  const [contextLost, setContextLost] = useState<boolean>(false);
  const [travelingTo, setTravelingTo] = useState<string | null>(null);

  const selectedContinent =
    visibleContinents.find((c) => c.id === selectedId) ?? visibleContinents[0];
  const selectedSettlement =
    selectedContinent.settlements?.find((s) => s.id === selectedSettlementId) ?? null;
  const isAtSelected = currentContinentId === selectedContinent.id;
  const isReclaimed = reclaimedContinents.includes(selectedContinent.id);

  useEffect(() => {
    if (selectedContinent.id !== 'water' && overlayPanel === 'contracts') {
      setOverlayPanel('none');
    }
  }, [selectedContinent.id, overlayPanel]);

  useEffect(() => {
    const hasCooldown = Object.values(salvagedNodes).some(
      (ts) => Date.now() - ts < WRECK_COOLDOWN_MS
    );
    if (!hasCooldown) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [salvagedNodes]);

  const connectedContinents = useMemo(
    () =>
      selectedContinent.links
        .map((id) => visibleContinents.find((c) => c.id === id))
        .filter((c): c is ContinentDef => Boolean(c)),
    [selectedContinent, visibleContinents]
  );

  const isPausedRef = useRef<boolean>(isPaused);
  isPausedRef.current = isPaused;
  const resumeTickRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!isPaused && resumeTickRef.current) {
      resumeTickRef.current();
    }
  }, [isPaused]);

  const stateRef = useRef({
    currentContinentId,
    selectedId,
    reclaimedContinents,
    activatedShrines,
    clearedOutposts,
    liberatedNodes,
    settlementLevels,
    heroClass,
    outfitId,
    equipped,
    chaosUnlocked,
    visibleContinents,
  });
  stateRef.current = {
    currentContinentId,
    selectedId,
    reclaimedContinents,
    activatedShrines,
    clearedOutposts,
    liberatedNodes,
    settlementLevels,
    heroClass,
    outfitId,
    equipped,
    chaosUnlocked,
    visibleContinents,
  };
  const syncWorldHeroRef = useRef<(() => void) | null>(null);

  const storyLineRef = useRef<StoryAdvanceHandle | null>(null);
  const cameraTargetGoalRef = useRef<THREE.Vector3 | null>(null);
  const cameraDistGoalRef = useRef<number | null>(null);
  const zoomDeltaRef = useRef<number>(0);
  const resetCamFlagRef = useRef<boolean>(false);
  const travelAnimRef = useRef<{
    active: boolean;
    curve: THREE.CatmullRomCurve3 | null;
    from: THREE.Vector3;
    to: THREE.Vector3;
    progress: number;
    targetId: string;
  } | null>(null);

  const prevContinentRef = useRef<string>(currentContinentId);
  useEffect(() => {
    if (prevContinentRef.current !== currentContinentId) {
      const list = stateRef.current.visibleContinents;
      const unlocked = stateRef.current.chaosUnlocked;
      const fromDef = list.find((c) => c.id === prevContinentRef.current) ?? list[0];
      const toDef = list.find((c) => c.id === currentContinentId) ?? list[0];

      const isDirectLink = fromDef.links.includes(toDef.id) || toDef.links.includes(fromDef.id);
      const curve = isDirectLink ? createRouteCurve(fromDef, toDef, unlocked) : null;

      const fromY =
        Math.max(0.5, getTerrainHeight(fromDef.position[0], fromDef.position[1], unlocked)) + 0.2;
      const toY =
        Math.max(0.5, getTerrainHeight(toDef.position[0], toDef.position[1], unlocked)) + 0.2;

      travelAnimRef.current = {
        active: true,
        curve,
        from: new THREE.Vector3(fromDef.position[0], fromY, fromDef.position[1]),
        to: new THREE.Vector3(toDef.position[0], toY, toDef.position[1]),
        progress: 0,
        targetId: toDef.id,
      };
      setTravelingTo(toDef.name);
      cameraTargetGoalRef.current = new THREE.Vector3(toDef.position[0], 0, toDef.position[1]);
      prevContinentRef.current = currentContinentId;
    }
  }, [currentContinentId]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const unlocked = stateRef.current.chaosUnlocked;
    const activeContinents = stateRef.current.visibleContinents;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(300, container.clientWidth);
    const height = Math.max(320, container.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1324);
    scene.fog = new THREE.FogExp2(0x0b1324, 0.0014);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 1150);
    const startContinent =
      activeContinents.find((c) => c.id === stateRef.current.currentContinentId) ??
      activeContinents[0];
    camera.position.set(-10, 146, 168);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight(0x90bbff, 0x1a2030, 0.92);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe6ba, 1.65);
    keyLight.position.set(-95, 145, 95);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -210;
    keyLight.shadow.camera.right = 210;
    keyLight.shadow.camera.top = 180;
    keyLight.shadow.camera.bottom = -180;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x9333ea, 0.52);
    rimLight.position.set(115, 65, -95);
    scene.add(rimLight);

    const controls = new MapControls(camera, renderer.domElement);
    controls.target.set(-10, 0, 4);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.screenSpacePanning = false;
    controls.enablePan = true;
    controls.enableZoom = true;
    controls.enableRotate = true;
    controls.minDistance = 16;
    controls.maxDistance = 360;
    controls.minPolarAngle = 0.34;
    controls.maxPolarAngle = 1.15;
    controls.panSpeed = 1.3;
    controls.zoomSpeed = 1.25;
    controls.touches = {
      ONE: THREE.TOUCH.PAN,
      TWO: THREE.TOUCH.DOLLY_ROTATE,
    };
    controls.mouseButtons = {
      LEFT: THREE.MOUSE.PAN,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.ROTATE,
    };

    const onControlsStart = () => {
      cameraTargetGoalRef.current = null;
      cameraDistGoalRef.current = null;
    };
    controls.addEventListener('start', onControlsStart);

    // 1. High-Definition Animated Ocean Shader with Coastal Depth & Shoreline Foam
    const oceanShader = createOceanShaderMaterial(unlocked);
    const seaGeo = new THREE.PlaneGeometry(1100, 950, 72, 60);
    const seaMesh = new THREE.Mesh(seaGeo, oceanShader.material);
    seaMesh.rotation.x = -Math.PI / 2;
    seaMesh.position.y = 0.04;
    scene.add(seaMesh);

    // 2. Expanded Continuous World Terrain + Live Frontline Territory Shader
    const terrainHandle = buildContinuousTerrainMesh(
      stateRef.current.reclaimedContinents,
      unlocked
    );
    scene.add(terrainHandle.mesh);

    // 2b. Continuously Moving COD-Style Tactical Story Advance Line
    const storyLine = buildStoryAdvanceLine(unlocked);
    scene.add(storyLine.group);
    storyLineRef.current = storyLine;

    const computeAndApplyStoryRoute = () => {
      const pel = stateRef.current.visibleContinents.find((c) => c.id === 'water');
      const libs = stateRef.current.liberatedNodes;
      const ops = stateRef.current.clearedOutposts;
      const allRecl = stateRef.current.reclaimedContinents.includes('water');
      const prologueDone = allRecl || libs.includes('valenport_prologue');

      if (!prologueDone) {
        storyLine.setRoute(
          [
            [-84, 62],
            [-70, 56],
            [-58, 48],
          ],
          true,
          false
        );
        return;
      }

      const nextIdx = PELAGOS_CAMPAIGN.findIndex(
        (st) => !allRecl && !libs.includes(st.id) && !ops.includes(st.id)
      );
      const isComplete = nextIdx === -1;
      const endIdx = isComplete ? PELAGOS_CAMPAIGN.length - 1 : nextIdx;
      const wps: Array<[number, number]> = [];
      for (let i = 0; i <= endIdx; i++) {
        const st = PELAGOS_CAMPAIGN[i];
        const found = pel?.settlements?.find((s) => s.id === st.settlementId);
        if (found) wps.push(found.position);
      }
      storyLine.setRoute(wps, false, isComplete);
    };
    computeAndApplyStoryRoute();

    // 3. Roads & Arched Bridges
    const roadNetwork = buildRoadAndBridgeNetwork(unlocked);
    scene.add(roadNetwork);

    // 4. Instanced Wild Flora & Rocks
    const propsGroup = buildBiomeProps(unlocked);
    scene.add(propsGroup);

    // 5. Cultural Districts & Landmarks (Chaos hidden until unlocked)
    const builtLandmarks: BuiltLandmark[] = [];
    const hitProxies: THREE.Mesh[] = [];

    activeContinents.forEach((c) => {
      const built = buildContinentLandmark(
        c,
        stateRef.current.reclaimedContinents.includes(c.id),
        unlocked
      );
      scene.add(built.group);
      builtLandmarks.push(built);
      hitProxies.push(built.hitProxy);
      if (built.extraHitProxies.length > 0) {
        hitProxies.push(...built.extraHitProxies);
      }
    });

    // 6. Atmospheric Drifting Motes
    const particleCount = 260;
    const pPositions = new Float32Array(particleCount * 3);
    const pColors = new Float32Array(particleCount * 3);
    const colGold = new THREE.Color(0xb9d86a);
    const colSky = new THREE.Color(0x60a5fa);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 340;
      pPositions[i * 3 + 1] = 3.5 + Math.random() * 24;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 260;
      const c = i % 2 === 0 ? colGold : colSky;
      pColors[i * 3] = c.r;
      pColors[i * 3 + 1] = c.g;
      pColors[i * 3 + 2] = c.b;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));
    const particleMat = new THREE.PointsMaterial({
      size: 0.42,
      vertexColors: true,
      transparent: true,
      opacity: 0.6,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // 7. 3D Hero Pawn
    let heroPawn = buildHeroPawn(
      stateRef.current.heroClass,
      stateRef.current.outfitId,
      stateRef.current.equipped,
      renderer.capabilities.getMaxAnisotropy()
    );
    const startY =
      Math.max(
        0.5,
        getTerrainHeight(startContinent.position[0], startContinent.position[1], unlocked)
      ) + 0.2;
    heroPawn.position.set(
      startContinent.position[0] + 1.8,
      startY,
      startContinent.position[1] + 1.6
    );
    scene.add(heroPawn);

    syncWorldHeroRef.current = () => {
      const prevPos = heroPawn.position.clone();
      const prevRotY = heroPawn.rotation.y;
      scene.remove(heroPawn);
      disposeHeroPawn(heroPawn);
      heroPawn = buildHeroPawn(
        stateRef.current.heroClass,
        stateRef.current.outfitId,
        stateRef.current.equipped,
        renderer.capabilities.getMaxAnisotropy()
      );
      heroPawn.position.copy(prevPos);
      heroPawn.rotation.y = prevRotY;
      scene.add(heroPawn);
    };

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist > 7) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitProxies, false);
      if (hits.length > 0) {
        const specificHit = hits.find((h) => Boolean(h.object.userData.settlementId));
        const chosenHit = specificHit ?? hits[0];
        const continentId = chosenHit.object.userData.continentId as string;
        const settlementId = chosenHit.object.userData.settlementId as string | undefined;
        const found = activeContinents.find((c) => c.id === continentId);
        if (found) {
          sound.playClick();
          setSelectedId(found.id);
          if (settlementId) {
            const foundS = found.settlements?.find((s) => s.id === settlementId);
            setSelectedSettlementId(settlementId);
            setOverlayPanel('none');
            setHudCollapsed(false);
            if (foundS) {
              cameraTargetGoalRef.current = new THREE.Vector3(
                foundS.position[0],
                0,
                foundS.position[1]
              );
              cameraDistGoalRef.current =
                foundS.tier === 'dungeon' || foundS.tier === 'lore'
                  ? 52
                  : foundS.tier === 'settlement' ||
                    foundS.tier === 'outpost' ||
                    foundS.tier === 'shrine' ||
                    foundS.tier === 'wreck'
                  ? 40
                  : 50;
            }
          } else {
            setSelectedSettlementId(found.settlements?.[0]?.id ?? null);
            setOverlayPanel('none');
            cameraTargetGoalRef.current = new THREE.Vector3(found.position[0], 0, found.position[1]);
            cameraDistGoalRef.current = 64;
          }
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(300, container.clientWidth);
      const h = Math.max(320, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let running = false;
    const labelCache = new Map<string, { x: number; y: number; v: boolean }>();

    const applyProjectedStyle = (
      cacheKey: string,
      el: HTMLDivElement,
      visible: boolean,
      sx: number,
      sy: number
    ) => {
      const prev = labelCache.get(cacheKey);
      if (!visible) {
        if (!prev || prev.v) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          labelCache.set(cacheKey, { x: 0, y: 0, v: false });
        }
        return;
      }
      if (
        !prev ||
        !prev.v ||
        Math.abs(sx - prev.x) > 0.45 ||
        Math.abs(sy - prev.y) > 0.45
      ) {
        if (!prev || !prev.v) {
          el.style.opacity = '1';
          el.style.pointerEvents = 'auto';
        }
        el.style.transform = `translate(-50%, -100%) translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
        labelCache.set(cacheKey, { x: sx, y: sy, v: true });
      }
    };

    const projectLabels = (w: number, h: number) => {
      const camDist = camera.position.distanceTo(controls.target);

      builtLandmarks.forEach((bl) => {
        const el = labelsRef.current[bl.def.id];
        if (el) {
          const lx = bl.def.id === 'water' ? -14 : bl.def.position[0];
          const lz = bl.def.id === 'water' ? 6 : bl.def.position[1];
          const labelOffset = bl.def.id === 'fire' ? 11.5 : 15.5;
          _projVec.set(lx, bl.groundY + labelOffset, lz);
          _projVec.project(camera);
          const visible =
            _projVec.z < 1 &&
            _projVec.x >= -1.04 &&
            _projVec.x <= 1.04 &&
            _projVec.y >= -1.04 &&
            _projVec.y <= 1.04;
          const sx = ((_projVec.x + 1) / 2) * w;
          const sy = ((-_projVec.y + 1) / 2) * h;
          applyProjectedStyle(`c_${bl.def.id}`, el, visible, sx, sy);
        }

        bl.def.settlements?.forEach((s) => {
          const selEl = settlementLabelsRef.current[s.id];
          if (!selEl) return;

          const isMidTier = s.tier === 'settlement' || s.tier === 'outpost';
          const isFineTier = s.tier === 'shrine' || s.tier === 'wreck' || s.tier === 'cove';
          if ((isMidTier && camDist > 215) || (isFineTier && camDist > 160)) {
            applyProjectedStyle(`s_${s.id}`, selEl, false, 0, 0);
            return;
          }

          const syGround = Math.max(
            0.25,
            getTerrainHeight(s.position[0], s.position[1], unlocked)
          );
          const yOff =
            s.tier === 'dungeon'
              ? 8.8
              : s.tier === 'lore'
              ? 8.8
              : s.tier === 'capital'
              ? 14.0
              : s.tier === 'outpost'
              ? 4.8
              : s.tier === 'city'
              ? 8.6
              : s.tier === 'cove'
              ? 3.8
              : s.tier === 'shrine'
              ? 3.6
              : s.tier === 'wreck'
              ? 2.4
              : 3.4;
          _projVec.set(s.position[0], syGround + yOff, s.position[1]);
          _projVec.project(camera);
          const visible =
            _projVec.z < 1 &&
            _projVec.x >= -1.04 &&
            _projVec.x <= 1.04 &&
            _projVec.y >= -1.04 &&
            _projVec.y <= 1.04;
          const sx = ((_projVec.x + 1) / 2) * w;
          const sy = ((-_projVec.y + 1) / 2) * h;
          applyProjectedStyle(`s_${s.id}`, selEl, visible, sx, sy);
        });
      });
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      if (isPausedRef.current || document.hidden) {
        running = false;
        return;
      }
      running = true;
      const delta = Math.min(0.1, clock.getDelta());
      const elapsed = clock.getElapsedTime();

      oceanShader.update(elapsed);

      terrainHandle.updateTerritory(
        stateRef.current.liberatedNodes,
        stateRef.current.clearedOutposts,
        stateRef.current.reclaimedContinents,
        elapsed,
        stateRef.current.settlementLevels
      );
      storyLine.update(elapsed);

      builtLandmarks.forEach((bl, idx) => {
        const isRecl = stateRef.current.reclaimedContinents.includes(bl.def.id);

        bl.floatingParts.forEach((part, pIdx) => {
          if (part === bl.beaconMesh) {
            part.rotation.y += delta * 1.1;
            const baseH = bl.def.id === 'fire' ? 6.2 : bl.def.id === 'water' ? 10.6 : 3.2;
            part.position.y = baseH + Math.sin(elapsed * 2.1 + idx) * 0.22;
          } else {
            part.rotation.y += delta * (pIdx % 2 === 0 ? 0.5 : -0.4);
          }
        });

        bl.rotatingParts.forEach((rp) => {
          rp.obj.rotation.y += delta * rp.speed;
        });

        bl.bobbingShips.forEach((ship) => {
          ship.obj.position.y = ship.baseY + Math.sin(elapsed * 1.7 + ship.phase) * 0.1;
          ship.obj.rotation.z = Math.sin(elapsed * 1.3 + ship.phase) * 0.045;
        });

        const beaconMat = bl.beaconMesh.material as THREE.MeshStandardMaterial;
        const targetBeaconHex = isRecl ? 0xb9d86a : bl.def.glowColor;
        beaconMat.color.setHex(targetBeaconHex);
        beaconMat.emissive.setHex(targetBeaconHex);

        Object.entries(bl.shrineBeacons).forEach(([shrineId, mesh]) => {
          const isAwakened = stateRef.current.activatedShrines.includes(shrineId);
          const mat = mesh.material as THREE.MeshStandardMaterial;
          const hex = isAwakened ? 0x34d399 : 0x38bdf8;
          mat.color.setHex(hex);
          mat.emissive.setHex(hex);
          mat.emissiveIntensity = isAwakened ? 1.45 : 0.72;
          mesh.rotation.y += delta * (isAwakened ? 1.55 : 0.65);
        });

        Object.entries(bl.outpostBeacons).forEach(([opId, mesh]) => {
          const isCleared =
            stateRef.current.clearedOutposts.includes(opId) ||
            stateRef.current.liberatedNodes.includes(opId) ||
            isRecl;
          const mat = mesh.material as THREE.MeshStandardMaterial;
          const hex = isCleared ? 0x34d399 : 0xc026d3;
          const emHex = isCleared ? 0x059669 : 0x9333ea;
          mat.color.setHex(hex);
          mat.emissive.setHex(emHex);
          mat.emissiveIntensity = isCleared ? 1.15 : 1.4;
          mesh.rotation.y += delta * (isCleared ? 0.6 : 1.75);
        });

        const isNodeFree = (nodeId: string) =>
          isRecl ||
          stateRef.current.liberatedNodes.includes(nodeId) ||
          stateRef.current.clearedOutposts.includes(nodeId);

        Object.entries(bl.occupiedBorders).forEach(([nodeId, segs]) => {
          const first = segs[0];
          if (!first) return;
          const isFree = isNodeFree(nodeId);
          for (let i = 0; i < segs.length; i++) {
            segs[i].visible = !isFree;
          }
          if (isFree) return;
          const mat = first.material as THREE.MeshStandardMaterial;
          const isOutpost = nodeId.startsWith('outpost_');
          const hex = isOutpost ? 0xc026d3 : 0xf43f5e;
          mat.color.setHex(hex);
          mat.emissive.setHex(hex);
          mat.emissiveIntensity = 0.95 + Math.sin(elapsed * 3.2) * 0.25;
          mat.opacity = 0.86;
        });

        Object.entries(bl.occupiedEffects).forEach(([nodeId, objs]) => {
          const show = !isNodeFree(nodeId);
          objs.forEach((o) => {
            o.visible = show;
          });
        });

        const totalPelagosZones =
          bl.def.settlements?.filter((s) => s.occupiedByDarkness).length ?? 15;
        const liberatedPelagosCount = bl.def.settlements
          ? bl.def.settlements.filter(
              (s) => s.occupiedByDarkness && isNodeFree(s.id)
            ).length
          : 0;
        const allZonesFree = isRecl || liberatedPelagosCount >= totalPelagosZones;

        bl.patrolAgents.forEach((pa) => {
          const visible = pa.nodeId ? !isNodeFree(pa.nodeId) : !allZonesFree;
          pa.obj.visible = visible;
          if (!visible) return;
          const angle = pa.phase + elapsed * pa.speed;
          const wx = pa.centerX + Math.cos(angle) * pa.radius;
          const wz = pa.centerZ + Math.sin(angle) * pa.radius;
          const wy = getTerrainHeight(wx, wz, stateRef.current.chaosUnlocked);
          pa.obj.position.set(
            wx - bl.def.position[0],
            Math.max(0.25, wy) -
              bl.groundY +
              0.1 +
              Math.abs(Math.sin(elapsed * 4.5 + pa.phase)) * 0.14,
            wz - bl.def.position[1]
          );
          pa.obj.rotation.y = Math.atan2(
            -Math.sin(angle) * pa.speed,
            Math.cos(angle) * pa.speed
          );
        });

        const prologueDone =
          isRecl || stateRef.current.liberatedNodes.includes('valenport_prologue');
        bl.updateBattleEffects?.(elapsed, prologueDone, allZonesFree, isNodeFree);
      });

      const travel = travelAnimRef.current;
      if (travel && travel.active) {
        travel.progress = Math.min(1, travel.progress + delta * 0.85);
        const t = travel.progress;
        const smoothT = t * t * (3 - 2 * t);

        if (travel.curve) {
          travel.curve.getPointAt(smoothT, _curvePos);
          heroPawn.position.copy(_curvePos);
          heroPawn.position.y += 0.16;
          travel.curve.getTangentAt(smoothT, _projVec);
          heroPawn.rotation.y = Math.atan2(_projVec.x, _projVec.z);
        } else {
          heroPawn.position.lerpVectors(travel.from, travel.to, smoothT);
          const groundH = getTerrainHeight(
            heroPawn.position.x,
            heroPawn.position.z,
            stateRef.current.chaosUnlocked
          );
          heroPawn.position.y = Math.max(0.5, groundH) + 0.2 + Math.sin(smoothT * Math.PI) * 1.8;
          heroPawn.rotation.y = Math.atan2(
            travel.to.x - travel.from.x,
            travel.to.z - travel.from.z
          );
        }

        if (t >= 1) {
          travel.active = false;
          setTravelingTo(null);
        }
      } else {
        const cur =
          stateRef.current.visibleContinents.find(
            (c) => c.id === stateRef.current.currentContinentId
          ) ?? stateRef.current.visibleContinents[0];
        const px = cur.position[0] + 1.8;
        const pz = cur.position[1] + 1.6;
        const py = Math.max(0.5, getTerrainHeight(px, pz, stateRef.current.chaosUnlocked)) + 0.2;
        heroPawn.position.set(px, py + Math.sin(elapsed * 2.4) * 0.09, pz);
        heroPawn.rotation.y = Math.sin(elapsed * 0.7) * 0.35;
      }

      if (cameraTargetGoalRef.current) {
        const goal = cameraTargetGoalRef.current;
        const prevX = controls.target.x;
        const prevZ = controls.target.z;
        controls.target.x = THREE.MathUtils.damp(prevX, goal.x, 5.5, delta);
        controls.target.z = THREE.MathUtils.damp(prevZ, goal.z, 5.5, delta);
        camera.position.x += controls.target.x - prevX;
        camera.position.z += controls.target.z - prevZ;
        if (Math.hypot(controls.target.x - goal.x, controls.target.z - goal.z) < 0.08) {
          cameraTargetGoalRef.current = null;
        }
      }

      if (cameraDistGoalRef.current !== null) {
        _dirVec.copy(camera.position).sub(controls.target);
        const curDist = _dirVec.length();
        const nextDist = THREE.MathUtils.damp(curDist, cameraDistGoalRef.current, 4.5, delta);
        _dirVec.setLength(nextDist);
        camera.position.copy(controls.target).add(_dirVec);
        if (Math.abs(nextDist - cameraDistGoalRef.current) < 0.3) {
          cameraDistGoalRef.current = null;
        }
      }

      if (zoomDeltaRef.current !== 0) {
        _dirVec.copy(camera.position).sub(controls.target);
        const dist = _dirVec.length();
        const nextDist = THREE.MathUtils.clamp(
          dist + zoomDeltaRef.current,
          controls.minDistance,
          controls.maxDistance
        );
        _dirVec.setLength(nextDist);
        camera.position.copy(controls.target).add(_dirVec);
        zoomDeltaRef.current = 0;
      }

      if (resetCamFlagRef.current) {
        controls.target.set(-10, 0, 4);
        camera.position.set(-10, 146, 168);
        cameraDistGoalRef.current = null;
        resetCamFlagRef.current = false;
      }

      const clampedX = THREE.MathUtils.clamp(controls.target.x, -165, 150);
      const clampedZ = THREE.MathUtils.clamp(controls.target.z, -120, 120);
      if (clampedX !== controls.target.x || clampedZ !== controls.target.z) {
        camera.position.x += clampedX - controls.target.x;
        camera.position.z += clampedZ - controls.target.z;
        controls.target.x = clampedX;
        controls.target.z = clampedZ;
      }
      controls.target.y = 0;

      particles.rotation.y = elapsed * 0.012;

      controls.update();
      renderer.render(scene, camera);
      projectLabels(container.clientWidth, container.clientHeight);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    const resumeIfNeeded = () => {
      if (!disposed && !running && !isPausedRef.current && !document.hidden) {
        clock.getDelta();
        tick();
      }
    };
    resumeTickRef.current = resumeIfNeeded;

    const onVisChange = () => {
      if (!document.hidden) resumeIfNeeded();
    };
    document.addEventListener('visibilitychange', onVisChange);

    tick();

    return () => {
      disposed = true;
      running = false;
      resumeTickRef.current = null;
      document.removeEventListener('visibilitychange', onVisChange);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
      syncWorldHeroRef.current = null;
      disposeHeroPawn(heroPawn);
      oceanShader.dispose();
      storyLine.dispose();
      storyLineRef.current = null;
      particleGeo.dispose();
      particleMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [chaosUnlocked]);

  useEffect(() => {
    syncWorldHeroRef.current?.();
  }, [heroClass, outfitId, equipped]);

  useEffect(() => {
    const sl = storyLineRef.current;
    if (!sl) return;
    const pel = visibleContinents.find((c) => c.id === 'water');
    const allRecl = reclaimedContinents.includes('water');
    const prologueDone = allRecl || liberatedNodes.includes('valenport_prologue');

    if (!prologueDone) {
      sl.setRoute(
        [
          [-84, 62],
          [-70, 56],
          [-58, 48],
        ],
        true,
        false
      );
      return;
    }

    const nextIdx = PELAGOS_CAMPAIGN.findIndex(
      (st) => !allRecl && !liberatedNodes.includes(st.id) && !clearedOutposts.includes(st.id)
    );
    const isComplete = nextIdx === -1;
    const endIdx = isComplete ? PELAGOS_CAMPAIGN.length - 1 : nextIdx;
    const wps: Array<[number, number]> = [];
    for (let i = 0; i <= endIdx; i++) {
      const st = PELAGOS_CAMPAIGN[i];
      const found = pel?.settlements?.find((s) => s.id === st.settlementId);
      if (found) wps.push(found.position);
    }
    sl.setRoute(wps, false, isComplete);
  }, [liberatedNodes, clearedOutposts, reclaimedContinents, visibleContinents]);

  const handleSelectContinent = (c: ContinentDef) => {
    sound.playClick();
    setSelectedId(c.id);
    setSelectedSettlementId(c.settlements?.[0]?.id ?? null);
    cameraTargetGoalRef.current = new THREE.Vector3(c.position[0], 0, c.position[1]);
    cameraDistGoalRef.current = 56;
  };

  const handleSelectSettlement = (c: ContinentDef, s: SettlementDef) => {
    sound.playClick();
    setSelectedId(c.id);
    setSelectedSettlementId(s.id);
    setOverlayPanel('none');
    setHudCollapsed(false);
    cameraTargetGoalRef.current = new THREE.Vector3(s.position[0], 0, s.position[1]);
    cameraDistGoalRef.current =
      s.tier === 'dungeon' || s.tier === 'lore'
        ? 52
        : s.tier === 'settlement' ||
          s.tier === 'outpost' ||
          s.tier === 'shrine' ||
          s.tier === 'wreck'
        ? 40
        : 50;
  };

  const handleTravel = () => {
    if (isAtSelected) return;
    sound.playSkill('light');
    onTravelToContinent(selectedContinent.id);
  };

  const fireRealm = visibleContinents.find((c) => c.id === 'fire');
  const fn = selectedContinent.specialFunction;
  const canAffordFn = fn ? gold >= fn.goldCost : false;

  const groupedSettlements = useMemo(() => {
    const all = selectedContinent.settlements ?? [];
    return {
      main: all.filter(
        (s) => s.tier === 'capital' || s.tier === 'city' || s.tier === 'dungeon' || s.tier === 'lore'
      ),
      camps: all.filter((s) => s.tier === 'outpost'),
      towns: all.filter((s) => s.tier === 'settlement'),
      sites: all.filter((s) => s.tier === 'shrine' || s.tier === 'wreck' || s.tier === 'cove'),
    };
  }, [selectedContinent]);

  const isWaterReclaimed = reclaimedContinents.includes('water');
  const prologueCleared = isWaterReclaimed || liberatedNodes.includes('valenport_prologue');
  const isSettlementLiberated = (s: SettlementDef) =>
    !s.occupiedByDarkness ||
    isWaterReclaimed ||
    liberatedNodes.includes(s.id) ||
    clearedOutposts.includes(s.id);

  const isCampaignStepDone = (step: PelagosCampaignStep) =>
    isWaterReclaimed ||
    liberatedNodes.includes(step.id) ||
    clearedOutposts.includes(step.id);

  const activeCampaignStep = useMemo(() => {
    return PELAGOS_CAMPAIGN.find((st) => !isCampaignStepDone(st)) ?? null;
  }, [isWaterReclaimed, liberatedNodes, clearedOutposts]);

  const pelagosDef = visibleContinents.find((c) => c.id === 'water');
  const liberatableZones = pelagosDef?.settlements?.filter((s) => s.occupiedByDarkness) ?? [];
  const liberatedCount = liberatableZones.filter((s) => isSettlementLiberated(s)).length;
  const totalLiberatable = liberatableZones.length || 15;
  const liberationPct = Math.round((liberatedCount / totalLiberatable) * 100);

  // Resolve boss visual info for the selected spot (portrait + icon + short name)
  const activeBossInfo = useMemo(() => {
    if (selectedSettlement?.id === 'valenport' && !prologueCleared) {
      return {
        bossId: 'valenport_prologue',
        name: 'Siegebreaker Vorn',
        cp: 5800,
      };
    }
    if (selectedSettlement?.bossName) {
      const free =
        !selectedSettlement.occupiedByDarkness ||
        isWaterReclaimed ||
        liberatedNodes.includes(selectedSettlement.id) ||
        clearedOutposts.includes(selectedSettlement.id);
      if (free && selectedSettlement.tier !== 'capital' && selectedSettlement.tier !== 'cove') {
        return null;
      }
      return {
        bossId: selectedSettlement.id,
        name: getBossShortName(selectedSettlement.bossName),
        cp: selectedSettlement.recommendedCp,
      };
    }
    if (!selectedSettlement || selectedSettlement.id === 'valenport') {
      return {
        bossId: selectedContinent.id,
        name: getBossShortName(selectedContinent.harbingerName),
        cp: selectedContinent.recommendedCp,
      };
    }
    return null;
  }, [selectedContinent, selectedSettlement, prologueCleared, isWaterReclaimed, liberatedNodes, clearedOutposts]);

  return (
    <div
      className={`relative bg-[#0B1324] border-2 border-[#0B0E14] overflow-hidden select-none ${
        isExpanded
          ? 'fixed inset-0 z-50 rounded-none'
          : 'rounded-2xl pixel-panel h-[540px] sm:h-[600px] lg:h-[640px]'
      }`}
    >
      <div
        ref={mountRef}
        className="w-full h-full touch-none cursor-grab active:cursor-grabbing"
      />

      {/* Floating Continent Name + Minimal Icon-First 3D Map Pins */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-10">
        {visibleContinents.map((c) => {
          const isSel = selectedId === c.id;
          const isHere = currentContinentId === c.id;
          return (
            <React.Fragment key={c.id}>
              <div
                ref={(el) => {
                  labelsRef.current[c.id] = el;
                }}
                style={{ opacity: 0 }}
                className="absolute top-0 left-0 transition-opacity duration-150"
              >
                <button
                  type="button"
                  onClick={() => handleSelectContinent(c)}
                  className="px-2 py-0.5 whitespace-nowrap group"
                >
                  <div
                    className={`text-[11px] sm:text-xs font-extrabold font-pixel tracking-[0.22em] uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] transition-colors ${
                      isSel
                        ? 'text-[#FEF08A]'
                        : 'text-slate-100/85 group-hover:text-white'
                    }`}
                  >
                    {c.name}
                    {isHere ? ' ★' : ''}
                  </div>
                </button>
              </div>

              {c.settlements?.map((s) => {
                const isSelS = selectedId === c.id && selectedSettlementId === s.id;
                const isAwakened = s.tier === 'shrine' && activatedShrines.includes(s.id);
                const isFreeNode = isSettlementLiberated(s);
                const isOccupied = Boolean(s.occupiedByDarkness && !isFreeNode);
                const isLiberated = Boolean(s.occupiedByDarkness && isFreeNode);
                const isLoreDiscovered = s.tier === 'lore' && discoveredLore.includes(s.id);
                const isStoryTarget = c.id === 'water' && activeCampaignStep?.settlementId === s.id;
                const wreckCooldownLeft =
                  s.tier === 'wreck' && salvagedNodes[s.id]
                    ? Math.max(0, Math.ceil((WRECK_COOLDOWN_MS - (nowMs - salvagedNodes[s.id])) / 1000))
                    : 0;
                const isCompactPin =
                  s.tier === 'settlement' || s.tier === 'shrine' || s.tier === 'wreck';
                return (
                  <div
                    key={s.id}
                    ref={(el) => {
                      settlementLabelsRef.current[s.id] = el;
                    }}
                    style={{ opacity: 0 }}
                    className="absolute top-0 left-0 transition-opacity duration-150"
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectSettlement(c, s)}
                      className={`whitespace-nowrap flex items-center gap-1 transition-transform hover:scale-105 ${
                        isStoryTarget ? 'ring-2 ring-amber-300/85 shadow-[0_0_12px_rgba(253,224,71,0.45)]' : ''
                      } ${
                        s.tier === 'capital'
                          ? `px-2 py-0.5 rounded-md border-2 shadow-lg text-[10px] font-extrabold font-pixel ${
                              isSelS
                                ? 'bg-[#101A2B] border-[#FEF08A] text-[#FEF08A] scale-105'
                                : 'bg-[#0F1826]/95 border-[#FEF08A]/75 text-[#FEF08A]'
                            }`
                          : s.tier === 'dungeon' || s.tier === 'lore'
                          ? `px-1.5 py-0.5 rounded-md border shadow-lg text-[10px] font-extrabold font-pixel ${
                              isSelS
                                ? 'bg-[#0F1B2E] border-cyan-300 text-cyan-100 scale-105'
                                : isOccupied
                                ? 'bg-[#1B1020]/92 border-rose-500/80 text-rose-100'
                                : 'bg-[#0F1B2E]/92 border-cyan-500/70 text-cyan-200'
                            }`
                          : s.tier === 'outpost'
                          ? `px-1.5 py-0.5 rounded-md border shadow-md text-[9px] font-bold font-pixel ${
                              isLiberated
                                ? isSelS
                                  ? 'bg-[#10141C] border-[#B9D86A] text-[#B9D86A]'
                                  : 'bg-[#10141C]/88 border-emerald-600/70 text-emerald-300'
                                : isSelS
                                ? 'bg-[#1D1128] border-fuchsia-300 text-fuchsia-100 scale-105'
                                : 'bg-[#1D1128]/92 border-fuchsia-500/75 text-fuchsia-200'
                            }`
                          : isCompactPin
                          ? `px-1.5 py-0.5 rounded border text-[9px] font-semibold ${
                              isSelS
                                ? 'bg-[#10141C] border-[#FEF08A] text-[#FEF08A]'
                                : isOccupied
                                ? 'bg-[#1C0F16]/90 border-rose-500/70 text-rose-200'
                                : isLiberated || isAwakened
                                ? 'bg-[#0F1E1A]/90 border-emerald-500/70 text-emerald-300'
                                : wreckCooldownLeft > 0
                                ? 'bg-[#10141C]/85 border-slate-800 text-slate-500'
                                : 'bg-[#10141C]/85 border-slate-700/80 text-slate-300'
                            }`
                          : `px-1.5 py-0.5 rounded-md border shadow-md text-[10px] font-bold font-pixel ${
                              isSelS
                                ? 'bg-[#10141C] border-[#FEF08A] text-white scale-105'
                                : isOccupied
                                ? 'bg-[#1D0F18]/92 border-rose-500/80 text-rose-100'
                                : isLiberated
                                ? 'bg-[#0F1E1A]/92 border-emerald-500/75 text-emerald-200'
                                : 'bg-[#10141C]/90 border-slate-700/90 text-slate-100'
                            }`
                      }`}
                    >
                      {renderTierIcon(
                        s.tier,
                        `w-3 h-3 shrink-0 ${
                          s.tier === 'capital'
                            ? 'text-[#FEF08A]'
                            : isOccupied && s.tier !== 'outpost'
                            ? 'text-rose-400'
                            : isLiberated
                            ? 'text-emerald-400'
                            : s.tier === 'city'
                            ? 'text-sky-300'
                            : s.tier === 'dungeon'
                            ? 'text-cyan-300'
                            : s.tier === 'lore'
                            ? isLoreDiscovered
                              ? 'text-emerald-300'
                              : 'text-sky-300'
                            : s.tier === 'outpost'
                            ? 'text-fuchsia-400'
                            : s.tier === 'shrine'
                            ? isAwakened
                              ? 'text-emerald-400'
                              : 'text-sky-300'
                            : s.tier === 'wreck'
                            ? 'text-amber-300'
                            : s.tier === 'cove'
                            ? 'text-pink-300'
                            : 'text-slate-300'
                        }`,
                        smugglerUnlocked
                      )}
                      <span>{s.name}</span>
                      {s.tier === 'capital' && (
                        <Shield className="w-2.5 h-2.5 text-[#FEF08A] shrink-0" />
                      )}
                      {isOccupied && s.tier !== 'outpost' && (
                        <Skull className="w-2.5 h-2.5 text-rose-400 shrink-0" />
                      )}
                      {(isAwakened || isLiberated || isLoreDiscovered) && (
                        <Check className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
                      )}
                      {isStoryTarget && (
                        <span className="ml-0.5 px-1 rounded bg-amber-300 text-[#0B0E14] text-[8px] font-extrabold tracking-wide">
                          {activeCampaignStep?.orderLabel === 'PROLOGUE' ? 'SIEGE' : 'NEXT'}
                        </span>
                      )}
                    </button>
                  </div>
                );
              })}
            </React.Fragment>
          );
        })}
      </div>

      {/* Top-Left Compact Status + Pelagos Liberation Bar */}
      <div className="absolute top-3 left-3 z-20 flex flex-col gap-1.5">
        <div className="px-2.5 py-2 rounded-xl bg-[#10141C]/92 border-2 border-[#0B0E14] text-white shadow-md flex flex-col gap-1.5 min-w-[228px]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-[#B9D86A]" />
              <span className="text-xs font-extrabold font-pixel">{selectedContinent.name}</span>
            </div>
            <div className="flex items-center gap-2.5 text-[10px] font-mono-num text-slate-300 border-l border-slate-700/80 pl-2.5">
              <span className="flex items-center gap-1" title="Darkness Camps">
                <Skull className="w-3 h-3 text-fuchsia-400" />
                <span>{clearedOutposts.length}/4</span>
              </span>
              <span className="flex items-center gap-1" title="Tide Shrines">
                <Sparkles className="w-3 h-3 text-emerald-400" />
                <span>{activatedShrines.length}/3</span>
              </span>
              <span className="flex items-center gap-1" title="Lore Chronicles">
                <BookOpen className="w-3 h-3 text-sky-300" />
                <span>{discoveredLore.length}/1</span>
              </span>
            </div>
          </div>

          {selectedContinent.id === 'water' && (
            <div className="pt-1 border-t border-slate-800/80">
              <div className="flex items-center justify-between text-[10px] font-bold mb-1">
                <span className="flex items-center gap-1 text-slate-200">
                  <Shield
                    className={`w-3 h-3 ${
                      liberationPct >= 100 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  />
                  <span>Liberation</span>
                </span>
                <span className="font-mono-num text-slate-300">
                  <span
                    className={
                      liberationPct >= 100
                        ? 'text-emerald-300'
                        : liberationPct >= 50
                        ? 'text-amber-300'
                        : 'text-rose-300'
                    }
                  >
                    {liberationPct}%
                  </span>{' '}
                  <span className="text-slate-500">
                    ({liberatedCount}/{totalLiberatable})
                  </span>
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-800/90 overflow-hidden border border-slate-950">
                <div
                  className={`h-full transition-all duration-300 ${
                    liberationPct >= 100
                      ? 'bg-emerald-400'
                      : liberationPct >= 50
                      ? 'bg-amber-400'
                      : 'bg-rose-500'
                  }`}
                  style={{ width: `${Math.max(liberationPct > 0 ? 4 : 0, liberationPct)}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {fireRealm && (
          <button
            type="button"
            onClick={() => handleSelectContinent(fireRealm)}
            className="w-fit px-2.5 py-1 rounded-lg border text-[10px] font-bold font-pixel flex items-center gap-1.5 shadow bg-[#10141C]/92 border-slate-700 text-slate-200"
          >
            <Flame className="w-3 h-3 text-orange-400" />
            <span>{fireRealm.name}</span>
          </button>
        )}
      </div>

      {/* Top-Right Atlas Directory + Contracts + Expand */}
      <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
        {selectedContinent.id === 'water' && (
          <>
            <button
              type="button"
              onClick={() =>
                setOverlayPanel((cur) => (cur === 'directory' ? 'none' : 'directory'))
              }
              aria-label="Open Pelagos Directory"
              className={`pixel-btn h-9 px-2.5 rounded-xl border-2 text-[10px] font-extrabold font-pixel flex items-center gap-1.5 shadow-md ${
                overlayPanel === 'directory'
                  ? 'bg-[#B9D86A] border-[#0B0E14] text-[#0B0E14]'
                  : 'bg-[#10141C]/95 border-slate-700 text-slate-100 hover:border-slate-500'
              }`}
            >
              <ListTree className="w-3.5 h-3.5" />
              <span>Directory</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setOverlayPanel((cur) => (cur === 'contracts' ? 'none' : 'contracts'))
              }
              aria-label="Open Harbor Contracts"
              className={`pixel-btn h-9 px-2.5 rounded-xl border-2 text-[10px] font-extrabold font-pixel flex items-center gap-1.5 shadow-md ${
                overlayPanel === 'contracts'
                  ? 'bg-amber-400 border-[#0B0E14] text-[#0B0E14]'
                  : 'bg-[#10141C]/95 border-slate-700 text-slate-100 hover:border-slate-500'
              }`}
            >
              <ScrollText className="w-3.5 h-3.5" />
              <span className="font-mono-num">
                {completedContracts.length}/{PELAGOS_CONTRACTS.length}
              </span>
            </button>
          </>
        )}

        {onToggleExpand && (
          <button
            type="button"
            onClick={onToggleExpand}
            aria-label={isExpanded ? 'Exit fullscreen map' : 'Expand 3D map'}
            className="pixel-btn w-9 h-9 rounded-xl bg-[#10141C]/95 border-2 border-slate-700 text-slate-200 hover:text-white flex items-center justify-center shadow-md"
          >
            {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Right-Edge Compact Camera Controls */}
      <div className="absolute right-3 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => {
            zoomDeltaRef.current = -18;
          }}
          aria-label="Zoom in"
          className="w-8 h-8 rounded-lg bg-[#10141C]/90 border border-slate-700 hover:border-slate-500 flex items-center justify-center text-slate-200 shadow"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            zoomDeltaRef.current = 18;
          }}
          aria-label="Zoom out"
          className="w-8 h-8 rounded-lg bg-[#10141C]/90 border border-slate-700 hover:border-slate-500 flex items-center justify-center text-slate-200 shadow"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            resetCamFlagRef.current = true;
          }}
          aria-label="Reset map camera"
          className="w-8 h-8 rounded-lg bg-[#10141C]/90 border border-slate-700 hover:border-slate-500 flex items-center justify-center text-slate-200 shadow"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {travelingTo && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 px-3.5 py-1.5 rounded-xl bg-[#10141C] border-2 border-[#B9D86A] text-[#B9D86A] text-xs font-bold font-pixel shadow-lg">
          {travelingTo}
        </div>
      )}

      {contextLost && (
        <div className="absolute inset-0 z-30 bg-[#0B1324] flex flex-col items-center justify-center text-white p-6 text-center">
          <div className="text-sm font-bold font-pixel">3D Map Suspended</div>
          <p className="text-xs text-slate-400 mt-1">Restoring WebGL context...</p>
        </div>
      )}

      {/* Clean Categorized Pelagos Directory Drawer */}
      {overlayPanel === 'directory' && selectedContinent.id === 'water' && (
        <div className="absolute inset-x-3 top-14 bottom-24 sm:inset-x-auto sm:right-3 sm:w-[370px] z-30 rounded-2xl bg-[#0D1320]/96 border-2 border-slate-700 shadow-2xl flex flex-col overflow-hidden text-white">
          <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ListTree className="w-4 h-4 text-[#B9D86A]" />
              <span className="text-xs font-extrabold font-pixel">Pelagos Directory</span>
            </div>
            <button
              type="button"
              onClick={() => setOverlayPanel('none')}
              aria-label="Close Directory"
              className="w-7 h-7 rounded-lg bg-[#182032] hover:bg-slate-700 flex items-center justify-center text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="px-3 pt-2 pb-1.5 flex items-center gap-1 border-b border-slate-800/70 overflow-x-auto">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'main', label: 'Landmarks' },
                { id: 'camps', label: 'Camps (4)' },
                { id: 'towns', label: 'Towns (8)' },
                { id: 'sites', label: 'Sites (7)' },
              ] as Array<{ id: DirectoryFilter; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDirFilter(tab.id)}
                className={`px-2 py-1 rounded-md text-[10px] font-bold whitespace-nowrap transition-colors ${
                  dirFilter === tab.id
                    ? tab.id === 'camps'
                      ? 'bg-fuchsia-600 text-white'
                      : 'bg-[#263147] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {(dirFilter === 'all' || dirFilter === 'main') && (
              <div>
                <div className="text-[10px] font-bold text-slate-400 mb-1.5 flex items-center gap-1.5">
                  <Crown className="w-3 h-3 text-[#FEF08A]" />
                  <span>Cities &amp; Landmarks</span>
                </div>
                <div className="space-y-1">
                  {groupedSettlements.main.map((s) => {
                    const isSelS = selectedSettlementId === s.id;
                    const isLoreDone = s.tier === 'lore' && discoveredLore.includes(s.id);
                    const isFree = isSettlementLiberated(s);
                    const isOccupied = Boolean(s.occupiedByDarkness && !isFree);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleSelectSettlement(selectedContinent, s)}
                        className={`w-full px-2.5 py-1.5 rounded-xl border flex items-center justify-between gap-2 text-left transition-colors ${
                          isSelS
                            ? 'bg-[#1D283E] border-[#FEF08A]'
                            : isOccupied
                            ? 'bg-[#1C1219] hover:bg-[#261722] border-rose-900/60'
                            : s.occupiedByDarkness && isFree
                            ? 'bg-emerald-950/25 hover:bg-emerald-950/40 border-emerald-800/60'
                            : 'bg-[#141B2B] hover:bg-[#1B2438] border-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {renderTierIcon(
                            s.tier,
                            `w-4 h-4 shrink-0 ${
                              s.tier === 'capital'
                                ? 'text-[#FEF08A]'
                                : isOccupied
                                ? 'text-rose-400'
                                : s.occupiedByDarkness && isFree
                                ? 'text-emerald-400'
                                : s.tier === 'dungeon'
                                ? 'text-cyan-300'
                                : s.tier === 'lore'
                                ? 'text-sky-300'
                                : 'text-sky-400'
                            }`
                          )}
                          <span className="text-xs font-bold truncate">{s.name}</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {s.tier === 'capital' && (
                            <span className="flex items-center gap-1 text-[10px] text-[#FEF08A] font-bold">
                              <Shield className="w-3 h-3" />
                              <span>Safe</span>
                            </span>
                          )}
                          {s.tier !== 'capital' && s.bossName && isOccupied && (
                            <div className="flex items-center gap-1 text-[10px] text-rose-300 font-semibold">
                              <BossPortrait bossId={s.id} size={22} />
                              <Skull className="w-3 h-3 text-rose-400" />
                              <span>{getBossShortName(s.bossName)}</span>
                            </div>
                          )}
                          {s.tier !== 'capital' && !s.bossName && (
                            <span className="text-[10px] text-slate-400">
                              {getTierShortLabel(s.tier)}
                            </span>
                          )}
                          {(isLoreDone || (s.occupiedByDarkness && isFree)) && (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {(dirFilter === 'all' || dirFilter === 'camps') && (
              <div>
                <div className="text-[10px] font-bold text-fuchsia-300 mb-1.5 flex items-center gap-1.5">
                  <Skull className="w-3 h-3 text-fuchsia-400" />
                  <span>Darkness Camps</span>
                </div>
                <div className="space-y-1">
                  {groupedSettlements.camps.map((s) => {
                    const isSelS = selectedSettlementId === s.id;
                    const isClearedOp = clearedOutposts.includes(s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleSelectSettlement(selectedContinent, s)}
                        className={`w-full px-2.5 py-1.5 rounded-xl border flex items-center justify-between gap-2 text-left transition-colors ${
                          isSelS
                            ? 'bg-[#261835] border-[#FEF08A]'
                            : isClearedOp
                            ? 'bg-emerald-950/30 hover:bg-emerald-950/45 border-emerald-800/60'
                            : 'bg-[#191224] hover:bg-[#231833] border-fuchsia-900/50'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <BossPortrait bossId={s.id} size={28} />
                          <div className="min-w-0">
                            <div className="text-[11px] font-bold truncate text-white">
                              {s.name}
                            </div>
                            <div className="flex items-center gap-1 text-[10px] text-fuchsia-300">
                              <Skull className="w-2.5 h-2.5 shrink-0" />
                              <span className="truncate">{getBossShortName(s.bossName)}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[10px] font-mono-num text-slate-300">
                            {formatCompact(s.recommendedCp ?? 10000)}
                          </span>
                          {isClearedOp && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {(dirFilter === 'all' || dirFilter === 'towns') && (
              <div>
                <div className="text-[10px] font-bold text-slate-400 mb-1.5 flex items-center gap-1.5">
                  <Home className="w-3 h-3 text-sky-300" />
                  <span>Towns</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {groupedSettlements.towns.map((s) => {
                    const isSelS = selectedSettlementId === s.id;
                    const isFree = isSettlementLiberated(s);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleSelectSettlement(selectedContinent, s)}
                        className={`px-2.5 py-1.5 rounded-xl border flex items-center justify-between gap-1.5 text-left transition-colors ${
                          isSelS
                            ? 'bg-[#1D283E] border-[#FEF08A] text-white'
                            : !isFree
                            ? 'bg-[#1B1117] hover:bg-[#261620] border-rose-900/60 text-rose-100'
                            : 'bg-emerald-950/25 hover:bg-emerald-950/40 border-emerald-800/60 text-emerald-200'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Home
                            className={`w-3.5 h-3.5 shrink-0 ${
                              !isFree ? 'text-rose-400' : 'text-emerald-400'
                            }`}
                          />
                          <span className="text-[11px] font-semibold truncate">{s.name}</span>
                        </div>
                        {!isFree ? (
                          <Skull className="w-3 h-3 text-rose-400 shrink-0" />
                        ) : (
                          <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {(dirFilter === 'all' || dirFilter === 'sites') && (
              <div>
                <div className="text-[10px] font-bold text-slate-400 mb-1.5 flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-emerald-400" />
                  <span>Shrines &amp; Wrecks</span>
                </div>
                <div className="space-y-1">
                  {groupedSettlements.sites.map((s) => {
                    const isSelS = selectedSettlementId === s.id;
                    const isAwakened = s.tier === 'shrine' && activatedShrines.includes(s.id);
                    const lastTs = salvagedNodes[s.id] ?? 0;
                    const remSec =
                      s.tier === 'wreck'
                        ? Math.max(0, Math.ceil((WRECK_COOLDOWN_MS - (nowMs - lastTs)) / 1000))
                        : 0;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleSelectSettlement(selectedContinent, s)}
                        className={`w-full px-2.5 py-1.5 rounded-xl border flex items-center justify-between gap-2 text-left transition-colors ${
                          isSelS
                            ? 'bg-[#1D283E] border-[#FEF08A]'
                            : 'bg-[#141B2B] hover:bg-[#1B2438] border-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {renderTierIcon(
                            s.tier,
                            `w-3.5 h-3.5 shrink-0 ${
                              s.tier === 'shrine'
                                ? isAwakened
                                  ? 'text-emerald-400'
                                  : 'text-sky-300'
                                : s.tier === 'wreck'
                                ? 'text-amber-300'
                                : 'text-pink-300'
                            }`,
                            smugglerUnlocked
                          )}
                          <span className="text-[11px] font-semibold truncate">{s.name}</span>
                        </div>
                        <span className="text-[10px] font-mono-num text-slate-400 shrink-0">
                          {isAwakened ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : remSec > 0 ? (
                            `${remSec}s`
                          ) : s.tier === 'cove' && !smugglerUnlocked ? (
                            '100g'
                          ) : (
                            getTierShortLabel(s.tier)
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Compact Harbor Contracts Drawer */}
      {overlayPanel === 'contracts' && selectedContinent.id === 'water' && (
        <div className="absolute inset-x-3 top-14 bottom-24 sm:inset-x-auto sm:right-3 sm:w-[370px] z-30 rounded-2xl bg-[#0D1320]/96 border-2 border-slate-700 shadow-2xl flex flex-col overflow-hidden text-white">
          <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ScrollText className="w-4 h-4 text-amber-300" />
              <span className="text-xs font-extrabold font-pixel">Harbor Contracts</span>
            </div>
            <button
              type="button"
              onClick={() => setOverlayPanel('none')}
              aria-label="Close Contracts"
              className="w-7 h-7 rounded-lg bg-[#182032] hover:bg-slate-700 flex items-center justify-center text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {PELAGOS_CONTRACTS.map((contract) => {
              const isDone = completedContracts.includes(contract.id);
              const canAffordSupply =
                contract.kind !== 'supply' || gold >= (contract.goldCost ?? 0);
              return (
                <div
                  key={contract.id}
                  className="p-2.5 rounded-xl bg-[#141B2B] border border-slate-800 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {contract.kind === 'dungeon' ? (
                        <Mountain className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                      ) : contract.kind === 'supply' ? (
                        <Coins className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      ) : (
                        <Swords className="w-3.5 h-3.5 text-fuchsia-300 shrink-0" />
                      )}
                      <span className="text-xs font-bold text-white truncate">
                        {contract.hubName}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 text-[10px] font-mono-num text-amber-300 mt-1">
                      <span className="flex items-center gap-1">
                        <Coins className="w-3 h-3" />
                        {contract.rewardGold}
                      </span>
                      <span className="flex items-center gap-1 text-sky-300">
                        <Sparkles className="w-3 h-3" />
                        {contract.rewardShards}
                      </span>
                      {contract.kind !== 'supply' && (
                        <span className="text-slate-400">
                          {formatCompact(contract.recommendedCp)} CP
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isDone || !canAffordSupply}
                    onClick={() => onRunContract(contract)}
                    className={`pixel-btn shrink-0 px-2.5 py-1.5 rounded-lg border border-[#0B0E14] text-[10px] font-extrabold whitespace-nowrap ${
                      isDone
                        ? 'bg-emerald-900/50 text-emerald-300 border-emerald-700 cursor-default'
                        : !canAffordSupply
                        ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
                        : 'bg-[#B9D86A] text-[#0B0E14] hover:brightness-105'
                    }`}
                  >
                    {isDone
                      ? 'Done'
                      : contract.kind === 'supply'
                      ? `${contract.goldCost}g`
                      : 'Embark'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Lore Chronicle Modal (Opens on Demand for Glass-Tide Cathedral) */}
      {loreModal && (
        <div className="absolute inset-0 z-40 bg-black/55 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#0F1726] border-2 border-sky-500/60 p-4 text-white shadow-2xl">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Snowflake className="w-4 h-4 text-sky-300" />
                <span className="text-xs font-extrabold font-pixel">{loreModal.name}</span>
              </div>
              <button
                type="button"
                onClick={() => setLoreModal(null)}
                className="w-7 h-7 rounded-lg bg-[#182236] flex items-center justify-center text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed mt-3">
              {loreModal.loreEntry ?? loreModal.description}
            </p>
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={() => setLoreModal(null)}
                className="pixel-btn px-3 py-1.5 rounded-lg bg-sky-400 text-[#0B0E14] text-[10px] font-extrabold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Slim, Icon-First Bottom Inspector Bar */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 w-[min(94%,540px)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setHudCollapsed((v) => !v)}
          className="px-3 py-0.5 rounded-t-lg bg-[#10141C] border-2 border-b-0 border-slate-700 text-[10px] font-bold font-pixel text-slate-300 hover:text-white flex items-center gap-1"
        >
          {hudCollapsed ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
          <span>{hudCollapsed ? selectedSettlement?.name ?? selectedContinent.name : 'Hide'}</span>
        </button>

        {!hudCollapsed && (
          <div className="w-full rounded-2xl bg-[#10141C]/95 border-2 border-[#0B0E14] px-3 py-2.5 shadow-2xl text-white flex flex-col gap-2">
            {/* COD WWII Style Campaign Frontline Advance Strip */}
            {selectedContinent.id === 'water' && (
              <div className="flex items-center gap-1 overflow-x-auto pb-1 border-b border-slate-800/80">
                {PELAGOS_CAMPAIGN.map((step) => {
                  const done = isCampaignStepDone(step);
                  const isActive = activeCampaignStep?.id === step.id;
                  const targetSettlement = selectedContinent.settlements?.find(
                    (s) => s.id === step.settlementId
                  );
                  const isSelectedStep = selectedSettlementId === step.settlementId;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => {
                        if (targetSettlement) {
                          handleSelectSettlement(selectedContinent, targetSettlement);
                        }
                      }}
                      className={`shrink-0 px-2 py-1 rounded-lg border text-left transition-colors flex items-center gap-1.5 ${
                        isActive
                          ? 'bg-[#1E2538] border-amber-300 text-white'
                          : done
                          ? 'bg-emerald-950/35 border-emerald-700/70 text-emerald-200'
                          : isSelectedStep
                          ? 'bg-[#172033] border-slate-500 text-slate-100'
                          : 'bg-[#0C1018] border-slate-800/90 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {done ? (
                        <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                      ) : isActive ? (
                        <Swords className="w-3 h-3 text-amber-300 shrink-0" />
                      ) : (
                        <Shield className="w-3 h-3 text-slate-500 shrink-0" />
                      )}
                      <div className="leading-tight">
                        <div className="text-[8px] font-extrabold font-pixel tracking-wider opacity-80">
                          {step.orderLabel}
                        </div>
                        <div className="text-[10px] font-bold whitespace-nowrap">{step.title}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Row 1: Location Emblem + Name + Visual Boss Badge */}
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#182032] border border-slate-700/80 flex items-center justify-center shrink-0">
                  {selectedSettlement ? (
                    renderTierIcon(
                      selectedSettlement.tier,
                      `w-5 h-5 ${
                        selectedSettlement.tier === 'capital'
                          ? 'text-[#FEF08A]'
                          : selectedSettlement.tier === 'city'
                          ? 'text-sky-300'
                          : selectedSettlement.tier === 'dungeon'
                          ? 'text-cyan-300'
                          : selectedSettlement.tier === 'lore'
                          ? 'text-sky-300'
                          : selectedSettlement.tier === 'outpost'
                          ? 'text-fuchsia-400'
                          : selectedSettlement.tier === 'shrine'
                          ? 'text-emerald-400'
                          : selectedSettlement.tier === 'wreck'
                          ? 'text-amber-300'
                          : selectedSettlement.tier === 'cove'
                          ? 'text-pink-300'
                          : 'text-slate-200'
                      }`,
                      smugglerUnlocked
                    )
                  ) : (
                    <Compass className="w-5 h-5 text-[#B9D86A]" />
                  )}
                </div>

                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-extrabold font-pixel text-white truncate">
                    {selectedSettlement ? selectedSettlement.name : selectedContinent.name}
                  </div>
                  <div className="text-[10px] font-semibold text-slate-400 flex items-center gap-1.5">
                    <span>
                      {selectedSettlement
                        ? getTierShortLabel(selectedSettlement.tier)
                        : selectedContinent.name}
                    </span>
                    {selectedSettlement?.tier === 'capital' && (
                      <span
                        className={`font-bold ${
                          prologueCleared ? 'text-emerald-300' : 'text-rose-400'
                        }`}
                      >
                        {prologueCleared ? '· Defended' : '· Under Siege'}
                      </span>
                    )}
                    {selectedSettlement?.occupiedByDarkness &&
                      (isSettlementLiberated(selectedSettlement) ? (
                        <span className="text-emerald-400 font-bold">· Free</span>
                      ) : (
                        <span className="text-rose-400 font-bold">· Occupied</span>
                      ))}
                  </div>
                </div>
              </div>

              {/* Boss Visual Portrait + Boss Skull Logo + Boss Name */}
              {activeBossInfo && (
                <div className="flex items-center gap-2 pl-2 border-l border-slate-800 shrink-0">
                  <div className="w-10 h-10 rounded-xl bg-[#161E2E] border border-rose-500/40 flex items-center justify-center overflow-hidden">
                    <BossPortrait bossId={activeBossInfo.bossId} size={38} />
                  </div>
                  <div className="text-right">
                    <div className="flex items-center justify-end gap-1 text-[11px] font-extrabold font-pixel text-rose-300">
                      <Skull className="w-3 h-3 text-rose-400 shrink-0" />
                      <span>{activeBossInfo.name}</span>
                    </div>
                    {activeBossInfo.cp && (
                      <div
                        className={`text-[10px] font-mono-num ${
                          combatPower >= activeBossInfo.cp * 0.75
                            ? 'text-emerald-300'
                            : 'text-amber-300'
                        }`}
                      >
                        {formatCompact(activeBossInfo.cp)} CP
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Row 2: Concise Icon-First Action Controls */}
            <div className="flex items-center justify-between gap-1.5 flex-wrap pt-1.5 border-t border-slate-800/80">
              <div className="flex items-center gap-1.5 flex-wrap">
                {selectedContinent.id === 'water' && selectedSettlement ? (
                  <>
                    {onEnterLocale &&
                      (selectedSettlement.tier === 'capital' ||
                        selectedSettlement.tier === 'city' ||
                        selectedSettlement.tier === 'settlement' ||
                        selectedSettlement.tier === 'outpost' ||
                        selectedSettlement.tier === 'dungeon' ||
                        selectedSettlement.tier === 'lore') && (
                        <button
                          type="button"
                          onClick={() => onEnterLocale(selectedSettlement)}
                          className="pixel-btn px-3 py-1.5 rounded-lg border border-[#0B0E14] bg-[#B9D86A] text-[#0B0E14] hover:brightness-105 text-[10px] font-extrabold flex items-center gap-1 whitespace-nowrap"
                        >
                          <Compass className="w-3.5 h-3.5" />
                          <span>
                            {selectedSettlement.tier === 'capital'
                              ? 'Enter Capital'
                              : selectedSettlement.tier === 'city'
                              ? 'Enter City'
                              : 'Explore Zone'}
                          </span>
                        </button>
                      )}

                    {selectedSettlement.id === 'valenport' && (
                      <>
                        {!prologueCleared && (
                          <button
                            type="button"
                            onClick={onDefendPrologue}
                            className="pixel-btn px-3 py-1.5 rounded-lg border border-[#0B0E14] bg-rose-500 text-white hover:bg-rose-400 text-[10px] font-extrabold flex items-center gap-1 whitespace-nowrap"
                          >
                            <Swords className="w-3.5 h-3.5" />
                            <span>Defend</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={!isAtSelected || gold < 300}
                          onClick={() => onUseHubMarket(selectedSettlement)}
                          className={`pixel-btn px-2.5 py-1.5 rounded-lg border border-[#0B0E14] text-[10px] font-extrabold flex items-center gap-1 whitespace-nowrap ${
                            !isAtSelected || gold < 300
                              ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
                              : 'bg-amber-400 text-[#0B0E14] hover:bg-amber-300'
                          }`}
                        >
                          <Coins className="w-3 h-3" />
                          <span>300g</span>
                        </button>
                      </>
                    )}

                    {selectedSettlement.id === 'reef_trade_city' &&
                      (!isSettlementLiberated(selectedSettlement) ? (
                        <button
                          type="button"
                          onClick={() => onLiberateNode(selectedSettlement)}
                          className="pixel-btn px-3 py-1.5 rounded-lg border border-[#0B0E14] bg-rose-500 text-white hover:bg-rose-400 text-[10px] font-extrabold flex items-center gap-1 whitespace-nowrap"
                        >
                          <Swords className="w-3.5 h-3.5" />
                          <span>Liberate</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!isAtSelected || gold < 280}
                          onClick={() => onUseHubMarket(selectedSettlement)}
                          className={`pixel-btn px-2.5 py-1.5 rounded-lg border border-[#0B0E14] text-[10px] font-extrabold flex items-center gap-1 whitespace-nowrap ${
                            !isAtSelected || gold < 280
                              ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
                              : 'bg-cyan-400 text-[#0B0E14] hover:bg-cyan-300'
                          }`}
                        >
                          <PawPrint className="w-3 h-3" />
                          <span>Train 280g</span>
                        </button>
                      ))}

                    {selectedSettlement.id === 'solstice_harbor' &&
                      (!isSettlementLiberated(selectedSettlement) ? (
                        <button
                          type="button"
                          onClick={() => onLiberateNode(selectedSettlement)}
                          className="pixel-btn px-3 py-1.5 rounded-lg border border-[#0B0E14] bg-rose-500 text-white hover:bg-rose-400 text-[10px] font-extrabold flex items-center gap-1 whitespace-nowrap"
                        >
                          <Swords className="w-3.5 h-3.5" />
                          <span>Liberate</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!isAtSelected || gold < 320}
                          onClick={() => onUseHubMarket(selectedSettlement)}
                          className={`pixel-btn px-2.5 py-1.5 rounded-lg border border-[#0B0E14] text-[10px] font-extrabold flex items-center gap-1 whitespace-nowrap ${
                            !isAtSelected || gold < 320
                              ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
                              : 'bg-amber-400 text-[#0B0E14] hover:bg-amber-300'
                          }`}
                        >
                          <Hammer className="w-3 h-3" />
                          <span>Forge 320g</span>
                        </button>
                      ))}

                    {selectedSettlement.tier === 'dungeon' && (
                      <button
                        type="button"
                        onClick={() => onEnterDungeon(selectedSettlement)}
                        className={`pixel-btn px-3 py-1.5 rounded-lg border border-[#0B0E14] text-[10px] font-extrabold flex items-center gap-1 whitespace-nowrap ${
                          !isSettlementLiberated(selectedSettlement)
                            ? 'bg-rose-500 text-white hover:bg-rose-400'
                            : 'bg-cyan-400 text-[#0B0E14] hover:bg-cyan-300'
                        }`}
                      >
                        <Swords className="w-3.5 h-3.5" />
                        <span>Boss</span>
                      </button>
                    )}

                    {selectedSettlement.tier === 'lore' && (() => {
                      const isRead = discoveredLore.includes(selectedSettlement.id);
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            onReadLore(selectedSettlement);
                            setLoreModal(selectedSettlement);
                          }}
                          className={`pixel-btn px-3 py-1.5 rounded-lg border border-[#0B0E14] text-[10px] font-extrabold flex items-center gap-1 whitespace-nowrap ${
                            isRead
                              ? 'bg-sky-900/70 text-sky-200 border-sky-600'
                              : 'bg-sky-400 text-[#0B0E14] hover:bg-sky-300'
                          }`}
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>{isRead ? 'Lore' : '+12✦'}</span>
                        </button>
                      );
                    })()}

                    {selectedSettlement.tier === 'outpost' && (() => {
                      const isClearedOp = clearedOutposts.includes(selectedSettlement.id);
                      return (
                        <button
                          type="button"
                          onClick={() => onRaidOutpost(selectedSettlement)}
                          className={`pixel-btn px-3 py-1.5 rounded-lg border border-[#0B0E14] text-[10px] font-extrabold flex items-center gap-1 whitespace-nowrap ${
                            isClearedOp
                              ? 'bg-emerald-500 text-[#0B0E14] hover:bg-emerald-400'
                              : 'bg-fuchsia-500 text-white hover:bg-fuchsia-400'
                          }`}
                        >
                          <Swords className="w-3.5 h-3.5" />
                          <span>{isClearedOp ? 'Patrol' : 'Raid'}</span>
                        </button>
                      );
                    })()}

                    {selectedSettlement.tier === 'settlement' &&
                      (!isSettlementLiberated(selectedSettlement) ? (
                        <button
                          type="button"
                          onClick={() => onLiberateNode(selectedSettlement)}
                          className="pixel-btn px-3 py-1.5 rounded-lg border border-[#0B0E14] bg-rose-500 text-white hover:bg-rose-400 text-[10px] font-extrabold flex items-center gap-1 whitespace-nowrap"
                        >
                          <Swords className="w-3.5 h-3.5" />
                          <span>Liberate</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onStartEscort(selectedSettlement)}
                          className="pixel-btn px-3 py-1.5 rounded-lg border border-[#0B0E14] bg-sky-500 text-white hover:bg-sky-400 text-[10px] font-extrabold flex items-center gap-1 whitespace-nowrap"
                        >
                          <Shield className="w-3.5 h-3.5" />
                          <span>Escort</span>
                        </button>
                      ))}

                    {selectedSettlement.tier === 'shrine' && (
                      <button
                        type="button"
                        disabled={activatedShrines.includes(selectedSettlement.id)}
                        onClick={() => onActivateShrine(selectedSettlement)}
                        className={`pixel-btn px-3 py-1.5 rounded-lg border border-[#0B0E14] text-[10px] font-extrabold flex items-center gap-1 whitespace-nowrap ${
                          activatedShrines.includes(selectedSettlement.id)
                            ? 'bg-emerald-900/50 text-emerald-300 border-emerald-700 cursor-default'
                            : 'bg-emerald-400 text-[#0B0E14] hover:bg-emerald-300'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>
                          {activatedShrines.includes(selectedSettlement.id)
                            ? 'Active +5%'
                            : 'Awaken +5%'}
                        </span>
                      </button>
                    )}

                    {selectedSettlement.tier === 'wreck' && (() => {
                      const lastTs = salvagedNodes[selectedSettlement.id] ?? 0;
                      const remSec = Math.max(
                        0,
                        Math.ceil((WRECK_COOLDOWN_MS - (nowMs - lastTs)) / 1000)
                      );
                      return (
                        <button
                          type="button"
                          disabled={remSec > 0}
                          onClick={() => onSalvageWreck(selectedSettlement)}
                          className={`pixel-btn px-3 py-1.5 rounded-lg border border-[#0B0E14] text-[10px] font-extrabold flex items-center gap-1 whitespace-nowrap font-mono-num ${
                            remSec > 0
                              ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
                              : 'bg-amber-400 text-[#0B0E14] hover:bg-amber-300'
                          }`}
                        >
                          <Ship className="w-3.5 h-3.5" />
                          <span>{remSec > 0 ? `${remSec}s` : 'Salvage'}</span>
                        </button>
                      );
                    })()}

                    {selectedSettlement.tier === 'cove' && (
                      !smugglerUnlocked ? (
                        <button
                          type="button"
                          disabled={gold < 100}
                          onClick={() => onInteractSmuggler('unlock')}
                          className={`pixel-btn px-3 py-1.5 rounded-lg border border-[#0B0E14] text-[10px] font-extrabold flex items-center gap-1 whitespace-nowrap ${
                            gold < 100
                              ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
                              : 'bg-pink-400 text-[#0B0E14] hover:bg-pink-300'
                          }`}
                        >
                          <Lock className="w-3 h-3" />
                          <span>100g</span>
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={gold < 140}
                            onClick={() => onInteractSmuggler('buy')}
                            className={`pixel-btn px-2.5 py-1.5 rounded-lg border border-[#0B0E14] text-[10px] font-extrabold flex items-center gap-1 whitespace-nowrap ${
                              gold < 140
                                ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
                                : 'bg-pink-400 text-[#0B0E14] hover:bg-pink-300'
                            }`}
                          >
                            <Gem className="w-3 h-3" />
                            <span>Relic 140g</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onInteractSmuggler('raid')}
                            className="pixel-btn px-2.5 py-1.5 rounded-lg border border-[#0B0E14] bg-rose-500 text-white hover:bg-rose-400 text-[10px] font-extrabold flex items-center gap-1 whitespace-nowrap"
                          >
                            <Swords className="w-3 h-3" />
                            <span>Raid</span>
                          </button>
                        </>
                      )
                    )}
                    {isUpgradeableHubTier(selectedSettlement.tier) &&
                      isHubConquered(selectedSettlement.id, selectedSettlement.tier, {
                        liberatedNodes,
                        reclaimedContinents,
                      }) &&
                      (() => {
                        const tier = selectedSettlement.tier;
                        if (!isUpgradeableHubTier(tier)) return null;
                        const hubLv = Math.max(
                          1,
                          Math.min(
                            MAX_HUB_UPGRADE_LEVEL,
                            settlementLevels[selectedSettlement.id] ?? 1
                          )
                        );
                        const rates = getHubWagonRates(tier, hubLv);
                        const cost =
                          hubLv < MAX_HUB_UPGRADE_LEVEL
                            ? getHubUpgradeCost(tier, hubLv)
                            : null;
                        const canPay =
                          cost !== null &&
                          gold >= cost.gold &&
                          wood >= cost.wood &&
                          stone >= cost.stone;

                        return (
                          <div className="inline-flex items-center gap-1.5 pl-1.5 border-l border-slate-700/80">
                            <span className="text-[10px] font-mono-num font-bold text-amber-300 whitespace-nowrap">
                              Lv.{hubLv} (+{rates.goldPerMin}G/{rates.expPerMin}E)
                            </span>
                            {cost && onUpgradeSettlement ? (
                              <button
                                type="button"
                                disabled={!canPay}
                                onClick={() => onUpgradeSettlement(selectedSettlement.id)}
                                className="pixel-btn px-2 py-1 rounded-lg border border-[#0B0E14] bg-[#B9D86A] text-[#0B0E14] text-[10px] font-extrabold font-mono-num inline-flex items-center gap-1 whitespace-nowrap disabled:opacity-40"
                                title="Upgrade hub tribute to Supply Wagon"
                              >
                                <span>Up {cost.gold}G</span>
                                <span className="inline-flex items-center gap-0.5">
                                  <ResourceSprite kind="wood" size={10} />
                                  {cost.wood}
                                </span>
                                <span className="inline-flex items-center gap-0.5">
                                  <ResourceSprite kind="stone" size={10} />
                                  {cost.stone}
                                </span>
                              </button>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 text-[9px] font-extrabold font-mono-num">
                                MAX
                              </span>
                            )}
                          </div>
                        );
                      })()}
                  </>
                ) : (
                  fn && (
                    <button
                      type="button"
                      disabled={!isAtSelected || !canAffordFn}
                      onClick={() => onUseContinentFunction(selectedContinent)}
                      className={`pixel-btn px-2.5 py-1.5 rounded-lg border border-[#0B0E14] text-[10px] font-extrabold flex items-center gap-1 whitespace-nowrap ${
                        !isAtSelected || !canAffordFn
                          ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
                          : 'bg-amber-400 text-[#0B0E14] hover:bg-amber-300'
                      }`}
                    >
                      <Coins className="w-3 h-3" />
                      <span>{isAtSelected ? fn.actionLabel : 'Travel'}</span>
                    </button>
                  )
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {!isAtSelected && (
                  <button
                    type="button"
                    onClick={handleTravel}
                    className="pixel-btn flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-500 border border-[#0B0E14] text-white text-[10px] font-extrabold whitespace-nowrap"
                  >
                    <Navigation className="w-3 h-3" />
                    <span>Travel</span>
                  </button>
                )}

                {(!selectedSettlement || selectedSettlement.id === 'valenport') && (
                  <button
                    type="button"
                    onClick={() => onBattleContinent(selectedContinent)}
                    className="pixel-btn flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-500 border border-[#0B0E14] text-white text-[10px] font-extrabold whitespace-nowrap"
                  >
                    <Swords className="w-3.5 h-3.5" />
                    <span>{isReclaimed ? 'Patrol' : 'Boss'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
