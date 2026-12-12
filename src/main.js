import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import './style.css';

const whatsappNumber = '34624010211';
function makeWhatsApp(message) { return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`; }
document.querySelector('#custom-whatsapp').href = makeWhatsApp('Hola, me gustaría consultar un trabajo personalizado de impresión 3D.');
document.querySelector('#review-whatsapp').href = makeWhatsApp('Hola, me gustaría compartir mi opinión sobre una pieza que he encargado.');
document.querySelectorAll('[data-consult]').forEach(link => {
  link.href = makeWhatsApp(`Hola, me gustaría consultar el trabajo «${link.dataset.consult}».`);
});

const exampleFiles = import.meta.glob('./ejemplos/*.{png,jpg,jpeg,webp,avif}', {
  eager: true,
  query: '?url',
  import: 'default',
});
const examplesCarousel = document.querySelector('#examples-carousel');
const examples = Object.entries(exampleFiles)
  .sort(([left], [right]) => left.localeCompare(right, 'es', { numeric: true, sensitivity: 'base' }))
  .map(([path, src]) => ({
    src,
    name: decodeURIComponent(path.split('/').pop().replace(/\.[^.]+$/, ''))
      .replace(/^\d+[\s._-]*/, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
  }));
if (examples.length) {
  examplesCarousel.innerHTML = examples.map(({ src, name }) => `
    <figure class="example-card">
      <img src="${src}" alt="${name}" loading="lazy" draggable="false">
    </figure>`).join('');
  examplesCarousel.querySelectorAll('.example-card img').forEach(image => {
    const setCardRatio = () => {
      if (image.naturalWidth && image.naturalHeight) {
        image.closest('.example-card').style.setProperty('--image-ratio', image.naturalWidth / image.naturalHeight);
      }
    };
    image.addEventListener('load', setCardRatio);
    setCardRatio();
  });
} else {
  examplesCarousel.innerHTML = '<p class="examples-empty">Añade imágenes a <code>src/ejemplos</code> para mostrarlas aquí.</p>';
}
const examplesDialog = document.querySelector('#examples-dialog');
const examplesDialogImage = document.querySelector('#examples-dialog-image');
let carouselPointerId = null;
let carouselStartX = 0;
let carouselStartScroll = 0;
let carouselDragged = false;
examplesCarousel.addEventListener('pointerdown', event => {
  if (event.button !== 0 || event.pointerType !== 'mouse') return;
  carouselPointerId = event.pointerId;
  carouselStartX = event.clientX;
  carouselStartScroll = examplesCarousel.scrollLeft;
  carouselDragged = false;
  examplesCarousel.setPointerCapture(event.pointerId);
});
examplesCarousel.addEventListener('pointermove', event => {
  if (event.pointerId !== carouselPointerId) return;
  const distance = event.clientX - carouselStartX;
  if (Math.abs(distance) < 5) return;
  carouselDragged = true;
  examplesCarousel.classList.add('is-dragging');
  examplesCarousel.scrollLeft = carouselStartScroll - distance;
});
function finishExamplesDrag(event) {
  if (event.pointerId !== carouselPointerId) return;
  carouselPointerId = null;
  examplesCarousel.classList.remove('is-dragging');
  if (carouselDragged) window.setTimeout(() => { carouselDragged = false; }, 0);
}
examplesCarousel.addEventListener('pointerup', finishExamplesDrag);
examplesCarousel.addEventListener('pointercancel', finishExamplesDrag);
examplesCarousel.addEventListener('click', event => {
  if (carouselDragged) {
    event.preventDefault();
    event.stopPropagation();
    carouselDragged = false;
    return;
  }
  const card = event.target.closest('.example-card');
  if (!card) return;
  const image = card.querySelector('img');
  examplesDialogImage.src = image.src;
  examplesDialogImage.alt = image.alt;
  examplesDialog.showModal();
});
document.querySelector('#examples-dialog-close').addEventListener('click', () => examplesDialog.close());
examplesDialog.addEventListener('click', event => {
  if (event.target === examplesDialog) examplesDialog.close();
});
document.querySelector('#examples-prev').addEventListener('click', () => {
  examplesCarousel.scrollBy({ left: -examplesCarousel.clientWidth * 0.8, behavior: 'smooth' });
});
document.querySelector('#examples-next').addEventListener('click', () => {
  examplesCarousel.scrollBy({ left: examplesCarousel.clientWidth * 0.8, behavior: 'smooth' });
});

const mediaBase = `${import.meta.env.BASE_URL}cuadros/`;
const viewer = document.querySelector('#three-viewer');
const viewerStatus = document.querySelector('#viewer-status');
const viewerHint = document.querySelector('#viewer-hint');
const resetView = document.querySelector('#reset-view');
const video = document.querySelector('#cuadro-video');
const videoStatus = document.querySelector('#video-status');
const photo = document.querySelector('#cuadro-photo');
const photoStatus = document.querySelector('#photo-status');

photo.addEventListener('load', () => {
  photo.hidden = false;
  photoStatus.hidden = true;
});
photo.addEventListener('error', () => {
  photoStatus.textContent = 'Foto no disponible';
});
photo.src = `${mediaBase}foto.jpg`;

video.addEventListener('loadedmetadata', () => {
  video.hidden = false;
  videoStatus.hidden = true;
});
video.addEventListener('error', () => {
  video.hidden = true;
  videoStatus.hidden = false;
  videoStatus.textContent = 'El vídeo aún no está disponible.';
});
video.src = `${mediaBase}cuadro.mp4`;

async function loadViewer() {
  let geometry;
  try {
    const response = await fetch(`${mediaBase}cuadro.stl`);
    if (!response.ok || response.headers.get('content-type')?.includes('text/html')) {
      viewerStatus.textContent = 'El modelo 3D aún no está disponible.';
      return;
    }

    geometry = new STLLoader().parse(await response.arrayBuffer());
    if (!geometry.getAttribute('position')?.count) {
      throw new Error('El STL no contiene caras.');
    }

    geometry.center();
    geometry.computeBoundingSphere();
    if (!Number.isFinite(geometry.boundingSphere.radius) || geometry.boundingSphere.radius <= 0) {
      throw new Error('Las dimensiones del STL no son válidas.');
    }
    geometry.scale(1 / geometry.boundingSphere.radius, 1 / geometry.boundingSphere.radius, 1 / geometry.boundingSphere.radius);
  } catch {
    geometry?.dispose();
    viewerStatus.textContent = 'No se ha podido cargar el modelo 3D.';
    return;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    geometry.dispose();
    viewerStatus.textContent = 'El visor 3D no está disponible en este navegador.';
    return;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.01, 100);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.domElement.setAttribute('aria-label', 'Modelo 3D del cuadro');
  renderer.domElement.setAttribute('role', 'img');
  viewer.append(renderer.domElement);

  const material = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.75,
    side: THREE.DoubleSide,
  });
  const cuadro = new THREE.Mesh(geometry, material);
  // El relieve del STL está en -Y y la parte superior apunta hacia +Z.
  cuadro.rotation.x = -Math.PI / 2;
  scene.add(cuadro);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x777777, 1.5));

  const key = new THREE.DirectionalLight(0xffffff, 1.9);
  key.position.set(3, 5, 6);
  scene.add(key);

  const modelSize = geometry.boundingBox.getSize(new THREE.Vector3());

  function render() {
    renderer.render(scene, camera);
  }

  function resizeViewer() {
    const { clientWidth: width, clientHeight: height } = viewer;
    if (!width || !height) return;

    camera.aspect = width / height;
    const verticalSlope = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const horizontalSlope = verticalSlope * camera.aspect;
    const distance = Math.max(modelSize.x / horizontalSlope, modelSize.z / verticalSlope) * 0.62
      + modelSize.y / 2;
    controls.minDistance = 1.2;
    controls.maxDistance = distance * 3;
    camera.position.set(0, 0, distance);
    camera.updateProjectionMatrix();
    controls.update();
    controls.saveState();
    renderer.setSize(width, height, false);
    render();
  }

  controls.addEventListener('change', render);
  resetView.addEventListener('click', () => controls.reset());
  new ResizeObserver(resizeViewer).observe(viewer);
  resizeViewer();

  viewerStatus.hidden = true;
  viewerHint.hidden = false;
  resetView.disabled = false;
}

loadViewer();
