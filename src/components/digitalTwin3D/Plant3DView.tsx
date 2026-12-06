// ============================================================================
// 3D Digital Twin View - Interactive Three.js Industrial Cleanroom Simulation
// 3000L Sterile Manufacturing Plant (MV01, MV02, HV01, HV02, CFP01-02, F01-02)
// Full Cursor-Operated Raycasting, Dynamic Liquids, Rotating Agitators & Valves
// ============================================================================

import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Box, Eye, RefreshCw, ZoomIn, ZoomOut, Play, Square,
  RotateCw, Activity, Layers, Compass, Sliders, CheckCircle2,
  MousePointer, Zap, ShieldAlert
} from 'lucide-react';
import { useScadaStore } from '../../store/useScadaStore';
import { scadaAudio } from '../../utils/soundEffects';

interface HoveredItemInfo {
  id: string;
  type: 'vessel' | 'valve' | 'pump' | 'mixer' | 'sensor';
  name: string;
  description: string;
  statusText: string;
  stateColor: string;
  x: number;
  y: number;
}

export const Plant3DView: React.FC = () => {
  const mountRef = useRef<HTMLDivElement>(null);
  const setSelected = useScadaStore((s) => s.setSelectedEquipment);
  const setValve = useScadaStore((s) => s.setValve);
  const setMode = useScadaStore((s) => s.setMode);
  const plantMode = useScadaStore((s) => s.plant.mode);

  // UI state for floating cursor tooltips and camera modes
  const [hoveredItem, setHoveredItem] = useState<HoveredItemInfo | null>(null);
  const [activeView, setActiveView] = useState<string>('overview');
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [hudVessel, setHudVessel] = useState<'MV01' | 'MV02' | 'HV01' | 'HV02'>('MV01');

  // References for Three.js animations & interactions
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const targetCamPosRef = useRef<THREE.Vector3 | null>(null);
  const targetCamLookRef = useRef<THREE.Vector3 | null>(null);

  // Dynamic mesh references
  const agitatorMv01Ref = useRef<THREE.Group | null>(null);
  const agitatorMv02Ref = useRef<THREE.Group | null>(null);
  const liquidMv01MeshRef = useRef<THREE.Mesh | null>(null);
  const liquidMv02MeshRef = useRef<THREE.Mesh | null>(null);
  const liquidHv01MeshRef = useRef<THREE.Mesh | null>(null);
  const liquidHv02MeshRef = useRef<THREE.Mesh | null>(null);
  const pumpCfp01RotorRef = useRef<THREE.Mesh | null>(null);
  const pumpCfp02RotorRef = useRef<THREE.Mesh | null>(null);
  const flowParticlesRef = useRef<THREE.Points | null>(null);

  // Valve mesh map: valveId -> { ringMesh: THREE.Mesh, lightMesh: THREE.PointLight }
  const valvesVisualsRef = useRef<Map<string, { ring: THREE.Mesh; light?: THREE.PointLight }>>(new Map());

  // Interactive targets collection for raycasting
  const interactiveObjectsRef = useRef<THREE.Object3D[]>([]);

  // Projected 2D screen positions for 3D floating tag billboards
  const [billboardPositions, setBillboardPositions] = useState<{
    MV01: { x: number; y: number; visible: boolean };
    MV02: { x: number; y: number; visible: boolean };
    HV01: { x: number; y: number; visible: boolean };
    HV02: { x: number; y: number; visible: boolean };
  }>({
    MV01: { x: 0, y: 0, visible: false },
    MV02: { x: 0, y: 0, visible: false },
    HV01: { x: 0, y: 0, visible: false },
    HV02: { x: 0, y: 0, visible: false },
  });

  // World coordinates of major equipment for floating badges
  const worldPositionsRef = useRef({
    MV01: new THREE.Vector3(-6, 8.8, 0),
    MV02: new THREE.Vector3(-13, 5.8, 0),
    HV01: new THREE.Vector3(7.5, 7.2, -4.0),
    HV02: new THREE.Vector3(7.5, 7.2, 4.0),
  });

  // Mouse hover highlight tracking
  const hoveredMeshRef = useRef<THREE.Mesh | null>(null);
  const originalMaterialRef = useRef<THREE.Material | THREE.Material[] | null>(null);

  // ==========================================================================
  // Three.js Scene Setup & Initialization
  // ==========================================================================
  useEffect(() => {
    if (!mountRef.current) return;

    const container = mountRef.current;
    let width = container.clientWidth || window.innerWidth;
    let height = container.clientHeight || window.innerHeight;

    // 1. Scene & Environment
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060911);
    scene.fog = new THREE.FogExp2(0x060911, 0.015);

    // 2. Camera Setup
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 16, 32);
    cameraRef.current = camera;

    // 3. WebGL Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    container.appendChild(renderer.domElement);

    // 4. Orbit Controls (Smooth cursor panning, rotating, zooming)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.02; // Prevent going beneath floor
    controls.minDistance = 4;
    controls.maxDistance = 75;
    controls.target.set(0, 4.2, 0);
    controlsRef.current = controls;

    // 5. Lighting System (Industrial Cleanroom Illumination)
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambientLight);

    const mainKeyLight = new THREE.DirectionalLight(0xf0f9ff, 1.9);
    mainKeyLight.position.set(20, 30, 22);
    mainKeyLight.castShadow = true;
    mainKeyLight.shadow.mapSize.width = 2048;
    mainKeyLight.shadow.mapSize.height = 2048;
    mainKeyLight.shadow.bias = -0.0001;
    mainKeyLight.shadow.camera.near = 0.5;
    mainKeyLight.shadow.camera.far = 120;
    mainKeyLight.shadow.camera.left = -25;
    mainKeyLight.shadow.camera.right = 25;
    mainKeyLight.shadow.camera.top = 25;
    mainKeyLight.shadow.camera.bottom = -25;
    scene.add(mainKeyLight);

    const coolRimLight = new THREE.DirectionalLight(0x38bdf8, 1.4);
    coolRimLight.position.set(-25, 18, -18);
    scene.add(coolRimLight);

    const warmFillLight = new THREE.DirectionalLight(0xffedd5, 0.6);
    warmFillLight.position.set(0, 10, -25);
    scene.add(warmFillLight);

    // 6. Common Cleanroom Materials
    const stainlessMaterial = new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      metalness: 0.88,
      roughness: 0.24,
    });

    const polishedMirrorSteel = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      metalness: 0.95,
      roughness: 0.12,
    });

    const darkAlloyMaterial = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.8,
      roughness: 0.35,
    });

    const blueMotorMaterial = new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      metalness: 0.7,
      roughness: 0.3,
    });

    const pumpCasingMaterial = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      metalness: 0.75,
      roughness: 0.28,
    });

    const pipeMaterial = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.85,
      roughness: 0.2,
    });

    const glassMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.4,
      transmission: 0.88,
      roughness: 0.08,
      ior: 1.5,
    });

    const liquidMaterial = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      transparent: true,
      opacity: 0.78,
      roughness: 0.12,
      metalness: 0.15,
    });

    // 7. Cleanroom Grade B Floor & Skid Platform
    const floorGeo = new THREE.PlaneGeometry(90, 90);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x080e18,
      roughness: 0.45,
      metalness: 0.25,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const gridHelper = new THREE.GridHelper(80, 40, 0x1e40af, 0x0f172a);
    gridHelper.position.y = 0.01;
    scene.add(gridHelper);

    // Mezzanine Skid Platform
    const skidPlatformGeo = new THREE.BoxGeometry(36, 0.4, 20);
    const skidMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.3 });
    const skidPlatform = new THREE.Mesh(skidPlatformGeo, skidMat);
    skidPlatform.position.set(0, 0.2, 0);
    skidPlatform.receiveShadow = true;
    scene.add(skidPlatform);

    // Skid Safety Yellow Edge Border
    const borderGeo = new THREE.BoxGeometry(36.2, 0.45, 0.15);
    const borderMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.4 });
    const borderFront = new THREE.Mesh(borderGeo, borderMat);
    borderFront.position.set(0, 0.22, 10.05);
    scene.add(borderFront);
    const borderBack = new THREE.Mesh(borderGeo, borderMat);
    borderBack.position.set(0, 0.22, -10.05);
    scene.add(borderBack);

    // List of interactive clickable objects
    const interactiveObjects: THREE.Object3D[] = [];
    interactiveObjectsRef.current = interactiveObjects;

    // Helper: Assign interactive metadata
    const makeInteractive = (
      obj: THREE.Object3D,
      meta: {
        id: string;
        type: 'vessel' | 'valve' | 'pump' | 'mixer' | 'sensor';
        name: string;
        desc: string;
      }
    ) => {
      (obj as any).equipmentMeta = meta;
      obj.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          (child as any).equipmentMeta = meta;
        }
      });
      interactiveObjects.push(obj);
    };

    // ========================================================================
    // VESSEL 1: MV01 - 3000L STERILE MANUFACTURING VESSEL (Center-Left)
    // ========================================================================
    const mv01Group = new THREE.Group();
    mv01Group.position.set(-6, 0, 0);

    const tankRadius = 2.4;
    const tankHeight = 5.6;

    // Tank Main Cylindrical Shell
    const mv01BodyMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(tankRadius, tankRadius, tankHeight, 36),
      stainlessMaterial
    );
    mv01BodyMesh.position.y = tankHeight / 2 + 1.2;
    mv01BodyMesh.castShadow = true;
    mv01BodyMesh.receiveShadow = true;
    mv01Group.add(mv01BodyMesh);

    // Top Dished Head (ASME Flanged & Dished)
    const mv01TopHead = new THREE.Mesh(
      new THREE.SphereGeometry(tankRadius, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2),
      stainlessMaterial
    );
    mv01TopHead.position.y = tankHeight + 1.2;
    mv01TopHead.castShadow = true;
    mv01Group.add(mv01TopHead);

    // Bottom Dished Head
    const mv01BotHead = new THREE.Mesh(
      new THREE.SphereGeometry(tankRadius, 36, 18, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      stainlessMaterial
    );
    mv01BotHead.position.y = 1.2;
    mv01BotHead.castShadow = true;
    mv01Group.add(mv01BotHead);

    // Front Sight Glass Column (Visual liquid level indicator)
    const sightGlassFrame = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.38, 4.4, 20),
      polishedMirrorSteel
    );
    sightGlassFrame.position.set(0, 4.0, tankRadius + 0.08);
    mv01Group.add(sightGlassFrame);

    const sightGlassWindow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 4.0, 20),
      glassMaterial
    );
    sightGlassWindow.position.set(0, 4.0, tankRadius + 0.12);
    mv01Group.add(sightGlassWindow);

    // Dynamic Liquid Mesh inside MV01
    const mv01LiquidMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(tankRadius * 0.94, tankRadius * 0.94, 1, 28),
      liquidMaterial.clone()
    );
    mv01LiquidMesh.position.set(0, 1.8, 0);
    mv01Group.add(mv01LiquidMesh);
    liquidMv01MeshRef.current = mv01LiquidMesh;

    // MV01 4 Support Legs with LC03 Load Cell Sensors
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2 + Math.PI / 4;
      const legX = Math.cos(angle) * (tankRadius + 0.25);
      const legZ = Math.sin(angle) * (tankRadius + 0.25);

      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.2, 16), polishedMirrorSteel);
      leg.position.set(legX, 1.1, legZ);
      leg.castShadow = true;
      mv01Group.add(leg);

      // Load cell transducer disc (LC03)
      const loadCell = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 16), darkAlloyMaterial);
      loadCell.position.set(legX, 0.1, legZ);
      mv01Group.add(loadCell);
    }

    // Top Agitator Motor MM01
    const mm01Group = new THREE.Group();
    mm01Group.position.set(0, tankHeight + tankRadius + 1.2, 0);

    const motorHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 1.5, 20), blueMotorMaterial);
    motorHousing.castShadow = true;
    mm01Group.add(motorHousing);

    const motorTerminalBox = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.4), darkAlloyMaterial);
    motorTerminalBox.position.set(0.65, 0.2, 0);
    mm01Group.add(motorTerminalBox);

    mv01Group.add(mm01Group);

    // Rotating Agitator Shaft & Dual Impellers
    const agitatorMv01Group = new THREE.Group();
    agitatorMv01Group.position.set(0, 1.2, 0);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, tankHeight + 1.0, 14), polishedMirrorSteel);
    shaft.position.y = (tankHeight + 1.0) / 2;
    agitatorMv01Group.add(shaft);

    // Lower Pitched Turbine Impeller
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.35, 0.1), polishedMirrorSteel);
    blade1.position.y = 1.3;
    agitatorMv01Group.add(blade1);

    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.35, 0.1), polishedMirrorSteel);
    blade2.position.y = 1.3;
    blade2.rotation.y = Math.PI / 2;
    agitatorMv01Group.add(blade2);

    // Upper Anchor Impeller
    const blade3 = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.3, 0.08), polishedMirrorSteel);
    blade3.position.y = 3.6;
    blade3.rotation.y = Math.PI / 4;
    agitatorMv01Group.add(blade3);

    mv01Group.add(agitatorMv01Group);
    agitatorMv01Ref.current = agitatorMv01Group;

    makeInteractive(mv01Group, {
      id: 'MV01',
      type: 'vessel',
      name: 'Manufacturing Vessel (3000L)',
      desc: 'Cleanroom Grade B Aseptic Formulation Vessel with Heating Jacket & Agitator',
    });
    makeInteractive(mm01Group, {
      id: 'MM01',
      type: 'mixer',
      name: 'Main Mixing Motor MM01',
      desc: 'Top-Mounted VFD Agitator (0-150 RPM) with Low-Level Safety Interlock',
    });
    scene.add(mv01Group);

    // ========================================================================
    // VESSEL 2: MV02 - 500L MAKEUP VESSEL (Left Suite)
    // ========================================================================
    const mv02Group = new THREE.Group();
    mv02Group.position.set(-13, 0, 0);

    const mv02Radius = 1.35;
    const mv02Height = 3.4;

    const mv02Body = new THREE.Mesh(
      new THREE.CylinderGeometry(mv02Radius, mv02Radius, mv02Height, 28),
      stainlessMaterial
    );
    mv02Body.position.y = mv02Height / 2 + 0.9;
    mv02Body.castShadow = true;
    mv02Group.add(mv02Body);

    const mv02Top = new THREE.Mesh(
      new THREE.SphereGeometry(mv02Radius, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2),
      stainlessMaterial
    );
    mv02Top.position.y = mv02Height + 0.9;
    mv02Group.add(mv02Top);

    // Dynamic Liquid inside MV02
    const mv02LiquidMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(mv02Radius * 0.92, mv02Radius * 0.92, 1, 24),
      liquidMaterial.clone()
    );
    mv02LiquidMesh.position.set(0, 1.4, 0);
    mv02Group.add(mv02LiquidMesh);
    liquidMv02MeshRef.current = mv02LiquidMesh;

    // MV02 Agitator Motor MM02
    const mm02Group = new THREE.Group();
    mm02Group.position.set(0, mv02Height + mv02Radius + 0.9, 0);
    const mm02Motor = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 1.1, 16), blueMotorMaterial);
    mm02Group.add(mm02Motor);
    mv02Group.add(mm02Group);

    // Rotating Agitator Shaft for MV02
    const agitatorMv02Group = new THREE.Group();
    agitatorMv02Group.position.set(0, 0.9, 0);
    const shaftMv02 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, mv02Height, 12), polishedMirrorSteel);
    shaftMv02.position.y = mv02Height / 2;
    agitatorMv02Group.add(shaftMv02);
    const bladeMv02 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.25, 0.08), polishedMirrorSteel);
    bladeMv02.position.y = 1.0;
    agitatorMv02Group.add(bladeMv02);
    mv02Group.add(agitatorMv02Group);
    agitatorMv02Ref.current = agitatorMv02Group;

    makeInteractive(mv02Group, {
      id: 'MV02',
      type: 'vessel',
      name: 'Makeup Vessel (500L)',
      desc: 'Pre-dissolution Vessel for Concentrated Active Excipients',
    });
    makeInteractive(mm02Group, {
      id: 'MM02',
      type: 'mixer',
      name: 'Makeup Agitator MM02',
      desc: 'High-Shear Agitation Motor (0-200 RPM)',
    });
    scene.add(mv02Group);

    // ========================================================================
    // DUAL CARTRIDGE FILTER SKID F01 & F02 (Center Skid)
    // ========================================================================
    const filterSkidGroup = new THREE.Group();
    filterSkidGroup.position.set(0.6, 0, -0.8);

    [-1.0, 1.0].forEach((xPos, idx) => {
      const fTag = idx === 0 ? 'F01' : 'F02';
      const fGroup = new THREE.Group();
      fGroup.position.set(xPos, 0, 0);

      // Sanitary filter bowl
      const fBody = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 3.4, 24), polishedMirrorSteel);
      fBody.position.y = 2.4;
      fBody.castShadow = true;
      fGroup.add(fBody);

      // Sanitary top dome with clamp
      const fDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.48, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        polishedMirrorSteel
      );
      fDome.position.y = 4.1;
      fGroup.add(fDome);

      // Tri-clamp center ring
      const clampRing = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.06, 12, 24), darkAlloyMaterial);
      clampRing.position.y = 2.4;
      clampRing.rotation.x = Math.PI / 2;
      fGroup.add(clampRing);

      filterSkidGroup.add(fGroup);

      makeInteractive(fGroup, {
        id: fTag,
        type: 'sensor',
        name: `Cartridge Filter ${fTag} (0.22µm)`,
        desc: 'Sterilizing-Grade Membrane Filter Housing with Differential Pressure Monitoring',
      });
    });

    scene.add(filterSkidGroup);

    // ========================================================================
    // VESSEL 3 & 4: HV01 & HV02 - 1500L STERILE HOLDING SUITE (Right Side)
    // ========================================================================
    const hvRadius = 1.85;
    const hvHeight = 4.6;

    // HV01 (Holding Vessel 1)
    const hv01Group = new THREE.Group();
    hv01Group.position.set(7.5, 0, -4.0);

    const hv01Body = new THREE.Mesh(new THREE.CylinderGeometry(hvRadius, hvRadius, hvHeight, 32), stainlessMaterial);
    hv01Body.position.y = hvHeight / 2 + 1.0;
    hv01Body.castShadow = true;
    hv01Group.add(hv01Body);

    const hv01Top = new THREE.Mesh(
      new THREE.SphereGeometry(hvRadius, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      stainlessMaterial
    );
    hv01Top.position.y = hvHeight + 1.0;
    hv01Group.add(hv01Top);

    // Sight glass & liquid for HV01
    const hv01Glass = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 3.6, 16), glassMaterial);
    hv01Glass.position.set(0, 3.2, hvRadius + 0.08);
    hv01Group.add(hv01Glass);

    const hv01LiquidMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(hvRadius * 0.93, hvRadius * 0.93, 1, 24),
      liquidMaterial.clone()
    );
    hv01LiquidMesh.position.set(0, 1.5, 0);
    hv01Group.add(hv01LiquidMesh);
    liquidHv01MeshRef.current = hv01LiquidMesh;

    makeInteractive(hv01Group, {
      id: 'HV01',
      type: 'vessel',
      name: 'Holding Vessel HV01 (1500L)',
      desc: 'Sterile Product Holding Vessel with 0.5 Bar Nitrogen Blanket for Filling Line',
    });
    scene.add(hv01Group);

    // HV02 (Holding Vessel 2)
    const hv02Group = new THREE.Group();
    hv02Group.position.set(7.5, 0, 4.0);

    const hv02Body = new THREE.Mesh(new THREE.CylinderGeometry(hvRadius, hvRadius, hvHeight, 32), stainlessMaterial);
    hv02Body.position.y = hvHeight / 2 + 1.0;
    hv02Body.castShadow = true;
    hv02Group.add(hv02Body);

    const hv02Top = new THREE.Mesh(
      new THREE.SphereGeometry(hvRadius, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      stainlessMaterial
    );
    hv02Top.position.y = hvHeight + 1.0;
    hv02Group.add(hv02Top);

    // Sight glass & liquid for HV02
    const hv02Glass = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 3.6, 16), glassMaterial);
    hv02Glass.position.set(0, 3.2, hvRadius + 0.08);
    hv02Group.add(hv02Glass);

    const hv02LiquidMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(hvRadius * 0.93, hvRadius * 0.93, 1, 24),
      liquidMaterial.clone()
    );
    hv02LiquidMesh.position.set(0, 1.5, 0);
    hv02Group.add(hv02LiquidMesh);
    liquidHv02MeshRef.current = hv02LiquidMesh;

    makeInteractive(hv02Group, {
      id: 'HV02',
      type: 'vessel',
      name: 'Holding Vessel HV02 (1500L)',
      desc: 'Secondary Sterile Product Holding Vessel with Nitrogen Overpressure',
    });
    scene.add(hv02Group);

    // ========================================================================
    // SANITARY CENTRIFUGAL PUMPS CFP01 & CFP02
    // ========================================================================
    // CFP01: Transfer pump from MV01 to Filter Skid
    const cfp01Group = new THREE.Group();
    cfp01Group.position.set(-2.2, 0.3, -1.0);

    const pumpBase = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.25, 1.0), darkAlloyMaterial);
    cfp01Group.add(pumpBase);

    const pumpVolute = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.45, 20), pumpCasingMaterial);
    pumpVolute.rotation.z = Math.PI / 2;
    pumpVolute.position.set(-0.3, 0.45, 0);
    cfp01Group.add(pumpVolute);

    const pumpMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.8, 16), blueMotorMaterial);
    pumpMotor.rotation.z = Math.PI / 2;
    pumpMotor.position.set(0.35, 0.45, 0);
    cfp01Group.add(pumpMotor);

    // Spinning impeller indicator disc
    const pumpRotor = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 12), polishedMirrorSteel);
    pumpRotor.rotation.z = Math.PI / 2;
    pumpRotor.position.set(-0.55, 0.45, 0);
    cfp01Group.add(pumpRotor);
    pumpCfp01RotorRef.current = pumpRotor;

    makeInteractive(cfp01Group, {
      id: 'CFP01',
      type: 'pump',
      name: 'Centrifugal Transfer Pump CFP01',
      desc: 'Sanitary Filtration Feed Pump (0-2800 RPM VFD Controlled)',
    });
    scene.add(cfp01Group);

    // CFP02: Transfer pump from HV01 to Filling Line
    const cfp02Group = new THREE.Group();
    cfp02Group.position.set(11.5, 0.3, -2.0);

    const pump2Base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.25, 0.9), darkAlloyMaterial);
    cfp02Group.add(pump2Base);

    const pump2Volute = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.4, 18), pumpCasingMaterial);
    pump2Volute.rotation.z = Math.PI / 2;
    pump2Volute.position.set(-0.25, 0.45, 0);
    cfp02Group.add(pump2Volute);

    const pump2Motor = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.7, 16), blueMotorMaterial);
    pump2Motor.rotation.z = Math.PI / 2;
    pump2Motor.position.set(0.3, 0.45, 0);
    cfp02Group.add(pump2Motor);

    const pump2Rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.05, 12), polishedMirrorSteel);
    pump2Rotor.rotation.z = Math.PI / 2;
    pump2Rotor.position.set(-0.48, 0.45, 0);
    cfp02Group.add(pump2Rotor);
    pumpCfp02RotorRef.current = pump2Rotor;

    makeInteractive(cfp02Group, {
      id: 'CFP02',
      type: 'pump',
      name: 'Filling Line Feed Pump CFP02',
      desc: 'Product Discharge Pump from Sterile Holding Tanks to Packaging Line',
    });
    scene.add(cfp02Group);

    // ========================================================================
    // SANITARY VALVES & PIPING NETWORK
    // ========================================================================
    // Helper to create an interactive 3D valve actuator placed on pipes
    const createValve3D = (
      id: string,
      name: string,
      pos: THREE.Vector3,
      rotationAxis: 'x' | 'y' | 'z' = 'y'
    ) => {
      const vGroup = new THREE.Group();
      vGroup.position.copy(pos);

      // Valve sanitary body (Tri-clamp valve block)
      const vBody = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.45, 16), polishedMirrorSteel);
      if (rotationAxis === 'x') vBody.rotation.z = Math.PI / 2;
      if (rotationAxis === 'z') vBody.rotation.x = Math.PI / 2;
      vGroup.add(vBody);

      // Pneumatic actuator bonnet/dome
      const vDome = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.5, 16), darkAlloyMaterial);
      vDome.position.y = 0.45;
      vGroup.add(vDome);

      // Indicator status LED ring (lights up GREEN when open, RED/GRAY when closed)
      const indicatorMat = new THREE.MeshStandardMaterial({
        color: 0x64748b,
        emissive: 0x000000,
        roughness: 0.2,
      });
      const vRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 12, 24), indicatorMat);
      vRing.position.y = 0.45;
      vRing.rotation.x = Math.PI / 2;
      vGroup.add(vRing);

      makeInteractive(vGroup, {
        id,
        type: 'valve',
        name: `${id} - ${name}`,
        desc: 'Sanitary Pneumatic Diaphragm Valve with Position Feedback',
      });

      valvesVisualsRef.current.set(id, { ring: vRing });
      scene.add(vGroup);
      return vGroup;
    };

    // Major FDS Valves positioned along pipe routes:
    createValve3D('PV10', 'WFI Pure Water Feed Valve', new THREE.Vector3(-6, 7.8, 1.2));
    createValve3D('PV01', 'Sterile Air / N2 Inerting Valve', new THREE.Vector3(-4.8, 7.8, -1.0));
    createValve3D('PV14', 'Direct Pure Steam Injection Valve', new THREE.Vector3(-7.2, 7.8, -1.0));
    createValve3D('PV19', 'Jacket Steam Modulation Valve', new THREE.Vector3(-8.6, 2.5, 0));
    createValve3D('PV05', 'MV01 Bottom Tank Drain Valve', new THREE.Vector3(-6, 0.4, 0.8));
    createValve3D('PV25', 'Makeup Addition Transfer Valve', new THREE.Vector3(-9.5, 1.4, 0));
    createValve3D('PV03', 'MV01 Product Outlet to Pump', new THREE.Vector3(-4.0, 0.8, -0.8));
    createValve3D('PV30', 'Filter Housing 1 Inlet Valve', new THREE.Vector3(-0.4, 1.6, -0.8));
    createValve3D('PV31', 'Filter Housing 2 Inlet Valve', new THREE.Vector3(1.6, 1.6, -0.8));
    createValve3D('PV40', 'Holding Vessel HV01 Inlet Valve', new THREE.Vector3(4.8, 2.4, -3.0));
    createValve3D('PV41', 'Holding Vessel HV02 Inlet Valve', new THREE.Vector3(4.8, 2.4, 3.0));
    createValve3D('PV50', 'HV01 Transfer to Filling Line', new THREE.Vector3(9.5, 0.8, -3.2));

    // ========================================================================
    // SANITARY PIPE RUNS
    // ========================================================================
    const createPipeRun = (start: THREE.Vector3, end: THREE.Vector3) => {
      const distance = start.distanceTo(end);
      const pipeGeo = new THREE.CylinderGeometry(0.1, 0.1, distance, 16);
      const pipeMesh = new THREE.Mesh(pipeGeo, pipeMaterial);

      const midPoint = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
      pipeMesh.position.copy(midPoint);

      const direction = new THREE.Vector3().subVectors(end, start).normalize();
      const orientation = new THREE.Vector3(0, 1, 0);
      const quaternion = new THREE.Quaternion().setFromUnitVectors(orientation, direction);
      pipeMesh.quaternion.copy(quaternion);

      pipeMesh.castShadow = true;
      scene.add(pipeMesh);
      return pipeMesh;
    };

    // MV02 to MV01 transfer line
    createPipeRun(new THREE.Vector3(-11.5, 1.4, 0), new THREE.Vector3(-7.5, 1.4, 0));
    // MV01 Bottom to Pump CFP01
    createPipeRun(new THREE.Vector3(-6, 0.6, 0), new THREE.Vector3(-2.8, 0.6, -1.0));
    // Pump CFP01 to Filter Skid
    createPipeRun(new THREE.Vector3(-1.6, 0.6, -1.0), new THREE.Vector3(-0.4, 1.6, -0.8));
    // Filter Skid to HV01
    createPipeRun(new THREE.Vector3(1.6, 2.0, -0.8), new THREE.Vector3(5.6, 2.4, -3.5));
    // Filter Skid to HV02
    createPipeRun(new THREE.Vector3(1.6, 2.0, -0.8), new THREE.Vector3(5.6, 2.4, 3.5));
    // HV01 to CFP02 pump
    createPipeRun(new THREE.Vector3(7.5, 0.6, -3.5), new THREE.Vector3(11.0, 0.6, -2.0));

    // Dynamic Flow Stream Particles (Animated along active transfer lines)
    const particleCount = 120;
    const particleGeo = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      particlePositions[i * 3 + 0] = -6 + (i / particleCount) * 14;
      particlePositions[i * 3 + 1] = 1.0 + Math.sin(i * 0.3) * 0.05;
      particlePositions[i * 3 + 2] = -0.8 + (Math.random() - 0.5) * 0.1;
    }
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));

    const particleMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.22,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });
    const flowPoints = new THREE.Points(particleGeo, particleMat);
    scene.add(flowPoints);
    flowParticlesRef.current = flowPoints;

    // ========================================================================
    // CURSOR INTERACTION: RAYCASTING & HOVER
    // ========================================================================
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const onPointerMove = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(interactiveObjects, true);

      if (intersects.length > 0) {
        let hitObj: any = intersects[0].object;
        while (hitObj && !hitObj.equipmentMeta && hitObj.parent) {
          hitObj = hitObj.parent;
        }

        if (hitObj && hitObj.equipmentMeta) {
          const meta = hitObj.equipmentMeta;
          renderer.domElement.style.cursor = 'pointer';

          // Get latest live state from Zustand store
          const currentPlant = useScadaStore.getState().plant;
          let statusText = 'Normal';
          let stateColor = '#38bdf8';

          if (meta.type === 'vessel') {
            const v = (currentPlant.vessels as any)[meta.id];
            if (v) {
              statusText = `${v.level.toFixed(0)} L (${v.levelPercent.toFixed(0)}%) | ${v.temperature.toFixed(1)}°C | ${v.pressure.toFixed(2)} Bar`;
              stateColor = v.level > 0 ? '#38bdf8' : '#94a3b8';
            }
          } else if (meta.type === 'valve') {
            const val = currentPlant.valves[meta.id];
            if (val) {
              statusText = val.actualState.toUpperCase();
              stateColor = val.actualState === 'open' ? '#10b981' : '#64748b';
            }
          } else if (meta.type === 'pump') {
            const p = currentPlant.pumps[meta.id];
            if (p) {
              statusText = `${p.state.toUpperCase()} (${Math.round(p.speedActual)} RPM)`;
              stateColor = p.state === 'running' ? '#10b981' : '#64748b';
            }
          } else if (meta.type === 'mixer') {
            const m = currentPlant.mixers[meta.id];
            if (m) {
              statusText = `${m.state.toUpperCase()} (${Math.round(m.speedActual)} RPM)`;
              stateColor = m.state === 'running' ? '#10b981' : '#64748b';
            }
          }

          setHoveredItem({
            id: meta.id,
            type: meta.type,
            name: meta.name,
            description: meta.desc,
            statusText,
            stateColor,
            x: e.clientX,
            y: e.clientY,
          });

          // Apply subtle hover highlight
          if (intersects[0].object instanceof THREE.Mesh) {
            const mesh = intersects[0].object as THREE.Mesh;
            if (hoveredMeshRef.current !== mesh) {
              // Revert previous
              if (hoveredMeshRef.current && originalMaterialRef.current) {
                hoveredMeshRef.current.material = originalMaterialRef.current;
              }
              hoveredMeshRef.current = mesh;
              originalMaterialRef.current = mesh.material;

              const highlightMat = (mesh.material as THREE.Material).clone() as any;
              if (highlightMat.emissive) {
                highlightMat.emissive.setHex(0x0284c7);
                highlightMat.emissiveIntensity = 0.45;
              }
              mesh.material = highlightMat;
            }
          }
          return;
        }
      }

      // No interactive item hovered
      if (hoveredMeshRef.current && originalMaterialRef.current) {
        hoveredMeshRef.current.material = originalMaterialRef.current;
        hoveredMeshRef.current = null;
        originalMaterialRef.current = null;
      }
      renderer.domElement.style.cursor = 'default';
      setHoveredItem(null);
    };

    // ========================================================================
    // CURSOR CLICK & OPERATION: SELECT EQUIPMENT / TOGGLE IN MANUAL MODE
    // ========================================================================
    const onPointerDown = (e: MouseEvent) => {
      // Ignore right clicks or pan gestures
      if (e.button !== 0) return;

      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(interactiveObjects, true);

      if (intersects.length > 0) {
        let hitObj: any = intersects[0].object;
        while (hitObj && !hitObj.equipmentMeta && hitObj.parent) {
          hitObj = hitObj.parent;
        }

        if (hitObj && hitObj.equipmentMeta) {
          const meta = hitObj.equipmentMeta;
          scadaAudio.playClick();

          const currentStore = useScadaStore.getState();

          // Direct Cursor Toggle for Valves in Manual Mode
          if (meta.type === 'valve' && currentStore.plant.mode === 'manual') {
            const currentValve = currentStore.plant.valves[meta.id];
            const isCurrentlyOpen = currentValve?.actualState === 'open';
            setValve(meta.id, !isCurrentlyOpen);
          }

          // Open the rich Diagnostic Faceplate Modal
          setSelected({ type: meta.type, id: meta.id });

          if (meta.type === 'vessel') {
            setHudVessel(meta.id as any);
          }
        }
      }
    };

    // Double-Click: Smooth Focus Camera on Equipment
    const onDoubleClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(interactiveObjects, true);

      if (intersects.length > 0) {
        const point = intersects[0].point;
        targetCamLookRef.current = new THREE.Vector3(point.x, point.y + 0.5, point.z);
        targetCamPosRef.current = new THREE.Vector3(point.x, point.y + 3.5, point.z + 6.5);
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('dblclick', onDoubleClick);

    // Window Resize Handler
    const handleResize = () => {
      if (!container) return;
      width = container.clientWidth;
      height = container.clientHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };

    window.addEventListener('resize', handleResize);

    // ========================================================================
    // MAIN THREE.JS ANIMATION & REAL-TIME STATE SYNC LOOP
    // ========================================================================
    let animationId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationId = requestAnimationFrame(animate);
      const dt = clock.getDelta();

      // Read real-time reactive plant state on EVERY frame (avoids stale closures)
      const plant = useScadaStore.getState().plant;

      // 1. Rotate Agitator MM01
      if (agitatorMv01Ref.current && plant.mixers.MM01?.state === 'running') {
        const rpm = plant.mixers.MM01.speedActual || 120;
        agitatorMv01Ref.current.rotation.y += (rpm / 60) * Math.PI * 2 * dt;
      }

      // 2. Rotate Agitator MM02
      if (agitatorMv02Ref.current && plant.mixers.MM02?.state === 'running') {
        const rpm = plant.mixers.MM02.speedActual || 150;
        agitatorMv02Ref.current.rotation.y += (rpm / 60) * Math.PI * 2 * dt;
      }

      // 3. Rotate Pump Rotors CFP01 & CFP02
      if (pumpCfp01RotorRef.current && plant.pumps.CFP01?.state === 'running') {
        pumpCfp01RotorRef.current.rotation.x += 18 * dt;
      }
      if (pumpCfp02RotorRef.current && plant.pumps.CFP02?.state === 'running') {
        pumpCfp02RotorRef.current.rotation.x += 18 * dt;
      }

      // 4. Update Liquid Levels & Colors for All Vessels
      // MV01
      if (liquidMv01MeshRef.current) {
        const frac1 = Math.max(0.01, plant.vessels.MV01.levelPercent / 100);
        const maxHeight1 = 5.2;
        liquidMv01MeshRef.current.scale.set(1, frac1 * maxHeight1, 1);
        liquidMv01MeshRef.current.position.y = 1.2 + (frac1 * maxHeight1) / 2;

        // Dynamic fluid color: Pure steam (SIP) = cyan/white, Heated Batch = Amber, WFI = Azure Blue
        const mat = liquidMv01MeshRef.current.material as THREE.MeshStandardMaterial;
        if (plant.vessels.MV01.temperature >= 100) {
          mat.color.setHex(0xa5f3fc); // Steam glow
          mat.opacity = 0.55;
        } else if (plant.vessels.MV01.level > 1000 && plant.vessels.MV01.temperature >= 40) {
          mat.color.setHex(0xd97706); // Golden formulation
          mat.opacity = 0.82;
        } else {
          mat.color.setHex(0x0284c7); // Pure WFI
          mat.opacity = 0.75;
        }
      }

      // MV02
      if (liquidMv02MeshRef.current) {
        const frac2 = Math.max(0.01, plant.vessels.MV02.levelPercent / 100);
        const maxHeight2 = 3.2;
        liquidMv02MeshRef.current.scale.set(1, frac2 * maxHeight2, 1);
        liquidMv02MeshRef.current.position.y = 0.9 + (frac2 * maxHeight2) / 2;
      }

      // HV01
      if (liquidHv01MeshRef.current) {
        const fracH1 = Math.max(0.01, plant.vessels.HV01.levelPercent / 100);
        const maxH = 4.2;
        liquidHv01MeshRef.current.scale.set(1, fracH1 * maxH, 1);
        liquidHv01MeshRef.current.position.y = 1.0 + (fracH1 * maxH) / 2;
      }

      // HV02
      if (liquidHv02MeshRef.current) {
        const fracH2 = Math.max(0.01, plant.vessels.HV02.levelPercent / 100);
        const maxH = 4.2;
        liquidHv02MeshRef.current.scale.set(1, fracH2 * maxH, 1);
        liquidHv02MeshRef.current.position.y = 1.0 + (fracH2 * maxH) / 2;
      }

      // 5. Update All Valve Status Rings & Emissive Glow
      valvesVisualsRef.current.forEach((vis, vid) => {
        const vState = plant.valves[vid];
        const isOpen = vState?.actualState === 'open';
        const ringMat = vis.ring.material as THREE.MeshStandardMaterial;

        if (isOpen) {
          ringMat.color.setHex(0x10b981);
          ringMat.emissive.setHex(0x059669);
          ringMat.emissiveIntensity = 0.7;
        } else {
          ringMat.color.setHex(0x64748b);
          ringMat.emissive.setHex(0x000000);
          ringMat.emissiveIntensity = 0;
        }
      });

      // 6. Flow Particle Stream Animation
      if (flowParticlesRef.current) {
        const isTransferActive =
          plant.pumps.CFP01?.state === 'running' ||
          plant.valves.PV10?.actualState === 'open' ||
          plant.valves.PV25?.actualState === 'open';

        flowParticlesRef.current.visible = isTransferActive;
        if (isTransferActive) {
          const positions = flowParticlesRef.current.geometry.attributes.position.array as Float32Array;
          for (let i = 0; i < particleCount; i++) {
            positions[i * 3 + 0] += 5.0 * dt;
            if (positions[i * 3 + 0] > 8.0) {
              positions[i * 3 + 0] = -6.0;
            }
          }
          flowParticlesRef.current.geometry.attributes.position.needsUpdate = true;
        }
      }

      // 7. Smooth Animated Camera Transitions (Lerp interpolation)
      if (targetCamPosRef.current && targetCamLookRef.current) {
        camera.position.lerp(targetCamPosRef.current, 0.05);
        controls.target.lerp(targetCamLookRef.current, 0.05);

        if (
          camera.position.distanceTo(targetCamPosRef.current) < 0.1 &&
          controls.target.distanceTo(targetCamLookRef.current) < 0.1
        ) {
          targetCamPosRef.current = null;
          targetCamLookRef.current = null;
        }
      }

      // 8. Auto-rotation mode
      controls.autoRotate = autoRotate;
      controls.autoRotateSpeed = 1.0;
      controls.update();

      // 9. Project 3D Vessel Coordinates to 2D Screen Space for Billboards
      const projectCoords = (worldPos: THREE.Vector3) => {
        const p = worldPos.clone().project(camera);
        const isBehind = p.z > 1;
        return {
          x: ((p.x + 1) * width) / 2,
          y: ((-p.y + 1) * height) / 2,
          visible: !isBehind && p.x >= -1.1 && p.x <= 1.1 && p.y >= -1.1 && p.y <= 1.1,
        };
      };

      setBillboardPositions({
        MV01: projectCoords(worldPositionsRef.current.MV01),
        MV02: projectCoords(worldPositionsRef.current.MV02),
        HV01: projectCoords(worldPositionsRef.current.HV01),
        HV02: projectCoords(worldPositionsRef.current.HV02),
      });

      renderer.render(scene, camera);
    };

    animate();

    // Cleanup on unmount
    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('dblclick', onDoubleClick);
      if (container && renderer.domElement) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  // ==========================================================================
  // Camera Preset View Director
  // ==========================================================================
  const setCameraView = (view: 'overview' | 'mv01' | 'mv02' | 'filters' | 'hv' | 'pumps') => {
    scadaAudio.playClick();
    setActiveView(view);

    if (view === 'overview') {
      targetCamPosRef.current = new THREE.Vector3(0, 16, 32);
      targetCamLookRef.current = new THREE.Vector3(0, 4.2, 0);
    } else if (view === 'mv01') {
      targetCamPosRef.current = new THREE.Vector3(-6, 9, 12);
      targetCamLookRef.current = new THREE.Vector3(-6, 4.5, 0);
      setHudVessel('MV01');
    } else if (view === 'mv02') {
      targetCamPosRef.current = new THREE.Vector3(-13, 7, 9);
      targetCamLookRef.current = new THREE.Vector3(-13, 3.2, 0);
      setHudVessel('MV02');
    } else if (view === 'filters') {
      targetCamPosRef.current = new THREE.Vector3(0.6, 6, 9);
      targetCamLookRef.current = new THREE.Vector3(0.6, 2.8, -0.8);
    } else if (view === 'hv') {
      targetCamPosRef.current = new THREE.Vector3(7.5, 9, 14);
      targetCamLookRef.current = new THREE.Vector3(7.5, 4.2, 0);
      setHudVessel('HV01');
    } else if (view === 'pumps') {
      targetCamPosRef.current = new THREE.Vector3(-2.2, 3.5, 4.5);
      targetCamLookRef.current = new THREE.Vector3(-2.2, 0.6, -1.0);
    }
  };

  // Quick zoom controls
  const handleZoom = (direction: 'in' | 'out') => {
    if (!cameraRef.current) return;
    scadaAudio.playClick();
    const factor = direction === 'in' ? 0.8 : 1.25;
    cameraRef.current.position.multiplyScalar(factor);
  };

  // Get active vessel telemetry
  const plant = useScadaStore((s) => s.plant);
  const activeVessel = plant.vessels[hudVessel] || plant.vessels.MV01;

  return (
    <div
      style={{
        flex: 1,
        height: '100%',
        position: 'relative',
        overflow: 'hidden',
        background: '#060911',
      }}
    >
      {/* 3D WebGL Canvas Mount */}
      <div ref={mountRef} style={{ width: '100%', height: '100%' }} />

      {/* Floating 3D Equipment Badges (Overlaid directly in world space) */}
      {billboardPositions.MV01.visible && (
        <div
          onClick={() => {
            scadaAudio.playClick();
            setSelected({ type: 'vessel', id: 'MV01' });
          }}
          className="scada-card"
          style={{
            position: 'absolute',
            left: `${billboardPositions.MV01.x}px`,
            top: `${billboardPositions.MV01.y}px`,
            transform: 'translate(-50%, -100%)',
            pointerEvents: 'auto',
            cursor: 'pointer',
            padding: '4px 10px',
            background: 'rgba(15, 23, 42, 0.88)',
            border: '1px solid #38bdf8',
            borderRadius: '6px',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            flexDirection: 'column',
            gap: '2px',
            boxShadow: '0 0 12px rgba(56, 189, 248, 0.35)',
            zIndex: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontFamily: 'var(--font-hmi)', fontWeight: 700, fontSize: '11px', color: '#fff' }}>
              MV01 (3000L)
            </span>
            <span style={{ fontSize: '9px', color: '#10b981', background: '#064e3b', padding: '0 4px', borderRadius: '3px' }}>
              {plant.mixers.MM01.state === 'running' ? `${Math.round(plant.mixers.MM01.speedActual)} RPM` : 'OFF'}
            </span>
          </div>
          <div style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', color: '#38bdf8' }}>
            {plant.vessels.MV01.level.toFixed(0)} L ({plant.vessels.MV01.levelPercent.toFixed(0)}%) • {plant.vessels.MV01.temperature.toFixed(1)}°C
          </div>
        </div>
      )}

      {billboardPositions.MV02.visible && (
        <div
          onClick={() => {
            scadaAudio.playClick();
            setSelected({ type: 'vessel', id: 'MV02' });
          }}
          className="scada-card"
          style={{
            position: 'absolute',
            left: `${billboardPositions.MV02.x}px`,
            top: `${billboardPositions.MV02.y}px`,
            transform: 'translate(-50%, -100%)',
            pointerEvents: 'auto',
            cursor: 'pointer',
            padding: '4px 8px',
            background: 'rgba(15, 23, 42, 0.88)',
            border: '1px solid #3b82f6',
            borderRadius: '6px',
            backdropFilter: 'blur(6px)',
            zIndex: 10,
          }}
        >
          <div style={{ fontSize: '11px', fontFamily: 'var(--font-hmi)', fontWeight: 700, color: '#fff' }}>
            MV02 (Makeup 500L)
          </div>
          <div style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', color: '#60a5fa' }}>
            {plant.vessels.MV02.level.toFixed(0)} L • {plant.vessels.MV02.temperature.toFixed(1)}°C
          </div>
        </div>
      )}

      {billboardPositions.HV01.visible && (
        <div
          onClick={() => {
            scadaAudio.playClick();
            setSelected({ type: 'vessel', id: 'HV01' });
          }}
          className="scada-card"
          style={{
            position: 'absolute',
            left: `${billboardPositions.HV01.x}px`,
            top: `${billboardPositions.HV01.y}px`,
            transform: 'translate(-50%, -100%)',
            pointerEvents: 'auto',
            cursor: 'pointer',
            padding: '4px 8px',
            background: 'rgba(15, 23, 42, 0.88)',
            border: '1px solid #10b981',
            borderRadius: '6px',
            backdropFilter: 'blur(6px)',
            zIndex: 10,
          }}
        >
          <div style={{ fontSize: '11px', fontFamily: 'var(--font-hmi)', fontWeight: 700, color: '#fff' }}>
            HV01 (1500L)
          </div>
          <div style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', color: '#34d399' }}>
            {plant.vessels.HV01.level.toFixed(0)} L ({plant.vessels.HV01.levelPercent.toFixed(0)}%)
          </div>
        </div>
      )}

      {billboardPositions.HV02.visible && (
        <div
          onClick={() => {
            scadaAudio.playClick();
            setSelected({ type: 'vessel', id: 'HV02' });
          }}
          className="scada-card"
          style={{
            position: 'absolute',
            left: `${billboardPositions.HV02.x}px`,
            top: `${billboardPositions.HV02.y}px`,
            transform: 'translate(-50%, -100%)',
            pointerEvents: 'auto',
            cursor: 'pointer',
            padding: '4px 8px',
            background: 'rgba(15, 23, 42, 0.88)',
            border: '1px solid #10b981',
            borderRadius: '6px',
            backdropFilter: 'blur(6px)',
            zIndex: 10,
          }}
        >
          <div style={{ fontSize: '11px', fontFamily: 'var(--font-hmi)', fontWeight: 700, color: '#fff' }}>
            HV02 (1500L)
          </div>
          <div style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', color: '#34d399' }}>
            {plant.vessels.HV02.level.toFixed(0)} L ({plant.vessels.HV02.levelPercent.toFixed(0)}%)
          </div>
        </div>
      )}

      {/* Dynamic Cursor Tooltip Badge (Follows mouse cursor with tactile feedback) */}
      {hoveredItem && (
        <div
          style={{
            position: 'fixed',
            left: `${hoveredItem.x + 16}px`,
            top: `${hoveredItem.y + 16}px`,
            pointerEvents: 'none',
            zIndex: 200,
            background: 'rgba(11, 17, 30, 0.95)',
            border: `1px solid ${hoveredItem.stateColor}`,
            borderRadius: '8px',
            padding: '10px 14px',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.7)',
            backdropFilter: 'blur(8px)',
            maxWidth: '300px',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
            <span style={{ fontFamily: 'var(--font-hmi)', fontWeight: 700, fontSize: '13px', color: '#fff' }}>
              {hoveredItem.name}
            </span>
            <span
              style={{
                fontSize: '10px',
                fontFamily: 'var(--font-mono)',
                fontWeight: 700,
                color: '#fff',
                background: hoveredItem.stateColor,
                padding: '1px 6px',
                borderRadius: '4px',
              }}
            >
              {hoveredItem.statusText}
            </span>
          </div>

          <p style={{ fontSize: '11px', color: 'var(--scada-text-muted)', margin: 0 }}>
            {hoveredItem.description}
          </p>

          <div
            style={{
              marginTop: '4px',
              paddingTop: '4px',
              borderTop: '1px solid #1e293b',
              fontSize: '10px',
              color: '#38bdf8',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <MousePointer size={12} />
            <span>
              {hoveredItem.type === 'valve' && plantMode === 'manual'
                ? 'CLICK: Toggle Valve (OPEN / CLOSE)'
                : 'CLICK: Open Diagnostic Faceplate • DBL-CLICK: Zoom'}
            </span>
          </div>
        </div>
      )}

      {/* Top Floating Control Bar */}
      <div
        style={{
          position: 'absolute',
          top: 14,
          left: 16,
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          zIndex: 20,
        }}
      >
        {/* Title & Mode Banner */}
        <div
          className="scada-card"
          style={{
            padding: '8px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            background: 'rgba(14, 19, 29, 0.88)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Box size={18} color="#38bdf8" />
            <span style={{ fontFamily: 'var(--font-hmi)', fontWeight: 700, fontSize: '13px', color: '#fff' }}>
              3D DIGITAL TWIN CLEANROOM
            </span>
          </div>

          <span style={{ color: 'var(--scada-text-dim)' }}>|</span>

          {/* Operating Mode Indicator */}
          <div
            onClick={() => {
              scadaAudio.playClick();
              setMode(plantMode === 'auto' ? 'manual' : 'auto');
            }}
            style={{
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '2px 8px',
              borderRadius: '4px',
              background: plantMode === 'auto' ? '#064e3b' : '#7c2d12',
              border: `1px solid ${plantMode === 'auto' ? '#10b981' : '#f97316'}`,
              fontSize: '11px',
              fontFamily: 'var(--font-mono)',
              fontWeight: 700,
              color: '#fff',
            }}
            title="Click to toggle between AUTO and MANUAL mode"
          >
            <Zap size={12} />
            <span>MODE: {plantMode.toUpperCase()}</span>
          </div>
        </div>

        {/* Camera Views Preset Director Toolbar */}
        <div
          className="scada-card"
          style={{
            padding: '4px',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            background: 'rgba(14, 19, 29, 0.88)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <button
            onClick={() => setCameraView('overview')}
            className={`scada-btn ${activeView === 'overview' ? 'scada-btn-primary' : ''}`}
            style={{ fontSize: '11px', padding: '4px 8px' }}
          >
            Overview
          </button>
          <button
            onClick={() => setCameraView('mv01')}
            className={`scada-btn ${activeView === 'mv01' ? 'scada-btn-primary' : ''}`}
            style={{ fontSize: '11px', padding: '4px 8px' }}
          >
            MV01 (3KL)
          </button>
          <button
            onClick={() => setCameraView('mv02')}
            className={`scada-btn ${activeView === 'mv02' ? 'scada-btn-primary' : ''}`}
            style={{ fontSize: '11px', padding: '4px 8px' }}
          >
            MV02 (Makeup)
          </button>
          <button
            onClick={() => setCameraView('filters')}
            className={`scada-btn ${activeView === 'filters' ? 'scada-btn-primary' : ''}`}
            style={{ fontSize: '11px', padding: '4px 8px' }}
          >
            Cartridge Filters
          </button>
          <button
            onClick={() => setCameraView('hv')}
            className={`scada-btn ${activeView === 'hv' ? 'scada-btn-primary' : ''}`}
            style={{ fontSize: '11px', padding: '4px 8px' }}
          >
            Holding Suite (HV)
          </button>
          <button
            onClick={() => setCameraView('pumps')}
            className={`scada-btn ${activeView === 'pumps' ? 'scada-btn-primary' : ''}`}
            style={{ fontSize: '11px', padding: '4px 8px' }}
          >
            Pumps CFP01/02
          </button>
        </div>
      </div>

      {/* Floating Right Control Widgets: Zoom, Auto-Rotate & Guidance */}
      <div
        style={{
          position: 'absolute',
          top: 14,
          right: 16,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: '8px',
          zIndex: 20,
        }}
      >
        <div
          className="scada-card"
          style={{
            padding: '4px',
            display: 'flex',
            gap: '4px',
            background: 'rgba(14, 19, 29, 0.88)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <button
            onClick={() => handleZoom('in')}
            className="scada-btn"
            style={{ padding: '6px' }}
            title="Zoom In"
          >
            <ZoomIn size={14} />
          </button>
          <button
            onClick={() => handleZoom('out')}
            className="scada-btn"
            style={{ padding: '6px' }}
            title="Zoom Out"
          >
            <ZoomOut size={14} />
          </button>
          <button
            onClick={() => {
              scadaAudio.playClick();
              setAutoRotate(!autoRotate);
            }}
            className={`scada-btn ${autoRotate ? 'scada-btn-primary' : ''}`}
            style={{ padding: '6px' }}
            title="Toggle Cleanroom Digital Twin Turntable Rotation"
          >
            <RotateCw size={14} />
          </button>
          <button
            onClick={() => setCameraView('overview')}
            className="scada-btn"
            style={{ padding: '6px' }}
            title="Reset Perspective"
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {/* Floating Bottom Telemetry HUD */}
      <div
        className="scada-card-glow"
        style={{
          position: 'absolute',
          bottom: 16,
          right: 16,
          width: '340px',
          padding: '14px',
          background: 'rgba(15, 23, 42, 0.94)',
          backdropFilter: 'blur(10px)',
          zIndex: 20,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontFamily: 'var(--font-hmi)', fontWeight: 700, fontSize: '13px', color: '#fff' }}>
              TELEMETRY: {hudVessel}
            </span>
            <div style={{ display: 'flex', gap: '3px' }}>
              {(['MV01', 'MV02', 'HV01', 'HV02'] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => {
                    scadaAudio.playClick();
                    setHudVessel(v);
                  }}
                  style={{
                    fontSize: '9px',
                    fontFamily: 'var(--font-mono)',
                    padding: '2px 5px',
                    borderRadius: '3px',
                    border: hudVessel === v ? '1px solid #38bdf8' : '1px solid #334155',
                    background: hudVessel === v ? '#0369a1' : 'transparent',
                    color: '#fff',
                    cursor: 'pointer',
                  }}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
          <span
            style={{
              fontSize: '10px',
              fontFamily: 'var(--font-mono)',
              color: '#10b981',
              padding: '1px 6px',
              background: '#064e3b',
              borderRadius: '3px',
              fontWeight: 700,
            }}
          >
            LIVE
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          <div className="scada-digital-box" style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '6px' }}>
            <span style={{ fontSize: '10px', color: 'var(--scada-text-dim)' }}>LEVEL</span>
            <span style={{ fontSize: '13px', color: '#38bdf8', fontWeight: 700 }}>
              {activeVessel.level.toFixed(0)} L ({activeVessel.levelPercent.toFixed(0)}%)
            </span>
          </div>

          <div className="scada-digital-box" style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '6px' }}>
            <span style={{ fontSize: '10px', color: 'var(--scada-text-dim)' }}>TEMPERATURE</span>
            <span style={{ fontSize: '13px', color: activeVessel.temperature >= 100 ? '#fb923c' : '#10b981', fontWeight: 700 }}>
              {activeVessel.temperature.toFixed(1)} °C
            </span>
          </div>

          <div className="scada-digital-box" style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '6px' }}>
            <span style={{ fontSize: '10px', color: 'var(--scada-text-dim)' }}>PRESSURE</span>
            <span style={{ fontSize: '13px', color: activeVessel.pressure >= 2.5 ? '#f43f5e' : '#38bdf8', fontWeight: 700 }}>
              {activeVessel.pressure.toFixed(2)} Bar
            </span>
          </div>

          <div className="scada-digital-box" style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '6px' }}>
            <span style={{ fontSize: '10px', color: 'var(--scada-text-dim)' }}>
              {hudVessel === 'MV02' ? 'AGITATOR MM02' : 'AGITATOR MM01'}
            </span>
            <span
              style={{
                fontSize: '13px',
                fontWeight: 700,
                color:
                  (hudVessel === 'MV02' ? plant.mixers.MM02?.state : plant.mixers.MM01?.state) === 'running'
                    ? '#10b981'
                    : '#64748b',
              }}
            >
              {Math.round(
                (hudVessel === 'MV02' ? plant.mixers.MM02?.speedActual : plant.mixers.MM01?.speedActual) || 0
              )}{' '}
              RPM
            </span>
          </div>
        </div>

        <div
          style={{
            marginTop: '10px',
            fontSize: '11px',
            color: 'var(--scada-text-muted)',
            lineHeight: 1.4,
          }}
        >
          <strong style={{ color: '#93c5fd' }}>Cursor Operations:</strong>
          <br />• Left-Drag to Orbit / Rotate Plant
          <br />• Right-Drag to Pan • Wheel to Zoom
          <br />• Click any Vessel, Pump, Valve or Mixer to operate
          <br />• In <span style={{ color: '#fb923c' }}>MANUAL mode</span>: Click valves directly to Toggle Open/Close!
        </div>
      </div>
    </div>
  );
};
