// ============================================================================
// 3D Digital Twin View - Interactive Three.js Industrial Cleanroom Simulation
// 3000L Sterile Manufacturing Plant (MV01, MV02, HV01, HV02, CFP01-02, F01-02)
// Full Valve-Gated Liquid Flow Streams, Sight-Glass Tanks, Filters & Motors
// ============================================================================

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Box, RefreshCw, ZoomIn, ZoomOut, RotateCw, MousePointer,
  Zap, Flame, ShieldCheck
} from 'lucide-react';
import { useScadaStore } from '../../store/useScadaStore';
import { scadaAudio } from '../../utils/soundEffects';

interface HoveredItemInfo {
  id: string;
  type: 'vessel' | 'valve' | 'pump' | 'mixer' | 'sensor' | 'filter';
  name: string;
  description: string;
  statusText: string;
  stateColor: string;
  x: number;
  y: number;
}

interface FlowPipeVisual {
  checkActive: (plant: ReturnType<typeof useScadaStore.getState>['plant']) => boolean;
  coreMesh: THREE.Mesh;
  beads: THREE.Mesh[];
  start: THREE.Vector3;
  end: THREE.Vector3;
  phaseOffset: number;
}

export const Plant3DView: React.FC = () => {
  const mountRef = useRef<HTMLDivElement>(null);
  const setSelected = useScadaStore((s) => s.setSelectedEquipment);
  const setValve = useScadaStore((s) => s.setValve);
  const setMode = useScadaStore((s) => s.setMode);
  const setSterileMode = useScadaStore((s) => s.setSterileMode);
  const activateSterileReady = useScadaStore((s) => s.activateSterileReady);
  const plantMode = useScadaStore((s) => s.plant.mode);

  const [hoveredItem, setHoveredItem] = useState<HoveredItemInfo | null>(null);
  const [activeView, setActiveView] = useState<string>('overview');
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const autoRotateRef = useRef<boolean>(false);
  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);
  const [hudVessel, setHudVessel] = useState<'MV01' | 'MV02' | 'HV01' | 'HV02'>('MV01');

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const targetCamPosRef = useRef<THREE.Vector3 | null>(null);
  const targetCamLookRef = useRef<THREE.Vector3 | null>(null);

  const agitatorMv01Ref = useRef<THREE.Group | null>(null);
  const agitatorMv02Ref = useRef<THREE.Group | null>(null);
  const liquidMv01MeshRef = useRef<THREE.Mesh | null>(null);
  const liquidMv02MeshRef = useRef<THREE.Mesh | null>(null);
  const liquidHv01MeshRef = useRef<THREE.Mesh | null>(null);
  const liquidHv02MeshRef = useRef<THREE.Mesh | null>(null);
  const sightLiquidMv01Ref = useRef<THREE.Mesh | null>(null);
  const sightLiquidHv01Ref = useRef<THREE.Mesh | null>(null);
  const sightLiquidHv02Ref = useRef<THREE.Mesh | null>(null);
  const pumpCfp01RotorRef = useRef<THREE.Mesh | null>(null);
  const pumpCfp02RotorRef = useRef<THREE.Mesh | null>(null);
  const filterF01FluidRef = useRef<THREE.Mesh | null>(null);
  const filterF02FluidRef = useRef<THREE.Mesh | null>(null);
  const filterF01CollarRef = useRef<THREE.Mesh | null>(null);
  const filterF02CollarRef = useRef<THREE.Mesh | null>(null);

  const valvesVisualsRef = useRef<Map<string, { ring: THREE.Mesh; bonnet: THREE.Mesh; baseY: number }>>(new Map());
  const flowPipesRef = useRef<FlowPipeVisual[]>([]);
  const interactiveObjectsRef = useRef<THREE.Object3D[]>([]);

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

  const worldPositionsRef = useRef({
    MV01: new THREE.Vector3(-6, 9.2, 0),
    MV02: new THREE.Vector3(-13, 6.2, 0),
    HV01: new THREE.Vector3(7.5, 7.6, -4.0),
    HV02: new THREE.Vector3(7.5, 7.6, 4.0),
  });

  const hoveredMeshRef = useRef<THREE.Mesh | null>(null);
  const originalMaterialRef = useRef<THREE.Material | THREE.Material[] | null>(null);

  useEffect(() => {
    if (!mountRef.current) return;

    const container = mountRef.current;
    let width = container.clientWidth || window.innerWidth;
    let height = container.clientHeight || window.innerHeight;

    valvesVisualsRef.current.clear();
    flowPipesRef.current = [];

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060911);
    scene.fog = new THREE.FogExp2(0x060911, 0.013);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 16, 32);
    cameraRef.current = camera;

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

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.02;
    controls.minDistance = 4;
    controls.maxDistance = 75;
    controls.target.set(0, 4.2, 0);
    controlsRef.current = controls;

    // Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.9));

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

    const warmFillLight = new THREE.DirectionalLight(0xffedd5, 0.65);
    warmFillLight.position.set(0, 10, -25);
    scene.add(warmFillLight);

    // Materials
    const stainlessMaterial = new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      metalness: 0.85,
      roughness: 0.24,
    });

    // Semi-transparent cutaway stainless shell so liquid levels & agitators are visible inside
    const tankViewportMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xcbd5e1,
      metalness: 0.35,
      roughness: 0.15,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      side: THREE.DoubleSide,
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

    const glassMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.38,
      roughness: 0.08,
      depthWrite: false,
    });

    const pipeShellMaterial = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.55,
      roughness: 0.25,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });

    const liquidMaterial = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0369a1,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.82,
      roughness: 0.12,
      metalness: 0.1,
    });

    // Floor & Skid
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(90, 90),
      new THREE.MeshStandardMaterial({ color: 0x080e18, roughness: 0.45, metalness: 0.25 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const gridHelper = new THREE.GridHelper(80, 40, 0x1e40af, 0x0f172a);
    gridHelper.position.y = 0.01;
    scene.add(gridHelper);

    const skidPlatform = new THREE.Mesh(
      new THREE.BoxGeometry(38, 0.4, 20),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.3 })
    );
    skidPlatform.position.set(0, 0.2, 0);
    skidPlatform.receiveShadow = true;
    scene.add(skidPlatform);

    const borderMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.4 });
    const borderFront = new THREE.Mesh(new THREE.BoxGeometry(38.2, 0.45, 0.15), borderMat);
    borderFront.position.set(0, 0.22, 10.05);
    scene.add(borderFront);
    const borderBack = new THREE.Mesh(new THREE.BoxGeometry(38.2, 0.45, 0.15), borderMat);
    borderBack.position.set(0, 0.22, -10.05);
    scene.add(borderBack);

    const interactiveObjects: THREE.Object3D[] = [];
    interactiveObjectsRef.current = interactiveObjects;

    const makeInteractive = (
      obj: THREE.Object3D,
      meta: {
        id: string;
        type: 'vessel' | 'valve' | 'pump' | 'mixer' | 'sensor' | 'filter';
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
    // VESSEL 1: MV01 - 3000L STERILE MANUFACTURING VESSEL
    // ========================================================================
    const mv01Group = new THREE.Group();
    mv01Group.position.set(-6, 0, 0);
    const tankRadius = 2.4;
    const tankHeight = 5.6;

    const mv01BodyMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(tankRadius, tankRadius, tankHeight, 36, 1, true),
      tankViewportMaterial
    );
    mv01BodyMesh.position.y = tankHeight / 2 + 1.2;
    mv01Group.add(mv01BodyMesh);

    // Top & bottom stainless rings around cutaway cylinder
    [1.25, 4.0, 6.75].forEach((bandY) => {
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(tankRadius + 0.03, 0.07, 12, 36),
        polishedMirrorSteel
      );
      band.rotation.x = Math.PI / 2;
      band.position.y = bandY;
      mv01Group.add(band);
    });

    const mv01TopHead = new THREE.Mesh(
      new THREE.SphereGeometry(tankRadius, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2),
      stainlessMaterial
    );
    mv01TopHead.position.y = tankHeight + 1.2;
    mv01TopHead.castShadow = true;
    mv01Group.add(mv01TopHead);

    const mv01BotHead = new THREE.Mesh(
      new THREE.SphereGeometry(tankRadius, 36, 18, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      stainlessMaterial
    );
    mv01BotHead.position.y = 1.2;
    mv01BotHead.castShadow = true;
    mv01Group.add(mv01BotHead);

    // Sight Glass & Dynamic Sight-Glass Liquid Column
    const sightGlassWindow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 4.8, 16),
      glassMaterial
    );
    sightGlassWindow.position.set(0, 4.0, tankRadius + 0.14);
    mv01Group.add(sightGlassWindow);

    const mv01SightLiquid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 1, 16),
      liquidMaterial.clone()
    );
    mv01SightLiquid.position.set(0, 1.6, tankRadius + 0.14);
    mv01Group.add(mv01SightLiquid);
    sightLiquidMv01Ref.current = mv01SightLiquid;

    // Internal Liquid Volume
    const mv01LiquidMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(tankRadius * 0.93, tankRadius * 0.93, 1, 28),
      liquidMaterial.clone()
    );
    mv01LiquidMesh.position.set(0, 1.8, 0);
    mv01Group.add(mv01LiquidMesh);
    liquidMv01MeshRef.current = mv01LiquidMesh;

    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2 + Math.PI / 4;
      const legX = Math.cos(angle) * (tankRadius + 0.25);
      const legZ = Math.sin(angle) * (tankRadius + 0.25);

      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.2, 16), polishedMirrorSteel);
      leg.position.set(legX, 1.1, legZ);
      leg.castShadow = true;
      mv01Group.add(leg);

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

    const agitatorMv01Group = new THREE.Group();
    agitatorMv01Group.position.set(0, 1.2, 0);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, tankHeight + 1.0, 14), polishedMirrorSteel);
    shaft.position.y = (tankHeight + 1.0) / 2;
    agitatorMv01Group.add(shaft);

    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.35, 0.12), polishedMirrorSteel);
    blade1.position.y = 1.3;
    agitatorMv01Group.add(blade1);

    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.35, 0.12), polishedMirrorSteel);
    blade2.position.y = 1.3;
    blade2.rotation.y = Math.PI / 2;
    agitatorMv01Group.add(blade2);

    const blade3 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.3, 0.1), polishedMirrorSteel);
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
      desc: 'Top-Mounted VFD Agitator (0-350 RPM) with Low-Level Safety Interlock',
    });
    scene.add(mv01Group);

    // ========================================================================
    // VESSEL 2: MV02 - 500L MAKEUP VESSEL
    // ========================================================================
    const mv02Group = new THREE.Group();
    mv02Group.position.set(-13, 0, 0);
    const mv02Radius = 1.35;
    const mv02Height = 3.4;

    const mv02Body = new THREE.Mesh(
      new THREE.CylinderGeometry(mv02Radius, mv02Radius, mv02Height, 28, 1, true),
      tankViewportMaterial
    );
    mv02Body.position.y = mv02Height / 2 + 0.9;
    mv02Group.add(mv02Body);

    [0.95, 4.25].forEach((bandY) => {
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(mv02Radius + 0.02, 0.05, 10, 28),
        polishedMirrorSteel
      );
      band.rotation.x = Math.PI / 2;
      band.position.y = bandY;
      mv02Group.add(band);
    });

    const mv02Top = new THREE.Mesh(
      new THREE.SphereGeometry(mv02Radius, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2),
      stainlessMaterial
    );
    mv02Top.position.y = mv02Height + 0.9;
    mv02Group.add(mv02Top);

    const mv02Bot = new THREE.Mesh(
      new THREE.SphereGeometry(mv02Radius, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      stainlessMaterial
    );
    mv02Bot.position.y = 0.9;
    mv02Group.add(mv02Bot);

    const mv02LiquidMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(mv02Radius * 0.9, mv02Radius * 0.9, 1, 24),
      new THREE.MeshStandardMaterial({
        color: 0x0d9488,
        emissive: 0x0f766e,
        emissiveIntensity: 0.3,
        transparent: true,
        opacity: 0.82,
        roughness: 0.14,
      })
    );
    mv02LiquidMesh.position.set(0, 1.4, 0);
    mv02Group.add(mv02LiquidMesh);
    liquidMv02MeshRef.current = mv02LiquidMesh;

    const mm02Group = new THREE.Group();
    mm02Group.position.set(0, mv02Height + mv02Radius + 0.9, 0);
    mm02Group.add(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 1.1, 16), blueMotorMaterial));
    mv02Group.add(mm02Group);

    const agitatorMv02Group = new THREE.Group();
    agitatorMv02Group.position.set(0, 0.9, 0);
    const shaftMv02 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, mv02Height, 12), polishedMirrorSteel);
    shaftMv02.position.y = mv02Height / 2;
    agitatorMv02Group.add(shaftMv02);
    const bladeMv02 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.25, 0.08), polishedMirrorSteel);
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
      desc: 'High-Shear Agitation Motor (0-350 RPM)',
    });
    scene.add(mv02Group);

    // ========================================================================
    // DUAL CARTRIDGE FILTER SKID F01 (0.45um) & F02 (0.22um)
    // ========================================================================
    const filterSkidGroup = new THREE.Group();
    filterSkidGroup.position.set(0.6, 0, -0.8);

    [
      { xPos: -1.0, tag: 'F01' as const, micron: '0.45 µm' },
      { xPos: 1.0, tag: 'F02' as const, micron: '0.22 µm' },
    ].forEach(({ xPos, tag, micron }) => {
      const fGroup = new THREE.Group();
      fGroup.position.set(xPos, 0, 0);

      // Transparent Sanitary Inspection Bowl
      const fBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.52, 0.52, 3.2, 24),
        glassMaterial
      );
      fBody.position.y = 2.4;
      fGroup.add(fBody);

      // Internal Pleated Filter Cartridge Core
      const fCartridge = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 2.7, 16),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6, metalness: 0.1 })
      );
      fCartridge.position.y = 2.35;
      fGroup.add(fCartridge);

      // Live Fluid Sleeve Inside Filter Housing
      const fFluidMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.65,
        transparent: true,
        opacity: 0.6,
      });
      const fFluid = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 2.9, 20), fFluidMat);
      fFluid.position.y = 2.38;
      fFluid.visible = false;
      fGroup.add(fFluid);

      // Top Dome & Base Flange
      const fDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.52, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        polishedMirrorSteel
      );
      fDome.position.y = 4.0;
      fGroup.add(fDome);

      const fBase = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.58, 0.45, 24), polishedMirrorSteel);
      fBase.position.y = 0.65;
      fGroup.add(fBase);

      // Sterile Status Collar Ring
      const collarMat = new THREE.MeshStandardMaterial({
        color: 0x475569,
        emissive: 0x000000,
        roughness: 0.25,
      });
      const clampRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.07, 12, 24), collarMat);
      clampRing.position.y = 3.95;
      clampRing.rotation.x = Math.PI / 2;
      fGroup.add(clampRing);

      if (tag === 'F01') {
        filterF01FluidRef.current = fFluid;
        filterF01CollarRef.current = clampRing;
      } else {
        filterF02FluidRef.current = fFluid;
        filterF02CollarRef.current = clampRing;
      }

      filterSkidGroup.add(fGroup);

      makeInteractive(fGroup, {
        id: tag,
        type: 'filter',
        name: `Cartridge Filter ${tag} (${micron})`,
        desc: 'Sterilizing-Grade Membrane Filter Housing with ΔP, Integrity & SIP Tracking',
      });
    });

    scene.add(filterSkidGroup);

    // ========================================================================
    // HOLDING VESSELS HV01 & HV02 (1500 L)
    // ========================================================================
    const hvRadius = 1.85;
    const hvHeight = 4.6;

    const buildHoldingTank = (
      id: 'HV01' | 'HV02',
      zPos: number,
      desc: string,
      liquidRef: React.MutableRefObject<THREE.Mesh | null>,
      sightRef: React.MutableRefObject<THREE.Mesh | null>
    ) => {
      const hvGroup = new THREE.Group();
      hvGroup.position.set(7.5, 0, zPos);

      const hvBody = new THREE.Mesh(
        new THREE.CylinderGeometry(hvRadius, hvRadius, hvHeight, 32, 1, true),
        tankViewportMaterial
      );
      hvBody.position.y = hvHeight / 2 + 1.0;
      hvGroup.add(hvBody);

      [1.05, 5.55].forEach((bandY) => {
        const band = new THREE.Mesh(
          new THREE.TorusGeometry(hvRadius + 0.02, 0.06, 10, 32),
          polishedMirrorSteel
        );
        band.rotation.x = Math.PI / 2;
        band.position.y = bandY;
        hvGroup.add(band);
      });

      const hvTop = new THREE.Mesh(
        new THREE.SphereGeometry(hvRadius, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
        stainlessMaterial
      );
      hvTop.position.y = hvHeight + 1.0;
      hvGroup.add(hvTop);

      const hvBot = new THREE.Mesh(
        new THREE.SphereGeometry(hvRadius, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
        stainlessMaterial
      );
      hvBot.position.y = 1.0;
      hvGroup.add(hvBot);

      const hvGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 3.8, 16), glassMaterial);
      hvGlass.position.set(0, 3.3, hvRadius + 0.12);
      hvGroup.add(hvGlass);

      const hvSightLiq = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 1, 14),
        new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: 0x059669,
          emissiveIntensity: 0.4,
          transparent: true,
          opacity: 0.85,
        })
      );
      hvSightLiq.position.set(0, 1.4, hvRadius + 0.12);
      hvGroup.add(hvSightLiq);
      sightRef.current = hvSightLiq;

      const hvLiq = new THREE.Mesh(
        new THREE.CylinderGeometry(hvRadius * 0.92, hvRadius * 0.92, 1, 24),
        new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: 0x059669,
          emissiveIntensity: 0.35,
          transparent: true,
          opacity: 0.8,
          roughness: 0.14,
        })
      );
      hvLiq.position.set(0, 1.5, 0);
      hvGroup.add(hvLiq);
      liquidRef.current = hvLiq;

      makeInteractive(hvGroup, {
        id,
        type: 'vessel',
        name: `Holding Vessel ${id} (1500L)`,
        desc,
      });
      scene.add(hvGroup);
    };

    buildHoldingTank(
      'HV01',
      -4.0,
      'Sterile Product Holding Vessel with 0.5 Bar Nitrogen Blanket for Filling Line',
      liquidHv01MeshRef,
      sightLiquidHv01Ref
    );
    buildHoldingTank(
      'HV02',
      4.0,
      'Secondary Sterile Product Holding Vessel with Nitrogen Overpressure',
      liquidHv02MeshRef,
      sightLiquidHv02Ref
    );

    // ========================================================================
    // CENTRIFUGAL PUMPS CFP01 & CFP02
    // ========================================================================
    const buildPump = (
      id: 'CFP01' | 'CFP02',
      name: string,
      desc: string,
      pos: THREE.Vector3,
      rotorRef: React.MutableRefObject<THREE.Mesh | null>
    ) => {
      const pGroup = new THREE.Group();
      pGroup.position.copy(pos);

      pGroup.add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.25, 0.95), darkAlloyMaterial));
      const volute = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.42, 20), pumpCasingMaterial);
      volute.rotation.z = Math.PI / 2;
      volute.position.set(-0.28, 0.45, 0);
      pGroup.add(volute);

      const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.78, 16), blueMotorMaterial);
      motor.rotation.z = Math.PI / 2;
      motor.position.set(0.35, 0.45, 0);
      pGroup.add(motor);

      const rotor = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.75, 0.15), polishedMirrorSteel);
      rotor.position.set(-0.54, 0.45, 0);
      pGroup.add(rotor);
      rotorRef.current = rotor;

      makeInteractive(pGroup, { id, type: 'pump', name, desc });
      scene.add(pGroup);
    };

    buildPump(
      'CFP01',
      'Centrifugal Transfer Pump CFP01',
      'Sanitary Filtration Feed Pump (0-2800 RPM VFD Controlled)',
      new THREE.Vector3(-2.2, 0.3, -1.0),
      pumpCfp01RotorRef
    );
    buildPump(
      'CFP02',
      'Filling Line Feed Pump CFP02',
      'Product Discharge Pump from Sterile Holding Tanks to Packaging Line',
      new THREE.Vector3(11.5, 0.3, -2.0),
      pumpCfp02RotorRef
    );

    // ========================================================================
    // SANITARY VALVES
    // ========================================================================
    const createValve3D = (id: string, name: string, pos: THREE.Vector3) => {
      const vGroup = new THREE.Group();
      vGroup.position.copy(pos);

      const vBody = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.45, 16), polishedMirrorSteel);
      vGroup.add(vBody);

      const vDome = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.48, 16), darkAlloyMaterial);
      vDome.position.y = 0.45;
      vGroup.add(vDome);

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

      valvesVisualsRef.current.set(id, { ring: vRing, bonnet: vDome, baseY: 0.45 });
      scene.add(vGroup);
    };

    createValve3D('PV10', 'MV01 WFI Water Supply', new THREE.Vector3(-6, 7.6, 1.4));
    createValve3D('PV24', 'MV02 WFI Water Supply', new THREE.Vector3(-13, 5.5, 1.2));
    createValve3D('PV01', 'Sterile Air / N2 Pressurization Inlet', new THREE.Vector3(-4.8, 7.6, -1.2));
    createValve3D('PV08', 'Sterile N2 Blanket Supply', new THREE.Vector3(-4.8, 7.6, -2.4));
    createValve3D('PV14', 'Direct Pure Steam SIP Valve', new THREE.Vector3(-7.2, 7.6, -1.2));
    createValve3D('PV19', 'Jacket Heating Steam Valve', new THREE.Vector3(-8.7, 2.5, 0));
    createValve3D('PV35', 'Filter Skid Steam SIP Valve', new THREE.Vector3(-1.8, 4.7, -0.8));
    createValve3D('PV05', 'MV01 Bottom Drain Valve', new THREE.Vector3(-6, 0.5, 2.2));
    createValve3D('PV25', 'MV02 to MV01 Makeup Transfer', new THREE.Vector3(-9.7, 1.4, 0));
    createValve3D('PV03', 'MV01 Product Outlet to CFP01', new THREE.Vector3(-4.0, 0.7, -0.8));
    createValve3D('PV18', 'CIP Recirculation Return', new THREE.Vector3(-3.2, 4.5, -1.5));
    createValve3D('PV30', 'Filter-1 (F01) Inlet Valve', new THREE.Vector3(-0.9, 1.5, -0.8));
    createValve3D('PV31', 'Filter-2 (F02) Inlet Valve', new THREE.Vector3(0.6, 2.2, -0.8));
    createValve3D('PV40', 'HV01 Feed Inlet Valve', new THREE.Vector3(4.2, 2.4, -2.5));
    createValve3D('PV41', 'HV02 Feed Inlet Valve', new THREE.Vector3(4.2, 2.4, 2.2));
    createValve3D('PV50', 'HV01 Outlet to CFP02', new THREE.Vector3(9.4, 0.7, -3.0));
    createValve3D('PV51', 'HV02 Outlet to CFP02', new THREE.Vector3(9.4, 0.7, 1.0));
    createValve3D('PV52', 'Filling Line Supply Isolation', new THREE.Vector3(14.0, 0.7, -2.0));

    // ========================================================================
    // SEGMENTED PIPE NETWORK WITH ANIMATED LIQUID/STEAM CORES & BEADS
    // ========================================================================
    const beadGeo = new THREE.SphereGeometry(0.11, 10, 10);

    const createFlowPipe = (
      start: THREE.Vector3,
      end: THREE.Vector3,
      colorHex: number,
      checkActive: FlowPipeVisual['checkActive'],
      beadCount = 4
    ) => {
      const distance = start.distanceTo(end);
      const midPoint = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
      const direction = new THREE.Vector3().subVectors(end, start).normalize();
      const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);

      // Outer translucent sight-pipe shell
      const outerPipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, distance, 14),
        pipeShellMaterial
      );
      outerPipe.position.copy(midPoint);
      outerPipe.quaternion.copy(quaternion);
      scene.add(outerPipe);

      // Inner colored fluid core
      const coreMat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.75,
        transparent: true,
        opacity: 0.85,
      });
      const coreMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.075, distance, 12),
        coreMat
      );
      coreMesh.position.copy(midPoint);
      coreMesh.quaternion.copy(quaternion);
      coreMesh.visible = false;
      scene.add(coreMesh);

      // Moving flow direction beads along exact pipe vector
      const beads: THREE.Mesh[] = [];
      const beadMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      for (let i = 0; i < beadCount; i++) {
        const b = new THREE.Mesh(beadGeo, beadMat);
        b.visible = false;
        scene.add(b);
        beads.push(b);
      }

      flowPipesRef.current.push({
        checkActive,
        coreMesh,
        beads,
        start: start.clone(),
        end: end.clone(),
        phaseOffset: Math.random(),
      });
    };

    // WFI Supply Paths
    createFlowPipe(
      new THREE.Vector3(-15.5, 8.2, 1.4),
      new THREE.Vector3(-6, 7.6, 1.4),
      0x06b6d4,
      (p) => p.flows.wfiToMv01 > 0
    );
    createFlowPipe(
      new THREE.Vector3(-6, 7.6, 1.4),
      new THREE.Vector3(-6, 6.7, 1.4),
      0x06b6d4,
      (p) => p.flows.wfiToMv01 > 0,
      2
    );
    createFlowPipe(
      new THREE.Vector3(-15.5, 8.2, 1.2),
      new THREE.Vector3(-13, 4.7, 1.2),
      0x06b6d4,
      (p) => p.flows.wfiToMv02 > 0
    );

    // Pure Steam SIP & Jacket Paths
    createFlowPipe(
      new THREE.Vector3(-15.5, 8.2, -1.2),
      new THREE.Vector3(-7.2, 6.7, -1.2),
      0xfb923c,
      (p) => p.flows.steamToMv01
    );
    createFlowPipe(
      new THREE.Vector3(-10.5, 2.5, 0),
      new THREE.Vector3(-8.4, 2.5, 0),
      0xfb923c,
      (p) => p.flows.jacketSteamMv01,
      2
    );
    createFlowPipe(
      new THREE.Vector3(-7.2, 7.6, -1.2),
      new THREE.Vector3(-0.4, 4.1, -0.8),
      0xfb923c,
      (p) => p.flows.steamToFilters
    );

    // Sterile Air / N2 Pressurization Path (PV01) & N2 Blanket Path (PV08)
    createFlowPipe(
      new THREE.Vector3(-15.5, 8.2, -1.2),
      new THREE.Vector3(-4.8, 6.8, -1.2),
      0x38bdf8,
      (p) => p.valves.PV01?.actualState === 'open'
    );
    createFlowPipe(
      new THREE.Vector3(-15.5, 8.2, -2.4),
      new THREE.Vector3(-4.8, 6.8, -2.4),
      0x38bdf8,
      (p) =>
        p.valves.PV08?.actualState === 'open' ||
        (p.sterileMode && p.vessels.MV01.isSterilized && p.valves.PV02?.actualState !== 'open' && p.valves.PV05?.actualState !== 'open')
    );

    // MV02 -> MV01 Makeup Transfer
    createFlowPipe(
      new THREE.Vector3(-11.6, 1.4, 0),
      new THREE.Vector3(-8.3, 1.4, 0),
      0x10b981,
      (p) => p.flows.mv02ToMv01 > 0
    );

    // MV01 Bottom Drain
    createFlowPipe(
      new THREE.Vector3(-6, 0.5, 0.8),
      new THREE.Vector3(-6, 0.5, 4.2),
      0x94a3b8,
      (p) => p.flows.mv01Drain > 0
    );

    // MV01 -> PV03 -> CFP01
    createFlowPipe(
      new THREE.Vector3(-6, 0.6, 0),
      new THREE.Vector3(-2.7, 0.6, -1.0),
      0x10b981,
      (p) => p.flows.mv01ToPump > 0
    );

    // CIP Recirculation CFP01 -> PV18 -> MV01
    createFlowPipe(
      new THREE.Vector3(-2.2, 1.0, -1.0),
      new THREE.Vector3(-4.8, 6.4, -1.4),
      0xc084fc,
      (p) => p.flows.cipRecirculation > 0,
      5
    );

    // CFP01 -> PV30 -> Filter-1 (F01)
    createFlowPipe(
      new THREE.Vector3(-1.6, 0.6, -1.0),
      new THREE.Vector3(-0.4, 1.6, -0.8),
      0x10b981,
      (p) => p.flows.throughFilter1 > 0,
      3
    );

    // Filter-1 -> PV31 -> Filter-2 (F02)
    createFlowPipe(
      new THREE.Vector3(-0.4, 2.2, -0.8),
      new THREE.Vector3(1.6, 2.2, -0.8),
      0x10b981,
      (p) => p.flows.throughFilter2 > 0,
      3
    );

    // Filter-2 -> PV40 -> HV01
    createFlowPipe(
      new THREE.Vector3(1.6, 2.0, -0.8),
      new THREE.Vector3(5.8, 2.4, -3.5),
      0x10b981,
      (p) => p.flows.filterToHv01 > 0,
      5
    );

    // Filter-2 -> PV41 -> HV02
    createFlowPipe(
      new THREE.Vector3(1.6, 2.0, -0.8),
      new THREE.Vector3(5.8, 2.4, 3.5),
      0x10b981,
      (p) => p.flows.filterToHv02 > 0,
      5
    );

    // HV01 -> PV50 -> CFP02
    createFlowPipe(
      new THREE.Vector3(7.5, 0.6, -3.5),
      new THREE.Vector3(11.0, 0.6, -2.0),
      0x10b981,
      (p) => p.flows.hv01ToPump > 0
    );

    // HV02 -> PV51 -> CFP02
    createFlowPipe(
      new THREE.Vector3(7.5, 0.6, 3.5),
      new THREE.Vector3(11.0, 0.6, -2.0),
      0x10b981,
      (p) => p.flows.hv02ToPump > 0
    );

    // CFP02 -> PV52 -> Filling Line
    createFlowPipe(
      new THREE.Vector3(12.2, 0.6, -2.0),
      new THREE.Vector3(16.5, 0.6, -2.0),
      0x34d399,
      (p) => p.flows.toFillingLine > 0
    );

    // ========================================================================
    // RAYCASTING, HOVER & CLICK INTERACTIONS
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

          const currentPlant = useScadaStore.getState().plant;
          let statusText = 'Normal';
          let stateColor = '#38bdf8';

          if (meta.type === 'vessel') {
            const v = (currentPlant.vessels as any)[meta.id];
            if (v) {
              statusText = `${v.level.toFixed(0)} L (${v.levelPercent.toFixed(0)}%) | ${v.temperature.toFixed(1)}°C | ${v.isSterilized ? 'STERILE' : 'UNSTERILE'}`;
              stateColor = v.level > 0 ? '#38bdf8' : '#94a3b8';
            }
          } else if (meta.type === 'filter') {
            const f = (currentPlant.filters as any)[meta.id];
            if (f) {
              statusText = `${f.flowRateLPerSec.toFixed(1)} L/s | ΔP ${f.differentialPressure.toFixed(2)} Bar | ${f.isSterilized ? 'STERILE' : 'UNSTERILE'}`;
              stateColor = f.isFlowing ? '#10b981' : f.isSterilized ? '#34d399' : '#38bdf8';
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

          if (intersects[0].object instanceof THREE.Mesh) {
            const mesh = intersects[0].object as THREE.Mesh;
            if (hoveredMeshRef.current !== mesh) {
              if (hoveredMeshRef.current && originalMaterialRef.current) {
                hoveredMeshRef.current.material = originalMaterialRef.current;
              }
              hoveredMeshRef.current = mesh;
              originalMaterialRef.current = mesh.material;

              const highlightMat = (mesh.material as THREE.Material).clone() as any;
              if (highlightMat.emissive) {
                highlightMat.emissive.setHex(0x0284c7);
                highlightMat.emissiveIntensity = 0.4;
              }
              mesh.material = highlightMat;
            }
          }
          return;
        }
      }

      if (hoveredMeshRef.current && originalMaterialRef.current) {
        hoveredMeshRef.current.material = originalMaterialRef.current;
        hoveredMeshRef.current = null;
        originalMaterialRef.current = null;
      }
      renderer.domElement.style.cursor = 'default';
      setHoveredItem(null);
    };

    const onPointerDown = (e: MouseEvent) => {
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

          if (meta.type === 'valve' && currentStore.plant.mode === 'manual' && !e.shiftKey) {
            const currentValve = currentStore.plant.valves[meta.id];
            const isCurrentlyOpen = currentValve?.actualState === 'open';
            setValve(meta.id, !isCurrentlyOpen);
            return;
          }

          setSelected({ type: meta.type, id: meta.id });

          if (meta.type === 'vessel') {
            setHudVessel(meta.id as any);
          }
        }
      }
    };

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
    // REAL-TIME ANIMATION LOOP
    // ========================================================================
    let animationId: number;
    let totalTime = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animationId = requestAnimationFrame(animate);
      const dt = clock.getDelta();
      totalTime += dt;

      const plant = useScadaStore.getState().plant;

      // 1. Agitator Motors
      if (agitatorMv01Ref.current && plant.mixers.MM01?.speedActual > 1) {
        agitatorMv01Ref.current.rotation.y += (plant.mixers.MM01.speedActual / 60) * Math.PI * 2 * dt;
      }
      if (agitatorMv02Ref.current && plant.mixers.MM02?.speedActual > 1) {
        agitatorMv02Ref.current.rotation.y += (plant.mixers.MM02.speedActual / 60) * Math.PI * 2 * dt;
      }

      // 2. Pump Rotors
      if (pumpCfp01RotorRef.current && plant.pumps.CFP01?.speedActual > 10) {
        pumpCfp01RotorRef.current.rotation.x += (plant.pumps.CFP01.speedActual / 100) * dt;
      }
      if (pumpCfp02RotorRef.current && plant.pumps.CFP02?.speedActual > 10) {
        pumpCfp02RotorRef.current.rotation.x += (plant.pumps.CFP02.speedActual / 100) * dt;
      }

      // 3. Vessel Liquid Levels + Sight Glasses
      const updateLiquidTank = (
        mesh: THREE.Mesh | null,
        sightMesh: THREE.Mesh | null,
        level: number,
        pct: number,
        baseY: number,
        maxH: number,
        sightBaseY = baseY,
        sightMaxH = maxH
      ) => {
        const hasLiq = level > 0.5;
        if (mesh) {
          mesh.visible = hasLiq;
          if (hasLiq) {
            const h = Math.max(0.05, (pct / 100) * maxH);
            mesh.scale.set(1, h, 1);
            mesh.position.y = baseY + h / 2;
          }
        }
        if (sightMesh) {
          sightMesh.visible = hasLiq;
          if (hasLiq) {
            const h = Math.max(0.05, (pct / 100) * sightMaxH);
            sightMesh.scale.set(1, h, 1);
            sightMesh.position.y = sightBaseY + h / 2;
          }
        }
      };

      updateLiquidTank(liquidMv01MeshRef.current, sightLiquidMv01Ref.current, plant.vessels.MV01.level, plant.vessels.MV01.levelPercent, 1.2, 5.4, 1.6, 4.7);
      if (liquidMv01MeshRef.current) {
        const mat = liquidMv01MeshRef.current.material as THREE.MeshStandardMaterial;
        if (plant.vessels.MV01.temperature >= 100) {
          mat.color.setHex(0xa5f3fc);
          mat.emissive.setHex(0xfb923c);
          mat.opacity = 0.6;
        } else if (plant.vessels.MV01.level > 1000 && plant.vessels.MV01.temperature >= 40) {
          mat.color.setHex(0xf59e0b);
          mat.emissive.setHex(0xd97706);
          mat.opacity = 0.85;
        } else {
          mat.color.setHex(0x0ea5e9);
          mat.emissive.setHex(0x0369a1);
          mat.opacity = 0.8;
        }
      }

      updateLiquidTank(liquidMv02MeshRef.current, null, plant.vessels.MV02.level, plant.vessels.MV02.levelPercent, 0.9, 3.3);
      updateLiquidTank(liquidHv01MeshRef.current, sightLiquidHv01Ref.current, plant.vessels.HV01.level, plant.vessels.HV01.levelPercent, 1.0, 4.4, 1.4, 3.7);
      updateLiquidTank(liquidHv02MeshRef.current, sightLiquidHv02Ref.current, plant.vessels.HV02.level, plant.vessels.HV02.levelPercent, 1.0, 4.4, 1.4, 3.7);

      // 4. Filter Visuals (Fluid flow, SIP steam & Sterile Collar)
      const updateFilterVis = (
        fluidMesh: THREE.Mesh | null,
        collarMesh: THREE.Mesh | null,
        fState: typeof plant.filters.F01,
        isFlow: boolean,
        isSteam: boolean
      ) => {
        if (fluidMesh) {
          fluidMesh.visible = isFlow || isSteam;
          const mat = fluidMesh.material as THREE.MeshStandardMaterial;
          if (isSteam) {
            mat.color.setHex(0xfb923c);
            mat.emissive.setHex(0xea580c);
            mat.opacity = 0.55 + Math.sin(totalTime * 6) * 0.1;
          } else if (isFlow) {
            mat.color.setHex(0x10b981);
            mat.emissive.setHex(0x059669);
            mat.opacity = 0.6 + Math.sin(totalTime * 8) * 0.12;
          }
        }
        if (collarMesh) {
          const mat = collarMesh.material as THREE.MeshStandardMaterial;
          if (fState.isSterilized) {
            mat.color.setHex(0x10b981);
            mat.emissive.setHex(0x059669);
            mat.emissiveIntensity = 0.75;
          } else {
            mat.color.setHex(0x475569);
            mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0;
          }
        }
      };

      updateFilterVis(filterF01FluidRef.current, filterF01CollarRef.current, plant.filters.F01, plant.flows.throughFilter1 > 0, plant.flows.steamToFilters);
      updateFilterVis(filterF02FluidRef.current, filterF02CollarRef.current, plant.filters.F02, plant.flows.throughFilter2 > 0, plant.flows.steamToFilters);

      // 5. Valves Ring + Actuator Stem Height
      valvesVisualsRef.current.forEach((vis, vid) => {
        const isOpen = plant.valves[vid]?.actualState === 'open';
        const ringMat = vis.ring.material as THREE.MeshStandardMaterial;

        if (isOpen) {
          ringMat.color.setHex(0x10b981);
          ringMat.emissive.setHex(0x059669);
          ringMat.emissiveIntensity = 0.85;
          vis.bonnet.position.y = vis.baseY + 0.14;
          vis.ring.position.y = vis.baseY + 0.14;
        } else {
          ringMat.color.setHex(0x64748b);
          ringMat.emissive.setHex(0x000000);
          ringMat.emissiveIntensity = 0;
          vis.bonnet.position.y = vis.baseY;
          vis.ring.position.y = vis.baseY;
        }
      });

      // 6. Per-Segment Animated Flow Cores & Moving Direction Beads
      flowPipesRef.current.forEach((fp) => {
        const active = fp.checkActive(plant);
        fp.coreMesh.visible = active;
        fp.beads.forEach((bead, idx) => {
          bead.visible = active;
          if (active) {
            const t = ((totalTime * 0.65 + fp.phaseOffset + idx / fp.beads.length) % 1 + 1) % 1;
            bead.position.lerpVectors(fp.start, fp.end, t);
          }
        });
      });

      // 7. Smooth Camera Transitions
      if (targetCamPosRef.current && targetCamLookRef.current) {
        camera.position.lerp(targetCamPosRef.current, 0.06);
        controls.target.lerp(targetCamLookRef.current, 0.06);

        if (
          camera.position.distanceTo(targetCamPosRef.current) < 0.1 &&
          controls.target.distanceTo(targetCamLookRef.current) < 0.1
        ) {
          targetCamPosRef.current = null;
          targetCamLookRef.current = null;
        }
      }

      controls.autoRotate = autoRotateRef.current;
      controls.autoRotateSpeed = 1.0;
      controls.update();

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
  }, [setSelected, setValve]);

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
      targetCamPosRef.current = new THREE.Vector3(0.6, 5.5, 8.5);
      targetCamLookRef.current = new THREE.Vector3(0.6, 2.5, -0.8);
    } else if (view === 'hv') {
      targetCamPosRef.current = new THREE.Vector3(7.5, 9, 14);
      targetCamLookRef.current = new THREE.Vector3(7.5, 4.2, 0);
      setHudVessel('HV01');
    } else if (view === 'pumps') {
      targetCamPosRef.current = new THREE.Vector3(-2.2, 3.5, 4.5);
      targetCamLookRef.current = new THREE.Vector3(-2.2, 0.6, -1.0);
    }
  };

  const handleZoom = (direction: 'in' | 'out') => {
    if (!cameraRef.current) return;
    scadaAudio.playClick();
    const factor = direction === 'in' ? 0.8 : 1.25;
    cameraRef.current.position.multiplyScalar(factor);
  };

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
      <div ref={mountRef} style={{ width: '100%', height: '100%' }} />

      {/* Floating 3D Vessel Badges */}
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
            border: `1px solid ${plant.vessels.MV01.isSterilized ? '#10b981' : '#38bdf8'}`,
            borderRadius: '6px',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            flexDirection: 'column',
            gap: '2px',
            zIndex: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontFamily: 'var(--font-hmi)', fontWeight: 700, fontSize: '11px', color: '#fff' }}>
              MV01 (3000L)
            </span>
            {plant.vessels.MV01.isSterilized && (
              <span style={{ fontSize: '9px', color: '#6ee7b7', background: '#064e3b', padding: '0 4px', borderRadius: '3px', fontWeight: 700 }}>
                STERILE
              </span>
            )}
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
            border: `1px solid ${plant.vessels.MV02.isSterilized ? '#10b981' : '#3b82f6'}`,
            borderRadius: '6px',
            backdropFilter: 'blur(6px)',
            zIndex: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontFamily: 'var(--font-hmi)', fontWeight: 700, color: '#fff' }}>
            <span>MV02 (500L)</span>
            {plant.vessels.MV02.isSterilized && (
              <span style={{ fontSize: '8px', color: '#6ee7b7', background: '#064e3b', padding: '0 4px', borderRadius: '3px' }}>
                STERILE
              </span>
            )}
          </div>
          <div style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', color: '#60a5fa' }}>
            {plant.vessels.MV02.level.toFixed(0)} L • {plant.mixers.MM02.state === 'running' ? `${Math.round(plant.mixers.MM02.speedActual)} RPM` : 'OFF'}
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', fontFamily: 'var(--font-hmi)', fontWeight: 700, color: '#fff' }}>
            <span>HV01 (1500L)</span>
            {plant.vessels.HV01.isSterilized && (
              <span style={{ fontSize: '8px', color: '#6ee7b7', background: '#064e3b', padding: '0 4px', borderRadius: '3px' }}>
                STERILE
              </span>
            )}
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', fontFamily: 'var(--font-hmi)', fontWeight: 700, color: '#fff' }}>
            <span>HV02 (1500L)</span>
            {plant.vessels.HV02.isSterilized && (
              <span style={{ fontSize: '8px', color: '#6ee7b7', background: '#064e3b', padding: '0 4px', borderRadius: '3px' }}>
                STERILE
              </span>
            )}
          </div>
          <div style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', color: '#34d399' }}>
            {plant.vessels.HV02.level.toFixed(0)} L ({plant.vessels.HV02.levelPercent.toFixed(0)}%)
          </div>
        </div>
      )}

      {/* Cursor Tooltip */}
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
            maxWidth: '320px',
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
                ? 'CLICK: Toggle Valve (OPEN / CLOSE) • Shift+Click: Faceplate'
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
        <div
          className="scada-card"
          style={{
            padding: '8px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            background: 'rgba(14, 19, 29, 0.88)',
            backdropFilter: 'blur(8px)',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Box size={18} color="#38bdf8" />
            <span style={{ fontFamily: 'var(--font-hmi)', fontWeight: 700, fontSize: '13px', color: '#fff' }}>
              3D DIGITAL TWIN CLEANROOM
            </span>
          </div>

          <span style={{ color: 'var(--scada-text-dim)' }}>|</span>

          <button
            onClick={() => {
              scadaAudio.playClick();
              setMode(plantMode === 'auto' ? 'manual' : 'auto');
            }}
            style={{
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '3px 8px',
              borderRadius: '4px',
              background: plantMode === 'auto' ? '#064e3b' : '#7c2d12',
              border: `1px solid ${plantMode === 'auto' ? '#10b981' : '#f97316'}`,
              fontSize: '11px',
              fontFamily: 'var(--font-mono)',
              fontWeight: 700,
              color: '#fff',
            }}
          >
            <Zap size={12} />
            <span>MODE: {plantMode.toUpperCase()}</span>
          </button>

          <button
            onClick={() => {
              scadaAudio.playClick();
              setSterileMode(!plant.sterileMode);
            }}
            style={{
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              padding: '3px 8px',
              borderRadius: '4px',
              background: plant.sterileMode ? '#064e3b' : '#1e293b',
              border: `1px solid ${plant.sterileMode ? '#10b981' : '#475569'}`,
              fontSize: '11px',
              fontFamily: 'var(--font-mono)',
              fontWeight: 700,
              color: plant.sterileMode ? '#6ee7b7' : '#cbd5e1',
            }}
          >
            <Flame size={12} />
            <span>STERILE: {plant.sterileMode ? 'ON' : 'OFF'}</span>
          </button>

          <button
            onClick={() => {
              scadaAudio.playClick();
              activateSterileReady();
            }}
            className="scada-btn scada-btn-success"
            style={{ padding: '3px 8px', fontSize: '11px' }}
          >
            <ShieldCheck size={12} /> STERILIZE ALL
          </button>
        </div>

        <div
          className="scada-card"
          style={{
            padding: '4px',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            background: 'rgba(14, 19, 29, 0.88)',
            backdropFilter: 'blur(8px)',
            flexWrap: 'wrap',
          }}
        >
          {(
            [
              ['overview', 'Overview'],
              ['mv01', 'MV01 (3KL)'],
              ['mv02', 'MV02 (Makeup)'],
              ['filters', 'Cartridge Filters'],
              ['hv', 'Holding Suite (HV)'],
              ['pumps', 'Pumps CFP01/02'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setCameraView(key)}
              className={`scada-btn ${activeView === key ? 'scada-btn-primary' : ''}`}
              style={{ fontSize: '11px', padding: '4px 8px' }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Right Control Widgets */}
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
          <button onClick={() => handleZoom('in')} className="scada-btn" style={{ padding: '6px' }} title="Zoom In">
            <ZoomIn size={14} />
          </button>
          <button onClick={() => handleZoom('out')} className="scada-btn" style={{ padding: '6px' }} title="Zoom Out">
            <ZoomOut size={14} />
          </button>
          <button
            onClick={() => {
              scadaAudio.playClick();
              setAutoRotate(!autoRotate);
            }}
            className={`scada-btn ${autoRotate ? 'scada-btn-primary' : ''}`}
            style={{ padding: '6px' }}
            title="Toggle Turntable Rotation"
          >
            <RotateCw size={14} />
          </button>
          <button onClick={() => setCameraView('overview')} className="scada-btn" style={{ padding: '6px' }} title="Reset View">
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {/* Bottom Telemetry HUD */}
      <div
        className="scada-card-glow"
        style={{
          position: 'absolute',
          bottom: 16,
          right: 16,
          width: '350px',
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
            <span style={{ fontSize: '10px', color: 'var(--scada-text-dim)' }}>FILTER SKID FLOW</span>
            <span style={{ fontSize: '13px', color: plant.flows.throughFilter2 > 0 ? '#10b981' : '#94a3b8', fontWeight: 700 }}>
              {plant.flows.throughFilter2.toFixed(1)} L/s • ΔP {plant.filters.F02.differentialPressure.toFixed(2)}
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
          <br />• Left-Drag Orbit • Right-Drag Pan • Wheel Zoom
          <br />• Click Vessel, Filter, Pump, or Mixer to inspect/operate
          <br />• In <span style={{ color: '#fb923c' }}>MANUAL mode</span>: Click any valve directly to Toggle Open/Close!
        </div>
      </div>
    </div>
  );
};
