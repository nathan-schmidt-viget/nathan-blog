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
  WebGLRenderer,
} from "three";

// How far the camera travels, in units of the photo's height
const MOUSE_X = 0.22;
const MOUSE_Y = 0.03;
const SCROLL_DROP = 0.16;
const SCROLL_DOLLY = 0.28;

// Nearness (1 / distance) of the point the camera orbits. Things beyond it
// drift one way and things in front of it the other.
const PIVOT = 0.3;

const NEAR = 0.1;
const FAR = 40;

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

  void main() {
    vUv = uv;
    float nearness = max(dot(texture2D(depthMap, uv).rg, channel), 0.04);
    vec2 ray = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
    vec3 world = vec3(ray, -1.0) / nearness;
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D photo;
  varying vec2 vUv;

  void main() {
    vec4 color = texture2D(photo, vUv);
    gl_FragColor = vec4(color.rgb * color.a, color.a);
  }
`;

export async function createScene({
  frame,
  poster,
  canvas,
}: {
  frame: HTMLElement;
  poster: HTMLImageElement;
  canvas: HTMLCanvasElement;
}): Promise<() => void> {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  const loader = new TextureLoader();
  const width =
    window.innerWidth < 768 || renderer.capabilities.maxTextureSize < 4096
      ? 2048
      : 4096;

  let textures: Texture[];
  try {
    textures = await Promise.all(
      [`mountains-${width}.webp`, `trees-${width}.webp`, "depth.png"].map(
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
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

  measure();
  showScene();
  wake();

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
