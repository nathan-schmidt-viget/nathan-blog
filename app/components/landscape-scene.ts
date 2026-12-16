import {
  LinearFilter,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Texture,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import type { TimeOfDay } from "app/utils/time-of-day";

// How far the camera travels, in units of the photo's height
const MOUSE_X = 0.22;
const MOUSE_Y = 0.03;
const SCROLL_DROP = 0.16;
const SCROLL_DOLLY = 0.28;

// Nearness (1 / distance) of the point the camera orbits. Things beyond it
// drift one way and things in front of it the other.
const PIVOT = 0.3;

const MAX_PIXEL_RATIO = 2;

// Widths the mountain and tree textures come in
const TEXTURE_WIDTHS = [1536, 2048, 3072, 4096];

const NEAR = 0.1;
const FAR = 40;

type Color = [red: number, green: number, blue: number];

/**
 * How each time of day lights the photo, which was taken around noon. The
 * colors are multiplied over it.
 */
type Lighting = {
  peaks: Color; // the high ground, first and last to catch the sun
  valley: Color;
  trees: Color;
  saturation: number;
  haze: Color;
  hazeAmount: number; // how far the haze covers the most distant ridges, 0-1
  // Flattens the layers to cut-outs in these colors. Only the brightest parts
  // of the photo still catch the light.
  cutout?: { mountains: Color; trees: Color };
};

const LIGHTING: Record<TimeOfDay, Lighting> = {
  sunrise: {
    peaks: [1.12, 0.84, 0.74],
    valley: [0.74, 0.7, 0.84],
    trees: [0.86, 0.74, 0.72],
    saturation: 0.95,
    haze: [0.86, 0.66, 0.64],
    hazeAmount: 0.2,
  },
  day: {
    peaks: [1, 1, 1],
    valley: [1, 1, 1],
    trees: [1, 1, 1],
    saturation: 1,
    haze: [0, 0, 0],
    hazeAmount: 0,
  },
  sunset: {
    peaks: [1.2, 0.62, 0.5],
    valley: [0.5, 0.36, 0.52],
    trees: [0.42, 0.3, 0.36],
    saturation: 0.9,
    haze: [0.56, 0.27, 0.36],
    hazeAmount: 0.35,
  },
  night: {
    peaks: [0.22, 0.29, 0.42],
    valley: [0.1, 0.14, 0.22],
    trees: [0.08, 0.11, 0.17],
    saturation: 0,
    haze: [0, 0, 0],
    hazeAmount: 0,
    cutout: { mountains: [0.015, 0.05, 0.13], trees: [0, 0, 0.02] },
  },
};

/**
 * Each layer is a grid pushed out to the photo's estimated depth. Vertices sit
 * along the original camera rays, so from the resting camera the scene lines up
 * exactly with the photo, and any movement reveals the relief.
 */
const vertexShader = /* glsl */ `
  uniform sampler2D depthMap;
  uniform vec2 channel;
  uniform float aspect;
  varying vec2 vUv;
  varying float vNearness;

  void main() {
    vUv = uv;
    float nearness = max(dot(texture2D(depthMap, uv).rg, channel), 0.04);
    vNearness = nearness;
    vec2 ray = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
    vec3 world = vec3(ray, -1.0) / nearness;
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D photo;
  uniform vec3 high;
  uniform vec3 low;
  uniform float saturation;
  uniform bool isCutout;
  uniform vec3 cutout;
  uniform vec3 haze;
  uniform float hazeAmount;
  varying vec2 vUv;
  varying float vNearness;

  void main() {
    vec4 color = texture2D(photo, vUv);
    float gray = dot(color.rgb, vec3(0.299, 0.587, 0.114));
    vec3 lit = mix(vec3(gray), color.rgb, saturation);
    if (isCutout) lit = vec3(smoothstep(0.55, 0.95, gray));
    lit *= mix(low, high, smoothstep(0.5, 0.78, vUv.y));
    if (isCutout) lit += cutout;
    lit = mix(lit, haze, hazeAmount * (1.0 - smoothstep(0.04, 0.4, vNearness)));
    gl_FragColor = vec4(lit * color.a, color.a);
  }
`;

/** The smallest texture that still looks sharp at the size the photo is shown */
function pickTextureWidth(photoWidth: number, maxTextureSize: number): number {
  const pixelRatio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
  // Falling up to 10% short isn't noticeable
  const needed = photoWidth * pixelRatio * 0.9;
  // Phones stop at 2048 to save data and memory
  const limit = Math.min(maxTextureSize, window.innerWidth < 768 ? 2048 : 4096);
  const widths = TEXTURE_WIDTHS.filter((width) => width <= limit);
  return widths.find((width) => width >= needed) ?? widths[widths.length - 1];
}

export async function createScene({
  frame,
  poster,
  canvas,
}: {
  frame: HTMLElement;
  poster: HTMLElement;
  canvas: HTMLCanvasElement;
}): Promise<() => void> {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  const loader = new TextureLoader();
  const width = pickTextureWidth(
    poster.getBoundingClientRect().width,
    renderer.capabilities.maxTextureSize
  );

  let textures: Texture[];
  try {
    textures = await Promise.all(
      [`mountains-${width}.webp`, `trees-${width}.webp`, "depth.webp"].map(
        (file) => loader.loadAsync(`/landscape/${file}`)
      )
    );
  } catch (error) {
    renderer.dispose();
    throw error;
  }

  const [mountains, trees, depthMap] = textures;
  depthMap.generateMipmaps = false;
  depthMap.minFilter = LinearFilter;
  mountains.anisotropy = trees.anisotropy = 4;

  const { width: photoWidth, height: photoHeight } =
    mountains.image as HTMLImageElement;
  const aspect = photoWidth / photoHeight;
  const scene = new Scene();
  const geometry = new PlaneGeometry(1, 1, 512, 128);
  const layers = [
    { photo: mountains, channel: new Vector2(1, 0) },
    { photo: trees, channel: new Vector2(0, 1) },
  ].map(({ photo, channel }, index) => {
    const material = new ShaderMaterial({
      uniforms: {
        photo: { value: photo },
        depthMap: { value: depthMap },
        channel: { value: channel },
        aspect: { value: aspect },
        high: { value: new Vector3() },
        low: { value: new Vector3() },
        saturation: { value: 1 },
        isCutout: { value: false },
        cutout: { value: new Vector3() },
        haze: { value: new Vector3() },
        hazeAmount: { value: 0 },
      },
      vertexShader,
      fragmentShader,
      transparent: true,
      premultipliedAlpha: true,
      depthTest: false,
      depthWrite: false,
    });
    const mesh = new Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = index;
    scene.add(mesh);
    return material;
  });

  function light() {
    const time = document.documentElement.dataset.time as TimeOfDay | undefined;
    const { peaks, valley, trees, saturation, haze, hazeAmount, cutout } =
      LIGHTING[time ?? "day"];
    layers.forEach(({ uniforms }, index) => {
      const isTrees = index === 1;
      uniforms.high.value.fromArray(isTrees ? trees : peaks);
      uniforms.low.value.fromArray(isTrees ? trees : valley);
      uniforms.saturation.value = saturation;
      uniforms.isCutout.value = Boolean(cutout);
      if (cutout) {
        uniforms.cutout.value.fromArray(
          isTrees ? cutout.trees : cutout.mountains
        );
      }
      uniforms.haze.value.fromArray(haze);
      uniforms.hazeAmount.value = isTrees ? 0 : hazeAmount;
    });
  }

  const camera = new PerspectiveCamera();
  camera.matrixAutoUpdate = false;

  // The slice of the photo in view at rest, measured from the still image so
  // the two always line up
  let rest = { left: 0, right: 0, top: 0, bottom: 0 };
  const target = { x: 0, y: 0, scroll: 0 };
  const current = { x: 0, y: 0, scroll: 0 };
  let frameId = 0;
  let lastTime = 0;
  let inView = true;

  function measure() {
    const box = frame.getBoundingClientRect();
    const photo = poster.getBoundingClientRect();
    if (!box.width || !photo.height) return;
    rest = {
      left: (box.left - photo.left) / photo.height - aspect / 2,
      right: (box.right - photo.left) / photo.height - aspect / 2,
      top: 0.5 - (box.top - photo.top) / photo.height,
      bottom: 0.5 - (box.bottom - photo.top) / photo.height,
    };
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
    renderer.setSize(box.width, box.height, false);
    readScroll();
    render();
  }

  function render() {
    const x = current.x * MOUSE_X;
    const y = current.y * MOUSE_Y - current.scroll * SCROLL_DROP;
    const dolly = current.scroll * SCROLL_DOLLY;

    camera.position.set(x, y, -dolly);
    camera.updateMatrix();
    camera.updateMatrixWorld(true);

    // An off-axis frustum keeps the pivot distance still in the frame while
    // the camera slides past it
    const shiftX = x * PIVOT;
    const shiftY = y * PIVOT;
    camera.projectionMatrix.makePerspective(
      (rest.left - shiftX) * NEAR,
      (rest.right - shiftX) * NEAR,
      (rest.top - shiftY) * NEAR,
      (rest.bottom - shiftY) * NEAR,
      NEAR,
      FAR
    );
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    renderer.render(scene, camera);
  }

  function tick(time: number) {
    const elapsed = Math.min(time - lastTime, 50);
    lastTime = time;
    const ease = 1 - Math.exp(-elapsed / 140);
    let moving = false;

    for (const key of ["x", "y", "scroll"] as const) {
      const gap = target[key] - current[key];
      if (Math.abs(gap) > 0.0005) {
        current[key] += gap * ease;
        moving = true;
      } else {
        current[key] = target[key];
      }
    }

    render();
    frameId = moving && inView ? requestAnimationFrame(tick) : 0;
  }

  function wake() {
    if (frameId || !inView) return;
    lastTime = performance.now();
    frameId = requestAnimationFrame(tick);
  }

  function readScroll() {
    const box = frame.getBoundingClientRect();
    const end = box.bottom + window.scrollY;
    target.scroll = Math.min(Math.max(window.scrollY / end, 0), 1);
  }

  function onScroll() {
    readScroll();
    wake();
  }

  function onPointerMove(event: PointerEvent) {
    if (event.pointerType === "touch") return;
    target.x = (event.clientX / window.innerWidth) * 2 - 1;
    target.y = 1 - (event.clientY / window.innerHeight) * 2;
    wake();
  }

  function onPointerLeave() {
    target.x = 0;
    target.y = 0;
    wake();
  }

  function showStill() {
    canvas.style.visibility = "";
    poster.style.visibility = "";
  }

  function showScene() {
    canvas.style.visibility = "visible";
    poster.style.visibility = "hidden";
  }

  function onContextRestored() {
    measure();
    showScene();
  }

  const resizeObserver = new ResizeObserver(measure);
  const viewObserver = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (inView) wake();
  });

  const timeObserver = new MutationObserver(() => {
    light();
    render();
  });

  light();
  measure();
  showScene();
  wake();

  timeObserver.observe(document.documentElement, {
    attributeFilter: ["data-time"],
  });

  resizeObserver.observe(frame);
  viewObserver.observe(frame);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onPointerLeave);
  canvas.addEventListener("webglcontextlost", showStill);
  canvas.addEventListener("webglcontextrestored", onContextRestored);

  return () => {
    cancelAnimationFrame(frameId);
    resizeObserver.disconnect();
    viewObserver.disconnect();
    timeObserver.disconnect();
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("pointermove", onPointerMove);
    document.documentElement.removeEventListener(
      "pointerleave",
      onPointerLeave
    );
    canvas.removeEventListener("webglcontextlost", showStill);
    canvas.removeEventListener("webglcontextrestored", onContextRestored);
    showStill();
    layers.forEach((material) => material.dispose());
    textures.forEach((texture) => texture.dispose());
    geometry.dispose();
    renderer.dispose();
  };
}
