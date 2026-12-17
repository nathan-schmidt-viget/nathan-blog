import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  DoubleSide,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Quaternion,
  Raycaster,
  RingGeometry,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Timer,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { WeatherGrid } from "app/api/weather/route";

type LatLon = { lat: number; lon: number };

/** Ease in and out, for camera flights and planet turns */
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/** An angle brought into −π…π, for turning the short way round */
const wrapAngle = (a: number) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

const TEXTURES = "/explorations/earth";
const DEG = Math.PI / 180;
const SUN_DIST = 900;
const STORAGE_KEY = "earth-points";

/** Where the sun is, as seen from Earth's center */
const SUN_DIR = new Vector3(0.9, 0.35, -0.45).normalize();

const SAMPLE_POINTS = `name, lat, lon, value
Tokyo, 35.68, 139.69, 37.4
Delhi, 28.61, 77.21, 32.9
Shanghai, 31.23, 121.47, 29.2
Dhaka, 23.81, 90.41, 23.2
São Paulo, -23.55, -46.63, 22.6
Mexico City, 19.43, -99.13, 22.3
Cairo, 30.04, 31.24, 22.2
Beijing, 39.90, 116.41, 21.8
Mumbai, 19.08, 72.88, 21.3
New York, 40.71, -74.01, 18.9
Lagos, 6.52, 3.38, 15.9
Los Angeles, 34.05, -118.24, 12.5
Paris, 48.86, 2.35, 11.2
London, 51.51, -0.13, 9.6
Sydney, -33.87, 151.21, 5.4
Denver, 39.74, -104.99, 2.9`;

type Point = {
  name: string;
  lat: number;
  lon: number;
  val: number | null;
  head?: Mesh;
  ring?: Mesh<RingGeometry, MeshBasicMaterial>;
  label?: HTMLDivElement;
  phase?: number;
};

/** Position on a sphere of radius r, matching three's SphereGeometry UVs */
function latLonToVector(lat: number, lon: number, r: number): Vector3 {
  const a = lat * DEG;
  const f = (lon + 180) * DEG;
  return new Vector3(
    -Math.cos(f) * Math.cos(a) * r,
    Math.sin(a) * r,
    Math.sin(f) * Math.cos(a) * r
  );
}

function vectorToLatLon(v: Vector3): { lat: number; lon: number } {
  const n = v.clone().normalize();
  const lat = Math.asin(n.y) / DEG;
  let lon = Math.atan2(n.z, -n.x) / DEG - 180;
  if (lon < -180) lon += 360;
  return { lat, lon };
}

/**
 * Where the sun is directly overhead at a moment, in degrees. A low-precision
 * solar position (good to about a hundredth of a degree), plenty for lighting.
 */
function subsolarPoint(date: Date): { lat: number; lon: number } {
  const d = date.getTime() / 86400000 - 10957.5; // days since J2000.0
  const g = (357.529 + 0.98560028 * d) * DEG; // mean anomaly
  const q = 280.459 + 0.98564736 * d; // mean longitude
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * DEG; // ecliptic longitude
  const e = (23.439 - 0.00000036 * d) * DEG; // obliquity
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / DEG;
  const lat = Math.asin(Math.sin(e) * Math.sin(L)) / DEG;
  const gmst = 280.46061837 + 360.98564736629 * d; // Greenwich sidereal time
  const lon = ((((ra - gmst + 180) % 360) + 360) % 360) - 180;
  return { lat, lon };
}

/** Rotation taking `a` to the first axis and `up`, made perpendicular to it, to the second */
function frame(a: Vector3, up: Vector3): Matrix4 {
  const b = up.clone().addScaledVector(a, -up.dot(a)).normalize();
  return new Matrix4().makeBasis(a, b, new Vector3().crossVectors(a, b));
}

function glowTexture(stops: [number, string][], size = 256): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [p, col] of stops) r.addColorStop(p, col);
  g.fillStyle = r;
  g.fillRect(0, 0, size, size);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

// Temperature colors, °C
const TEMP_STOPS: [number, [number, number, number]][] = [
  [-40, [123, 79, 214]],
  [-25, [59, 111, 224]],
  [-10, [92, 200, 232]],
  [0, [232, 246, 240]],
  [10, [159, 220, 106]],
  [20, [242, 211, 75]],
  [30, [242, 138, 46]],
  [40, [216, 52, 44]],
];
function tempColor(t: number): number[] {
  t = Math.max(-40, Math.min(40, t));
  for (let i = 1; i < TEMP_STOPS.length; i++) {
    if (t <= TEMP_STOPS[i][0]) {
      const [a, c0] = TEMP_STOPS[i - 1];
      const [b, c1] = TEMP_STOPS[i];
      const f = (t - a) / (b - a);
      return c0.map((c, j) => c + (c1[j] - c) * f);
    }
  }
  return TEMP_STOPS[TEMP_STOPS.length - 1][1];
}

/** Bilinear sample of a weather field, wrapping in longitude */
function sample(w: WeatherGrid, key: "t" | "u" | "v", lat: number, lon: number): number {
  const a = w[key];
  const top = w.lat0 + (w.rows - 1) * w.step;
  const y = (Math.max(w.lat0, Math.min(top, lat)) - w.lat0) / w.step;
  let x = ((lon - w.lon0) / w.step) % w.cols;
  if (x < 0) x += w.cols;
  const y0 = Math.min(Math.floor(y), w.rows - 2);
  const fy = y - y0;
  const x0 = Math.floor(x);
  const fx = x - x0;
  const x1 = (x0 + 1) % w.cols;
  const r0 = y0 * w.cols;
  const r1 = r0 + w.cols;
  return (
    (a[r0 + x0] * (1 - fx) + a[r0 + x1] * fx) * (1 - fy) +
    (a[r1 + x0] * (1 - fx) + a[r1 + x1] * fx) * fy
  );
}

/**
 * Builds the globe inside `root`, whose markup comes from earth-globe.tsx.
 * Returns a function that tears everything down.
 */
export function createEarth(root: HTMLElement): () => void {
  const el = <T extends HTMLElement = HTMLElement>(name: string): T =>
    root.querySelector<T>(`[data-el="${name}"]`)!;
  const canvas = el<HTMLCanvasElement>("canvas");
  const loadEl = el("load");
  const labelsEl = el("labels");
  const probe = el("probe");
  const panel = el("panel");
  const csv = el<HTMLTextAreaElement>("csv");
  const listEl = el("list");
  const errEl = el("err");
  const noteEl = el("note");
  const wxTime = el("wx-time");
  const tempKey = el("temp-key");
  const buttons = {
    reset: el<HTMLButtonElement>("reset"),
    orbit: el<HTMLButtonElement>("orbit"),
    spin: el<HTMLButtonElement>("spin"),
    wind: el<HTMLButtonElement>("wind"),
    temp: el<HTMLButtonElement>("temp"),
    data: el<HTMLButtonElement>("data"),
    plot: el<HTMLButtonElement>("plot"),
    sample: el<HTMLButtonElement>("sample"),
    clear: el<HTMLButtonElement>("clear"),
    find: el<HTMLButtonElement>("find"),
  };
  const press = (b: HTMLButtonElement, on: boolean) => b.setAttribute("aria-pressed", String(on));

  const abort = new AbortController();
  const { signal } = abort;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = root.clientWidth < 700;

  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new Scene();
  const camera = new PerspectiveCamera(45, 1, 0.05, 3000);

  // --- Textures. The shaders read them raw, so they stay in NoColorSpace.
  const loader = new TextureLoader();
  const aniso = renderer.capabilities.getMaxAnisotropy();
  let loaded = 0;
  let onLoaded = () => {};
  const texturesLoaded = new Promise<void>((resolve) => (onLoaded = resolve));
  const load = (file: string): Texture =>
    loader.load(`${TEXTURES}/${file}`, () => {
      if (++loaded < 4) return;
      loadEl.style.opacity = "0";
      onLoaded();
    }, undefined, () => {
      loadEl.textContent = "Couldn't load the Earth images.";
    });
  const dayMap = load("day.jpg");
  const nightMap = load("night.jpg");
  const specMap = load("specular.jpg");
  const cloudMap = load("clouds.jpg");
  for (const t of [dayMap, nightMap, specMap, cloudMap]) t.anisotropy = aniso;

  // --- Earth, blending day and night by the sun's direction
  const earthGroup = new Group();
  scene.add(earthGroup);

  /**
   * Turn the planet so the sun lights it as it was at `date`: the point where
   * the sun was overhead faces the sun, with north as close to up as it goes.
   */
  const UP = new Vector3(0, 1, 0);
  const sunLitAt = (date: Date) => {
    const s = subsolarPoint(date);
    const local = frame(latLonToVector(s.lat, s.lon, 1), UP);
    earthGroup.quaternion.setFromRotationMatrix(frame(SUN_DIR, UP).multiply(local.transpose()));
  };
  sunLitAt(new Date()); // until the weather says when its readings are from

  const earth = new Mesh(
    new SphereGeometry(1, 128, 128),
    new ShaderMaterial({
      uniforms: {
        dayMap: { value: dayMap },
        nightMap: { value: nightMap },
        specMap: { value: specMap },
        sunDir: { value: SUN_DIR },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv; varying vec3 vN; varying vec3 vW;
        void main() {
          vUv = uv;
          vN = normalize(mat3(modelMatrix) * normal);
          vec4 w = modelMatrix * vec4(position, 1.);
          vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D dayMap, nightMap, specMap; uniform vec3 sunDir;
        varying vec2 vUv; varying vec3 vN; varying vec3 vW;
        void main() {
          vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
          float d = dot(N, sunDir);
          float dayAmt = smoothstep(-0.12, 0.18, d);
          vec3 day = texture2D(dayMap, vUv).rgb;
          vec3 night = pow(texture2D(nightMap, vUv).rgb, vec3(1.4)) * vec3(1.9, 1.45, 0.95);
          float lit = max(d, 0.);
          vec3 col = day * (0.03 + 1.15 * lit);
          float spec = texture2D(specMap, vUv).r;
          vec3 H = normalize(sunDir + V);
          col += vec3(1., .93, .8) * spec * pow(max(dot(N, H), 0.), 40.) * 0.9 * lit;
          col += vec3(.55, .22, .05) * exp(-pow(d * 7., 2.)) * 0.25; // warm terminator
          col = mix(night, col, dayAmt);
          float fr = pow(1. - max(dot(N, V), 0.), 3.);
          col += vec3(.3, .55, 1.) * fr * smoothstep(-0.25, 0.4, d) * 0.8; // limb haze
          gl_FragColor = vec4(col, 1.);
        }`,
    })
  );
  earthGroup.add(earth);

  // --- Clouds
  const clouds = new Mesh(
    new SphereGeometry(1.008, 128, 128),
    new ShaderMaterial({
      uniforms: { map: { value: cloudMap }, sunDir: { value: SUN_DIR } },
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec2 vUv; varying vec3 vN;
        void main() {
          vUv = uv;
          vN = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D map; uniform vec3 sunDir; varying vec2 vUv; varying vec3 vN;
        void main() {
          float a = texture2D(map, vUv).r;
          float d = dot(normalize(vN), sunDir);
          float l = smoothstep(-0.15, 0.35, d);
          vec3 c = mix(vec3(1., .6, .4), vec3(1.), smoothstep(0., .4, d)) * l;
          gl_FragColor = vec4(c, a * 0.9 * (0.15 + 0.85 * l));
        }`,
    })
  );
  earthGroup.add(clouds);

  // --- Atmosphere, brightest where it's backlit by the sun
  scene.add(
    new Mesh(
      new SphereGeometry(1.03, 128, 128),
      new ShaderMaterial({
        uniforms: { sunDir: { value: SUN_DIR } },
        side: BackSide,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        vertexShader: /* glsl */ `
          varying vec3 vN; varying vec3 vW;
          void main() {
            vN = normalize(mat3(modelMatrix) * normal);
            vec4 w = modelMatrix * vec4(position, 1.);
            vW = w.xyz;
            gl_Position = projectionMatrix * viewMatrix * w;
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 sunDir; varying vec3 vN; varying vec3 vW;
          void main() {
            vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
            float d = dot(N, sunDir);
            float inward = smoothstep(0., 0.24, -dot(N, V));
            float sunSide = smoothstep(-0.3, 0.5, d);
            float fwd = pow(max(dot(-V, sunDir), 0.), 8.);
            float nearSun = pow(smoothstep(-0.2, 0.32, d), 2.);
            vec3 col = mix(vec3(1., .5, .18), vec3(.3, .58, 1.), smoothstep(0., 0.5, d));
            col = mix(col, vec3(1., .92, .8), fwd * nearSun * 0.6);
            float k = inward * (sunSide * 0.9 + fwd * nearSun * 3.2);
            gl_FragColor = vec4(col * k, 1.);
          }`,
      })
    )
  );

  // --- Sun: glow sprites far behind the planet
  const sunSprite = (map: Texture, scale: number) => {
    const s = new Sprite(
      new SpriteMaterial({ map, blending: AdditiveBlending, depthWrite: false, transparent: true })
    );
    s.scale.setScalar(scale);
    s.position.copy(SUN_DIR).multiplyScalar(SUN_DIST);
    scene.add(s);
  };
  sunSprite(
    glowTexture([
      [0, "rgba(255,255,255,1)"],
      [0.08, "rgba(255,250,235,1)"],
      [0.18, "rgba(255,210,140,.75)"],
      [0.4, "rgba(255,140,50,.18)"],
      [1, "rgba(255,90,20,0)"],
    ]),
    190
  );
  sunSprite(
    glowTexture([
      [0, "rgba(255,170,80,.35)"],
      [0.35, "rgba(255,110,40,.12)"],
      [1, "rgba(255,60,10,0)"],
    ]),
    900
  );
  {
    // Starburst rays
    const s = 512;
    const c = document.createElement("canvas");
    c.width = c.height = s;
    const g = c.getContext("2d")!;
    g.translate(s / 2, s / 2);
    g.globalCompositeOperation = "lighter";
    for (let i = 0; i < 14; i++) {
      g.save();
      g.rotate((i / 14) * Math.PI * 2 + 0.2);
      const len = s * (0.28 + (0.22 * ((i * 37) % 7)) / 7);
      const gr = g.createLinearGradient(0, 0, len, 0);
      gr.addColorStop(0, "rgba(255,235,200,.55)");
      gr.addColorStop(1, "rgba(255,160,60,0)");
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(0, -2);
      g.lineTo(len, 0);
      g.lineTo(0, 2);
      g.fill();
      g.restore();
    }
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    sunSprite(t, 420);
  }

  // --- Stars
  {
    const n = 7000;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 2 - 1;
      const t = Math.random() * Math.PI * 2;
      const q = Math.sqrt(1 - u * u);
      pos.set([1500 * q * Math.cos(t), 1500 * u, 1500 * q * Math.sin(t)], i * 3);
      const b = 0.35 + Math.pow(Math.random(), 3) * 0.9;
      const w = Math.random();
      col.set([b * (w < 0.15 ? 0.8 : 1), b * (w < 0.15 ? 0.88 : 0.97), b * (w > 0.85 ? 0.8 : 1)], i * 3);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pos, 3));
    g.setAttribute("color", new BufferAttribute(col, 3));
    scene.add(
      new Points(
        g,
        new PointsMaterial({
          size: 3.2,
          map: glowTexture([
            [0, "rgba(255,255,255,1)"],
            [0.3, "rgba(255,255,255,.6)"],
            [1, "rgba(255,255,255,0)"],
          ]),
          vertexColors: true,
          transparent: true,
          depthWrite: false,
          sizeAttenuation: false,
          blending: AdditiveBlending,
        })
      )
    );
  }

  // --- Camera and controls
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 1.35;
  controls.maxDistance = 12;
  controls.enablePan = false;
  controls.rotateSpeed = 0.6;
  controls.zoomSpeed = 0.8;
  controls.autoRotateSpeed = 0.6;

  /** Opposite the sun, offset so it peeks over the planet's edge */
  const sunriseView = () => {
    const axis = new Vector3().crossVectors(SUN_DIR, new Vector3(0, 1, 0)).normalize();
    const dir = SUN_DIR.clone().applyAxisAngle(axis, -15.2 * DEG);
    camera.position.copy(dir).multiplyScalar(-3.6);
    controls.target.set(0, 0, 0);
    camera.up.set(0, 1, 0);
    controls.update();
  };
  sunriseView();

  // Off by default: spinning moves the planet away from the weather's daylight
  let spin = false;
  press(buttons.spin, spin);
  buttons.reset.addEventListener("click", sunriseView, { signal });
  buttons.orbit.addEventListener(
    "click",
    () => {
      controls.autoRotate = !controls.autoRotate;
      press(buttons.orbit, controls.autoRotate);
    },
    { signal }
  );
  buttons.spin.addEventListener(
    "click",
    () => {
      spin = !spin;
      press(buttons.spin, spin);
      turning = null;
      // Stopping returns to the daylight of the weather's time
      if (!spin) earth.rotation.y = clouds.rotation.y = 0;
    },
    { signal }
  );

  // --- Location markers
  const markers = new Group();
  earth.add(markers);
  const Z = new Vector3(0, 0, 1);
  const barMat = new MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.9 });
  const headMat = new MeshBasicMaterial({ color: 0xfff1d6 });
  const ringMat = new MeshBasicMaterial({
    color: 0xffc266,
    transparent: true,
    opacity: 0.8,
    side: DoubleSide,
    depthWrite: false,
  });
  const barGeo = new CylinderGeometry(0.0045, 0.0045, 1, 10);
  const headGeo = new SphereGeometry(0.009, 12, 12);
  const ringGeo = new RingGeometry(0.012, 0.017, 32);
  let points: Point[] = [];

  const isNum = (x: string | undefined) => x !== undefined && x !== "" && Number.isFinite(+x);
  function parse(text: string): { out: Point[]; bad: number[] } {
    const out: Point[] = [];
    const bad: number[] = [];
    text.split("\n").forEach((line, i) => {
      const t = line.trim();
      if (!t) return;
      const p = t.split(/[,\t;]/).map((x) => x.trim());
      let name: string;
      let lat: number;
      let lon: number;
      let val: number | null = null;
      if (p.length >= 4 && isNum(p.at(-1)) && isNum(p.at(-2)) && isNum(p.at(-3))) {
        [lat, lon, val] = p.slice(-3).map(Number);
        name = p.slice(0, -3).join(", ");
      } else if (p.length >= 2 && isNum(p.at(-1)) && isNum(p.at(-2))) {
        [lat, lon] = p.slice(-2).map(Number);
        name = p.slice(0, -2).join(", ");
      } else {
        if (i > 0 || !/lat/i.test(t)) bad.push(i + 1); // a header row is fine
        return;
      }
      if (Math.abs(lat) > 90 || Math.abs(lon) > 180) {
        bad.push(i + 1);
        return;
      }
      out.push({ name: name || `${lat.toFixed(2)}, ${lon.toFixed(2)}`, lat, lon, val });
    });
    return { out, bad };
  }

  function clearMarkers() {
    for (const p of points) {
      p.ring?.material.dispose();
      p.label?.remove(); // leaves the visitor's own label in place
    }
    markers.clear();
  }

  function plot(save = true) {
    const { out, bad } = parse(csv.value);
    errEl.hidden = !bad.length;
    errEl.textContent = bad.length
      ? `Skipped line${bad.length > 1 ? "s" : ""} ${bad.join(", ")}: needs name, latitude (−90 to 90), longitude (−180 to 180).`
      : "";
    clearMarkers();
    points = out;
    const max = Math.max(...out.map((p) => p.val ?? 0), 0) || 1;
    out.forEach((p, i) => {
      const n = latLonToVector(p.lat, p.lon, 1);
      const h = p.val != null ? 0.02 + (0.33 * Math.max(p.val, 0)) / max : 0.05;
      const bar = new Mesh(barGeo, barMat);
      bar.scale.y = h;
      bar.position.copy(n).multiplyScalar(1 + h / 2);
      bar.quaternion.setFromUnitVectors(UP, n);
      const head = new Mesh(headGeo, headMat);
      head.position.copy(n).multiplyScalar(1 + h);
      const ring = new Mesh(ringGeo, ringMat.clone());
      ring.position.copy(n).multiplyScalar(1.002);
      ring.quaternion.setFromUnitVectors(Z, n);
      markers.add(bar, head, ring);
      p.head = head;
      p.ring = ring;
      p.phase = i * 0.7;
    });
    // Label the 30 biggest so the globe doesn't drown in text
    const labelled = new Set([...out].sort((a, b) => (b.val ?? 0) - (a.val ?? 0)).slice(0, 30));
    for (const p of out) {
      if (!labelled.has(p)) continue;
      const label = document.createElement("div");
      label.className = "earth-label";
      label.textContent = p.name;
      labelsEl.appendChild(label);
      p.label = label;
    }
    listEl.textContent = "";
    for (const p of out) {
      const li = document.createElement("li");
      const b = document.createElement("button");
      b.type = "button";
      const name = document.createElement("span");
      name.textContent = p.name;
      const value = document.createElement("span");
      value.className = "earth-value";
      value.textContent = p.val == null ? "" : String(p.val);
      b.append(name, value);
      b.addEventListener("click", () => flyTo(p));
      li.appendChild(b);
      listEl.appendChild(li);
    }
    if (save) {
      try {
        localStorage.setItem(STORAGE_KEY, csv.value);
      } catch {
        // Storage can be unavailable; the points still show
      }
    }
  }

  const showSampleNote = () => (noteEl.hidden = csv.value.trim() !== SAMPLE_POINTS);
  buttons.plot.addEventListener("click", () => (showSampleNote(), plot()), { signal });
  buttons.sample.addEventListener(
    "click",
    () => {
      csv.value = SAMPLE_POINTS;
      showSampleNote();
      plot();
    },
    { signal }
  );
  buttons.clear.addEventListener(
    "click",
    () => {
      csv.value = "";
      showSampleNote();
      plot();
    },
    { signal }
  );
  buttons.data.addEventListener(
    "click",
    () => {
      panel.hidden = !panel.hidden;
      press(buttons.data, !panel.hidden);
    },
    { signal }
  );
  {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch {
      // Fall back to the sample
    }
    csv.value = saved ?? SAMPLE_POINTS;
    showSampleNote();
    plot(false);
  }

  // --- Pointer: click the globe to add a point, hover for weather
  const ray = new Raycaster();
  const ndc = new Vector2();
  const pick = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(earth, false)[0];
    return hit ? vectorToLatLon(earth.worldToLocal(hit.point.clone())) : null;
  };
  let down: [number, number] | null = null;
  canvas.addEventListener("pointerdown", (e) => (down = [e.clientX, e.clientY]), { signal });
  canvas.addEventListener(
    "pointerup",
    (e) => {
      if (!down || panel.hidden || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
      const at = pick(e);
      if (!at) return;
      const n = points.filter((p) => /^Point \d+$/.test(p.name)).length + 1;
      csv.value = `${csv.value.replace(/\s*$/, "")}\nPoint ${n}, ${at.lat.toFixed(2)}, ${at.lon.toFixed(2)}`;
      noteEl.hidden = true;
      plot();
    },
    { signal }
  );

  // --- Fly the camera to a point on the globe, along the sphere around it
  type Flight = { to: () => Vector3; from: Vector3; t: number; secs: number; aroundAxis: boolean };
  let fly: Flight | null = null;
  const flyAlong = (to: () => Vector3, secs = 1.4, aroundAxis = false) => {
    fly = { to, from: camera.position.clone().normalize(), t: 0, secs, aroundAxis };
  };
  function flyTo(p: Point) {
    flyAlong(() => p.head!.getWorldPosition(new Vector3()));
    spin = false;
    press(buttons.spin, false);
    controls.autoRotate = false;
    press(buttons.orbit, false);
  }

  // --- Turn the planet on its axis, clouds along with it (Spin Earth's undo)
  type Turn = { from: number; clouds: number; by: number; t: number; secs: number };
  let turning: Turn | null = null;
  const spinBy = (by: number, secs: number) => {
    turning = { from: earth.rotation.y, clouds: clouds.rotation.y, by, t: 0, secs };
  };
  function stepTurn(dt: number) {
    if (!turning) return;
    turning.t = Math.min(turning.t + dt / turning.secs, 1);
    const turned = turning.by * easeInOut(turning.t);
    earth.rotation.y = turning.from + turned;
    clouds.rotation.y = turning.clouds + turned;
    if (turning.t >= 1) turning = null;
  }

  // Grabbing the globe or asking for the sunrise view takes over from a flight
  controls.addEventListener("start", () => (fly = null));
  buttons.reset.addEventListener("click", () => (fly = null), { signal });


  // --- A pin where the visitor is, kept apart from the plotted points
  let you: Point | null = null;
  function placeYou(at: LatLon) {
    if (you) {
      earth.remove(you.head!, you.ring!);
      (you.head!.material as MeshBasicMaterial).dispose();
      you.ring!.material.dispose();
      you.label!.remove();
    }
    const n = latLonToVector(at.lat, at.lon, 1);
    const head = new Mesh(headGeo, new MeshBasicMaterial({ color: 0x8fd3ff }));
    head.scale.setScalar(1.3);
    head.position.copy(n).multiplyScalar(1.004);
    const ring = new Mesh(ringGeo, ringMat.clone());
    ring.material.color.set(0x8fd3ff);
    ring.position.copy(n).multiplyScalar(1.002);
    ring.quaternion.setFromUnitVectors(Z, n);
    earth.add(head, ring);
    const label = document.createElement("div");
    label.className = "earth-label earth-label-you";
    label.textContent = "You're here";
    labelsEl.appendChild(label);
    you = { name: label.textContent, lat: at.lat, lon: at.lon, val: null, head, ring, label, phase: 0 };
  }

  /**
   * Ask the browser where the visitor is, pin it, and turn to face it. On load
   * the turn is skipped if they've grabbed the globe while the browser asked;
   * the button always turns.
   */
  const findLabel = buttons.find.textContent;
  let grabbed = false;
  controls.addEventListener("start", () => (grabbed = true));
  function findMe(fromClick: boolean) {
    grabbed = false;
    if (!("geolocation" in navigator)) {
      buttons.find.hidden = true;
      return;
    }
    buttons.find.disabled = true;
    buttons.find.textContent = "Locating…";
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        if (signal.aborted) return;
        buttons.find.disabled = false;
        buttons.find.textContent = findLabel;
        buttons.find.removeAttribute("title");
        const home = { lat: coords.latitude, lon: coords.longitude };
        await texturesLoaded;
        if (signal.aborted) return;
        placeYou(home);
        if (signal.aborted || (!fromClick && grabbed)) return;
        // Stop other motion. The planet keeps the orientation the weather's
        // time gives it, so day and night over them are right; the camera
        // goes round the planet's axis instead, which reads as Earth turning.
        spin = false;
        press(buttons.spin, false);
        controls.autoRotate = false;
        press(buttons.orbit, false);
        const secs = reducedMotion ? 1e-3 : fromClick ? 2.2 : 3.2;
        const back = wrapAngle(-earth.rotation.y); // undo any Spin Earth turn
        if (Math.abs(back) > 1e-4) spinBy(back, secs);
        // Where they'll be with the planet in its daylight orientation;
        // read each frame so a later weather time is followed
        const at = () => latLonToVector(home.lat, home.lon, 1).applyQuaternion(earthGroup.quaternion);
        if (reducedMotion) {
          fly = null;
          camera.position.copy(at()).multiplyScalar(camera.position.length());
        } else {
          flyAlong(at, secs, true);
        }
      },
      (err) => {
        if (signal.aborted) return;
        console.warn("Geolocation failed:", err.code, err.message);
        buttons.find.disabled = false;
        if (err.code === err.PERMISSION_DENIED) {
          buttons.find.textContent = "Location blocked";
          buttons.find.title = "Allow location for this site in your browser's site settings, then try again.";
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          buttons.find.textContent = "Location unavailable";
          buttons.find.title =
            "Your device couldn't find a position. On a Mac, check that your browser is allowed in System Settings › Privacy & Security › Location Services.";
        } else {
          buttons.find.textContent = "Couldn't find you";
          buttons.find.title = "The request timed out. Try again.";
        }
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 }
    );
  }
  buttons.find.addEventListener("click", () => findMe(true), { signal });

  // Ask on load unless they've already said no; the button is there to retry
  const askOnLoad = () => !signal.aborted && findMe(false);
  if (navigator.permissions) {
    navigator.permissions
      .query({ name: "geolocation" })
      .then((status) => {
        if (status.state === "denied") {
          buttons.find.textContent = "Location blocked";
          buttons.find.title = "Allow location for this site in your browser's site settings, then try again.";
        } else {
          askOnLoad();
        }
      })
      .catch(askOnLoad);
  } else {
    askOnLoad();
  }

  // --- Weather layers, filled in once /api/weather answers
  let weather: WeatherGrid | null = null;
  const tempCanvas = document.createElement("canvas");
  tempCanvas.width = 720;
  tempCanvas.height = 360;
  const tempTexture = new CanvasTexture(tempCanvas);
  tempTexture.colorSpace = SRGBColorSpace;
  const tempMesh = new Mesh(
    new SphereGeometry(1.003, 96, 96),
    new MeshBasicMaterial({ map: tempTexture, transparent: true, opacity: 0.55, depthWrite: false })
  );
  tempMesh.visible = false;
  earth.add(tempMesh);

  const WW = small ? 1024 : 2048;
  const WH = WW / 2;
  const windCanvas = document.createElement("canvas");
  windCanvas.width = WW;
  windCanvas.height = WH;
  const wg = windCanvas.getContext("2d")!;
  const windTexture = new CanvasTexture(windCanvas);
  windTexture.colorSpace = SRGBColorSpace;
  windTexture.anisotropy = aniso;
  const windMesh = new Mesh(
    new SphereGeometry(1.012, 128, 128),
    new MeshBasicMaterial({
      map: windTexture,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    })
  );
  windMesh.visible = false;
  earth.add(windMesh);

  type Particle = { lat: number; lon: number; age: number };
  const spawn = (p: Particle): Particle => {
    p.lon = Math.random() * 360 - 180;
    p.lat = Math.asin(Math.random() * 2 - 1) / DEG;
    if (Math.abs(p.lat) > 80) p.lat *= 0.9;
    p.age = (Math.random() * 90) | 0;
    return p;
  };
  const particles: Particle[] = Array.from({ length: small ? 3500 : 7000 }, () =>
    spawn({ lat: 0, lon: 0, age: 0 })
  );
  // Speed thresholds (m/s) and trail colors
  const BUCKETS: [number, string][] = [
    [3, "rgba(120,190,255,.55)"],
    [7, "rgba(200,230,255,.75)"],
    [12, "rgba(255,255,255,.9)"],
    [99, "rgba(255,220,130,.95)"],
  ];
  const segments: number[][] = BUCKETS.map(() => []);

  function stepWind() {
    if (!weather) return;
    wg.globalCompositeOperation = "destination-out";
    wg.fillStyle = "rgba(0,0,0,.07)";
    wg.fillRect(0, 0, WW, WH);
    wg.globalCompositeOperation = "source-over";
    for (const s of segments) s.length = 0;
    for (const p of particles) {
      const u = sample(weather, "u", p.lat, p.lon);
      const v = sample(weather, "v", p.lat, p.lon);
      const speed = Math.hypot(u, v);
      const k = 0.045;
      const lat = p.lat + v * k;
      let lon = p.lon + (u * k) / Math.max(Math.cos(p.lat * DEG), 0.2);
      if (lon > 180) lon -= 360;
      if (lon < -180) lon += 360;
      const x0 = ((p.lon + 180) / 360) * WW;
      const y0 = ((90 - p.lat) / 180) * WH;
      const x1 = ((lon + 180) / 360) * WW;
      const y1 = ((90 - lat) / 180) * WH;
      if (Math.abs(x1 - x0) < WW / 4) {
        segments[BUCKETS.findIndex(([max]) => speed < max)].push(x0, y0, x1, y1);
      }
      p.lat = lat;
      p.lon = lon;
      if (--p.age < 0 || Math.abs(p.lat) > 84 || (speed < 0.3 && Math.random() < 0.05)) {
        spawn(p);
        p.age = (60 + Math.random() * 80) | 0;
      }
    }
    wg.lineWidth = small ? 1.2 : 1.6;
    wg.lineCap = "round";
    segments.forEach((a, b) => {
      wg.strokeStyle = BUCKETS[b][1];
      wg.beginPath();
      for (let i = 0; i < a.length; i += 4) {
        wg.moveTo(a[i], a[i + 1]);
        wg.lineTo(a[i + 2], a[i + 3]);
      }
      wg.stroke();
    });
    windTexture.needsUpdate = true;
  }

  function useWeather(w: WeatherGrid) {
    weather = w;
    sunLitAt(new Date(w.time));
    const g = tempCanvas.getContext("2d")!;
    const img = g.createImageData(720, 360);
    for (let y = 0; y < 360; y++) {
      for (let x = 0; x < 720; x++) {
        const c = tempColor(sample(w, "t", 90 - (y + 0.5) / 2, (x + 0.5) / 2 - 180));
        const i = (y * 720 + x) * 4;
        img.data[i] = c[0];
        img.data[i + 1] = c[1];
        img.data[i + 2] = c[2];
        img.data[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    tempTexture.needsUpdate = true;
    windMesh.visible = true;
    if (reducedMotion) for (let i = 0; i < 40; i++) stepWind();
    buttons.wind.disabled = buttons.temp.disabled = false;
    press(buttons.wind, true);
    wxTime.textContent = `Updated ${new Date(w.time).toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    })}`;
  }

  buttons.wind.disabled = buttons.temp.disabled = true;
  buttons.wind.addEventListener(
    "click",
    () => {
      windMesh.visible = !windMesh.visible;
      press(buttons.wind, windMesh.visible);
    },
    { signal }
  );
  buttons.temp.addEventListener(
    "click",
    () => {
      tempMesh.visible = !tempMesh.visible;
      press(buttons.temp, tempMesh.visible);
      tempKey.hidden = !tempMesh.visible;
      clouds.visible = !tempMesh.visible;
    },
    { signal }
  );

  wxTime.textContent = "Loading live weather…";
  fetch("/api/weather", { signal })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((w: WeatherGrid) => useWeather(w))
    .catch((e) => {
      if (signal.aborted) return;
      console.error(e);
      wxTime.textContent = "Live weather is unavailable right now.";
    });

  const compass = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  let lastProbe = 0;
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse" || e.buttons || !weather) {
        probe.hidden = true;
        return;
      }
      const now = performance.now();
      if (now - lastProbe < 40) return;
      lastProbe = now;
      const at = pick(e);
      if (!at) {
        probe.hidden = true;
        return;
      }
      const { lat, lon } = at;
      const t = sample(weather, "t", lat, lon);
      const u = sample(weather, "u", lat, lon);
      const v = sample(weather, "v", lat, lon);
      const from = ((Math.atan2(-u, -v) / DEG + 360) % 360) | 0;
      probe.textContent = `${Math.abs(lat).toFixed(1)}°${lat >= 0 ? "N" : "S"} ${Math.abs(lon).toFixed(1)}°${
        lon >= 0 ? "E" : "W"
      } · ${Math.round(t)}°C (${Math.round((t * 9) / 5 + 32)}°F) · wind ${Math.round(
        Math.hypot(u, v) * 3.6
      )} km/h from ${compass[Math.round(from / 45) % 8]}`;
      const r = root.getBoundingClientRect();
      probe.hidden = false;
      probe.style.transform = `translate(${e.clientX - r.left + 14}px, ${e.clientY - r.top + 14}px)`;
    },
    { signal }
  );
  canvas.addEventListener("pointerleave", () => (probe.hidden = true), { signal });

  // --- Sizing and the frame loop
  const resize = () => {
    const w = root.clientWidth;
    const h = root.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < h ? 60 : 45;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(root);
  resize();

  const tmp = new Vector3();
  const toCamera = new Vector3();
  const turn = new Quaternion();
  const noTurn = new Quaternion();
  const axis = new Vector3();
  const e1 = new Vector3();
  const e2 = new Vector3();
  function updateMarkers(time: number, dt: number) {
    if (fly) {
      fly.t = Math.min(fly.t + dt / fly.secs, 1);
      const e = easeInOut(fly.t);
      const dist = camera.position.length();
      const to = fly.to().normalize();
      // Round the axis: swing in longitude and tilt in latitude together
      axis.copy(UP).applyQuaternion(earthGroup.quaternion);
      e1.copy(fly.from).projectOnPlane(axis);
      if (fly.aroundAxis && e1.lengthSq() > 1e-6) {
        e1.normalize();
        e2.crossVectors(axis, e1);
        const fromLat = Math.asin(Math.min(1, Math.max(-1, fly.from.dot(axis))));
        const toLat = Math.asin(Math.min(1, Math.max(-1, to.dot(axis))));
        const lon = Math.atan2(to.dot(e2), to.dot(e1)) * e; // the short way round
        const lat = fromLat + (toLat - fromLat) * e;
        camera.position
          .copy(e1)
          .multiplyScalar(Math.cos(lon) * Math.cos(lat))
          .addScaledVector(e2, Math.sin(lon) * Math.cos(lat))
          .addScaledVector(axis, Math.sin(lat))
          .multiplyScalar(dist);
      } else {
        // Slerp rather than lerp, so a target on the far side doesn't cut through the planet
        turn.setFromUnitVectors(fly.from, to);
        turn.slerpQuaternions(noTurn, turn, e);
        camera.position.copy(fly.from).applyQuaternion(turn).multiplyScalar(dist);
      }
      if (fly.t >= 1) fly = null;
    }
    const w = root.clientWidth;
    const h = root.clientHeight;
    for (const p of you ? [...points, you] : points) {
      const s = 1 + ((time * 0.8 + p.phase!) % 1.6);
      p.ring!.scale.setScalar(s);
      p.ring!.material.opacity = Math.max(0, 0.9 - (s - 1) / 1.6);
      if (!p.label) continue;
      p.head!.getWorldPosition(tmp);
      toCamera.subVectors(camera.position, tmp).normalize();
      if (tmp.clone().normalize().dot(toCamera) < 0.12) {
        p.label.style.display = "none"; // around the back of the planet
        continue;
      }
      tmp.project(camera);
      p.label.style.display = "";
      p.label.style.transform = `translate(${((tmp.x + 1) / 2) * w + 8}px, ${((1 - tmp.y) / 2) * h - 10}px)`;
    }
  }

  const timer = new Timer();
  timer.connect(document); // Pauses while the tab is hidden, so there's no jump on return
  renderer.setAnimationLoop((time) => {
    timer.update(time);
    const dt = Math.min(timer.getDelta(), 0.1);
    if (spin) {
      earth.rotation.y += dt * 0.035;
      clouds.rotation.y += dt * 0.045;
    }
    stepTurn(dt);
    if (windMesh.visible && !reducedMotion) stepWind();
    updateMarkers(timer.getElapsed(), dt);
    controls.update();
    renderer.render(scene, camera);
  });

  return () => {
    abort.abort();
    ro.disconnect();
    renderer.setAnimationLoop(null);
    timer.dispose();
    controls.dispose();
    clearMarkers();
    scene.traverse((o) => {
      const m = o as Mesh;
      m.geometry?.dispose();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      for (const mat of mats) {
        for (const v of Object.values(mat)) if (v instanceof Texture) v.dispose();
        if (mat instanceof ShaderMaterial) {
          for (const u of Object.values(mat.uniforms)) if (u.value instanceof Texture) u.value.dispose();
        }
        mat.dispose();
      }
    });
    renderer.dispose();
  };
}
