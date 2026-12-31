const container = document.getElementById('canvasContainer');
const countdownText = document.getElementById('countdownText');
const toastMsg = document.getElementById('toastMsg');
const soundToggle = document.getElementById('soundToggle');
const openSurpriseBtn = document.getElementById('openSurpriseBtn');
const surpriseModal = document.getElementById('surpriseModal');
const closeModalBtn = document.getElementById('closeModalBtn');
const okGiftBtn = document.getElementById('okGiftBtn');

const santaDialog = document.getElementById('santaDialog');
const santaLine = document.getElementById('santaLine');
const santaChoices = document.getElementById('santaChoices');
const btnWhereGift = document.getElementById('btnWhereGift');
const btnJoke = document.getElementById('btnJoke');
const btnPickGift = document.getElementById('btnPickGift');
// --- KAPI ŞİFRESİ VE GİZLİ MESAJ AYARI (BURADAN ÖZELLEŞTİREBİLİRSİN) ---
const DOOR_PASSWORD = '193725'; // Kapı şifresi
const DOOR_HINT = '💡 İpucu: Ekran kilidimi açan 6 rakam 😊😊';
const DOOR_SECRET_MESSAGE =
  "Bu kapıyı açabildiğine göre bazı şeyler hâlâ yerli yerinde. 2026'da kalbini yoran ne varsa geride kalsın, yüzünü güldüren her şey çoğalsın. İyi seneler.";

const backToRoomBtn = document.getElementById('backToRoomBtn');

const doorModal = document.getElementById('doorModal');
const doorModalCard = document.getElementById('doorModalCard');
const closeDoorModalBtn = document.getElementById('closeDoorModalBtn');
const doorHintText = document.getElementById('doorHintText');
const doorPassInput = document.getElementById('doorPassInput');
const doorErrorMsg = document.getElementById('doorErrorMsg');
const unlockDoorBtn = document.getElementById('unlockDoorBtn');
const doorLockArea = document.getElementById('doorLockArea');
const doorSecretArea = document.getElementById('doorSecretArea');
const doorSecretMsg = document.getElementById('doorSecretMsg');
const doorModalTitle = document.getElementById('doorModalTitle');

const modalBadge = document.querySelector('.modal-badge');
const modalYear = document.querySelector('.modal-year');
const modalText = document.querySelector('.modal-text');

let soundEnabled = true;
let sceneState = 'WAITING'; // WAITING | SANTA_OUT | DIALOGUE | GIFT_PICK
let fireLit = true;
let discoMode = false;
let treeCrazyUntil = 0;
let shakeUntil = 0;
let lastJokeIndex = -1;

const santaJokes = [
  '❄️ 2026’nın bütün dertlerini bacada bıraktım, artık kimin bacasıysa geçmiş olsun.',
  '🎁 Bana "hediye getir" dediler, ben de kendimi getirdim. Beğenemedin mi?',
  '💸 Ekonomik kriz geyikleri de vurdu, bu sene tek beygirli kızağa geçtik.',
  '🦌 Geyikler grevde, buraya kadar navigasyonla dolmuşa binip geldim.',
  '☕ Süt ve kurabiye bırakmışsınız ama şekersiz çay yok mu kral?',
  '📱 TikTok hikayesinden görüp gelenlere özel indirimli boş kutu veriyoruz.',
  '🎄 Ağaca baktım da... benden çok ışık yakıyor maşallah, elektrik faturasını kim ödüyor?',
  '🔥 Şömineyi söndürmeden niye çağırıyorsunuz, az kalsın tandır oluyorduk!',
  '⏳ 2027’ye girince hayatın değişmeyecek ama en azından takvim değişiyor.'
];

const fortunes = [
  '🔥 Şömine başında sıcacık, huzur dolu bir 2027 seni bekliyor!',
  '🎄 Köşedeki ağacın yıldızı gibi parlayacağın bir yıl olacak!',
  '💸 2027’de bereketin hiç eksik olmayacak, sürpriz kazançlar kapıda!',
  '✈️ Yeni yılda doğayla iç içe unutulmaz bir tatil yapacaksın.',
  '💘 Kalbini ısıtacak çok özel biriyle yolların kesişebilir!'
];

function playChime(freq = 660) {
  if (!soundEnabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const audioCtx = new AudioCtx();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.35, audioCtx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.32);
  } catch (_) {}
}

// --- ORTAM YANSIMA HARİTASI (Akşam / Gece İç Mekan Kontrastı) ---
function createWarmRoomEnvMap() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#22283a');
  grad.addColorStop(0.45, '#6b5344');
  grad.addColorStop(0.55, '#3b2517');
  grad.addColorStop(1, '#120b08');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  const glow = ctx.createRadialGradient(140, 145, 6, 140, 145, 85);
  glow.addColorStop(0, 'rgba(255, 150, 65, 0.9)');
  glow.addColorStop(1, 'rgba(255, 150, 65, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(55, 60, 170, 170);

  const cool = ctx.createRadialGradient(390, 110, 6, 390, 110, 90);
  cool.addColorStop(0, 'rgba(110, 150, 210, 0.45)');
  cool.addColorStop(1, 'rgba(110, 150, 210, 0)');
  ctx.fillStyle = cool;
  ctx.fillRect(300, 20, 180, 180);

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

// --- YUVARLATILMIŞ KUTU ---
function createRoundedBox(w, h, d, radius = 0.03) {
  const shape = new THREE.Shape();
  const x = -w / 2 + radius;
  const y = -h / 2 + radius;
  const rw = w - radius * 2;
  const rh = h - radius * 2;
  shape.moveTo(x, y - radius);
  shape.lineTo(x + rw, y - radius);
  shape.quadraticCurveTo(x + rw + radius, y - radius, x + rw + radius, y);
  shape.lineTo(x + rw + radius, y + rh);
  shape.quadraticCurveTo(x + rw + radius, y + rh + radius, x + rw, y + rh + radius);
  shape.lineTo(x, y + rh + radius);
  shape.quadraticCurveTo(x - radius, y + rh + radius, x - radius, y + rh);
  shape.lineTo(x - radius, y);
  shape.quadraticCurveTo(x - radius, y - radius, x, y - radius);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: d - radius * 2,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: radius,
    bevelThickness: radius
  });
  geo.center();
  return geo;
}

// --- GERÇEK ÇAM DALI İĞNE YAPRAK DOKUSU ---
function createPineBranchTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  ctx.strokeStyle = '#361f11';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(128, 250);
  ctx.quadraticCurveTo(126, 130, 128, 18);
  ctx.stroke();

  for (let i = 0; i < 440; i++) {
    const t = Math.random();
    const y = 240 - t * 215;
    const spread = (1 - t * 0.55) * 95;
    const side = Math.random() < 0.5 ? -1 : 1;
    const len = 18 + Math.random() * 28;
    const angle = side * (0.45 + Math.random() * 0.85);
    const g = 52 + Math.floor(Math.random() * 44);
    ctx.strokeStyle = `rgb(${Math.floor(g * 0.3)}, ${g}, ${Math.floor(g * 0.42)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(128, y);
    ctx.lineTo(128 + Math.sin(angle) * Math.min(len, spread), y - Math.cos(angle) * len * 0.75);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function createShadowBlobTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function createCornerAOTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, 'rgba(12, 7, 4, 0.48)');
  grad.addColorStop(1, 'rgba(12, 7, 4, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 64);
  return new THREE.CanvasTexture(c);
}

// --- YÜKSEK ÇÖZÜNÜRLÜKLÜ DOKULAR ---
function createWoodFloorTextures() {
  const c = document.createElement('canvas');
  const b = document.createElement('canvas');
  c.width = b.width = 512;
  c.height = b.height = 512;
  const ctx = c.getContext('2d');
  const btx = b.getContext('2d');
  ctx.fillStyle = '#3d2213';
  ctx.fillRect(0, 0, 512, 512);
  btx.fillStyle = '#888';
  btx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  for (let y = 0; y < 512; y += plankH) {
    const shift = ((y / plankH) % 2) * 128;
    for (let x = -128; x < 512; x += 256) {
      const shade = 48 + ((x * 7 + y * 13) & 14);
      ctx.fillStyle = `rgb(${shade + 22}, ${Math.floor(shade * 0.58)}, ${Math.floor(shade * 0.34)})`;
      ctx.fillRect(x + shift + 2, y + 2, 252, plankH - 3);
      ctx.strokeStyle = 'rgba(16, 7, 3, 0.28)';
      ctx.lineWidth = 1;
      for (let g = 0; g < 6; g++) {
        ctx.beginPath();
        const gy = y + 8 + g * 9;
        ctx.moveTo(x + shift + 4, gy);
        ctx.bezierCurveTo(x + shift + 80, gy + 3, x + shift + 170, gy - 3, x + shift + 250, gy);
        ctx.stroke();
      }
      btx.strokeStyle = '#222';
      btx.lineWidth = 3;
      btx.strokeRect(x + shift, y, 256, plankH);
    }
  }
  const map = new THREE.CanvasTexture(c);
  const bump = new THREE.CanvasTexture(b);
  map.encoding = THREE.sRGBEncoding;
  [map, bump].forEach((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3.5, 3.5);
  });
  return { map, bump };
}

function createPlasterBump() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(512, 512);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 115 + Math.random() * 28;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  return tex;
}

// Yüksek Çözünürlüklü İnce Dokuma Ekose Kumaş + Bump Map
function createPlaidTextures() {
  const c = document.createElement('canvas');
  const b = document.createElement('canvas');
  c.width = b.width = 512;
  c.height = b.height = 512;
  const ctx = c.getContext('2d');
  const btx = b.getContext('2d');

  ctx.fillStyle = '#e5dfd4';
  ctx.fillRect(0, 0, 512, 512);
  btx.fillStyle = '#808080';
  btx.fillRect(0, 0, 512, 512);

  // İnce ekose şeritler
  ctx.fillStyle = 'rgba(22, 22, 25, 0.88)';
  for (let i = 0; i < 512; i += 48) {
    ctx.fillRect(i, 0, 20, 512);
    ctx.fillRect(0, i, 512, 20);
  }
  ctx.fillStyle = 'rgba(90, 88, 84, 0.35)';
  for (let i = 24; i < 512; i += 48) {
    ctx.fillRect(i, 0, 4, 512);
    ctx.fillRect(0, i, 512, 4);
  }

  // İnce yün dokuma lifleri
  for (let i = 0; i < 512; i += 3) {
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fillRect(i, 0, 1, 512);
    ctx.fillRect(0, i, 512, 1);
    btx.fillStyle = i % 6 === 0 ? '#a8a8a8' : '#646464';
    btx.fillRect(i, 0, 1, 512);
    btx.fillRect(0, i, 512, 1);
  }

  const map = new THREE.CanvasTexture(c);
  const bump = new THREE.CanvasTexture(b);
  map.encoding = THREE.sRGBEncoding;
  [map, bump].forEach((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1.6, 1.6);
  });
  return { map, bump };
}

// Yumuşak Dokunmuş Yün Halı + Bump Map
function createRugTextures() {
  const c = document.createElement('canvas');
  const b = document.createElement('canvas');
  c.width = b.width = 1024;
  c.height = b.height = 1024;
  const ctx = c.getContext('2d');
  const btx = b.getContext('2d');

  const grad = ctx.createRadialGradient(512, 512, 80, 512, 512, 700);
  grad.addColorStop(0, '#8c0d19');
  grad.addColorStop(1, '#5e060e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  ctx.strokeStyle = 'rgba(196, 150, 56, 0.72)';
  ctx.lineWidth = 10;
  ctx.strokeRect(26, 26, 972, 972);

  // Yumuşak dokuma köşe çiçekleri (keskin yapıştırma değil, yarı saydam katmanlı)
  [
    [130, 130],
    [894, 130],
    [130, 894],
    [894, 894]
  ].forEach(([cx, cy]) => {
    ctx.save();
    ctx.globalAlpha = 0.78;
    for (let a = 0; a < 8; a++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((a * Math.PI) / 4);
      ctx.fillStyle = a % 2 === 0 ? '#275431' : '#1b3d22';
      ctx.beginPath();
      ctx.ellipse(50, 0, 44, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (let a = 0; a < 6; a++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((a * Math.PI) / 3);
      ctx.fillStyle = a % 2 === 0 ? '#cfa042' : '#b82525';
      ctx.beginPath();
      ctx.ellipse(26, 0, 26, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  });

  // Yoğun yün hav dokusu
  btx.fillStyle = '#808080';
  btx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 18000; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,220,200,0.03)';
    ctx.fillRect(x, y, 3, 3);
    btx.fillStyle = i % 2 === 0 ? '#a8a8a8' : '#585858';
    btx.fillRect(x, y, 3, 3);
  }

  const map = new THREE.CanvasTexture(c);
  const bump = new THREE.CanvasTexture(b);
  map.encoding = THREE.sRGBEncoding;
  return { map, bump };
}

function createBrickTextures() {
  const c = document.createElement('canvas');
  const b = document.createElement('canvas');
  c.width = b.width = 256;
  c.height = b.height = 256;
  const ctx = c.getContext('2d');
  const btx = b.getContext('2d');
  ctx.fillStyle = '#4e443e';
  ctx.fillRect(0, 0, 256, 256);
  btx.fillStyle = '#222';
  btx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 24) {
    const offset = (y / 24) % 2 === 0 ? 0 : 24;
    for (let x = -24; x < 256; x += 48) {
      const r = 128 + ((x * 3 + y * 5) % 26);
      const g = 82 + ((x + y) % 16);
      const bl = 65 + ((x * 2) % 12);
      ctx.fillStyle = `rgb(${r},${g},${bl})`;
      ctx.fillRect(x + offset + 2, y + 2, 44, 20);
      btx.fillStyle = '#ddd';
      btx.fillRect(x + offset + 2, y + 2, 44, 20);
    }
  }
  const map = new THREE.CanvasTexture(c);
  const bump = new THREE.CanvasTexture(b);
  map.encoding = THREE.sRGBEncoding;
  [map, bump].forEach((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 2);
  });
  return { map, bump };
}

function createPaintingTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 340;
  const ctx = c.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, 240);
  sky.addColorStop(0, '#182432');
  sky.addColorStop(1, '#6e5245');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 340);

  ctx.fillStyle = '#2b3b4a';
  ctx.beginPath();
  ctx.moveTo(0, 240);
  ctx.lineTo(130, 110);
  ctx.lineTo(260, 210);
  ctx.lineTo(390, 95);
  ctx.lineTo(512, 220);
  ctx.lineTo(512, 340);
  ctx.lineTo(0, 340);
  ctx.fill();

  ctx.fillStyle = '#d4dde6';
  ctx.fillRect(0, 235, 512, 105);

  ctx.fillStyle = '#182820';
  for (let x = 20; x < 500; x += 45) {
    const h = 45 + (x % 35);
    ctx.beginPath();
    ctx.moveTo(x, 245);
    ctx.lineTo(x + 14, 245 - h);
    ctx.lineTo(x + 28, 245);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

// --- 3D SAHNE & KAMERA (PARALLAX + YUMUŞAK ZOOM) ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0d0807);
scene.environment = createWarmRoomEnvMap();

const baseCamPos = new THREE.Vector3(4.35, 1.82, 4.55);
const baseLookAt = new THREE.Vector3(-0.1, 1.25, -0.85);
const zoomCamPos = new THREE.Vector3(-0.35, 1.05, 0.45);
const zoomLookAt = new THREE.Vector3(-2.12, 0.28, -1.68);

let isZoomedIn = false;
let mouseParallax = { x: 0, y: 0 };
const currentLookAt = baseLookAt.clone();

function getResponsiveFov() {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  return aspect < 1.35 ? 56 : 48;
}

const camera = new THREE.PerspectiveCamera(
  getResponsiveFov(),
  window.innerWidth / window.innerHeight,
  0.1,
  40
);
camera.position.copy(baseCamPos);
camera.lookAt(baseLookAt);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.98;
container.appendChild(renderer.domElement);

// --- AKŞAM KONTRASTI & SICAK-SOĞUK IŞIK DENGESİ ---
const hemiLight = new THREE.HemisphereLight(0x9eb8de, 0x26160e, 0.22);
scene.add(hemiLight);

// Soğuk akşam pencere/ay dolgu ışığı (sağ-üstten lacivert/mavi ton)
const coolFillLight = new THREE.DirectionalLight(0x6b92cc, 0.42);
coolFillLight.position.set(4.5, 3.8, 3.2);
scene.add(coolFillLight);

// Yumuşak tavan sıcak ışığı (düşük şiddette ki şömine ve ağaç parlasın)
const roomKeyLight = new THREE.SpotLight(0xffd2a6, 0.62, 16, Math.PI / 2.2, 0.85, 1.4);
roomKeyLight.position.set(2.2, 4.2, 2.5);
roomKeyLight.castShadow = true;
roomKeyLight.shadow.mapSize.set(2048, 2048);
roomKeyLight.shadow.bias = -0.0006;
roomKeyLight.shadow.normalBias = 0.02;
roomKeyLight.shadow.radius = 4;
scene.add(roomKeyLight);

const fireLight = new THREE.PointLight(0xff721c, 3.4, 9.5, 1.6);
fireLight.position.set(-2.35, 0.58, -0.15);
fireLight.castShadow = true;
fireLight.shadow.mapSize.set(1024, 1024);
fireLight.shadow.bias = -0.0006;
fireLight.shadow.radius = 4;
scene.add(fireLight);

// --- MALZEMELER ---
const floorTex = createWoodFloorTextures();
const plasterBump = createPlasterBump();
const brickTex = createBrickTextures();
const plaidTex = createPlaidTextures();
const rugTex = createRugTextures();
const pineBranchTex = createPineBranchTexture();
const shadowBlobTex = createShadowBlobTexture();
const cornerAOTex = createCornerAOTexture();

const floorMat = new THREE.MeshStandardMaterial({
  map: floorTex.map,
  bumpMap: floorTex.bump,
  bumpScale: 0.015,
  roughness: 0.44,
  metalness: 0.06
});

const wallMat = new THREE.MeshStandardMaterial({
  color: 0xd9cbbd,
  bumpMap: plasterBump,
  bumpScale: 0.012,
  roughness: 0.94
});

const whiteWoodMat = new THREE.MeshStandardMaterial({
  color: 0xede8de,
  roughness: 0.48,
  metalness: 0.04
});

const darkBeamMat = new THREE.MeshStandardMaterial({
  color: 0x381f12,
  roughness: 0.78,
  metalness: 0.05
});

const pineCardMat = new THREE.MeshStandardMaterial({
  map: pineBranchTex,
  alphaTest: 0.35,
  side: THREE.DoubleSide,
  roughness: 0.85
});

function addContactShadow(x, z, sx, sz) {
  const s = new THREE.Mesh(
    new THREE.PlaneGeometry(sx, sz),
    new THREE.MeshBasicMaterial({ map: shadowBlobTex, transparent: true, depthWrite: false })
  );
  s.rotation.x = -Math.PI / 2;
  s.position.set(x, 0.022, z);
  scene.add(s);
}

// --- ODA ---
const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), floorMat);
floor.rotation.x = -Math.PI / 2;
floor.position.set(0.5, 0, 0.5);
floor.receiveShadow = true;
scene.add(floor);

const rug = new THREE.Mesh(
  new THREE.BoxGeometry(4.3, 0.016, 4.3),
  new THREE.MeshStandardMaterial({
    map: rugTex.map,
    bumpMap: rugTex.bump,
    bumpScale: 0.012,
    roughness: 0.98
  })
);
rug.position.set(0.4, 0.008, 0.55);
rug.receiveShadow = true;
scene.add(rug);

const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4.6, 10.5), wallMat);
leftWall.position.set(-3.2, 2.3, 1.5);
leftWall.receiveShadow = true;
scene.add(leftWall);

// Sağ duvar kapı boşluğu bırakılarak 3 parçaya bölündü (x = 2.75, genişlik 1.0 kapı açıklığı)
const rightWallLeft = new THREE.Mesh(new THREE.BoxGeometry(6.0, 4.6, 0.2), wallMat);
rightWallLeft.position.set(-0.75, 2.3, -3.2);
rightWallLeft.receiveShadow = true;
const rightWallRight = new THREE.Mesh(new THREE.BoxGeometry(3.5, 4.6, 0.2), wallMat);
rightWallRight.position.set(5.0, 2.3, -3.2);
rightWallRight.receiveShadow = true;
const rightWallTop = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.34, 0.2), wallMat);
rightWallTop.position.set(2.75, 3.43, -3.2);
scene.add(rightWallLeft, rightWallRight, rightWallTop);

// Duvar Köşe Ambient Occlusion (Derinlik Gölgesi)
const aoMat = new THREE.MeshBasicMaterial({ map: cornerAOTex, transparent: true, depthWrite: false });
const cornerAO1 = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 4.4), aoMat);
cornerAO1.position.set(-3.09, 2.2, -2.72);
cornerAO1.rotation.y = Math.PI / 2;
const cornerAO2 = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 4.4), aoMat);
cornerAO2.position.set(-2.72, 2.2, -3.09);
scene.add(cornerAO1, cornerAO2);

const baseL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 10.5), whiteWoodMat);
baseL.position.set(-3.18, 0.1, 1.5);
const baseRL = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.2, 0.24), whiteWoodMat);
baseRL.position.set(-0.75, 0.1, -3.18);
const baseRR = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.2, 0.24), whiteWoodMat);
baseRR.position.set(5.0, 0.1, -3.18);
scene.add(baseL, baseRL, baseRR);

const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), wallMat);
ceiling.rotation.x = Math.PI / 2;
ceiling.position.set(0.5, 4.5, 0.5);
scene.add(ceiling);

[
  [-2.95, 4.35, 1.5, 0.34, 0.32, 10.5],
  [-0.1, 4.35, 1.5, 0.34, 0.32, 10.5],
  [1.5, 4.35, -2.95, 10.5, 0.32, 0.34],
  [1.5, 4.35, -0.1, 10.5, 0.32, 0.34]
].forEach(([x, y, z, w, h, d]) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), darkBeamMat);
  b.position.set(x, y, z);
  b.castShadow = true;
  scene.add(b);
});

// Tavan Kenarı Çam Girlandı & Kırmızı Fenerler
const lanternLights = [];
function addGarlandWall(isLeft) {
  for (let i = 0; i < 30; i++) {
    const t = i / 29;
    const pos = -3.05 + t * 6.8;
    const sag = Math.abs(Math.sin(t * Math.PI * 3)) * 0.2;
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.36), pineCardMat);
    card.rotation.z = Math.PI / 2 + (i % 2 === 0 ? 0.2 : -0.2);
    card.rotation.y = isLeft ? Math.PI / 2 : 0;
    card.position.set(isLeft ? -2.96 : pos, 4.05 - sag, isLeft ? pos : -2.96);
    scene.add(card);
  }

  [-1.2, 1.6].forEach((offset) => {
    const lGrp = new THREE.Group();
    lGrp.position.set(isLeft ? -2.9 : offset, 3.55, isLeft ? offset : -2.9);

    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.4), darkBeamMat);
    cord.position.y = 0.25;

    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.2, 16),
      new THREE.MeshStandardMaterial({
        color: 0xc92222,
        emissive: 0xff2211,
        emissiveIntensity: 1.7,
        roughness: 0.15
      })
    );
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.07, 16), darkBeamMat);
    cap.position.y = 0.13;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.025, 16), darkBeamMat);
    base.position.y = -0.11;

    const pt = new THREE.PointLight(0xff3822, 0.75, 3.8, 1.8);
    lGrp.add(cord, glass, cap, base, pt);
    scene.add(lGrp);
    lanternLights.push(pt);
  });
}
addGarlandWall(true);
addGarlandWall(false);

const interactables = [];

// --- 1. SOL DUVAR: ŞÖMİNE, HARLANMIŞ KÖMÜR, ATEŞ, ODUN SEPETİ, MUMLAR, ÇORAPLAR ---
const fpGroup = new THREE.Group();
fpGroup.position.set(-2.75, 0, -0.15);
fpGroup.rotation.y = Math.PI / 2;

const hearthSlab = new THREE.Mesh(
  createRoundedBox(2.78, 0.08, 0.98, 0.02),
  new THREE.MeshStandardMaterial({ color: 0x5c504b, roughness: 0.65 })
);
hearthSlab.position.set(0, 0.04, 0.16);
hearthSlab.receiveShadow = true;
fpGroup.add(hearthSlab);

[-1.02, 1.02].forEach((cx) => {
  const col = new THREE.Mesh(createRoundedBox(0.38, 1.85, 0.62, 0.02), whiteWoodMat);
  col.position.set(cx, 0.95, 0);
  col.castShadow = true;
  fpGroup.add(col);
});

const topBar = new THREE.Mesh(createRoundedBox(2.45, 0.4, 0.64, 0.02), whiteWoodMat);
topBar.position.set(0, 1.72, 0);
const mantelShelf = new THREE.Mesh(createRoundedBox(2.76, 0.11, 0.8, 0.02), whiteWoodMat);
mantelShelf.position.set(0, 1.98, 0.05);
mantelShelf.castShadow = true;
fpGroup.add(topBar, mantelShelf);

const brickBack = new THREE.Mesh(
  new THREE.BoxGeometry(1.7, 1.5, 0.45),
  new THREE.MeshStandardMaterial({
    map: brickTex.map,
    bumpMap: brickTex.bump,
    bumpScale: 0.025,
    roughness: 0.9
  })
);
brickBack.position.set(0, 0.8, -0.08);
brickBack.userData = { type: 'fireplace' };
fpGroup.add(brickBack);
interactables.push(brickBack);

const frameMetalMat = new THREE.MeshStandardMaterial({ color: 0x161618, metalness: 0.7, roughness: 0.35 });
const fTop = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.07, 0.06), frameMetalMat);
fTop.position.set(0, 1.03, 0.17);
const fLeft = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.98, 0.06), frameMetalMat);
fLeft.position.set(-0.585, 0.56, 0.17);
const fRight = fLeft.clone();
fRight.position.set(0.585, 0.56, 0.17);
fpGroup.add(fTop, fLeft, fRight);

const firebox = new THREE.Mesh(
  new THREE.BoxGeometry(1.12, 0.94, 0.03),
  new THREE.MeshBasicMaterial({ color: 0x0b0402 })
);
firebox.position.set(0, 0.55, 0.155);
firebox.userData = { type: 'fireplace' };
fpGroup.add(firebox);
interactables.push(firebox);

// Şömine Demir Izgarası
const grateMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1c, metalness: 0.8, roughness: 0.4 });
for (let gx = -0.34; gx <= 0.34; gx += 0.17) {
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.03, 0.22), grateMat);
  bar.position.set(gx, 0.14, 0.28);
  fpGroup.add(bar);
}

// Harlanmış Kömür / Köz Yatağı
const coalEmbers = [];
for (let i = 0; i < 28; i++) {
  const isHot = i % 3 !== 0;
  const coalMat = new THREE.MeshStandardMaterial({
    color: isHot ? 0x260802 : 0x1a1615,
    emissive: isHot ? 0xff3b00 : 0x661200,
    emissiveIntensity: isHot ? 1.9 + (i % 4) * 0.35 : 0.4,
    roughness: 0.92
  });
  const coal = new THREE.Mesh(new THREE.DodecahedronGeometry(0.038 + (i % 3) * 0.015, 0), coalMat);
  coal.position.set(
    ((i * 37) % 100 - 50) * 0.0075,
    0.15 + (i % 3) * 0.018,
    0.22 + ((i * 19) % 100) * 0.0012
  );
  coal.rotation.set(i, i * 0.6, i * 0.3);
  fpGroup.add(coal);
  if (isHot) coalEmbers.push({ mat: coalMat, phase: i * 0.7 });
}

function createCharredWoodTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#24140c';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 28; i++) {
    ctx.strokeStyle = i % 3 === 0 ? '#ff5500' : '#110804';
    ctx.lineWidth = i % 3 === 0 ? 1.8 : 2.5;
    ctx.beginPath();
    const y = (i / 28) * 128;
    ctx.moveTo(0, y);
    ctx.lineTo(128, y + ((i % 5) - 2) * 4);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}
const charredTex = createCharredWoodTexture();
const charredLogMat = new THREE.MeshStandardMaterial({
  map: charredTex,
  emissiveMap: charredTex,
  emissive: new THREE.Color(0xff4400),
  emissiveIntensity: 0.85,
  roughness: 0.92
});

[
  { x: -0.04, y: 0.21, z: 0.28, rz: 1.5, ry: 0.15, len: 0.74 },
  { x: 0.06, y: 0.24, z: 0.26, rz: 1.65, ry: -0.3, len: 0.68 },
  { x: -0.1, y: 0.29, z: 0.29, rz: 1.32, ry: 0.45, len: 0.56 },
  { x: 0.12, y: 0.28, z: 0.27, rz: 1.82, ry: -0.45, len: 0.54 }
].forEach((l) => {
  const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, l.len, 12), charredLogMat);
  lg.position.set(l.x, l.y, l.z);
  lg.rotation.set(0, l.ry, l.rz);
  fpGroup.add(lg);
});

const fireCanvas = document.createElement('canvas');
fireCanvas.width = 128;
fireCanvas.height = 160;
const fireCtx = fireCanvas.getContext('2d');
const dynamicFireTex = new THREE.CanvasTexture(fireCanvas);
dynamicFireTex.encoding = THREE.sRGBEncoding;

function updateFireCanvas(t) {
  fireCtx.clearRect(0, 0, 128, 160);
  const tongues = [
    { x: 34, w: 22, h: 95, spd: 8.5, ph: 0 },
    { x: 64, w: 30, h: 128, spd: 7.2, ph: 1.4 },
    { x: 92, w: 24, h: 98, spd: 9.1, ph: 2.7 },
    { x: 50, w: 18, h: 82, spd: 11.0, ph: 4.1 },
    { x: 78, w: 18, h: 86, spd: 10.2, ph: 5.3 }
  ];
  tongues.forEach((tg) => {
    const sway = Math.sin(t * tg.spd + tg.ph) * 8;
    const tipY = 152 - tg.h - Math.cos(t * (tg.spd * 1.3) + tg.ph) * 14;
    const grad = fireCtx.createLinearGradient(tg.x, 154, tg.x + sway, tipY);
    grad.addColorStop(0, 'rgba(255, 245, 190, 0.95)');
    grad.addColorStop(0.35, 'rgba(255, 145, 20, 0.85)');
    grad.addColorStop(0.75, 'rgba(235, 50, 5, 0.45)');
    grad.addColorStop(1, 'rgba(180, 20, 0, 0)');
    fireCtx.fillStyle = grad;
    fireCtx.beginPath();
    fireCtx.moveTo(tg.x - tg.w * 0.5, 154);
    fireCtx.quadraticCurveTo(tg.x - tg.w * 0.4 + sway * 0.4, (154 + tipY) * 0.5, tg.x + sway, tipY);
    fireCtx.quadraticCurveTo(tg.x + tg.w * 0.4 + sway * 0.4, (154 + tipY) * 0.5, tg.x + tg.w * 0.5, 154);
    fireCtx.closePath();
    fireCtx.fill();
  });
  dynamicFireTex.needsUpdate = true;
}

const flameMat = new THREE.MeshBasicMaterial({
  map: dynamicFireTex,
  blending: THREE.AdditiveBlending,
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide
});

const flamePlanes = [];
[
  { x: 0, z: 0.28, ry: 0, w: 0.74, h: 0.66 },
  { x: -0.05, z: 0.3, ry: 0.35, w: 0.58, h: 0.54 },
  { x: 0.06, z: 0.27, ry: -0.35, w: 0.56, h: 0.52 }
].forEach((p) => {
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h), flameMat);
  pl.position.set(p.x, 0.44, p.z);
  pl.rotation.y = p.ry;
  fpGroup.add(pl);
  flamePlanes.push(pl);
});

const fireEmbers = [];
for (let i = 0; i < 16; i++) {
  const em = new THREE.Mesh(
    new THREE.SphereGeometry(0.008, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0xffaa33 })
  );
  em.position.set(((i * 29) % 100 - 50) * 0.006, 0.22 + (i % 5) * 0.1, 0.28);
  em.userData = { speed: 0.006 + (i % 4) * 0.002, phase: i * 0.9 };
  fpGroup.add(em);
  fireEmbers.push(em);
}

// Belirgin Odun Dokulu Şömine Kütük Sepeti
const basket = new THREE.Mesh(
  new THREE.CylinderGeometry(0.24, 0.2, 0.36, 16, 1, true),
  new THREE.MeshStandardMaterial({ color: 0x6b4429, roughness: 0.92, side: THREE.DoubleSide })
);
basket.position.set(-1.62, 0.18, 0.25);
fpGroup.add(basket);
const cutWoodMat = new THREE.MeshStandardMaterial({ color: 0xc9a87c, roughness: 0.85 });
const barkLogMat = new THREE.MeshStandardMaterial({ color: 0x452815, roughness: 0.95 });
[
  { dx: -0.07, dz: 0.04, rz: -0.15 },
  { dx: 0.06, dz: -0.04, rz: 0.18 },
  { dx: 0.0, dz: 0.06, rz: 0.04 }
].forEach((bl) => {
  const bLog = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.06, 0.42, 12),
    [barkLogMat, cutWoodMat, barkLogMat]
  );
  bLog.position.set(-1.62 + bl.dx, 0.26, 0.25 + bl.dz);
  bLog.rotation.z = bl.rz;
  bLog.castShadow = true;
  fpGroup.add(bLog);
});

// Şömine Rafı Üstü Sade Mum & Çam Dalı Grubu (z-fighting yok!)
const vaseProfile = [
  new THREE.Vector2(0.0, 0.0),
  new THREE.Vector2(0.1, 0.0),
  new THREE.Vector2(0.14, 0.14),
  new THREE.Vector2(0.11, 0.28),
  new THREE.Vector2(0.07, 0.34),
  new THREE.Vector2(0.09, 0.38)
];
const vaseGeo = new THREE.LatheGeometry(vaseProfile, 24);
const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.25, metalness: 0.06 });

[-0.68, 0, 0.68].forEach((vx, idx) => {
  const scaleY = idx === 1 ? 0.65 : 1.0;
  const vase = new THREE.Mesh(vaseGeo, ceramicMat);
  vase.scale.set(1, scaleY, 1);
  vase.position.set(vx, 2.04, 0.08);
  vase.castShadow = true;

  const candle = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xffe89e })
  );
  candle.position.set(vx, 2.04 + 0.4 * scaleY, 0.08);
  fpGroup.add(vase, candle);
});

// Raf ön kenarına paralel temiz çam dalları
[-0.45, 0.45].forEach((gx) => {
  const sprig = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.2), pineCardMat);
  sprig.rotation.x = -Math.PI / 2 + 0.25;
  sprig.position.set(gx, 2.06, 0.22);
  fpGroup.add(sprig);
});

// Referanstaki Kar Taneli Kırmızı Kadife "Merry Christmas" Çoraplar
function createSnowflakeStockingTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b30d19';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.07)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }

  function drawSnowflake(cx, cy, r) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    for (let a = 0; a < 6; a++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r);
      ctx.moveTo(0, -r * 0.55);
      ctx.lineTo(-r * 0.25, -r * 0.78);
      ctx.moveTo(0, -r * 0.55);
      ctx.lineTo(r * 0.25, -r * 0.78);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawSnowflake(56, 64, 24);
  drawSnowflake(188, 128, 30);
  drawSnowflake(76, 198, 20);
  drawSnowflake(200, 42, 14);

  ctx.fillStyle = '#ffffff';
  [
    [130, 42], [28, 134], [122, 120], [148, 212], [220, 210], [28, 232]
  ].forEach(([dx, dy]) => {
    ctx.beginPath();
    ctx.arc(dx, dy, 4.2, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.8, 3.8);
  return tex;
}

function createMerryChristmasCuffTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8f6f2';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#b30d19';
  ctx.font = 'italic bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Merry', 128, 54);
  ctx.fillText('Christmas', 128, 96);
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function createStockingGeometry() {
  const s = new THREE.Shape();
  s.moveTo(-0.075, 0);
  s.lineTo(0.075, 0);
  s.lineTo(0.075, -0.2);
  s.quadraticCurveTo(0.08, -0.28, 0.16, -0.31);
  s.quadraticCurveTo(0.21, -0.35, 0.15, -0.4);
  s.lineTo(-0.03, -0.4);
  s.quadraticCurveTo(-0.09, -0.39, -0.075, -0.27);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, {
    depth: 0.045,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.016,
    bevelThickness: 0.016
  });
}

const stockingGeo = createStockingGeometry();
const stockingVelvetMat = new THREE.MeshStandardMaterial({
  map: createSnowflakeStockingTexture(),
  roughness: 0.88
});
const cuffLabelMat = new THREE.MeshStandardMaterial({
  map: createMerryChristmasCuffTexture(),
  roughness: 0.9
});
const loopRedMat = new THREE.MeshStandardMaterial({ color: 0xb30d19, roughness: 0.85 });

const stockings = [];
[
  { x: -0.75, msg: '🎅 2027’de yüzün hep gülsün!' },
  { x: 0.0, msg: '❄️ Bol şans ve huzur seninle olsun!' },
  { x: 0.75, msg: '✨ Bu gece dileğin gerçek olsun!' }
].forEach((cfg, idx) => {
  const sGrp = new THREE.Group();
  sGrp.position.set(cfg.x, 1.92, 0.44);

  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 8, 16, Math.PI * 1.4), loopRedMat);
  loop.position.set(-0.068, 0.035, 0.02);
  loop.rotation.z = 0.4;

  const cuff = new THREE.Mesh(createRoundedBox(0.185, 0.088, 0.09, 0.016), whiteWoodMat);
  cuff.position.set(0, -0.035, 0.02);

  const labelPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.155, 0.072), cuffLabelMat);
  labelPlane.position.set(0, -0.035, 0.068);

  const sock = new THREE.Mesh(stockingGeo, stockingVelvetMat);
  sock.userData = { type: 'stocking', msg: cfg.msg };

  sGrp.add(loop, cuff, labelPlane, sock);
  sGrp.rotation.z = -0.06;
  fpGroup.add(sGrp);
  stockings.push({ group: sGrp, offset: idx * 1.2 });
  interactables.push(sock);
});

scene.add(fpGroup);

// --- 2. KÖŞEDE DOLGUN ÇAM AĞACI, HEDİYELER VE 5 KÖŞELİ YILDIZ ---
const treeGroup = new THREE.Group();
treeGroup.position.set(-2.18, 0, -2.18);
addContactShadow(-2.18, -2.18, 1.75, 1.75);

const standMat = new THREE.MeshStandardMaterial({ color: 0x1a1b1d, metalness: 0.8, roughness: 0.35 });
const standHub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.18, 12), standMat);
standHub.position.y = 0.14;
treeGroup.add(standHub);
[0, Math.PI / 2, Math.PI, Math.PI * 1.5].forEach((ang) => {
  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.025, 0.03), standMat);
  leg.position.set(Math.cos(ang) * 0.18, 0.06, Math.sin(ang) * 0.18);
  leg.rotation.y = -ang;
  leg.rotation.z = -0.22;
  treeGroup.add(leg);
});

const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.085, 2.7, 10), darkBeamMat);
trunk.position.y = 1.48;
treeGroup.add(trunk);

for (let layer = 0; layer < 15; layer++) {
  const y = 0.28 + layer * 0.175;
  const radius = Math.max(0.14, 0.92 - layer * 0.056);
  const count = Math.max(5, 13 - Math.floor(layer * 0.55));
  for (let b = 0; b < count; b++) {
    const angle = (b / count) * Math.PI * 2 + layer * 0.62;
    const card = new THREE.Mesh(new THREE.PlaneGeometry(radius * 0.95, radius * 1.12), pineCardMat);
    card.position.set(Math.cos(angle) * (radius * 0.42), y, Math.sin(angle) * (radius * 0.42));
    card.rotation.order = 'YXZ';
    card.rotation.y = -angle + Math.PI / 2;
    card.rotation.x = 1.12;
    card.castShadow = true;
    card.userData = { type: 'tree' };
    treeGroup.add(card);
    interactables.push(card);
  }
}

const redBaubleMat = new THREE.MeshStandardMaterial({ color: 0xb80f1c, metalness: 0.72, roughness: 0.18 });
const goldBaubleMat = new THREE.MeshStandardMaterial({ color: 0xd9a84e, metalness: 0.82, roughness: 0.2 });
const pineconeMat = new THREE.MeshStandardMaterial({ color: 0x4f2c17, roughness: 0.9 });

for (let i = 0; i < 26; i++) {
  const angle = i * 2.15;
  const h = 0.36 + (i / 26) * 2.25;
  const r = Math.max(0.14, 0.86 - (h - 0.36) * 0.31);
  let item;
  if (i % 5 === 0) {
    item = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.07, 7), pineconeMat);
    item.rotation.x = Math.PI;
  } else {
    item = new THREE.Mesh(
      new THREE.SphereGeometry(0.048 + (i % 2) * 0.014, 14, 14),
      i % 2 === 0 ? redBaubleMat : goldBaubleMat
    );
  }
  item.position.set(Math.cos(angle) * r, h, Math.sin(angle) * r);
  item.castShadow = true;
  treeGroup.add(item);
}

const ornaments = [];
for (let i = 0; i < 36; i++) {
  const angle = i * 1.42;
  const h = 0.35 + (i / 36) * 2.38;
  const r = Math.max(0.1, 0.82 - (h - 0.35) * 0.31);
  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(0.02, 8, 8),
    new THREE.MeshStandardMaterial({
      color: 0xfff0c2,
      emissive: 0xffc649,
      emissiveIntensity: 1.4
    })
  );
  orb.position.set(Math.cos(angle) * r, h, Math.sin(angle) * r);
  treeGroup.add(orb);
  ornaments.push(orb);
}

const treeWarmLight = new THREE.PointLight(0xffcb6b, 1.35, 5.2, 1.6);
treeWarmLight.position.set(0, 1.4, 0.35);
treeGroup.add(treeWarmLight);

function create5PointStarGeo(outerR = 0.16, innerR = 0.068) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 5 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.03,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.012,
    bevelThickness: 0.012
  });
  geo.center();
  return geo;
}

const star = new THREE.Mesh(
  create5PointStarGeo(0.17, 0.072),
  new THREE.MeshStandardMaterial({
    color: 0xf5c85b,
    emissive: 0xffb703,
    emissiveIntensity: 1.1,
    metalness: 0.8,
    roughness: 0.2
  })
);
star.position.y = 3.02;
treeGroup.add(star);

const giftBoxes = [];
function addGiftBox(x, z, w, h, d, boxColor, ribbonColor, ry = 0, trapId = 0) {
  const gGrp = new THREE.Group();
  gGrp.position.set(x, h / 2, z);
  gGrp.rotation.y = ry;
  const boxMat = new THREE.MeshStandardMaterial({ color: boxColor, roughness: 0.72 });
  const box = new THREE.Mesh(createRoundedBox(w, h, d, 0.012), boxMat);
  box.castShadow = true;
  box.userData = { type: trapId ? 'trapGift' : 'tree', trapId };
  const rMat = new THREE.MeshStandardMaterial({ color: ribbonColor, roughness: 0.4, metalness: 0.2 });
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.008, h + 0.008, w * 0.16), rMat);
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.16, h + 0.008, d + 0.008), rMat);
  gGrp.add(box, r1, r2);
  treeGroup.add(gGrp);
  interactables.push(box);
  if (trapId) giftBoxes.push({ group: gGrp, mat: boxMat, trapId });
}

addGiftBox(-0.48, 0.52, 0.3, 0.24, 0.28, 0x9e111b, 0xd4a348, 0.25, 1);
addGiftBox(-0.1, 0.68, 0.28, 0.2, 0.24, 0xded3c1, 0x8c0e17, -0.1, 2);
addGiftBox(0.36, 0.56, 0.3, 0.22, 0.28, 0xa81822, 0xf2eee6, -0.28, 3);
addGiftBox(0.54, 0.15, 0.26, 0.28, 0.24, 0xc4a47c, 0x9e111b, 0.2, 0);

scene.add(treeGroup);

// --- 3. SAĞ DUVAR: İNCE DOKUMA EKOSE KOLTUK, YASTIKLAR & KIŞ TABLOSU ---
const sofaGroup = new THREE.Group();
sofaGroup.position.set(0.75, 0, -2.38);
addContactShadow(0.75, -2.38, 3.0, 1.35);

const plaidMat = new THREE.MeshStandardMaterial({
  map: plaidTex.map,
  bumpMap: plaidTex.bump,
  bumpScale: 0.008,
  roughness: 0.88
});
const pillowMat = new THREE.MeshStandardMaterial({ color: 0x7a0a14, roughness: 0.72 });

const baseFrame = new THREE.Mesh(createRoundedBox(2.65, 0.22, 1.0, 0.04), plaidMat);
baseFrame.position.set(0, 0.26, 0);
baseFrame.castShadow = true;
sofaGroup.add(baseFrame);

[-0.64, 0.64].forEach((cx) => {
  const cushion = new THREE.Mesh(createRoundedBox(1.22, 0.16, 0.92, 0.05), plaidMat);
  cushion.position.set(cx, 0.44, 0.04);
  cushion.castShadow = true;
  cushion.userData = { type: 'sofa' };
  sofaGroup.add(cushion);
  interactables.push(cushion);
});

const backRest = new THREE.Mesh(createRoundedBox(2.65, 0.72, 0.26, 0.06), plaidMat);
backRest.position.set(0, 0.74, -0.38);
backRest.castShadow = true;
sofaGroup.add(backRest);

[-1.28, 1.28].forEach((ax) => {
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.0, 16), plaidMat);
  arm.rotation.x = Math.PI / 2;
  arm.position.set(ax, 0.56, 0);
  const armBase = new THREE.Mesh(createRoundedBox(0.26, 0.36, 1.0, 0.03), plaidMat);
  armBase.position.set(ax, 0.38, 0);
  sofaGroup.add(arm, armBase);
});

[
  [-1.2, -0.4],
  [1.2, -0.4],
  [-1.2, 0.4],
  [1.2, 0.4]
].forEach(([lx, lz]) => {
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.025, 0.16, 12), darkBeamMat);
  leg.position.set(lx, 0.08, lz);
  sofaGroup.add(leg);
});

[-0.92, 0.92].forEach((px, idx) => {
  const p = new THREE.Mesh(createRoundedBox(0.42, 0.38, 0.14, 0.05), pillowMat);
  p.position.set(px, 0.68, -0.14);
  p.rotation.set(-0.22, idx === 0 ? 0.28 : -0.28, idx === 0 ? 0.08 : -0.08);
  p.castShadow = true;
  sofaGroup.add(p);
});
scene.add(sofaGroup);

const frameGrp = new THREE.Group();
frameGrp.position.set(0.75, 2.25, -3.08);
const outerFrame = new THREE.Mesh(createRoundedBox(1.5, 1.0, 0.05, 0.02), darkBeamMat);
const matBoard = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.86), whiteWoodMat);
matBoard.position.z = 0.026;
const artPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(1.18, 0.72),
  new THREE.MeshStandardMaterial({ map: createPaintingTexture(), roughness: 0.6 })
);
artPlane.position.z = 0.03;
frameGrp.add(outerFrame, matBoard, artPlane);
scene.add(frameGrp);

// --- 3B. SAĞ DUVARDA KİLİTLİ KAPI ("SAKIN KAPIYA TIKLAMA") ---
function createDoorWarningTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c4121f';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, 488, 232);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⚠️ SAKIN', 256, 102);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 48px sans-serif';
  ctx.fillText('KAPIYA TIKLAMA!', 256, 178);
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

const doorGroup = new THREE.Group();
doorGroup.position.set(2.75, 0, -3.12);

const doorWoodMat = new THREE.MeshStandardMaterial({
  color: 0x6b3e24,
  roughness: 0.62,
  metalness: 0.05
});

const doorFrameL = new THREE.Mesh(createRoundedBox(0.08, 2.26, 0.22, 0.01), whiteWoodMat);
doorFrameL.position.set(-0.52, 1.13, 0);
const doorFrameR = doorFrameL.clone();
doorFrameR.position.set(0.52, 1.13, 0);
const doorFrameT = new THREE.Mesh(createRoundedBox(1.12, 0.1, 0.22, 0.01), whiteWoodMat);
doorFrameT.position.set(0, 2.24, 0);
doorGroup.add(doorFrameL, doorFrameR, doorFrameT);

// Kapıyı ve tabelayı öne çıkaran sıcak aplik ışığı
const doorLight = new THREE.PointLight(0xffdfb0, 1.6, 4.2, 1.5);
doorLight.position.set(0, 1.85, 0.85);
doorGroup.add(doorLight);

// Menteşeden açılan kapı kanadı pivotu
const doorPivot = new THREE.Group();
doorPivot.position.set(-0.48, 0, 0.02);

const doorLeaf = new THREE.Mesh(createRoundedBox(0.96, 2.16, 0.06, 0.012), doorWoodMat);
doorLeaf.position.set(0.48, 1.09, 0);
doorLeaf.castShadow = true;
doorLeaf.userData = { type: 'door' };

[0.62, 1.48].forEach((py) => {
  const panel = new THREE.Mesh(createRoundedBox(0.68, 0.62, 0.02, 0.01), doorWoodMat);
  panel.position.set(0.48, py, 0.032);
  panel.userData = { type: 'door' };
  doorPivot.add(panel);
  interactables.push(panel);
});

const knob = new THREE.Mesh(
  new THREE.SphereGeometry(0.05, 14, 14),
  new THREE.MeshStandardMaterial({
    color: 0xf5c85b,
    emissive: 0x5c3e08,
    metalness: 0.85,
    roughness: 0.2
  })
);
knob.position.set(0.12, 1.02, 0.08);
knob.userData = { type: 'door' };

// Panelin önünde (z = 0.072) net ve hafif ışıklı uyarı tabelası
const warningTex = createDoorWarningTexture();
const signPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(0.68, 0.34),
  new THREE.MeshStandardMaterial({
    map: warningTex,
    emissive: 0xffffff,
    emissiveMap: warningTex,
    emissiveIntensity: 0.55,
    roughness: 0.4
  })
);
signPlane.position.set(0.48, 1.52, 0.072);
signPlane.userData = { type: 'door' };

// Kapının üstünde zıplayan parlak aşağı ok işareti
const doorArrowGroup = new THREE.Group();
doorArrowGroup.position.set(0, 2.75, 0.2);
const arrowMat = new THREE.MeshStandardMaterial({
  color: 0xffd166,
  emissive: 0xff9f1c,
  emissiveIntensity: 1.35,
  roughness: 0.25
});
const arrowShaft = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.28, 0.08), arrowMat);
arrowShaft.position.y = 0.22;
arrowShaft.userData = { type: 'door' };
const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.26, 4), arrowMat);
arrowHead.rotation.x = Math.PI;
arrowHead.rotation.y = Math.PI / 4;
arrowHead.position.y = 0.02;
arrowHead.userData = { type: 'door' };
doorArrowGroup.add(arrowShaft, arrowHead);
doorGroup.add(doorArrowGroup);
interactables.push(arrowShaft, arrowHead);

doorPivot.add(doorLeaf, knob, signPlane);
doorGroup.add(doorPivot);
interactables.push(doorLeaf, knob, signPlane);
scene.add(doorGroup);

// --- 3C. KAPI ARKASINDAKİ GİZLİ ODA ---
const secretRoom = new THREE.Group();
secretRoom.position.set(2.75, 0, -5.0);

const secFloor = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.0), floorMat);
secFloor.rotation.x = -Math.PI / 2;
secFloor.receiveShadow = true;
const secWallMat = new THREE.MeshStandardMaterial({ color: 0x241b2f, roughness: 0.9 });
const secBack = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.5, 0.2), secWallMat);
secBack.position.set(0, 2.25, -1.8);
const secLeft = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4.5, 4.0), secWallMat);
secLeft.position.set(-2.0, 2.25, 0);
const secRight = secLeft.clone();
secRight.position.set(2.0, 2.25, 0);
const secCeil = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.0), secWallMat);
secCeil.rotation.x = Math.PI / 2;
secCeil.position.y = 4.4;

const secLight = new THREE.PointLight(0xffcf87, 0.95, 7.5, 1.6);
secLight.position.set(0, 2.6, 0.2);

// Gizli Oda Duvarında Işıklı Mesaj Panosu
const secCanvas = document.createElement('canvas');
secCanvas.width = 512;
secCanvas.height = 256;
const sCtx = secCanvas.getContext('2d');
sCtx.fillStyle = '#181020';
sCtx.fillRect(0, 0, 512, 256);
sCtx.strokeStyle = '#ffd166';
sCtx.lineWidth = 6;
sCtx.strokeRect(10, 10, 492, 236);
sCtx.fillStyle = '#ffd166';
sCtx.font = 'bold 44px sans-serif';
sCtx.textAlign = 'center';
sCtx.fillText('✨ Hoş Geldin ✨', 256, 105);
sCtx.fillStyle = '#ffe8cc';
sCtx.font = '24px sans-serif';
sCtx.fillText('Biliyordum bu kapıyı açacağını...', 256, 165);
const secTex = new THREE.CanvasTexture(secCanvas);
secTex.encoding = THREE.sRGBEncoding;

const secSign = new THREE.Mesh(
  new THREE.PlaneGeometry(2.1, 1.05),
  new THREE.MeshBasicMaterial({ map: secTex })
);
secSign.position.set(0, 1.55, -1.68);

const secRug = new THREE.Mesh(
  new THREE.CylinderGeometry(1.1, 1.1, 0.02, 28),
  new THREE.MeshStandardMaterial({ color: 0x6e0d1a, roughness: 0.95 })
);
secRug.position.set(0, 0.01, -0.3);

secretRoom.add(secFloor, secBack, secLeft, secRight, secCeil, secLight, secSign, secRug);

// Gizli Oda Ortasında Sehpa Üzerinde bouquet.glb (GLTFLoader) & Not Kartı
const secTable = new THREE.Group();
secTable.position.set(0, 0, -0.55);

const secTableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 24), darkBeamMat);
secTableTop.position.y = 0.68;
secTableTop.receiveShadow = true;
const secTableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.68, 16), darkBeamMat);
secTableLeg.position.y = 0.34;
const secTableBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.04, 20), darkBeamMat);
secTableBase.position.y = 0.02;
secTable.add(secTableTop, secTableLeg, secTableBase);

const bouquetGroup = new THREE.Group();
bouquetGroup.position.set(0, 0.7, 0);
secTable.add(bouquetGroup);

function buildFallbackBouquet() {
  const fb = new THREE.Group();

  // Önü açık, arkası yüksek lila ve tül kağıt
  function softWrap(topR, botR, h, folds) {
    const geo = new THREE.CylinderGeometry(topR, botR, h, 40, 8, true);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const t = (y + h / 2) / h; // 0 altta, 1 üstte
      const ang = Math.atan2(z, x);
      const frontFactor = Math.max(0, Math.sin(ang)); // +Z (kameraya bakan ön yüz)
      const r = Math.hypot(x, z);
      if (r > 0.001) {
        const wave = Math.sin(ang * folds) * 0.025 * t;
        const flare = frontFactor * 0.04 * t;
        const nr = r + wave + flare;
        pos.setX(i, (x / r) * nr);
        pos.setZ(i, (z / r) * nr);
        // Ön kenarı aşağı indir ki çiçekler tamamen görünsün
        pos.setY(i, y - frontFactor * h * 0.34 * t + Math.sin(ang * folds) * 0.018 * t * t);
      }
    }
    geo.computeVertexNormals();
    return geo;
  }

  const wrapMat = new THREE.MeshStandardMaterial({ color: 0x8e6fb5, roughness: 0.94, side: THREE.DoubleSide });
  const tulleMat = new THREE.MeshStandardMaterial({ color: 0xd0c1e0, roughness: 0.95, side: THREE.DoubleSide });
  const w1 = new THREE.Mesh(softWrap(0.32, 0.065, 0.48, 7), wrapMat);
  w1.position.y = 0.3;
  w1.castShadow = true;
  const w2 = new THREE.Mesh(softWrap(0.28, 0.062, 0.43, 6), tulleMat);
  w2.position.y = 0.28;
  const baseCone = new THREE.Mesh(softWrap(0.11, 0.055, 0.14, 5), wrapMat);
  baseCone.position.y = 0.07;
  const ribbon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.074, 0.04, 20),
    new THREE.MeshStandardMaterial({ color: 0x8a183b, roughness: 0.35, metalness: 0.12 })
  );
  ribbon.position.y = 0.15;
  fb.add(baseCone, w1, w2, ribbon);

  // Koyu yeşil okaliptüs dalları ve yaprak zemini (çiçekleri öne çıkarır)
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x183d22, roughness: 0.85 });
  const innerBed = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 10), leafMat);
  innerBed.scale.set(1.05, 0.55, 0.95);
  innerBed.position.set(0, 0.4, 0.02);
  fb.add(innerBed);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const lf = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), leafMat);
    lf.scale.set(0.8, 0.22, 1.5);
    lf.position.set(Math.cos(a) * 0.18, 0.42 - Math.max(0, Math.sin(a)) * 0.06, Math.sin(a) * 0.18);
    lf.rotation.set(0.35, -a, 0);
    fb.add(lf);
  }

  // Çiçekleri kameraya doğru hafif öne eğik yerleştir
  const flowersWrap = new THREE.Group();
  flowersWrap.position.set(0, 0.02, 0.03);
  flowersWrap.rotation.x = 0.32;

  const petalGeo = new THREE.SphereGeometry(0.038, 8, 6, 0, Math.PI * 1.1, 0.15, Math.PI * 0.7);
  function addRose(x, y, z, col, centerCol, s = 1) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(s);
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 8, 8),
      new THREE.MeshStandardMaterial({ color: centerCol, roughness: 0.78 })
    );
    core.userData = { type: 'flowerNote' };
    g.add(core);
    interactables.push(core);

    const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.68, side: THREE.DoubleSide });
    for (let ly = 0; ly < 2; ly++) {
      const cnt = ly === 0 ? 5 : 7;
      for (let i = 0; i < cnt; i++) {
        const a = (i / cnt) * Math.PI * 2 + ly * 0.5;
        const p = new THREE.Mesh(petalGeo, mat);
        p.position.set(Math.cos(a) * (0.014 + ly * 0.014), 0, Math.sin(a) * (0.014 + ly * 0.014));
        p.rotation.set(0.35 + ly * 0.3, -a + Math.PI / 2, 0);
        p.castShadow = true;
        p.userData = { type: 'flowerNote' };
        g.add(p);
        interactables.push(p);
      }
    }
    flowersWrap.add(g);
  }

  addRose(0.0, 0.51, 0.04, 0xb51232, 0x540615, 1.25);
  addRose(-0.13, 0.49, 0.06, 0xe89c00, 0x422408, 1.2);
  addRose(0.14, 0.48, 0.05, 0xd44675, 0x61172f, 1.2);
  addRose(-0.08, 0.53, -0.09, 0xebe0c8, 0xd49600, 1.1);
  addRose(0.09, 0.52, -0.08, 0xe0a200, 0x3b2007, 1.1);
  addRose(0.0, 0.44, 0.17, 0xe6d9be, 0xc98a00, 1.05);
  addRose(-0.17, 0.44, -0.03, 0xa81349, 0x4a051f, 1.05);
  addRose(0.17, 0.44, -0.03, 0x8e3ab0, 0x3a104a, 1.05);

  fb.add(flowersWrap);
  bouquetGroup.add(fb);
}

// GLTFLoader ile bouquet.glb Yükleme (Otomatik ölçekleme & masa üstüne hizalama)
const gltfLoader = new THREE.GLTFLoader();
gltfLoader.load(
  './bouquet.glb',
  (gltf) => {
    const model = gltf.scene;
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scale = 0.62 / maxDim;
    model.scale.setScalar(scale);

    // Ölçeklendirdikten sonra tam masanın üstüne (y = 0) oturt
    const scaledBox = new THREE.Box3().setFromObject(model);
    const center = new THREE.Vector3();
    scaledBox.getCenter(center);
    model.position.x -= center.x;
    model.position.z -= center.z;
    model.position.y -= scaledBox.min.y;

    model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        child.userData = { type: 'flowerNote' };
        interactables.push(child);
      }
    });
    bouquetGroup.add(model);
  },
  undefined,
  () => {
    console.warn('bouquet.glb yüklenemedi (dosya eksik veya file:// CORS). Geçici buket gösteriliyor.');
    buildFallbackBouquet();
  }
);

// İnce Krem Dokulu, Gölgeli Not Kartı (Masanın ön kenarında buketin önünde)
function createFlowerNoteTexture() {
  const c = document.createElement('canvas');
  c.width = 200;
  c.height = 120;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#faf3e3';
  ctx.fillRect(0, 0, 200, 120);
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = 'rgba(120,90,60,0.04)';
    ctx.fillRect(Math.random() * 200, Math.random() * 120, 2, 2);
  }
  ctx.strokeStyle = 'rgba(140, 115, 165, 0.65)';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 188, 108);
  ctx.fillStyle = '#8c1428';
  ctx.font = 'italic bold 24px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('💌 Not', 100, 52);
  ctx.fillStyle = '#4a3525';
  ctx.font = '14px Georgia, serif';
  ctx.fillText('Dokun ve oku...', 100, 84);
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

const noteCard = new THREE.Mesh(
  new THREE.BoxGeometry(0.21, 0.125, 0.008),
  new THREE.MeshStandardMaterial({ map: createFlowerNoteTexture(), roughness: 0.85 })
);
noteCard.position.set(0.06, 0.14, 0.22);
noteCard.rotation.set(-0.32, 0.12, -0.04);
noteCard.castShadow = true;
noteCard.userData = { type: 'flowerNote' };
bouquetGroup.add(noteCard);
interactables.push(noteCard);

// Buketin Üzerine Yumuşak Sıcak SpotLight (patlamayacak şiddette)
const flowerSpot = new THREE.SpotLight(0xffdcb0, 1.15, 4.5, Math.PI / 4, 0.72, 1.4);
flowerSpot.position.set(0.35, 2.15, 0.65);
flowerSpot.target = bouquetGroup;
flowerSpot.castShadow = true;
flowerSpot.shadow.mapSize.set(1024, 1024);
flowerSpot.shadow.bias = -0.0005;
secTable.add(flowerSpot);

secretRoom.add(secTable);
scene.add(secretRoom);

let doorOpen = false;
const doorLookCamPos = new THREE.Vector3(2.55, 1.32, -0.65);
const doorLookTarget = new THREE.Vector3(2.75, 1.25, -3.08);
const secretCamPos = new THREE.Vector3(2.75, 1.56, -3.55);
const secretLookTarget = new THREE.Vector3(2.75, 1.05, -5.55);

// --- 4. ORTA SEHPA + SICAK KUPALAR, KURABİYE TABAĞI & MUM ---
const tableGroup = new THREE.Group();
tableGroup.position.set(0.55, 0, -0.35);
addContactShadow(0.55, -0.35, 1.5, 0.9);

const tableTop = new THREE.Mesh(createRoundedBox(1.35, 0.06, 0.75, 0.025), darkBeamMat);
tableTop.position.y = 0.42;
tableTop.castShadow = true;
tableTop.receiveShadow = true;
tableTop.userData = { type: 'table' };
tableGroup.add(tableTop);
interactables.push(tableTop);

[
  [-0.58, -0.28],
  [0.58, -0.28],
  [-0.58, 0.28],
  [0.58, 0.28]
].forEach(([tx, tz]) => {
  const tLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.4, 12), darkBeamMat);
  tLeg.position.set(tx, 0.2, tz);
  tLeg.castShadow = true;
  tableGroup.add(tLeg);
});

[-0.36, -0.14].forEach((mx, idx) => {
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.046, 0.105, 16), ceramicMat);
  mug.position.set(mx, 0.502, idx === 0 ? 0.08 : -0.06);
  mug.castShadow = true;
  tableGroup.add(mug);
});

// Kurabiye Tabağı & 3 Çikolatalı Kurabiye
const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.02, 24), ceramicMat);
plate.position.set(0.14, 0.46, 0.04);
plate.receiveShadow = true;
tableGroup.add(plate);

const cookieMat = new THREE.MeshStandardMaterial({ color: 0xc2854c, roughness: 0.9 });
[
  [0.1, 0.02],
  [0.18, 0.06],
  [0.14, -0.03]
].forEach(([cx, cz]) => {
  const ck = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.045, 0.018, 12), cookieMat);
  ck.position.set(cx, 0.48, cz);
  ck.castShadow = true;
  tableGroup.add(ck);
});

const tableCandle = new THREE.Mesh(
  new THREE.CylinderGeometry(0.042, 0.042, 0.1, 16),
  new THREE.MeshStandardMaterial({ color: 0xfff5d6, roughness: 0.4 })
);
tableCandle.position.set(0.42, 0.5, -0.06);
const tableFlame = new THREE.Mesh(
  new THREE.SphereGeometry(0.018, 8, 8),
  new THREE.MeshBasicMaterial({ color: 0xffd166 })
);
tableFlame.position.set(0.42, 0.565, -0.06);
tableGroup.add(tableCandle, tableFlame);
scene.add(tableGroup);

// --- HAFİF HAVADA SÜZÜLEN KAR / IŞIK PARÇACIKLARI ---
const dustCount = 110;
const dustGeo = new THREE.BufferGeometry();
const dustPos = new Float32Array(dustCount * 3);
for (let i = 0; i < dustCount; i++) {
  dustPos[i * 3] = (Math.random() - 0.5) * 6;
  dustPos[i * 3 + 1] = Math.random() * 4;
  dustPos[i * 3 + 2] = (Math.random() - 0.5) * 6;
}
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const dustPoints = new THREE.Points(
  dustGeo,
  new THREE.PointsMaterial({ color: 0xffe6c2, size: 0.022, transparent: true, opacity: 0.35 })
);
scene.add(dustPoints);

// --- KIVILCIM, PARALLAX & RAYCASTER ---
const sparks = [];
function spawn3DSparks(pos, colorHex = 0xffd166) {
  for (let i = 0; i < 16; i++) {
    const sp = new THREE.Mesh(
      new THREE.SphereGeometry(0.022, 6, 6),
      new THREE.MeshBasicMaterial({ color: colorHex })
    );
    sp.position.copy(pos);
    sp.userData.vel = new THREE.Vector3(
      (Math.random() - 0.5) * 0.09,
      Math.random() * 0.08 + 0.02,
      (Math.random() - 0.5) * 0.09
    );
    sp.userData.life = 1;
    scene.add(sp);
    sparks.push(sp);
  }
}

window.addEventListener('pointermove', (e) => {
  mouseParallax.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouseParallax.y = (e.clientY / window.innerHeight) * 2 - 1;
});

// --- 5. 3D NOEL BABA MODELİ (REFERANS FOTOĞRAFA GÖRE GELİŞTİRİLMİŞ) ---
const santaGroup = new THREE.Group();
santaGroup.visible = false;
santaGroup.position.set(-2.3, 0.25, -0.15);

const santaRedMat = new THREE.MeshStandardMaterial({ color: 0x8f0c18, roughness: 0.72 });
const santaSkinMat = new THREE.MeshStandardMaterial({ color: 0xf0be9c, roughness: 0.62 });
const santaBlackMat = new THREE.MeshStandardMaterial({ color: 0x161618, roughness: 0.38 });
const santaFurMat = new THREE.MeshStandardMaterial({ color: 0xf5f1e8, roughness: 0.95 });
const santaGoldMat = new THREE.MeshStandardMaterial({ color: 0xd9a840, metalness: 0.72, roughness: 0.28 });

// Siyah deri botlar, pantolon & kalın beyaz kürk paça manşetleri
[-0.105, 0.105].forEach((lx) => {
  const boot = new THREE.Mesh(createRoundedBox(0.125, 0.11, 0.18, 0.025), santaBlackMat);
  boot.position.set(lx, 0.055, 0.03);
  boot.castShadow = true;
  const bootCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.092, 0.085, 16), santaFurMat);
  bootCuff.position.set(lx, 0.145, 0);
  bootCuff.castShadow = true;
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.072, 0.16, 14), santaRedMat);
  leg.position.set(lx, 0.24, 0);
  santaGroup.add(boot, bootCuff, leg);
});

// Kadife ceket gövde, alt kalın kürk etek, ön altın nakış şeridi & kemer
const santaTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.27, 0.44, 18), santaRedMat);
santaTorso.position.y = 0.51;
santaTorso.castShadow = true;
const coatHem = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.052, 12, 22), santaFurMat);
coatHem.rotation.x = Math.PI / 2;
coatHem.position.y = 0.31;
coatHem.castShadow = true;

// Ön ortada altın işlemeli dikey şerit
const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.38, 0.025), santaGoldMat);
goldTrim.position.set(0, 0.5, 0.24);
for (let ty = 0.35; ty <= 0.65; ty += 0.06) {
  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), santaGoldMat);
  bead.position.set(0, ty, 0.256);
  santaGroup.add(bead);
}

const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.236, 0.242, 0.068, 18), santaBlackMat);
belt.position.y = 0.48;
const buckleOuter = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.088, 0.032), santaGoldMat);
buckleOuter.position.set(0, 0.48, 0.24);
const buckleInner = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.048, 0.036), santaBlackMat);
buckleInner.position.set(0, 0.48, 0.242);
santaGroup.add(santaTorso, coatHem, goldTrim, belt, buckleOuter, buckleInner);

// Sağ Kol (Omzunda süslü çam demeti & altın kordon tutuyor)
const rightArmGrp = new THREE.Group();
rightArmGrp.position.set(-0.22, 0.66, 0);
const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.058, 0.28, 12), santaRedMat);
rArm.position.set(-0.07, -0.09, 0.06);
rArm.rotation.set(-0.55, 0, 0.48);
const rCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.075, 0.075, 14), santaFurMat);
rCuff.position.set(-0.12, -0.17, 0.13);
rCuff.rotation.set(-0.55, 0, 0.48);
const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), santaSkinMat);
rHand.position.set(-0.13, -0.16, 0.17);
rightArmGrp.add(rArm, rCuff, rHand);

// Omuzdaki süslü çam çelengi/demeti ve altın kordon
const swag = new THREE.Group();
swag.position.set(-0.2, 0.08, 0.04);
const swagPineMat = new THREE.MeshStandardMaterial({ color: 0x1b4726, roughness: 0.85 });
for (let i = 0; i < 6; i++) {
  const sp = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.13, 6), swagPineMat);
  const a = (i / 6) * Math.PI * 2;
  sp.position.set(Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0);
  sp.rotation.z = a - Math.PI / 2;
  swag.add(sp);
}
const swagBauble = new THREE.Mesh(
  new THREE.SphereGeometry(0.036, 12, 12),
  new THREE.MeshStandardMaterial({ color: 0xc91426, metalness: 0.6, roughness: 0.2 })
);
swagBauble.position.set(0, 0.01, 0.045);
swag.add(swagBauble);
const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 8), santaGoldMat);
cord.position.set(-0.14, -0.12, 0.15);
cord.rotation.z = -0.18;
rightArmGrp.add(swag, cord);
santaGroup.add(rightArmGrp);

// Sol Kol (Elinde altın-kırmızı kurdeleli hediye kutusu)
const leftArmGrp = new THREE.Group();
leftArmGrp.position.set(0.22, 0.66, 0);
const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.058, 0.28, 12), santaRedMat);
lArm.position.set(0.07, -0.09, 0.07);
lArm.rotation.set(-0.6, 0, -0.45);
const lCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.075, 0.075, 14), santaFurMat);
lCuff.position.set(0.11, -0.16, 0.14);
lCuff.rotation.set(-0.6, 0, -0.45);
const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), santaSkinMat);
lHand.position.set(0.08, -0.15, 0.19);

const heldGift = new THREE.Group();
heldGift.position.set(0.02, -0.06, 0.2);
heldGift.rotation.set(0.08, -0.25, -0.14);
const hgBox = new THREE.Mesh(
  createRoundedBox(0.16, 0.16, 0.14, 0.01),
  new THREE.MeshStandardMaterial({ color: 0xc99c4e, roughness: 0.6 })
);
const hgRib1 = new THREE.Mesh(new THREE.BoxGeometry(0.168, 0.168, 0.028), santaRedMat);
const hgRib2 = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.168, 0.148), santaRedMat);
heldGift.add(hgBox, hgRib1, hgRib2);
leftArmGrp.add(lArm, lCuff, lHand, heldGift);
santaGroup.add(leftArmGrp);

// Kafa, Gülümseyen Yüz, Gözler, Pembe Yanaklar, Gür Sakal & Bıyık
const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 18, 18), santaSkinMat);
head.position.y = 0.81;
const nose = new THREE.Mesh(
  new THREE.SphereGeometry(0.025, 10, 10),
  new THREE.MeshStandardMaterial({ color: 0xdc6d63, roughness: 0.55 })
);
nose.position.set(0, 0.805, 0.145);

const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e1410 });
const cheekMat = new THREE.MeshStandardMaterial({ color: 0xe38b8b, roughness: 0.8 });
[-0.048, 0.048].forEach((ex) => {
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), eyeMat);
  eye.position.set(ex, 0.84, 0.128);
  const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), cheekMat);
  cheek.scale.set(1.2, 0.8, 0.4);
  cheek.position.set(ex * 1.45, 0.79, 0.118);
  santaGroup.add(eye, cheek);
});

const smile = new THREE.Mesh(
  new THREE.SphereGeometry(0.028, 10, 8),
  new THREE.MeshStandardMaterial({ color: 0x9c3232, roughness: 0.6 })
);
smile.scale.set(1.3, 0.55, 0.4);
smile.position.set(0, 0.755, 0.13);

// Kıvrımlı bıyık
[-1, 1].forEach((side) => {
  const must = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), santaFurMat);
  must.scale.set(1.45, 0.52, 0.65);
  must.position.set(side * 0.042, 0.778, 0.136);
  must.rotation.z = -side * 0.25;
  santaGroup.add(must);
});

// Uzun, dolgun beyaz sakal
const beardMain = new THREE.Mesh(new THREE.ConeGeometry(0.165, 0.36, 16), santaFurMat);
beardMain.position.set(0, 0.61, 0.115);
beardMain.rotation.x = Math.PI - 0.18;
beardMain.scale.set(1.0, 1.0, 0.68);
const beardFull = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), santaFurMat);
beardFull.position.set(0, 0.71, 0.095);
beardFull.scale.set(1.08, 0.82, 0.72);

// Yana sarkık kadife Noel şapkası & ucunda altın çıngırak
const hatTrim = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.038, 12, 22), santaFurMat);
hatTrim.rotation.x = Math.PI / 2 - 0.12;
hatTrim.position.set(0, 0.9, -0.01);

const hatCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0.9, -0.01),
  new THREE.Vector3(0.06, 1.05, -0.02),
  new THREE.Vector3(0.18, 1.06, 0.0),
  new THREE.Vector3(0.24, 0.92, 0.02),
  new THREE.Vector3(0.28, 0.8, 0.03)
]);
const hatTube = new THREE.Mesh(new THREE.TubeGeometry(hatCurve, 18, 0.088, 12, false), santaRedMat);
const hatCap = new THREE.Mesh(new THREE.ConeGeometry(0.092, 0.18, 12), santaRedMat);
hatCap.position.set(0.25, 0.88, 0.02);
hatCap.rotation.z = -2.65;
const jingleBell = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 12), santaGoldMat);
jingleBell.position.set(0.28, 0.79, 0.03);

santaGroup.add(head, nose, smile, beardMain, beardFull, hatTrim, hatTube, hatCap, jingleBell);

// Tıklanabilir görünmez hitbox (Noel Baba'ya tıklayınca şaka yapsın)
const santaHit = new THREE.Mesh(
  new THREE.BoxGeometry(0.65, 1.25, 0.55),
  new THREE.MeshBasicMaterial({ visible: false })
);
santaHit.position.y = 0.58;
santaHit.userData = { type: 'santa' };
santaGroup.add(santaHit);
interactables.push(santaHit);
scene.add(santaGroup);

// --- KONFETİ & KÜL PARÇACIKLARI ---
const confettiPieces = [];
function spawnBurst(pos, colors, count = 40, spread = 0.12, up = 0.14) {
  for (let i = 0; i < count; i++) {
    const col = colors[i % colors.length];
    const sp = new THREE.Mesh(
      new THREE.BoxGeometry(0.035, 0.02, 0.008),
      new THREE.MeshBasicMaterial({ color: col })
    );
    sp.position.copy(pos);
    sp.userData.vel = new THREE.Vector3(
      (Math.random() - 0.5) * spread,
      Math.random() * up + 0.04,
      (Math.random() - 0.5) * spread
    );
    sp.userData.rot = new THREE.Vector3(Math.random() * 0.2, Math.random() * 0.2, Math.random() * 0.2);
    sp.userData.life = 1.4;
    scene.add(sp);
    confettiPieces.push(sp);
  }
}

// --- 4 AŞAMALI AKIŞ YÖNETİCİSİ ---
let santaLaunchTime = -1;
const santaStartPos = new THREE.Vector3(-2.35, 0.22, -0.15);
const santaLandPos = new THREE.Vector3(-1.15, 0.0, 0.05);
let santaTargetRotY = Math.PI / 2.6;

// --- GENEL & ANONİM OLAY TAKİP YARDIMCISI ---
// Cloudflare/Umami/Plausible/GA script'ini index.html <head> içine eklediğinde otomatik çalışır.
function trackEvent(eventName, details = {}) {
  try {
    if (window.umami && typeof window.umami.track === 'function') {
      window.umami.track(eventName, details);
    }
    if (typeof window.plausible === 'function') {
      window.plausible(eventName, { props: details });
    }
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, details);
    }
  } catch (_) {}
  console.debug('[event]', eventName, details);
}

const fpCamPos = new THREE.Vector3(1.1, 1.35, 1.85);
const fpLookAt = new THREE.Vector3(-1.7, 0.85, -0.1);

function triggerSantaFromFireplace() {
  if (sceneState !== 'WAITING') return;
  sceneState = 'SANTA_OUT';
  fireLit = false;
  flamePlanes.forEach((p) => (p.visible = false));
  fireEmbers.forEach((em) => (em.visible = false));

  // 1 saniyelik is / kül patlaması
  spawnBurst(new THREE.Vector3(-2.3, 0.45, -0.15), [0x1c1c1c, 0x4a4a4a, 0x7a7a7a, 0xff5500], 55, 0.16, 0.15);
  playChime(320);

  santaGroup.visible = true;
  santaGroup.position.copy(santaStartPos);
  santaLaunchTime = clock.getElapsedTime();

  openSurpriseBtn.classList.add('hidden');
  santaDialog.classList.remove('hidden');
  santaLine.textContent = 'Ho Ho Ho... yandık lan! Beni niye ateşte çağırdınız? 2027’ye yanarak mı gireceğiz?';
  toastMsg.textContent = '🎅 Bacadan Noel Baba fırladı!';
  trackEvent('somine_tiklandi');
}

function tellRandomJoke() {
  let idx;
  do {
    idx = Math.floor(Math.random() * santaJokes.length);
  } while (idx === lastJokeIndex);
  lastJokeIndex = idx;
  santaTargetRotY = Math.PI / 2.6;
  santaLine.textContent = santaJokes[idx];
  playChime(587);
  trackEvent('noel_baba_saka');
}

function triggerTreeRoast() {
  sceneState = 'DIALOGUE';
  santaTargetRotY = Math.PI * 0.85; // Ağaca dön
  santaLine.textContent =
    '🎄 Herkes yılbaşına girerken bu ağaç sana... şaka şaka, ışıkları açın da gözümüz gönlümüz açılsın!';
  treeCrazyUntil = clock.getElapsedTime() + 2.8;
  shakeUntil = clock.getElapsedTime() + 0.55;
  playChime(740);
  toastMsg.textContent = '⚡ Ağacın ışıkları çıldırdı!';
  trackEvent('agac_laf_atma');
}

function startGiftPick() {
  sceneState = 'GIFT_PICK';
  santaTargetRotY = Math.PI * 0.85;
  santaDialog.classList.add('hidden'); // Kutuların önünü kapatmasın
  toastMsg.textContent = '👇 Parlayan 3 hediye kutusundan birine tıkla!';
  playChime(880);
  trackEvent('hediye_secim_ekrani');
}

function handleTrapGift(trapId) {
  trackEvent('hediye_tiklandi', { kutu: trapId });
  if (trapId === 1) {
    playChime(420);
    modalBadge.textContent = '🧦 1. KUTU SÜRPRİZİ';
    modalYear.textContent = 'ÇORAP!';
    modalText.textContent = 'Yine çorap aldık kral! Şöminedekiler yetmedi mi? Başka kutuyu da deneyebilirsin 😄';
    surpriseModal.classList.remove('hidden');
  } else if (trapId === 2) {
    playChime(350);
    modalBadge.textContent = '💸 2. KUTU GERÇEĞİ';
    modalYear.textContent = '2027';
    modalText.textContent = '2027’de de fakirsin. Ama üzülme, umut fakirin ekmeğidir. Bedava motivasyon: Çalış. 💪';
    surpriseModal.classList.remove('hidden');
  } else if (trapId === 3) {
    playChime(987);
    discoMode = true;
    sceneState = 'DIALOGUE';
    spawnBurst(new THREE.Vector3(-1.5, 1.4, -1.5), [0xff4d6d, 0xffd166, 0x4cc9f0, 0x80ffdb, 0xffffff], 85, 0.22, 0.2);
    modalBadge.textContent = '🪩 DİSKO MODU AKTİF';
    modalYear.textContent = '2027!';
    modalText.textContent = 'Yine de mutlu yıllar kral! Yeni yıl sana bol şans, para ve kahkaha getirsin! 🥂✨';
    surpriseModal.classList.remove('hidden');
  }
}

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

renderer.domElement.addEventListener('pointerup', (e) => {
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(interactables, false);
  if (hits.length > 0) {
    const hit = hits[0];
    const data = hit.object.userData;
    if (data.type === 'fireplace') {
      if (sceneState === 'WAITING') {
        triggerSantaFromFireplace();
      } else {
        toastMsg.textContent = '💨 Şömine söndü, Noel Baba içeriden çıktı!';
      }
    } else if (data.type === 'santa') {
      tellRandomJoke();
    } else if (data.type === 'trapGift' && sceneState === 'GIFT_PICK') {
      handleTrapGift(data.trapId);
    } else if (data.type === 'tree' || data.type === 'trapGift') {
      if (sceneState === 'SANTA_OUT' || sceneState === 'DIALOGUE') {
        triggerTreeRoast();
      } else {
        playChime(784);
        spawn3DSparks(hit.point, 0xffd166);
        toastMsg.textContent = '🎄 Çam ağacının ışıkları parladı!';
      }
    } else if (data.type === 'stocking') {
      playChime(659);
      spawn3DSparks(hit.point, 0xff4d6d);
      toastMsg.textContent = data.msg;
    } else if (data.type === 'sofa') {
      playChime(587);
      toastMsg.textContent = '🛋️ Ekose koltukta yeni yıl keyfi!';
    } else if (data.type === 'table') {
      playChime(698);
      toastMsg.textContent = '🍪 Sıcak kahveler ve kurabiyeler hazır!';
    } else if (data.type === 'door') {
      playChime(520);
      openDoorModal();
    } else if (data.type === 'flowerNote') {
      openFlowerNoteModal();
    }
  }
});

// --- ANİMASYON ---
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();

  // Kamera hedefi (Duruma göre: Bekleme / Kapı / Gizli Oda / Şömine / Hediye Seçimi)
  let tgtP = baseCamPos;
  let tgtL = baseLookAt;
  if (sceneState === 'SECRET_ROOM') {
    tgtP = secretCamPos;
    tgtL = secretLookTarget;
  } else if (sceneState === 'DOOR_LOOK') {
    tgtP = doorLookCamPos;
    tgtL = doorLookTarget;
  } else if (sceneState === 'GIFT_PICK') {
    tgtP = zoomCamPos;
    tgtL = zoomLookAt;
  } else if ((sceneState === 'SANTA_OUT' || sceneState === 'DIALOGUE') && !discoMode) {
    tgtP = fpCamPos;
    tgtL = fpLookAt;
  }

  // Kapı açılma animasyonu
  const targetDoorRot = doorOpen ? -Math.PI * 0.55 : 0;
  doorPivot.rotation.y += (targetDoorRot - doorPivot.rotation.y) * 0.08;
  doorArrowGroup.visible = !doorOpen;
  doorArrowGroup.position.y = 2.72 + Math.sin(t * 4.2) * 0.11;

  const targetPos = tgtP.clone();
  targetPos.x += mouseParallax.x * 0.14;
  targetPos.y -= mouseParallax.y * 0.08;
  if (t < shakeUntil) {
    targetPos.x += (Math.random() - 0.5) * 0.18;
    targetPos.y += (Math.random() - 0.5) * 0.14;
  }
  camera.position.lerp(targetPos, 0.055);

  const targetLook = tgtL.clone();
  targetLook.x += mouseParallax.x * 0.05;
  targetLook.y -= mouseParallax.y * 0.03;
  currentLookAt.lerp(targetLook, 0.055);
  camera.lookAt(currentLookAt);

  // Noel Baba bacadan fırlama & halıya iniş animasyonu
  if (santaGroup.visible && santaLaunchTime >= 0) {
    const elapsed = t - santaLaunchTime;
    const dur = 0.85;
    if (elapsed < dur) {
      const p = elapsed / dur;
      santaGroup.position.lerpVectors(santaStartPos, santaLandPos, p);
      santaGroup.position.y += Math.sin(p * Math.PI) * 0.95;
      santaGroup.rotation.x = Math.sin(p * Math.PI) * 0.8;
      santaGroup.rotation.y = p * Math.PI * 2 + santaTargetRotY;
    } else {
      santaGroup.position.copy(santaLandPos);
      santaGroup.rotation.x = 0;
      santaGroup.rotation.y += (santaTargetRotY - santaGroup.rotation.y) * 0.1;
      if (sceneState === 'SANTA_OUT') sceneState = 'DIALOGUE';
    }
  }

  // Şömine & Köz
  if (fireLit) {
    fireLight.intensity = 3.2 + Math.sin(t * 13) * 0.42 + Math.cos(t * 23) * 0.24;
    updateFireCanvas(t);
    coalEmbers.forEach((c) => {
      c.mat.emissiveIntensity = 1.7 + Math.sin(t * 4.5 + c.phase) * 0.65;
    });
    fireEmbers.forEach((em) => {
      em.position.y += em.userData.speed;
      em.position.x += Math.sin(t * 6 + em.userData.phase) * 0.0025;
      if (em.position.y > 0.85) {
        em.position.y = 0.2;
        em.position.x = (Math.random() - 0.5) * 0.45;
      }
    });
  } else {
    fireLight.intensity += (0.35 - fireLight.intensity) * 0.08;
    coalEmbers.forEach((c) => {
      c.mat.emissiveIntensity += (0.25 - c.mat.emissiveIntensity) * 0.06;
    });
  }

  stockings.forEach((s) => {
    s.group.rotation.z = Math.sin(t * 1.8 + s.offset) * 0.035;
  });

  // Hediye kutusu parlama (State 4)
  giftBoxes.forEach((gb, idx) => {
    if (sceneState === 'GIFT_PICK') {
      gb.mat.emissive.setHex(0xffb703);
      gb.mat.emissiveIntensity = 0.35 + Math.sin(t * 5 + idx) * 0.25;
      gb.group.position.y = 0.12 + Math.abs(Math.sin(t * 3.5 + idx)) * 0.04;
    } else {
      gb.mat.emissiveIntensity = 0;
    }
  });

  const container = document.getElementById('canvasContainer');
const countdownText = document.getElementById('countdownText');
const toastMsg = document.getElementById('toastMsg');
const soundToggle = document.getElementById('soundToggle');
const openSurpriseBtn = document.getElementById('openSurpriseBtn');
const surpriseModal = document.getElementById('surpriseModal');
const closeModalBtn = document.getElementById('closeModalBtn');
const okGiftBtn = document.getElementById('okGiftBtn');

const santaDialog = document.getElementById('santaDialog');
const santaLine = document.getElementById('santaLine');
const santaChoices = document.getElementById('santaChoices');
const btnWhereGift = document.getElementById('btnWhereGift');
const btnJoke = document.getElementById('btnJoke');
const btnPickGift = document.getElementById('btnPickGift');
// --- KAPI ŞİFRESİ VE GİZLİ MESAJ AYARI (BURADAN ÖZELLEŞTİREBİLİRSİN) ---
const DOOR_PASSWORD = '193725'; // Kapı şifresi
const DOOR_HINT = '💡 İpucu: Ekran kilidimi açan 6 rakam 😊😊';
const DOOR_SECRET_MESSAGE =
  "Bu kapıyı açabildiğine göre bazı şeyler hâlâ yerli yerinde. 2027'de kalbini yoran ne varsa geride kalsın, yüzünü güldüren her şey çoğalsın. İyi seneler.";

const backToRoomBtn = document.getElementById('backToRoomBtn');

const doorModal = document.getElementById('doorModal');
const doorModalCard = document.getElementById('doorModalCard');
const closeDoorModalBtn = document.getElementById('closeDoorModalBtn');
const doorHintText = document.getElementById('doorHintText');
const doorPassInput = document.getElementById('doorPassInput');
const doorErrorMsg = document.getElementById('doorErrorMsg');
const unlockDoorBtn = document.getElementById('unlockDoorBtn');
const doorLockArea = document.getElementById('doorLockArea');
const doorSecretArea = document.getElementById('doorSecretArea');
const doorSecretMsg = document.getElementById('doorSecretMsg');
const doorModalTitle = document.getElementById('doorModalTitle');

const modalBadge = document.querySelector('.modal-badge');
const modalYear = document.querySelector('.modal-year');
const modalText = document.querySelector('.modal-text');

let soundEnabled = true;
let sceneState = 'WAITING'; // WAITING | SANTA_OUT | DIALOGUE | GIFT_PICK
let fireLit = true;
let discoMode = false;
let treeCrazyUntil = 0;
let shakeUntil = 0;
let lastJokeIndex = -1;

const santaJokes = [
  '❄️ 2026’nın bütün dertlerini bacada bıraktım, artık kimin bacasıysa geçmiş olsun.',
  '🎁 Bana "hediye getir" dediler, ben de kendimi getirdim. Beğenemedin mi?',
  '💸 Ekonomik kriz geyikleri de vurdu, bu sene tek beygirli kızağa geçtik.',
  '🦌 Geyikler grevde, buraya kadar navigasyonla dolmuşa binip geldim.',
  '☕ Süt ve kurabiye bırakmışsınız ama şekersiz çay yok mu kral?',
  '📱 TikTok hikayesinden görüp gelenlere özel indirimli boş kutu veriyoruz.',
  '🎄 Ağaca baktım da... benden çok ışık yakıyor maşallah, elektrik faturasını kim ödüyor?',
  '🔥 Şömineyi söndürmeden niye çağırıyorsunuz, az kalsın tandır oluyorduk!',
  '⏳ 2027’ye girince hayatın değişmeyecek ama en azından takvim değişiyor.'
];

const fortunes = [
  '🔥 Şömine başında sıcacık, huzur dolu bir 2027 seni bekliyor!',
  '🎄 Köşedeki ağacın yıldızı gibi parlayacağın bir yıl olacak!',
  '💸 2027’de bereketin hiç eksik olmayacak, sürpriz kazançlar kapıda!',
  '✈️ Yeni yılda doğayla iç içe unutulmaz bir tatil yapacaksın.',
  '💘 Kalbini ısıtacak çok özel biriyle yolların kesişebilir!'
];

function playChime(freq = 660) {
  if (!soundEnabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const audioCtx = new AudioCtx();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.35, audioCtx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.32);
  } catch (_) {}
}

// --- ORTAM YANSIMA HARİTASI (Akşam / Gece İç Mekan Kontrastı) ---
function createWarmRoomEnvMap() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#22283a');
  grad.addColorStop(0.45, '#6b5344');
  grad.addColorStop(0.55, '#3b2517');
  grad.addColorStop(1, '#120b08');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  const glow = ctx.createRadialGradient(140, 145, 6, 140, 145, 85);
  glow.addColorStop(0, 'rgba(255, 150, 65, 0.9)');
  glow.addColorStop(1, 'rgba(255, 150, 65, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(55, 60, 170, 170);

  const cool = ctx.createRadialGradient(390, 110, 6, 390, 110, 90);
  cool.addColorStop(0, 'rgba(110, 150, 210, 0.45)');
  cool.addColorStop(1, 'rgba(110, 150, 210, 0)');
  ctx.fillStyle = cool;
  ctx.fillRect(300, 20, 180, 180);

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

// --- YUVARLATILMIŞ KUTU ---
function createRoundedBox(w, h, d, radius = 0.03) {
  const shape = new THREE.Shape();
  const x = -w / 2 + radius;
  const y = -h / 2 + radius;
  const rw = w - radius * 2;
  const rh = h - radius * 2;
  shape.moveTo(x, y - radius);
  shape.lineTo(x + rw, y - radius);
  shape.quadraticCurveTo(x + rw + radius, y - radius, x + rw + radius, y);
  shape.lineTo(x + rw + radius, y + rh);
  shape.quadraticCurveTo(x + rw + radius, y + rh + radius, x + rw, y + rh + radius);
  shape.lineTo(x, y + rh + radius);
  shape.quadraticCurveTo(x - radius, y + rh + radius, x - radius, y + rh);
  shape.lineTo(x - radius, y);
  shape.quadraticCurveTo(x - radius, y - radius, x, y - radius);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: d - radius * 2,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: radius,
    bevelThickness: radius
  });
  geo.center();
  return geo;
}

// --- GERÇEK ÇAM DALI İĞNE YAPRAK DOKUSU ---
function createPineBranchTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  ctx.strokeStyle = '#361f11';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(128, 250);
  ctx.quadraticCurveTo(126, 130, 128, 18);
  ctx.stroke();

  for (let i = 0; i < 440; i++) {
    const t = Math.random();
    const y = 240 - t * 215;
    const spread = (1 - t * 0.55) * 95;
    const side = Math.random() < 0.5 ? -1 : 1;
    const len = 18 + Math.random() * 28;
    const angle = side * (0.45 + Math.random() * 0.85);
    const g = 52 + Math.floor(Math.random() * 44);
    ctx.strokeStyle = `rgb(${Math.floor(g * 0.3)}, ${g}, ${Math.floor(g * 0.42)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(128, y);
    ctx.lineTo(128 + Math.sin(angle) * Math.min(len, spread), y - Math.cos(angle) * len * 0.75);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function createShadowBlobTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function createCornerAOTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, 'rgba(12, 7, 4, 0.48)');
  grad.addColorStop(1, 'rgba(12, 7, 4, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 64);
  return new THREE.CanvasTexture(c);
}

// --- YÜKSEK ÇÖZÜNÜRLÜKLÜ DOKULAR ---
function createWoodFloorTextures() {
  const c = document.createElement('canvas');
  const b = document.createElement('canvas');
  c.width = b.width = 512;
  c.height = b.height = 512;
  const ctx = c.getContext('2d');
  const btx = b.getContext('2d');
  ctx.fillStyle = '#3d2213';
  ctx.fillRect(0, 0, 512, 512);
  btx.fillStyle = '#888';
  btx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  for (let y = 0; y < 512; y += plankH) {
    const shift = ((y / plankH) % 2) * 128;
    for (let x = -128; x < 512; x += 256) {
      const shade = 48 + ((x * 7 + y * 13) & 14);
      ctx.fillStyle = `rgb(${shade + 22}, ${Math.floor(shade * 0.58)}, ${Math.floor(shade * 0.34)})`;
      ctx.fillRect(x + shift + 2, y + 2, 252, plankH - 3);
      ctx.strokeStyle = 'rgba(16, 7, 3, 0.28)';
      ctx.lineWidth = 1;
      for (let g = 0; g < 6; g++) {
        ctx.beginPath();
        const gy = y + 8 + g * 9;
        ctx.moveTo(x + shift + 4, gy);
        ctx.bezierCurveTo(x + shift + 80, gy + 3, x + shift + 170, gy - 3, x + shift + 250, gy);
        ctx.stroke();
      }
      btx.strokeStyle = '#222';
      btx.lineWidth = 3;
      btx.strokeRect(x + shift, y, 256, plankH);
    }
  }
  const map = new THREE.CanvasTexture(c);
  const bump = new THREE.CanvasTexture(b);
  map.encoding = THREE.sRGBEncoding;
  [map, bump].forEach((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3.5, 3.5);
  });
  return { map, bump };
}

function createPlasterBump() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(512, 512);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 115 + Math.random() * 28;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  return tex;
}

function createPlaidTextures() {
  const c = document.createElement('canvas');
  const b = document.createElement('canvas');
  c.width = b.width = 512;
  c.height = b.height = 512;
  const ctx = c.getContext('2d');
  const btx = b.getContext('2d');

  ctx.fillStyle = '#e5dfd4';
  ctx.fillRect(0, 0, 512, 512);
  btx.fillStyle = '#808080';
  btx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = 'rgba(22, 22, 25, 0.88)';
  for (let i = 0; i < 512; i += 48) {
    ctx.fillRect(i, 0, 20, 512);
    ctx.fillRect(0, i, 512, 20);
  }
  ctx.fillStyle = 'rgba(90, 88, 84, 0.35)';
  for (let i = 24; i < 512; i += 48) {
    ctx.fillRect(i, 0, 4, 512);
    ctx.fillRect(0, i, 512, 4);
  }

  for (let i = 0; i < 512; i += 3) {
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fillRect(i, 0, 1, 512);
    ctx.fillRect(0, i, 512, 1);
    btx.fillStyle = i % 6 === 0 ? '#a8a8a8' : '#646464';
    btx.fillRect(i, 0, 1, 512);
    btx.fillRect(0, i, 512, 1);
  }

  const map = new THREE.CanvasTexture(c);
  const bump = new THREE.CanvasTexture(b);
  map.encoding = THREE.sRGBEncoding;
  [map, bump].forEach((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1.6, 1.6);
  });
  return { map, bump };
}

function createRugTextures() {
  const c = document.createElement('canvas');
  const b = document.createElement('canvas');
  c.width = b.width = 1024;
  c.height = b.height = 1024;
  const ctx = c.getContext('2d');
  const btx = b.getContext('2d');

  const grad = ctx.createRadialGradient(512, 512, 80, 512, 512, 700);
  grad.addColorStop(0, '#8c0d19');
  grad.addColorStop(1, '#5e060e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  ctx.strokeStyle = 'rgba(196, 150, 56, 0.72)';
  ctx.lineWidth = 10;
  ctx.strokeRect(26, 26, 972, 972);

  [
    [130, 130],
    [894, 130],
    [130, 894],
    [894, 894]
  ].forEach(([cx, cy]) => {
    ctx.save();
    ctx.globalAlpha = 0.78;
    for (let a = 0; a < 8; a++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((a * Math.PI) / 4);
      ctx.fillStyle = a % 2 === 0 ? '#275431' : '#1b3d22';
      ctx.beginPath();
      ctx.ellipse(50, 0, 44, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (let a = 0; a < 6; a++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((a * Math.PI) / 3);
      ctx.fillStyle = a % 2 === 0 ? '#cfa042' : '#b82525';
      ctx.beginPath();
      ctx.ellipse(26, 0, 26, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  });

  btx.fillStyle = '#808080';
  btx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 18000; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,220,200,0.03)';
    ctx.fillRect(x, y, 3, 3);
    btx.fillStyle = i % 2 === 0 ? '#a8a8a8' : '#585858';
    btx.fillRect(x, y, 3, 3);
  }

  const map = new THREE.CanvasTexture(c);
  const bump = new THREE.CanvasTexture(b);
  map.encoding = THREE.sRGBEncoding;
  return { map, bump };
}

function createBrickTextures() {
  const c = document.createElement('canvas');
  const b = document.createElement('canvas');
  c.width = b.width = 256;
  c.height = b.height = 256;
  const ctx = c.getContext('2d');
  const btx = b.getContext('2d');
  ctx.fillStyle = '#4e443e';
  ctx.fillRect(0, 0, 256, 256);
  btx.fillStyle = '#222';
  btx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 24) {
    const offset = (y / 24) % 2 === 0 ? 0 : 24;
    for (let x = -24; x < 256; x += 48) {
      const r = 128 + ((x * 3 + y * 5) % 26);
      const g = 82 + ((x + y) % 16);
      const bl = 65 + ((x * 2) % 12);
      ctx.fillStyle = `rgb(${r},${g},${bl})`;
      ctx.fillRect(x + offset + 2, y + 2, 44, 20);
      btx.fillStyle = '#ddd';
      btx.fillRect(x + offset + 2, y + 2, 44, 20);
    }
  }
  const map = new THREE.CanvasTexture(c);
  const bump = new THREE.CanvasTexture(b);
  map.encoding = THREE.sRGBEncoding;
  [map, bump].forEach((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 2);
  });
  return { map, bump };
}

function createPaintingTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 340;
  const ctx = c.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, 240);
  sky.addColorStop(0, '#182432');
  sky.addColorStop(1, '#6e5245');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 340);

  ctx.fillStyle = '#2b3b4a';
  ctx.beginPath();
  ctx.moveTo(0, 240);
  ctx.lineTo(130, 110);
  ctx.lineTo(260, 210);
  ctx.lineTo(390, 95);
  ctx.lineTo(512, 220);
  ctx.lineTo(512, 340);
  ctx.lineTo(0, 340);
  ctx.fill();

  ctx.fillStyle = '#d4dde6';
  ctx.fillRect(0, 235, 512, 105);

  ctx.fillStyle = '#182820';
  for (let x = 20; x < 500; x += 45) {
    const h = 45 + (x % 35);
    ctx.beginPath();
    ctx.moveTo(x, 245);
    ctx.lineTo(x + 14, 245 - h);
    ctx.lineTo(x + 28, 245);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

// --- 3D SAHNE & KAMERA (PARALLAX + YUMUŞAK ZOOM) ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0d0807);
scene.environment = createWarmRoomEnvMap();

const baseCamPos = new THREE.Vector3(4.35, 1.82, 4.55);
const baseLookAt = new THREE.Vector3(-0.1, 1.25, -0.85);
const zoomCamPos = new THREE.Vector3(-0.35, 1.05, 0.45);
const zoomLookAt = new THREE.Vector3(-2.12, 0.28, -1.68);

let isZoomedIn = false;
let mouseParallax = { x: 0, y: 0 };
const currentLookAt = baseLookAt.clone();

function getResponsiveFov() {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  return aspect < 1.35 ? 56 : 48;
}

const camera = new THREE.PerspectiveCamera(
  getResponsiveFov(),
  window.innerWidth / window.innerHeight,
  0.1,
  40
);
camera.position.copy(baseCamPos);
camera.lookAt(baseLookAt);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.98;
container.appendChild(renderer.domElement);

// --- AKŞAM KONTRASTI & SICAK-SOĞUK IŞIK DENGESİ ---
const hemiLight = new THREE.HemisphereLight(0x9eb8de, 0x26160e, 0.22);
scene.add(hemiLight);

const coolFillLight = new THREE.DirectionalLight(0x6b92cc, 0.42);
coolFillLight.position.set(4.5, 3.8, 3.2);
scene.add(coolFillLight);

const roomKeyLight = new THREE.SpotLight(0xffd2a6, 0.62, 16, Math.PI / 2.2, 0.85, 1.4);
roomKeyLight.position.set(2.2, 4.2, 2.5);
roomKeyLight.castShadow = true;
roomKeyLight.shadow.mapSize.set(2048, 2048);
roomKeyLight.shadow.bias = -0.0006;
roomKeyLight.shadow.normalBias = 0.02;
roomKeyLight.shadow.radius = 4;
scene.add(roomKeyLight);

const fireLight = new THREE.PointLight(0xff721c, 3.4, 9.5, 1.6);
fireLight.position.set(-2.35, 0.58, -0.15);
fireLight.castShadow = true;
fireLight.shadow.mapSize.set(1024, 1024);
fireLight.shadow.bias = -0.0006;
fireLight.shadow.radius = 4;
scene.add(fireLight);

// --- MALZEMELER ---
const floorTex = createWoodFloorTextures();
const plasterBump = createPlasterBump();
const brickTex = createBrickTextures();
const plaidTex = createPlaidTextures();
const rugTex = createRugTextures();
const pineBranchTex = createPineBranchTexture();
const shadowBlobTex = createShadowBlobTexture();
const cornerAOTexture = createCornerAOTexture();

const floorMat = new THREE.MeshStandardMaterial({
  map: floorTex.map,
  bumpMap: floorTex.bump,
  bumpScale: 0.015,
  roughness: 0.44,
  metalness: 0.06
});

const wallMat = new THREE.MeshStandardMaterial({
  color: 0xd9cbbd,
  bumpMap: plasterBump,
  bumpScale: 0.012,
  roughness: 0.94
});

const whiteWoodMat = new THREE.MeshStandardMaterial({
  color: 0xede8de,
  roughness: 0.48,
  metalness: 0.04
});

const darkBeamMat = new THREE.MeshStandardMaterial({
  color: 0x381f12,
  roughness: 0.78,
  metalness: 0.05
});

const pineCardMat = new THREE.MeshStandardMaterial({
  map: pineBranchTex,
  alphaTest: 0.35,
  side: THREE.DoubleSide,
  roughness: 0.85
});

function addContactShadow(x, z, sx, sz) {
  const s = new THREE.Mesh(
    new THREE.PlaneGeometry(sx, sz),
    new THREE.MeshBasicMaterial({ map: shadowBlobTex, transparent: true, depthWrite: false })
  );
  s.rotation.x = -Math.PI / 2;
  s.position.set(x, 0.022, z);
  scene.add(s);
}

// --- ODA ---
const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), floorMat);
floor.rotation.x = -Math.PI / 2;
floor.position.set(0.5, 0, 0.5);
floor.receiveShadow = true;
scene.add(floor);

const rug = new THREE.Mesh(
  new THREE.BoxGeometry(4.3, 0.016, 4.3),
  new THREE.MeshStandardMaterial({
    map: rugTex.map,
    bumpMap: rugTex.bump,
    bumpScale: 0.012,
    roughness: 0.98
  })
);
rug.position.set(0.4, 0.008, 0.55);
rug.receiveShadow = true;
scene.add(rug);

const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4.6, 10.5), wallMat);
leftWall.position.set(-3.2, 2.3, 1.5);
leftWall.receiveShadow = true;
scene.add(leftWall);

const rightWallLeft = new THREE.Mesh(new THREE.BoxGeometry(6.0, 4.6, 0.2), wallMat);
rightWallLeft.position.set(-0.75, 2.3, -3.2);
rightWallLeft.receiveShadow = true;
const rightWallRight = new THREE.Mesh(new THREE.BoxGeometry(3.5, 4.6, 0.2), wallMat);
rightWallRight.position.set(5.0, 2.3, -3.2);
rightWallRight.receiveShadow = true;
const rightWallTop = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.34, 0.2), wallMat);
rightWallTop.position.set(2.75, 3.43, -3.2);
scene.add(rightWallLeft, rightWallRight, rightWallTop);

const aoMat = new THREE.MeshBasicMaterial({ map: cornerAOTexture, transparent: true, depthWrite: false });
const cornerAO1 = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 4.4), aoMat);
cornerAO1.position.set(-3.09, 2.2, -2.72);
cornerAO1.rotation.y = Math.PI / 2;
const cornerAO2 = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 4.4), aoMat);
cornerAO2.position.set(-2.72, 2.2, -3.09);
scene.add(cornerAO1, cornerAO2);

const baseL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 10.5), whiteWoodMat);
baseL.position.set(-3.18, 0.1, 1.5);
const baseRL = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.2, 0.24), whiteWoodMat);
baseRL.position.set(-0.75, 0.1, -3.18);
const baseRR = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.2, 0.24), whiteWoodMat);
baseRR.position.set(5.0, 0.1, -3.18);
scene.add(baseL, baseRL, baseRR);

const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), wallMat);
ceiling.rotation.x = Math.PI / 2;
ceiling.position.set(0.5, 4.5, 0.5);
scene.add(ceiling);

[
  [-2.95, 4.35, 1.5, 0.34, 0.32, 10.5],
  [-0.1, 4.35, 1.5, 0.34, 0.32, 10.5],
  [1.5, 4.35, -2.95, 10.5, 0.32, 0.34],
  [1.5, 4.35, -0.1, 10.5, 0.32, 0.34]
].forEach(([x, y, z, w, h, d]) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), darkBeamMat);
  b.position.set(x, y, z);
  b.castShadow = true;
  scene.add(b);
});

const lanternLights = [];
function addGarlandWall(isLeft) {
  for (let i = 0; i < 30; i++) {
    const t = i / 29;
    const pos = -3.05 + t * 6.8;
    const sag = Math.abs(Math.sin(t * Math.PI * 3)) * 0.2;
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.36), pineCardMat);
    card.rotation.z = Math.PI / 2 + (i % 2 === 0 ? 0.2 : -0.2);
    card.rotation.y = isLeft ? Math.PI / 2 : 0;
    card.position.set(isLeft ? -2.96 : pos, 4.05 - sag, isLeft ? pos : -2.96);
    scene.add(card);
  }

  [-1.2, 1.6].forEach((offset) => {
    const lGrp = new THREE.Group();
    lGrp.position.set(isLeft ? -2.9 : offset, 3.55, isLeft ? offset : -2.9);

    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.4), darkBeamMat);
    cord.position.y = 0.25;

    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.2, 16),
      new THREE.MeshStandardMaterial({
        color: 0xc92222,
        emissive: 0xff2211,
        emissiveIntensity: 1.7,
        roughness: 0.15
      })
    );
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.07, 16), darkBeamMat);
    cap.position.y = 0.13;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.025, 16), darkBeamMat);
    base.position.y = -0.11;

    const pt = new THREE.PointLight(0xff3822, 0.75, 3.8, 1.8);
    lGrp.add(cord, glass, cap, base, pt);
    scene.add(lGrp);
    lanternLights.push(pt);
  });
}
addGarlandWall(true);
addGarlandWall(false);

const interactables = [];

// --- 1. SOL DUVAR: ŞÖMİNE ---
const fpGroup = new THREE.Group();
fpGroup.position.set(-2.75, 0, -0.15);
fpGroup.rotation.y = Math.PI / 2;

const hearthSlab = new THREE.Mesh(
  createRoundedBox(2.78, 0.08, 0.98, 0.02),
  new THREE.MeshStandardMaterial({ color: 0x5c504b, roughness: 0.65 })
);
hearthSlab.position.set(0, 0.04, 0.16);
hearthSlab.receiveShadow = true;
fpGroup.add(hearthSlab);

[-1.02, 1.02].forEach((cx) => {
  const col = new THREE.Mesh(createRoundedBox(0.38, 1.85, 0.62, 0.02), whiteWoodMat);
  col.position.set(cx, 0.95, 0);
  col.castShadow = true;
  fpGroup.add(col);
});

const topBar = new THREE.Mesh(createRoundedBox(2.45, 0.4, 0.64, 0.02), whiteWoodMat);
topBar.position.set(0, 1.72, 0);
const mantelShelf = new THREE.Mesh(createRoundedBox(2.76, 0.11, 0.8, 0.02), whiteWoodMat);
mantelShelf.position.set(0, 1.98, 0.05);
mantelShelf.castShadow = true;
fpGroup.add(topBar, mantelShelf);

const brickBack = new THREE.Mesh(
  new THREE.BoxGeometry(1.7, 1.5, 0.45),
  new THREE.MeshStandardMaterial({
    map: brickTex.map,
    bumpMap: brickTex.bump,
    bumpScale: 0.025,
    roughness: 0.9
  })
);
brickBack.position.set(0, 0.8, -0.08);
brickBack.userData = { type: 'fireplace' };
fpGroup.add(brickBack);
interactables.push(brickBack);

const frameMetalMat = new THREE.MeshStandardMaterial({ color: 0x161618, metalness: 0.7, roughness: 0.35 });
const fTop = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.07, 0.06), frameMetalMat);
fTop.position.set(0, 1.03, 0.17);
const fLeft = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.98, 0.06), frameMetalMat);
fLeft.position.set(-0.585, 0.56, 0.17);
const fRight = fLeft.clone();
fRight.position.set(0.585, 0.56, 0.17);
fpGroup.add(fTop, fLeft, fRight);

const firebox = new THREE.Mesh(
  new THREE.BoxGeometry(1.12, 0.94, 0.03),
  new THREE.MeshBasicMaterial({ color: 0x0b0402 })
);
firebox.position.set(0, 0.55, 0.155);
firebox.userData = { type: 'fireplace' };
fpGroup.add(firebox);
interactables.push(firebox);

const grateMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1c, metalness: 0.8, roughness: 0.4 });
for (let gx = -0.34; gx <= 0.34; gx += 0.17) {
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.03, 0.22), grateMat);
  bar.position.set(gx, 0.14, 0.28);
  fpGroup.add(bar);
}

const coalEmbers = [];
for (let i = 0; i < 28; i++) {
  const isHot = i % 3 !== 0;
  const coalMat = new THREE.MeshStandardMaterial({
    color: isHot ? 0x260802 : 0x1a1615,
    emissive: isHot ? 0xff3b00 : 0x661200,
    emissiveIntensity: isHot ? 1.9 + (i % 4) * 0.35 : 0.4,
    roughness: 0.92
  });
  const coal = new THREE.Mesh(new THREE.DodecahedronGeometry(0.038 + (i % 3) * 0.015, 0), coalMat);
  coal.position.set(
    ((i * 37) % 100 - 50) * 0.0075,
    0.15 + (i % 3) * 0.018,
    0.22 + ((i * 19) % 100) * 0.0012
  );
  coal.rotation.set(i, i * 0.6, i * 0.3);
  fpGroup.add(coal);
  if (isHot) coalEmbers.push({ mat: coalMat, phase: i * 0.7 });
}

function createCharredWoodTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#24140c';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 28; i++) {
    ctx.strokeStyle = i % 3 === 0 ? '#ff5500' : '#110804';
    ctx.lineWidth = i % 3 === 0 ? 1.8 : 2.5;
    ctx.beginPath();
    const y = (i / 28) * 128;
    ctx.moveTo(0, y);
    ctx.lineTo(128, y + ((i % 5) - 2) * 4);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}
const charredTex = createCharredWoodTexture();
const charredLogMat = new THREE.MeshStandardMaterial({
  map: charredTex,
  emissiveMap: charredTex,
  emissive: new THREE.Color(0xff4400),
  emissiveIntensity: 0.85,
  roughness: 0.92
});

[
  { x: -0.04, y: 0.21, z: 0.28, rz: 1.5, ry: 0.15, len: 0.74 },
  { x: 0.06, y: 0.24, z: 0.26, rz: 1.65, ry: -0.3, len: 0.68 },
  { x: -0.1, y: 0.29, z: 0.29, rz: 1.32, ry: 0.45, len: 0.56 },
  { x: 0.12, y: 0.28, z: 0.27, rz: 1.82, ry: -0.45, len: 0.54 }
].forEach((l) => {
  const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, l.len, 12), charredLogMat);
  lg.position.set(l.x, l.y, l.z);
  lg.rotation.set(0, l.ry, l.rz);
  fpGroup.add(lg);
});

const fireCanvas = document.createElement('canvas');
fireCanvas.width = 128;
fireCanvas.height = 160;
const fireCtx = fireCanvas.getContext('2d');
const dynamicFireTex = new THREE.CanvasTexture(fireCanvas);
dynamicFireTex.encoding = THREE.sRGBEncoding;

function updateFireCanvas(t) {
  fireCtx.clearRect(0, 0, 128, 160);
  const tongues = [
    { x: 34, w: 22, h: 95, spd: 8.5, ph: 0 },
    { x: 64, w: 30, h: 128, spd: 7.2, ph: 1.4 },
    { x: 92, w: 24, h: 98, spd: 9.1, ph: 2.7 },
    { x: 50, w: 18, h: 82, spd: 11.0, ph: 4.1 },
    { x: 78, w: 18, h: 86, spd: 10.2, ph: 5.3 }
  ];
  tongues.forEach((tg) => {
    const sway = Math.sin(t * tg.spd + tg.ph) * 8;
    const tipY = 152 - tg.h - Math.cos(t * (tg.spd * 1.3) + tg.ph) * 14;
    const grad = fireCtx.createLinearGradient(tg.x, 154, tg.x + sway, tipY);
    grad.addColorStop(0, 'rgba(255, 245, 190, 0.95)');
    grad.addColorStop(0.35, 'rgba(255, 145, 20, 0.85)');
    grad.addColorStop(0.75, 'rgba(235, 50, 5, 0.45)');
    grad.addColorStop(1, 'rgba(180, 20, 0, 0)');
    fireCtx.fillStyle = grad;
    fireCtx.beginPath();
    fireCtx.moveTo(tg.x - tg.w * 0.5, 154);
    fireCtx.quadraticCurveTo(tg.x - tg.w * 0.4 + sway * 0.4, (154 + tipY) * 0.5, tg.x + sway, tipY);
    fireCtx.quadraticCurveTo(tg.x + tg.w * 0.4 + sway * 0.4, (154 + tipY) * 0.5, tg.x + tg.w * 0.5, 154);
    fireCtx.closePath();
    fireCtx.fill();
  });
  dynamicFireTex.needsUpdate = true;
}

const flameMat = new THREE.MeshBasicMaterial({
  map: dynamicFireTex,
  blending: THREE.AdditiveBlending,
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide
});

const flamePlanes = [];
[
  { x: 0, z: 0.28, ry: 0, w: 0.74, h: 0.66 },
  { x: -0.05, z: 0.3, ry: 0.35, w: 0.58, h: 0.54 },
  { x: 0.06, z: 0.27, ry: -0.35, w: 0.56, h: 0.52 }
].forEach((p) => {
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h), flameMat);
  pl.position.set(p.x, 0.44, p.z);
  pl.rotation.y = p.ry;
  fpGroup.add(pl);
  flamePlanes.push(pl);
});

const fireEmbers = [];
for (let i = 0; i < 16; i++) {
  const em = new THREE.Mesh(
    new THREE.SphereGeometry(0.008, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0xffaa33 })
  );
  em.position.set(((i * 29) % 100 - 50) * 0.006, 0.22 + (i % 5) * 0.1, 0.28);
  em.userData = { speed: 0.006 + (i % 4) * 0.002, phase: i * 0.9 };
  fpGroup.add(em);
  fireEmbers.push(em);
}

const basket = new THREE.Mesh(
  new THREE.CylinderGeometry(0.24, 0.2, 0.36, 16, 1, true),
  new THREE.MeshStandardMaterial({ color: 0x6b4429, roughness: 0.92, side: THREE.DoubleSide })
);
basket.position.set(-1.62, 0.18, 0.25);
fpGroup.add(basket);
const cutWoodMat = new THREE.MeshStandardMaterial({ color: 0xc9a87c, roughness: 0.85 });
const barkLogMat = new THREE.MeshStandardMaterial({ color: 0x452815, roughness: 0.95 });
[
  { dx: -0.07, dz: 0.04, rz: -0.15 },
  { dx: 0.06, dz: -0.04, rz: 0.18 },
  { dx: 0.0, dz: 0.06, rz: 0.04 }
].forEach((bl) => {
  const bLog = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.06, 0.42, 12),
    [barkLogMat, cutWoodMat, barkLogMat]
  );
  bLog.position.set(-1.62 + bl.dx, 0.26, 0.25 + bl.dz);
  bLog.rotation.z = bl.rz;
  bLog.castShadow = true;
  fpGroup.add(bLog);
});

const vaseProfile = [
  new THREE.Vector2(0.0, 0.0),
  new THREE.Vector2(0.1, 0.0),
  new THREE.Vector2(0.14, 0.14),
  new THREE.Vector2(0.11, 0.28),
  new THREE.Vector2(0.07, 0.34),
  new THREE.Vector2(0.09, 0.38)
];
const vaseGeo = new THREE.LatheGeometry(vaseProfile, 24);
const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.25, metalness: 0.06 });

[-0.68, 0, 0.68].forEach((vx, idx) => {
  const scaleY = idx === 1 ? 0.65 : 1.0;
  const vase = new THREE.Mesh(vaseGeo, ceramicMat);
  vase.scale.set(1, scaleY, 1);
  vase.position.set(vx, 2.04, 0.08);
  vase.castShadow = true;

  const candle = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xffe89e })
  );
  candle.position.set(vx, 2.04 + 0.4 * scaleY, 0.08);
  fpGroup.add(vase, candle);
});

[-0.45, 0.45].forEach((gx) => {
  const sprig = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.2), pineCardMat);
  sprig.rotation.x = -Math.PI / 2 + 0.25;
  sprig.position.set(gx, 2.06, 0.22);
  fpGroup.add(sprig);
});

// --- ÇORAPLAR ---
function createSnowflakeStockingTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b30d19';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.07)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }

  function drawSnowflake(cx, cy, r) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    for (let a = 0; a < 6; a++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r);
      ctx.moveTo(0, -r * 0.55);
      ctx.lineTo(-r * 0.25, -r * 0.78);
      ctx.moveTo(0, -r * 0.55);
      ctx.lineTo(r * 0.25, -r * 0.78);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawSnowflake(56, 64, 24);
  drawSnowflake(188, 128, 30);
  drawSnowflake(76, 198, 20);
  drawSnowflake(200, 42, 14);

  ctx.fillStyle = '#ffffff';
  [
    [130, 42], [28, 134], [122, 120], [148, 212], [220, 210], [28, 232]
  ].forEach(([dx, dy]) => {
    ctx.beginPath();
    ctx.arc(dx, dy, 4.2, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.8, 3.8);
  return tex;
}

function createMerryChristmasCuffTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8f6f2';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#b30d19';
  ctx.font = 'italic bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Merry', 128, 54);
  ctx.fillText('Christmas', 128, 96);
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function createStockingGeometry() {
  const s = new THREE.Shape();
  s.moveTo(-0.075, 0);
  s.lineTo(0.075, 0);
  s.lineTo(0.075, -0.2);
  s.quadraticCurveTo(0.08, -0.28, 0.16, -0.31);
  s.quadraticCurveTo(0.21, -0.35, 0.15, -0.4);
  s.lineTo(-0.03, -0.4);
  s.quadraticCurveTo(-0.09, -0.39, -0.075, -0.27);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, {
    depth: 0.045,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.016,
    bevelThickness: 0.016
  });
}

const stockingGeo = createStockingGeometry();
const stockingVelvetMat = new THREE.MeshStandardMaterial({
  map: createSnowflakeStockingTexture(),
  roughness: 0.88
});
const cuffLabelMat = new THREE.MeshStandardMaterial({
  map: createMerryChristmasCuffTexture(),
  roughness: 0.9
});
const loopRedMat = new THREE.MeshStandardMaterial({ color: 0xb30d19, roughness: 0.85 });

const stockings = [];
[
  { x: -0.75, msg: '🎅 2027’de yüzün hep gülsün!' },
  { x: 0.0, msg: '❄️ Bol şans ve huzur seninle olsun!' },
  { x: 0.75, msg: '✨ Bu gece dileğin gerçek olsun!' }
].forEach((cfg, idx) => {
  const sGrp = new THREE.Group();
  sGrp.position.set(cfg.x, 1.92, 0.44);

  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 8, 16, Math.PI * 1.4), loopRedMat);
  loop.position.set(-0.068, 0.035, 0.02);
  loop.rotation.z = 0.4;

  const cuff = new THREE.Mesh(createRoundedBox(0.185, 0.088, 0.09, 0.016), whiteWoodMat);
  cuff.position.set(0, -0.035, 0.02);

  const labelPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.155, 0.072), cuffLabelMat);
  labelPlane.position.set(0, -0.035, 0.068);

  const sock = new THREE.Mesh(stockingGeo, stockingVelvetMat);
  sock.userData = { type: 'stocking', msg: cfg.msg };

  sGrp.add(loop, cuff, labelPlane, sock);
  sGrp.rotation.z = -0.06;
  fpGroup.add(sGrp);
  stockings.push({ group: sGrp, offset: idx * 1.2 });
  interactables.push(sock);
});

scene.add(fpGroup);

// --- 2. KÖŞEDE DOLGUN ÇAM AĞACI, HEDİYELER VE 5 KÖŞELİ YILDIZ ---
const treeGroup = new THREE.Group();
treeGroup.position.set(-2.18, 0, -2.18);
addContactShadow(-2.18, -2.18, 1.75, 1.75);

const standMat = new THREE.MeshStandardMaterial({ color: 0x1a1b1d, metalness: 0.8, roughness: 0.35 });
const standHub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.18, 12), standMat);
standHub.position.y = 0.14;
treeGroup.add(standHub);
[0, Math.PI / 2, Math.PI, Math.PI * 1.5].forEach((ang) => {
  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.025, 0.03), standMat);
  leg.position.set(Math.cos(ang) * 0.18, 0.06, Math.sin(ang) * 0.18);
  leg.rotation.y = -ang;
  leg.rotation.z = -0.22;
  treeGroup.add(leg);
});

const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.085, 2.7, 10), darkBeamMat);
trunk.position.y = 1.48;
treeGroup.add(trunk);

for (let layer = 0; layer < 15; layer++) {
  const y = 0.28 + layer * 0.175;
  const radius = Math.max(0.14, 0.92 - layer * 0.056);
  const count = Math.max(5, 13 - Math.floor(layer * 0.55));
  for (let b = 0; b < count; b++) {
    const angle = (b / count) * Math.PI * 2 + layer * 0.62;
    const card = new THREE.Mesh(new THREE.PlaneGeometry(radius * 0.95, radius * 1.12), pineCardMat);
    card.position.set(Math.cos(angle) * (radius * 0.42), y, Math.sin(angle) * (radius * 0.42));
    card.rotation.order = 'YXZ';
    card.rotation.y = -angle + Math.PI / 2;
    card.rotation.x = 1.12;
    card.castShadow = true;
    card.userData = { type: 'tree' };
    treeGroup.add(card);
    interactables.push(card);
  }
}

const redBaubleMat = new THREE.MeshStandardMaterial({ color: 0xb80f1c, metalness: 0.72, roughness: 0.18 });
const goldBaubleMat = new THREE.MeshStandardMaterial({ color: 0xd9a84e, metalness: 0.82, roughness: 0.2 });
const pineconeMat = new THREE.MeshStandardMaterial({ color: 0x4f2c17, roughness: 0.9 });

for (let i = 0; i < 26; i++) {
  const angle = i * 2.15;
  const h = 0.36 + (i / 26) * 2.25;
  const r = Math.max(0.14, 0.86 - (h - 0.36) * 0.31);
  let item;
  if (i % 5 === 0) {
    item = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.07, 7), pineconeMat);
    item.rotation.x = Math.PI;
  } else {
    item = new THREE.Mesh(
      new THREE.SphereGeometry(0.048 + (i % 2) * 0.014, 14, 14),
      i % 2 === 0 ? redBaubleMat : goldBaubleMat
    );
  }
  item.position.set(Math.cos(angle) * r, h, Math.sin(angle) * r);
  item.castShadow = true;
  treeGroup.add(item);
}

const ornaments = [];
for (let i = 0; i < 36; i++) {
  const angle = i * 1.42;
  const h = 0.35 + (i / 36) * 2.38;
  const r = Math.max(0.1, 0.82 - (h - 0.35) * 0.31);
  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(0.02, 8, 8),
    new THREE.MeshStandardMaterial({
      color: 0xfff0c2,
      emissive: 0xffc649,
      emissiveIntensity: 1.4
    })
  );
  orb.position.set(Math.cos(angle) * r, h, Math.sin(angle) * r);
  treeGroup.add(orb);
  ornaments.push(orb);
}

const treeWarmLight = new THREE.PointLight(0xffcb6b, 1.35, 5.2, 1.6);
treeWarmLight.position.set(0, 1.4, 0.35);
treeGroup.add(treeWarmLight);

function create5PointStarGeo(outerR = 0.16, innerR = 0.068) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 5 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.03,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.012,
    bevelThickness: 0.012
  });
  geo.center();
  return geo;
}

const star = new THREE.Mesh(
  create5PointStarGeo(0.17, 0.072),
  new THREE.MeshStandardMaterial({
    color: 0xf5c85b,
    emissive: 0xffb703,
    emissiveIntensity: 1.1,
    metalness: 0.8,
    roughness: 0.2
  })
);
star.position.y = 3.02;
treeGroup.add(star);

const giftBoxes = [];
function addGiftBox(x, z, w, h, d, boxColor, ribbonColor, ry = 0, trapId = 0) {
  const gGrp = new THREE.Group();
  gGrp.position.set(x, h / 2, z);
  gGrp.rotation.y = ry;
  const boxMat = new THREE.MeshStandardMaterial({ color: boxColor, roughness: 0.72 });
  const box = new THREE.Mesh(createRoundedBox(w, h, d, 0.012), boxMat);
  box.castShadow = true;
  box.userData = { type: trapId ? 'trapGift' : 'tree', trapId };
  const rMat = new THREE.MeshStandardMaterial({ color: ribbonColor, roughness: 0.4, metalness: 0.2 });
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.008, h + 0.008, w * 0.16), rMat);
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.16, h + 0.008, d + 0.008), rMat);
  gGrp.add(box, r1, r2);
  treeGroup.add(gGrp);
  interactables.push(box);
  if (trapId) giftBoxes.push({ group: gGrp, mat: boxMat, trapId });
}

addGiftBox(-0.48, 0.52, 0.3, 0.24, 0.28, 0x9e111b, 0xd4a348, 0.25, 1);
addGiftBox(-0.1, 0.68, 0.28, 0.2, 0.24, 0xded3c1, 0x8c0e17, -0.1, 2);
addGiftBox(0.36, 0.56, 0.3, 0.22, 0.28, 0xa81822, 0xf2eee6, -0.28, 3);
addGiftBox(0.54, 0.15, 0.26, 0.28, 0.24, 0xc4a47c, 0x9e111b, 0.2, 0);

scene.add(treeGroup);

// --- 3. SAĞ DUVAR: KOLTUK & TABLO ---
const sofaGroup = new THREE.Group();
sofaGroup.position.set(0.75, 0, -2.38);
addContactShadow(0.75, -2.38, 3.0, 1.35);

const plaidMat = new THREE.MeshStandardMaterial({
  map: plaidTex.map,
  bumpMap: plaidTex.bump,
  bumpScale: 0.008,
  roughness: 0.88
});
const pillowMat = new THREE.MeshStandardMaterial({ color: 0x7a0a14, roughness: 0.72 });

const baseFrame = new THREE.Mesh(createRoundedBox(2.65, 0.22, 1.0, 0.04), plaidMat);
baseFrame.position.set(0, 0.26, 0);
baseFrame.castShadow = true;
sofaGroup.add(baseFrame);

[-0.64, 0.64].forEach((cx) => {
  const cushion = new THREE.Mesh(createRoundedBox(1.22, 0.16, 0.92, 0.05), plaidMat);
  cushion.position.set(cx, 0.44, 0.04);
  cushion.castShadow = true;
  cushion.userData = { type: 'sofa' };
  sofaGroup.add(cushion);
  interactables.push(cushion);
});

const backRest = new THREE.Mesh(createRoundedBox(2.65, 0.72, 0.26, 0.06), plaidMat);
backRest.position.set(0, 0.74, -0.38);
backRest.castShadow = true;
sofaGroup.add(backRest);

[-1.28, 1.28].forEach((ax) => {
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.0, 16), plaidMat);
  arm.rotation.x = Math.PI / 2;
  arm.position.set(ax, 0.56, 0);
  const armBase = new THREE.Mesh(createRoundedBox(0.26, 0.36, 1.0, 0.03), plaidMat);
  armBase.position.set(ax, 0.38, 0);
  sofaGroup.add(arm, armBase);
});

[
  [-1.2, -0.4],
  [1.2, -0.4],
  [-1.2, 0.4],
  [1.2, 0.4]
].forEach(([lx, lz]) => {
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.025, 0.16, 12), darkBeamMat);
  leg.position.set(lx, 0.08, lz);
  sofaGroup.add(leg);
});

[-0.92, 0.92].forEach((px, idx) => {
  const p = new THREE.Mesh(createRoundedBox(0.42, 0.38, 0.14, 0.05), pillowMat);
  p.position.set(px, 0.68, -0.14);
  p.rotation.set(-0.22, idx === 0 ? 0.28 : -0.28, idx === 0 ? 0.08 : -0.08);
  p.castShadow = true;
  sofaGroup.add(p);
});
scene.add(sofaGroup);

const frameGrp = new THREE.Group();
frameGrp.position.set(0.75, 2.25, -3.08);
const outerFrame = new THREE.Mesh(createRoundedBox(1.5, 1.0, 0.05, 0.02), darkBeamMat);
const matBoard = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.86), whiteWoodMat);
matBoard.position.z = 0.026;
const artPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(1.18, 0.72),
  new THREE.MeshStandardMaterial({ map: createPaintingTexture(), roughness: 0.6 })
);
artPlane.position.z = 0.03;
frameGrp.add(outerFrame, matBoard, artPlane);
scene.add(frameGrp);

// --- 3B. SAĞ DUVARDA KİLİTLİ KAPI ---
function createDoorWarningTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c4121f';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, 488, 232);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⚠️ SAKIN', 256, 102);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 48px sans-serif';
  ctx.fillText('KAPIYA TIKLAMA!', 256, 178);
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

const doorGroup = new THREE.Group();
doorGroup.position.set(2.75, 0, -3.12);

const doorWoodMat = new THREE.MeshStandardMaterial({
  color: 0x6b3e24,
  roughness: 0.62,
  metalness: 0.05
});

const doorFrameL = new THREE.Mesh(createRoundedBox(0.08, 2.26, 0.22, 0.01), whiteWoodMat);
doorFrameL.position.set(-0.52, 1.13, 0);
const doorFrameR = doorFrameL.clone();
doorFrameR.position.set(0.52, 1.13, 0);
const doorFrameT = new THREE.Mesh(createRoundedBox(1.12, 0.1, 0.22, 0.01), whiteWoodMat);
doorFrameT.position.set(0, 2.24, 0);
doorGroup.add(doorFrameL, doorFrameR, doorFrameT);

const doorLight = new THREE.PointLight(0xffdfb0, 1.6, 4.2, 1.5);
doorLight.position.set(0, 1.85, 0.85);
doorGroup.add(doorLight);

const doorPivot = new THREE.Group();
doorPivot.position.set(-0.48, 0, 0.02);

const doorLeaf = new THREE.Mesh(createRoundedBox(0.96, 2.16, 0.06, 0.012), doorWoodMat);
doorLeaf.position.set(0.48, 1.09, 0);
doorLeaf.castShadow = true;
doorLeaf.userData = { type: 'door' };

[0.62, 1.48].forEach((py) => {
  const panel = new THREE.Mesh(createRoundedBox(0.68, 0.62, 0.02, 0.01), doorWoodMat);
  panel.position.set(0.48, py, 0.032);
  panel.userData = { type: 'door' };
  doorPivot.add(panel);
  interactables.push(panel);
});

const knob = new THREE.Mesh(
  new THREE.SphereGeometry(0.05, 14, 14),
  new THREE.MeshStandardMaterial({
    color: 0xf5c85b,
    emissive: 0x5c3e08,
    metalness: 0.85,
    roughness: 0.2
  })
);
knob.position.set(0.12, 1.02, 0.08);
knob.userData = { type: 'door' };

const warningTex = createDoorWarningTexture();
const signPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(0.68, 0.34),
  new THREE.MeshStandardMaterial({
    map: warningTex,
    emissive: 0xffffff,
    emissiveMap: warningTex,
    emissiveIntensity: 0.55,
    roughness: 0.4
  })
);
signPlane.position.set(0.48, 1.52, 0.072);
signPlane.userData = { type: 'door' };

const doorArrowGroup = new THREE.Group();
doorArrowGroup.position.set(0, 2.75, 0.2);
const arrowMat = new THREE.MeshStandardMaterial({
  color: 0xffd166,
  emissive: 0xff9f1c,
  emissiveIntensity: 1.35,
  roughness: 0.25
});
const arrowShaft = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.28, 0.08), arrowMat);
arrowShaft.position.y = 0.22;
arrowShaft.userData = { type: 'door' };
const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.26, 4), arrowMat);
arrowHead.rotation.x = Math.PI;
arrowHead.rotation.y = Math.PI / 4;
arrowHead.position.y = 0.02;
arrowHead.userData = { type: 'door' };
doorArrowGroup.add(arrowShaft, arrowHead);
doorGroup.add(doorArrowGroup);
interactables.push(arrowShaft, arrowHead);

doorPivot.add(doorLeaf, knob, signPlane);
doorGroup.add(doorPivot);
interactables.push(doorLeaf, knob, signPlane);
scene.add(doorGroup);

// --- 3C. KAPI ARKASINDAKİ GİZLİ ODA ---
const secretRoom = new THREE.Group();
secretRoom.position.set(2.75, 0, -5.0);

const secFloor = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.0), floorMat);
secFloor.rotation.x = -Math.PI / 2;
secFloor.receiveShadow = true;
const secWallMat = new THREE.MeshStandardMaterial({ color: 0x241b2f, roughness: 0.9 });
const secBack = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.5, 0.2), secWallMat);
secBack.position.set(0, 2.25, -1.8);
const secLeft = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4.5, 4.0), secWallMat);
secLeft.position.set(-2.0, 2.25, 0);
const secRight = secLeft.clone();
secRight.position.set(2.0, 2.25, 0);
const secCeil = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.0), secWallMat);
secCeil.rotation.x = Math.PI / 2;
secCeil.position.y = 4.4;

const secLight = new THREE.PointLight(0xffcf87, 0.95, 7.5, 1.6);
secLight.position.set(0, 2.6, 0.2);

const secCanvas = document.createElement('canvas');
secCanvas.width = 512;
secCanvas.height = 256;
const sCtx = secCanvas.getContext('2d');
sCtx.fillStyle = '#181020';
sCtx.fillRect(0, 0, 512, 256);
sCtx.strokeStyle = '#ffd166';
sCtx.lineWidth = 6;
sCtx.strokeRect(10, 10, 492, 236);
sCtx.fillStyle = '#ffd166';
sCtx.font = 'bold 44px sans-serif';
sCtx.textAlign = 'center';
sCtx.fillText('✨ Hoş Geldin ✨', 256, 105);
sCtx.fillStyle = '#ffe8cc';
sCtx.font = '24px sans-serif';
sCtx.fillText('Biliyordum bu kapıyı açacağını...', 256, 165);
const secTex = new THREE.CanvasTexture(secCanvas);
secTex.encoding = THREE.sRGBEncoding;

const secSign = new THREE.Mesh(
  new THREE.PlaneGeometry(2.1, 1.05),
  new THREE.MeshBasicMaterial({ map: secTex })
);
secSign.position.set(0, 1.55, -1.68);

const secRug = new THREE.Mesh(
  new THREE.CylinderGeometry(1.1, 1.1, 0.02, 28),
  new THREE.MeshStandardMaterial({ color: 0x6e0d1a, roughness: 0.95 })
);
secRug.position.set(0, 0.01, -0.3);

secretRoom.add(secFloor, secBack, secLeft, secRight, secCeil, secLight, secSign, secRug);

const secTable = new THREE.Group();
secTable.position.set(0, 0, -0.55);

const secTableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 24), darkBeamMat);
secTableTop.position.y = 0.68;
secTableTop.receiveShadow = true;
const secTableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.68, 16), darkBeamMat);
secTableLeg.position.y = 0.34;
const secTableBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.04, 20), darkBeamMat);
secTableBase.position.y = 0.02;
secTable.add(secTableTop, secTableLeg, secTableBase);

const bouquetGroup = new THREE.Group();
bouquetGroup.position.set(0, 0.7, 0);
secTable.add(bouquetGroup);

function buildFallbackBouquet() {
  const fb = new THREE.Group();

  function softWrap(topR, botR, h, folds) {
    const geo = new THREE.CylinderGeometry(topR, botR, h, 40, 8, true);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const t = (y + h / 2) / h;
      const ang = Math.atan2(z, x);
      const frontFactor = Math.max(0, Math.sin(ang));
      const r = Math.hypot(x, z);
      if (r > 0.001) {
        const wave = Math.sin(ang * folds) * 0.025 * t;
        const flare = frontFactor * 0.04 * t;
        const nr = r + wave + flare;
        pos.setX(i, (x / r) * nr);
        pos.setZ(i, (z / r) * nr);
        pos.setY(i, y - frontFactor * h * 0.34 * t + Math.sin(ang * folds) * 0.018 * t * t);
      }
    }
    geo.computeVertexNormals();
    return geo;
  }

  const wrapMat = new THREE.MeshStandardMaterial({ color: 0x8e6fb5, roughness: 0.94, side: THREE.DoubleSide });
  const tulleMat = new THREE.MeshStandardMaterial({ color: 0xd0c1e0, roughness: 0.95, side: THREE.DoubleSide });
  const w1 = new THREE.Mesh(softWrap(0.32, 0.065, 0.48, 7), wrapMat);
  w1.position.y = 0.3;
  w1.castShadow = true;
  const w2 = new THREE.Mesh(softWrap(0.28, 0.062, 0.43, 6), tulleMat);
  w2.position.y = 0.28;
  const baseCone = new THREE.Mesh(softWrap(0.11, 0.055, 0.14, 5), wrapMat);
  baseCone.position.y = 0.07;
  const ribbon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.074, 0.04, 20),
    new THREE.MeshStandardMaterial({ color: 0x8a183b, roughness: 0.35, metalness: 0.12 })
  );
  ribbon.position.y = 0.15;
  fb.add(baseCone, w1, w2, ribbon);

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x183d22, roughness: 0.85 });
  const innerBed = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 10), leafMat);
  innerBed.scale.set(1.05, 0.55, 0.95);
  innerBed.position.set(0, 0.4, 0.02);
  fb.add(innerBed);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const lf = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), leafMat);
    lf.scale.set(0.8, 0.22, 1.5);
    lf.position.set(Math.cos(a) * 0.18, 0.42 - Math.max(0, Math.sin(a)) * 0.06, Math.sin(a) * 0.18);
    lf.rotation.set(0.35, -a, 0);
    fb.add(lf);
  }

  const flowersWrap = new THREE.Group();
  flowersWrap.position.set(0, 0.02, 0.03);
  flowersWrap.rotation.x = 0.32;

  const petalGeo = new THREE.SphereGeometry(0.038, 8, 6, 0, Math.PI * 1.1, 0.15, Math.PI * 0.7);
  function addRose(x, y, z, col, centerCol, s = 1) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(s);
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 8, 8),
      new THREE.MeshStandardMaterial({ color: centerCol, roughness: 0.78 })
    );
    core.userData = { type: 'flowerNote' };
    g.add(core);
    interactables.push(core);

    const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.68, side: THREE.DoubleSide });
    for (let ly = 0; ly < 2; ly++) {
      const cnt = ly === 0 ? 5 : 7;
      for (let i = 0; i < cnt; i++) {
        const a = (i / cnt) * Math.PI * 2 + ly * 0.5;
        const p = new THREE.Mesh(petalGeo, mat);
        p.position.set(Math.cos(a) * (0.014 + ly * 0.014), 0, Math.sin(a) * (0.014 + ly * 0.014));
        p.rotation.set(0.35 + ly * 0.3, -a + Math.PI / 2, 0);
        p.castShadow = true;
        p.userData = { type: 'flowerNote' };
        g.add(p);
        interactables.push(p);
      }
    }
    flowersWrap.add(g);
  }

  addRose(0.0, 0.51, 0.04, 0xb51232, 0x540615, 1.25);
  addRose(-0.13, 0.49, 0.06, 0xe89c00, 0x422408, 1.2);
  addRose(0.14, 0.48, 0.05, 0xd44675, 0x61172f, 1.2);
  addRose(-0.08, 0.53, -0.09, 0xebe0c8, 0xd49600, 1.1);
  addRose(0.09, 0.52, -0.08, 0xe0a200, 0x3b2007, 1.1);
  addRose(0.0, 0.44, 0.17, 0xe6d9be, 0xc98a00, 1.05);
  addRose(-0.17, 0.44, -0.03, 0xa81349, 0x4a051f, 1.05);
  addRose(0.17, 0.44, -0.03, 0x8e3ab0, 0x3a104a, 1.05);

  fb.add(flowersWrap);
  bouquetGroup.add(fb);
}

const gltfLoader = new THREE.GLTFLoader();
gltfLoader.load(
  './bouquet.glb',
  (gltf) => {
    const model = gltf.scene;
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scale = 0.62 / maxDim;
    model.scale.setScalar(scale);

    const scaledBox = new THREE.Box3().setFromObject(model);
    const center = new THREE.Vector3();
    scaledBox.getCenter(center);
    model.position.x -= center.x;
    model.position.z -= center.z;
    model.position.y -= scaledBox.min.y;

    model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        child.userData = { type: 'flowerNote' };
        interactables.push(child);
      }
    });
    bouquetGroup.add(model);
  },
  undefined,
  () => {
    console.warn('bouquet.glb yüklenemedi. Geçici buket gösteriliyor.');
    buildFallbackBouquet();
  }
);

function createFlowerNoteTexture() {
  const c = document.createElement('canvas');
  c.width = 200;
  c.height = 120;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#faf3e3';
  ctx.fillRect(0, 0, 200, 120);
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = 'rgba(120,90,60,0.04)';
    ctx.fillRect(Math.random() * 200, Math.random() * 120, 2, 2);
  }
  ctx.strokeStyle = 'rgba(140, 115, 165, 0.65)';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 188, 108);
  ctx.fillStyle = '#8c1428';
  ctx.font = 'italic bold 24px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('💌 Not', 100, 52);
  ctx.fillStyle = '#4a3525';
  ctx.font = '14px Georgia, serif';
  ctx.fillText('Dokun ve oku...', 100, 84);
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

const noteCard = new THREE.Mesh(
  new THREE.BoxGeometry(0.21, 0.125, 0.008),
  new THREE.MeshStandardMaterial({ map: createFlowerNoteTexture(), roughness: 0.85 })
);
noteCard.position.set(0.06, 0.14, 0.22);
noteCard.rotation.set(-0.32, 0.12, -0.04);
noteCard.castShadow = true;
noteCard.userData = { type: 'flowerNote' };
bouquetGroup.add(noteCard);
interactables.push(noteCard);

const flowerSpot = new THREE.SpotLight(0xffdcb0, 1.15, 4.5, Math.PI / 4, 0.72, 1.4);
flowerSpot.position.set(0.35, 2.15, 0.65);
flowerSpot.target = bouquetGroup;
flowerSpot.castShadow = true;
flowerSpot.shadow.mapSize.set(1024, 1024);
flowerSpot.shadow.bias = -0.0005;
secTable.add(flowerSpot);

secretRoom.add(secTable);
scene.add(secretRoom);

let doorOpen = false;
const doorLookCamPos = new THREE.Vector3(2.55, 1.32, -0.65);
const doorLookTarget = new THREE.Vector3(2.75, 1.25, -3.08);
const secretCamPos = new THREE.Vector3(2.75, 1.56, -3.55);
const secretLookTarget = new THREE.Vector3(2.75, 1.05, -5.55);

const container = document.getElementById('canvasContainer');
const countdownText = document.getElementById('countdownText');
const toastMsg = document.getElementById('toastMsg');
const soundToggle = document.getElementById('soundToggle');
const openSurpriseBtn = document.getElementById('openSurpriseBtn');
const surpriseModal = document.getElementById('surpriseModal');
const closeModalBtn = document.getElementById('closeModalBtn');
const okGiftBtn = document.getElementById('okGiftBtn');

const santaDialog = document.getElementById('santaDialog');
const santaLine = document.getElementById('santaLine');
const santaChoices = document.getElementById('santaChoices');
const btnWhereGift = document.getElementById('btnWhereGift');
const btnJoke = document.getElementById('btnJoke');
const btnPickGift = document.getElementById('btnPickGift');

// --- KAPI ŞİFRESİ VE GİZLİ MESAJ AYARI ---
const DOOR_PASSWORD = '193725';
const DOOR_HINT = '💡 İpucu: Ekran kilidimi açan 6 rakam 😊😊';
const DOOR_SECRET_MESSAGE =
  "Bu kapıyı açabildiğine göre bazı şeyler hâlâ yerli yerinde. 2027'de kalbini yoran ne varsa geride kalsın, yüzünü güldüren her şey çoğalsın. İyi seneler.";

const WORKER_LOG_URL = 'https://orman-log.iburhanstrafe123.workers.dev';
const LOG_STORAGE_KEY = 'orman_site_logs_v1';

window.SITE_LOGS = (() => {
  try {
    return JSON.parse(localStorage.getItem(LOG_STORAGE_KEY) || '[]');
  } catch (_) {
    return [];
  }
})();

window.exportSiteLogs = function exportSiteLogs(format = 'json') {
  const logs = window.SITE_LOGS || [];
  const content = format === 'txt'
    ? logs.map((x) => `[${x.time}] ${x.event} ${JSON.stringify(x.details || {})}`).join('\n')
    : JSON.stringify(logs, null, 2);

  const blob = new Blob([content], {
    type: format === 'txt' ? 'text/plain;charset=utf-8' : 'application/json;charset=utf-8'
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `orman-logs.${format === 'txt' ? 'txt' : 'json'}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

window.clearSiteLogs = function clearSiteLogs() {
  try {
    localStorage.removeItem(LOG_STORAGE_KEY);
  } catch (_) {}
  window.SITE_LOGS = [];
};

function trackEvent(eventName, details = {}) {
  try {
    if (eventName === 'site_open') {
      if (sessionStorage.getItem('logged_open')) return;
      sessionStorage.setItem('logged_open', '1');
    }

    const entry = {
      time: new Date().toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' }),
      event: eventName,
      details
    };

    const logs = Array.isArray(window.SITE_LOGS) ? window.SITE_LOGS : [];
    logs.push(entry);
    if (logs.length > 500) logs.shift();
    window.SITE_LOGS = logs;
    localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(logs));

    const suffix = Object.keys(details).length ? ` (${JSON.stringify(details)})` : '';
    fetch(WORKER_LOG_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: `${eventName}${suffix}` }),
      keepalive: true
    }).catch(() => {});

    if (window.umami && typeof window.umami.track === 'function') {
      window.umami.track(eventName, details);
    }
    if (typeof window.plausible === 'function') {
      window.plausible(eventName, { props: details });
    }
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, details);
    }
  } catch (_) {}
  console.debug('[event]', eventName, details);
}

const backToRoomBtn = document.getElementById('backToRoomBtn');
const doorModal = document.getElementById('doorModal');
const doorModalCard = document.getElementById('doorModalCard');
const closeDoorModalBtn = document.getElementById('closeDoorModalBtn');
const doorHintText = document.getElementById('doorHintText');
const doorPassInput = document.getElementById('doorPassInput');
const doorErrorMsg = document.getElementById('doorErrorMsg');
const unlockDoorBtn = document.getElementById('unlockDoorBtn');
const doorLockArea = document.getElementById('doorLockArea');
const doorSecretArea = document.getElementById('doorSecretArea');
const doorSecretMsg = document.getElementById('doorSecretMsg');
const doorModalTitle = document.getElementById('doorModalTitle');

const modalBadge = document.querySelector('.modal-badge');
const modalYear = document.querySelector('.modal-year');
const modalText = document.querySelector('.modal-text');

let soundEnabled = true;
let sceneState = 'WAITING';
let fireLit = true;
let discoMode = false;
let treeCrazyUntil = 0;
let shakeUntil = 0;
let lastJokeIndex = -1;

const santaJokes = [
  '❄️ 2026’nın bütün dertlerini bacada bıraktım, artık kimin bacasıysa geçmiş olsun.',
  '🎁 Bana "hediye getir" dediler, ben de kendimi getirdim. Beğenemedin mi?',
  '💸 Ekonomik kriz geyikleri de vurdu, bu sene tek beygirli kızağa geçtik.',
  '🦌 Geyikler grevde, buraya kadar navigasyonla dolmuşa binip geldim.',
  '☕ Süt ve kurabiye bırakmışsınız ama şekersiz çay yok mu kral?',
  '📱 TikTok hikayesinden görüp gelenlere özel indirimli boş kutu veriyoruz.',
  '🎄 Ağaca baktım da... benden çok ışık yakıyor maşallah, elektrik faturasını kim ödüyor?',
  '🔥 Şömineyi söndürmeden niye çağırıyorsunuz, az kalsın tandır oluyorduk!',
  '⏳ 2027’ye girince hayatın değişmeyecek ama en azından takvim değişiyor.'
];

function playChime(freq = 660) {
  if (!soundEnabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const audioCtx = new AudioCtx();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.35, audioCtx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.32);
  } catch (_) {}
}

function createWarmRoomEnvMap() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#22283a');
  grad.addColorStop(0.45, '#6b5344');
  grad.addColorStop(0.55, '#3b2517');
  grad.addColorStop(1, '#120b08');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  const glow = ctx.createRadialGradient(140, 145, 6, 140, 145, 85);
  glow.addColorStop(0, 'rgba(255, 150, 65, 0.9)');
  glow.addColorStop(1, 'rgba(255, 150, 65, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(55, 60, 170, 170);

  const cool = ctx.createRadialGradient(390, 110, 6, 390, 110, 90);
  cool.addColorStop(0, 'rgba(110, 150, 210, 0.45)');
  cool.addColorStop(1, 'rgba(110, 150, 210, 0)');
  ctx.fillStyle = cool;
  ctx.fillRect(300, 20, 180, 180);

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function createRoundedBox(w, h, d, radius = 0.03) {
  const shape = new THREE.Shape();
  const x = -w / 2 + radius;
  const y = -h / 2 + radius;
  const rw = w - radius * 2;
  const rh = h - radius * 2;
  shape.moveTo(x, y - radius);
  shape.lineTo(x + rw, y - radius);
  shape.quadraticCurveTo(x + rw + radius, y - radius, x + rw + radius, y);
  shape.lineTo(x + rw + radius, y + rh);
  shape.quadraticCurveTo(x + rw + radius, y + rh + radius, x + rw, y + rh + radius);
  shape.lineTo(x, y + rh + radius);
  shape.quadraticCurveTo(x - radius, y + rh + radius, x - radius, y + rh);
  shape.lineTo(x - radius, y);
  shape.quadraticCurveTo(x - radius, y - radius, x, y - radius);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: d - radius * 2,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: radius,
    bevelThickness: radius
  });
  geo.center();
  return geo;
}

function createPineBranchTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.strokeStyle = '#361f11';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(128, 250);
  ctx.quadraticCurveTo(126, 130, 128, 18);
  ctx.stroke();

  for (let i = 0; i < 440; i++) {
    const t = Math.random();
    const y = 240 - t * 215;
    const spread = (1 - t * 0.55) * 95;
    const side = Math.random() < 0.5 ? -1 : 1;
    const len = 18 + Math.random() * 28;
    const angle = side * (0.45 + Math.random() * 0.85);
    const g = 52 + Math.floor(Math.random() * 44);
    ctx.strokeStyle = `rgb(${Math.floor(g * 0.3)}, ${g}, ${Math.floor(g * 0.42)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(128, y);
    ctx.lineTo(128 + Math.sin(angle) * Math.min(len, spread), y - Math.cos(angle) * len * 0.75);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function createShadowBlobTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function createCornerAOTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, 'rgba(12, 7, 4, 0.48)');
  grad.addColorStop(1, 'rgba(12, 7, 4, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 64);
  return new THREE.CanvasTexture(c);
}

function createWoodFloorTextures() {
  const c = document.createElement('canvas');
  const b = document.createElement('canvas');
  c.width = b.width = 512;
  c.height = b.height = 512;
  const ctx = c.getContext('2d');
  const btx = b.getContext('2d');
  ctx.fillStyle = '#3d2213';
  ctx.fillRect(0, 0, 512, 512);
  btx.fillStyle = '#888';
  btx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  for (let y = 0; y < 512; y += plankH) {
    const shift = ((y / plankH) % 2) * 128;
    for (let x = -128; x < 512; x += 256) {
      const shade = 48 + ((x * 7 + y * 13) & 14);
      ctx.fillStyle = `rgb(${shade + 22}, ${Math.floor(shade * 0.58)}, ${Math.floor(shade * 0.34)})`;
      ctx.fillRect(x + shift + 2, y + 2, 252, plankH - 3);
      btx.strokeStyle = '#222';
      btx.lineWidth = 3;
      btx.strokeRect(x + shift, y, 256, plankH);
    }
  }
  const map = new THREE.CanvasTexture(c);
  const bump = new THREE.CanvasTexture(b);
  map.encoding = THREE.sRGBEncoding;
  [map, bump].forEach((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3.5, 3.5);
  });
  return { map, bump };
}

function createPlasterBump() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(512, 512);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 115 + Math.random() * 28;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  return tex;
}

function createPlaidTextures() {
  const c = document.createElement('canvas');
  const b = document.createElement('canvas');
  c.width = b.width = 512;
  c.height = b.height = 512;
  const ctx = c.getContext('2d');
  const btx = b.getContext('2d');
  ctx.fillStyle = '#e5dfd4';
  ctx.fillRect(0, 0, 512, 512);
  btx.fillStyle = '#808080';
  btx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = 'rgba(22, 22, 25, 0.88)';
  for (let i = 0; i < 512; i += 48) {
    ctx.fillRect(i, 0, 20, 512);
    ctx.fillRect(0, i, 512, 20);
  }
  const map = new THREE.CanvasTexture(c);
  const bump = new THREE.CanvasTexture(b);
  map.encoding = THREE.sRGBEncoding;
  [map, bump].forEach((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1.6, 1.6);
  });
  return { map, bump };
}

function createRugTextures() {
  const c = document.createElement('canvas');
  const b = document.createElement('canvas');
  c.width = b.width = 1024;
  c.height = b.height = 1024;
  const ctx = c.getContext('2d');
  const btx = b.getContext('2d');
  const grad = ctx.createRadialGradient(512, 512, 80, 512, 512, 700);
  grad.addColorStop(0, '#8c0d19');
  grad.addColorStop(1, '#5e060e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);
  ctx.strokeStyle = 'rgba(196, 150, 56, 0.72)';
  ctx.lineWidth = 10;
  ctx.strokeRect(26, 26, 972, 972);
  btx.fillStyle = '#808080';
  btx.fillRect(0, 0, 1024, 1024);
  const map = new THREE.CanvasTexture(c);
  const bump = new THREE.CanvasTexture(b);
  map.encoding = THREE.sRGBEncoding;
  return { map, bump };
}

function createBrickTextures() {
  const c = document.createElement('canvas');
  const b = document.createElement('canvas');
  c.width = b.width = 256;
  c.height = b.height = 256;
  const ctx = c.getContext('2d');
  const btx = b.getContext('2d');
  ctx.fillStyle = '#4e443e';
  ctx.fillRect(0, 0, 256, 256);
  btx.fillStyle = '#222';
  btx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 24) {
    const offset = (y / 24) % 2 === 0 ? 0 : 24;
    for (let x = -24; x < 256; x += 48) {
      ctx.fillStyle = '#8b5241';
      ctx.fillRect(x + offset + 2, y + 2, 44, 20);
      btx.fillStyle = '#ddd';
      btx.fillRect(x + offset + 2, y + 2, 44, 20);
    }
  }
  const map = new THREE.CanvasTexture(c);
  const bump = new THREE.CanvasTexture(b);
  map.encoding = THREE.sRGBEncoding;
  [map, bump].forEach((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 2);
  });
  return { map, bump };
}

function createPaintingTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 340;
  const ctx = c.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, 240);
  sky.addColorStop(0, '#182432');
  sky.addColorStop(1, '#6e5245');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 340);
  ctx.fillStyle = '#d4dde6';
  ctx.fillRect(0, 235, 512, 105);
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0d0807);
scene.environment = createWarmRoomEnvMap();

const baseCamPos = new THREE.Vector3(4.35, 1.82, 4.55);
const baseLookAt = new THREE.Vector3(-0.1, 1.25, -0.85);
const zoomCamPos = new THREE.Vector3(-0.35, 1.05, 0.45);
const zoomLookAt = new THREE.Vector3(-2.12, 0.28, -1.68);
let mouseParallax = { x: 0, y: 0 };
const currentLookAt = baseLookAt.clone();

function getResponsiveFov() {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  return aspect < 1.35 ? 56 : 48;
}

const camera = new THREE.PerspectiveCamera(getResponsiveFov(), window.innerWidth / window.innerHeight, 0.1, 40);
camera.position.copy(baseCamPos);
camera.lookAt(baseLookAt);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.98;
container.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0x9eb8de, 0x26160e, 0.22));
const coolFillLight = new THREE.DirectionalLight(0x6b92cc, 0.42);
coolFillLight.position.set(4.5, 3.8, 3.2);
scene.add(coolFillLight);

const roomKeyLight = new THREE.SpotLight(0xffd2a6, 0.62, 16, Math.PI / 2.2, 0.85, 1.4);
roomKeyLight.position.set(2.2, 4.2, 2.5);
roomKeyLight.castShadow = true;
scene.add(roomKeyLight);

const fireLight = new THREE.PointLight(0xff721c, 3.4, 9.5, 1.6);
fireLight.position.set(-2.35, 0.58, -0.15);
fireLight.castShadow = true;
scene.add(fireLight);

const floorTex = createWoodFloorTextures();
const plasterBump = createPlasterBump();
const brickTex = createBrickTextures();
const plaidTex = createPlaidTextures();
const rugTex = createRugTextures();
const pineBranchTex = createPineBranchTexture();
const shadowBlobTex = createShadowBlobTexture();
const cornerAOTex = createCornerAOTexture();

const floorMat = new THREE.MeshStandardMaterial({ map: floorTex.map, bumpMap: floorTex.bump, bumpScale: 0.015, roughness: 0.44 });
const wallMat = new THREE.MeshStandardMaterial({ color: 0xd9cbbd, bumpMap: plasterBump, bumpScale: 0.012, roughness: 0.94 });
const whiteWoodMat = new THREE.MeshStandardMaterial({ color: 0xede8de, roughness: 0.48 });
const darkBeamMat = new THREE.MeshStandardMaterial({ color: 0x381f12, roughness: 0.78 });
const pineCardMat = new THREE.MeshStandardMaterial({ map: pineBranchTex, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.85 });
const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.25, metalness: 0.06 });

function addContactShadow(x, z, sx, sz) {
  const s = new THREE.Mesh(
    new THREE.PlaneGeometry(sx, sz),
    new THREE.MeshBasicMaterial({ map: shadowBlobTex, transparent: true, depthWrite: false })
  );
  s.rotation.x = -Math.PI / 2;
  s.position.set(x, 0.022, z);
  scene.add(s);
}

const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), floorMat);
floor.rotation.x = -Math.PI / 2;
floor.position.set(0.5, 0, 0.5);
floor.receiveShadow = true;
scene.add(floor);

const rug = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.016, 4.3), new THREE.MeshStandardMaterial({ map: rugTex.map, bumpMap: rugTex.bump, roughness: 0.98 }));
rug.position.set(0.4, 0.008, 0.55);
scene.add(rug);

const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4.6, 10.5), wallMat);
leftWall.position.set(-3.2, 2.3, 1.5);
scene.add(leftWall);

const rightWallLeft = new THREE.Mesh(new THREE.BoxGeometry(6.0, 4.6, 0.2), wallMat);
rightWallLeft.position.set(-0.75, 2.3, -3.2);
const rightWallRight = new THREE.Mesh(new THREE.BoxGeometry(3.5, 4.6, 0.2), wallMat);
rightWallRight.position.set(5.0, 2.3, -3.2);
const rightWallTop = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.34, 0.2), wallMat);
rightWallTop.position.set(2.75, 3.43, -3.2);
scene.add(rightWallLeft, rightWallRight, rightWallTop);

const aoMat = new THREE.MeshBasicMaterial({ map: cornerAOTex, transparent: true, depthWrite: false });
const cornerAO1 = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 4.4), aoMat);
cornerAO1.position.set(-3.09, 2.2, -2.72);
cornerAO1.rotation.y = Math.PI / 2;
const cornerAO2 = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 4.4), aoMat);
cornerAO2.position.set(-2.72, 2.2, -3.09);
scene.add(cornerAO1, cornerAO2);

const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), wallMat);
ceiling.rotation.x = Math.PI / 2;
ceiling.position.set(0.5, 4.5, 0.5);
scene.add(ceiling);

const lanternLights = [];
const interactables = [];

const fpGroup = new THREE.Group();
fpGroup.position.set(-2.75, 0, -0.15);
fpGroup.rotation.y = Math.PI / 2;

const hearthSlab = new THREE.Mesh(createRoundedBox(2.78, 0.08, 0.98, 0.02), new THREE.MeshStandardMaterial({ color: 0x5c504b, roughness: 0.65 }));
hearthSlab.position.set(0, 0.04, 0.16);
fpGroup.add(hearthSlab);

const brickBack = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.5, 0.45), new THREE.MeshStandardMaterial({ map: brickTex.map, bumpMap: brickTex.bump, roughness: 0.9 }));
brickBack.position.set(0, 0.8, -0.08);
brickBack.userData = { type: 'fireplace' };
fpGroup.add(brickBack);
interactables.push(brickBack);

const fireCanvas = document.createElement('canvas');
fireCanvas.width = 128;
fireCanvas.height = 160;
const fireCtx = fireCanvas.getContext('2d');
const dynamicFireTex = new THREE.CanvasTexture(fireCanvas);
dynamicFireTex.encoding = THREE.sRGBEncoding;

function updateFireCanvas(t) {
  fireCtx.clearRect(0, 0, 128, 160);
  const grad = fireCtx.createLinearGradient(64, 154, 64, 16 + Math.sin(t * 9) * 14);
  grad.addColorStop(0, 'rgba(255, 245, 190, 0.95)');
  grad.addColorStop(0.4, 'rgba(255, 145, 20, 0.85)');
  grad.addColorStop(1, 'rgba(235, 50, 5, 0)');
  fireCtx.fillStyle = grad;
  fireCtx.fillRect(16, 10, 96, 144);
  dynamicFireTex.needsUpdate = true;
}

const flameMat = new THREE.MeshBasicMaterial({ map: dynamicFireTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide });
const flamePlanes = [new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.66), flameMat)];
flamePlanes[0].position.set(0, 0.44, 0.28);
fpGroup.add(flamePlanes[0]);

const coalEmbers = [];
const fireEmbers = [];
const stockings = [];
scene.add(fpGroup);

const treeGroup = new THREE.Group();
treeGroup.position.set(-2.18, 0, -2.18);
addContactShadow(-2.18, -2.18, 1.75, 1.75);

for (let layer = 0; layer < 14; layer++) {
  const y = 0.28 + layer * 0.175;
  const radius = Math.max(0.14, 0.92 - layer * 0.056);
  const count = Math.max(5, 12 - Math.floor(layer * 0.55));
  for (let b = 0; b < count; b++) {
    const angle = (b / count) * Math.PI * 2 + layer * 0.62;
    const card = new THREE.Mesh(new THREE.PlaneGeometry(radius * 0.95, radius * 1.12), pineCardMat);
    card.position.set(Math.cos(angle) * (radius * 0.42), y, Math.sin(angle) * (radius * 0.42));
    card.rotation.order = 'YXZ';
    card.rotation.y = -angle + Math.PI / 2;
    card.rotation.x = 1.12;
    card.userData = { type: 'tree' };
    treeGroup.add(card);
    interactables.push(card);
  }
}

const ornaments = [];
for (let i = 0; i < 32; i++) {
  const angle = i * 1.42;
  const h = 0.35 + (i / 32) * 2.38;
  const r = Math.max(0.1, 0.82 - (h - 0.35) * 0.31);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), new THREE.MeshStandardMaterial({ color: 0xfff0c2, emissive: 0xffc649, emissiveIntensity: 1.4 }));
  orb.position.set(Math.cos(angle) * r, h, Math.sin(angle) * r);
  treeGroup.add(orb);
  ornaments.push(orb);
}

const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), new THREE.MeshStandardMaterial({ color: 0xf5c85b, emissive: 0xffb703, emissiveIntensity: 1.1 }));
star.position.y = 3.02;
treeGroup.add(star);

const giftBoxes = [];
function addGiftBox(x, z, w, h, d, boxColor, trapId = 0) {
  const gGrp = new THREE.Group();
  gGrp.position.set(x, h / 2, z);
  const boxMat = new THREE.MeshStandardMaterial({ color: boxColor, roughness: 0.72 });
  const box = new THREE.Mesh(createRoundedBox(w, h, d, 0.012), boxMat);
  box.userData = { type: trapId ? 'trapGift' : 'tree', trapId };
  gGrp.add(box);
  treeGroup.add(gGrp);
  interactables.push(box);
  if (trapId) giftBoxes.push({ group: gGrp, mat: boxMat, trapId });
}

addGiftBox(-0.48, 0.52, 0.3, 0.24, 0.28, 0x9e111b, 1);
addGiftBox(-0.1, 0.68, 0.28, 0.2, 0.24, 0xded3c1, 2);
addGiftBox(0.36, 0.56, 0.3, 0.22, 0.28, 0xa81822, 3);
scene.add(treeGroup);

const sofaGroup = new THREE.Group();
sofaGroup.position.set(0.75, 0, -2.38);
const plaidMat = new THREE.MeshStandardMaterial({ map: plaidTex.map, bumpMap: plaidTex.bump, roughness: 0.88 });
const sofaMesh = new THREE.Mesh(createRoundedBox(2.65, 0.52, 1.0, 0.04), plaidMat);
sofaMesh.position.y = 0.34;
sofaMesh.userData = { type: 'sofa' };
sofaGroup.add(sofaMesh);
interactables.push(sofaMesh);
scene.add(sofaGroup);

const doorGroup = new THREE.Group();
doorGroup.position.set(2.75, 0, -3.12);
const doorPivot = new THREE.Group();
doorPivot.position.set(-0.48, 0, 0.02);
const doorLeaf = new THREE.Mesh(createRoundedBox(0.96, 2.16, 0.06, 0.012), new THREE.MeshStandardMaterial({ color: 0x6b3e24, roughness: 0.62 }));
doorLeaf.position.set(0.48, 1.09, 0);
doorLeaf.userData = { type: 'door' };
doorPivot.add(doorLeaf);
doorGroup.add(doorPivot);
interactables.push(doorLeaf);
scene.add(doorGroup);

const doorArrowGroup = new THREE.Group();
doorArrowGroup.position.set(0, 2.75, 0.2);
doorGroup.add(doorArrowGroup);

const secretRoom = new THREE.Group();
secretRoom.position.set(2.75, 0, -5.0);
const secTable = new THREE.Group();
secTable.position.set(0, 0, -0.55);
const bouquetGroup = new THREE.Group();
bouquetGroup.position.set(0, 0.7, 0);
const noteCard = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.125, 0.008), new THREE.MeshStandardMaterial({ color: 0xfaf3e3 }));
noteCard.position.set(0.06, 0.14, 0.22);
noteCard.userData = { type: 'flowerNote' };
bouquetGroup.add(noteCard);
interactables.push(noteCard);
secTable.add(bouquetGroup);
secretRoom.add(secTable);
scene.add(secretRoom);

if (typeof THREE.GLTFLoader === 'function') {
  const gltfLoader = new THREE.GLTFLoader();
  gltfLoader.load('./bouquet.glb', (gltf) => {
    const model = gltf.scene;
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    box.getSize(size);
    const scale = 0.62 / (Math.max(size.x, size.y, size.z) || 1);
    model.scale.setScalar(scale);
    model.traverse((child) => {
      if (child.isMesh) {
        child.userData = { type: 'flowerNote' };
        interactables.push(child);
      }
    });
    bouquetGroup.add(model);
  }, undefined, () => {});
}

let doorOpen = false;
const doorLookCamPos = new THREE.Vector3(2.55, 1.32, -0.65);
const doorLookTarget = new THREE.Vector3(2.75, 1.25, -3.08);
const secretCamPos = new THREE.Vector3(2.75, 1.56, -3.55);
const secretLookTarget = new THREE.Vector3(2.75, 1.05, -5.55);
const fpCamPos = new THREE.Vector3(1.1, 1.35, 1.85);
const fpLookAt = new THREE.Vector3(-1.7, 0.85, -0.1);

const dustCount = 110;
const dustGeo = new THREE.BufferGeometry();
const dustPos = new Float32Array(dustCount * 3);
for (let i = 0; i < dustCount; i++) {
  dustPos[i * 3] = (Math.random() - 0.5) * 6;
  dustPos[i * 3 + 1] = Math.random() * 4;
  dustPos[i * 3 + 2] = (Math.random() - 0.5) * 6;
}
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
scene.add(new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xffe6c2, size: 0.022, transparent: true, opacity: 0.35 })));

const santaGroup = new THREE.Group();
santaGroup.visible = false;
santaGroup.position.set(-2.3, 0.25, -0.15);
const santaBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.45, 8, 16), new THREE.MeshStandardMaterial({ color: 0x8f0c18 }));
santaBody.position.y = 0.55;
santaBody.userData = { type: 'santa' };
santaGroup.add(santaBody);
interactables.push(santaBody);
scene.add(santaGroup);

const sparks = [];
const confettiPieces = [];
function spawn3DSparks(pos, colorHex = 0xffd166) {
  for (let i = 0; i < 16; i++) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), new THREE.MeshBasicMaterial({ color: colorHex }));
    sp.position.copy(pos);
    sp.userData.vel = new THREE.Vector3((Math.random() - 0.5) * 0.09, Math.random() * 0.08 + 0.02, (Math.random() - 0.5) * 0.09);
    sp.userData.life = 1;
    scene.add(sp);
    sparks.push(sp);
  }
}

function spawnBurst(pos, colors, count = 40, spread = 0.12, up = 0.14) {
  for (let i = 0; i < count; i++) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.02, 0.008), new THREE.MeshBasicMaterial({ color: colors[i % colors.length] }));
    sp.position.copy(pos);
    sp.userData.vel = new THREE.Vector3((Math.random() - 0.5) * spread, Math.random() * up + 0.04, (Math.random() - 0.5) * spread);
    sp.userData.rot = new THREE.Vector3(Math.random() * 0.2, Math.random() * 0.2, Math.random() * 0.2);
    sp.userData.life = 1.4;
    scene.add(sp);
    confettiPieces.push(sp);
  }
}

const clock = new THREE.Clock();
let santaLaunchTime = -1;
const santaStartPos = new THREE.Vector3(-2.35, 0.22, -0.15);
const santaLandPos = new THREE.Vector3(-1.15, 0.0, 0.05);
let santaTargetRotY = Math.PI / 2.6;

function triggerSantaFromFireplace() {
  if (sceneState !== 'WAITING') return;
  sceneState = 'SANTA_OUT';
  fireLit = false;
  flamePlanes.forEach((p) => (p.visible = false));
  spawnBurst(new THREE.Vector3(-2.3, 0.45, -0.15), [0x1c1c1c, 0x4a4a4a, 0xff5500], 55, 0.16, 0.15);
  playChime(320);
  santaGroup.visible = true;
  santaGroup.position.copy(santaStartPos);
  santaLaunchTime = clock.getElapsedTime();
  openSurpriseBtn?.classList.add('hidden');
  santaDialog?.classList.remove('hidden');
  if (santaLine) santaLine.textContent = 'Ho Ho Ho... yandık lan! Beni niye ateşte çağırdınız? 2027’ye yanarak mı gireceğiz?';
  if (toastMsg) toastMsg.textContent = '🎅 Bacadan Noel Baba fırladı!';
  trackEvent('fireplace_click');
}

function tellRandomJoke() {
  let idx;
  do {
    idx = Math.floor(Math.random() * santaJokes.length);
  } while (idx === lastJokeIndex);
  lastJokeIndex = idx;
  if (santaLine) santaLine.textContent = santaJokes[idx];
  playChime(587);
  trackEvent('noel_baba_saka');
}

function triggerTreeRoast() {
  sceneState = 'DIALOGUE';
  if (santaLine) santaLine.textContent = '🎄 Herkes yılbaşına girerken bu ağaç sana... şaka şaka, ışıkları açın da gözümüz gönlümüz açılsın!';
  treeCrazyUntil = clock.getElapsedTime() + 2.8;
  shakeUntil = clock.getElapsedTime() + 0.55;
  playChime(740);
  trackEvent('agac_laf_atma');
}

function startGiftPick() {
  sceneState = 'GIFT_PICK';
  santaDialog?.classList.add('hidden');
  if (toastMsg) toastMsg.textContent = '👇 Parlayan 3 hediye kutusundan birine tıkla!';
  playChime(880);
  trackEvent('hediye_secim_ekrani');
}

function handleTrapGift(trapId) {
  trackEvent('hediye_tiklandi', { kutu: trapId });
  if (trapId === 1) {
    playChime(420);
    if (modalBadge) modalBadge.textContent = '🧦 1. KUTU SÜRPRİZİ';
    if (modalYear) modalYear.textContent = 'ÇORAP!';
    if (modalText) modalText.textContent = 'Yine çorap aldık kral! Şöminedekiler yetmedi mi? 😄';
  } else if (trapId === 2) {
    playChime(350);
    if (modalBadge) modalBadge.textContent = '💸 2. KUTU GERÇEĞİ';
    if (modalYear) modalYear.textContent = '2027';
    if (modalText) modalText.textContent = '2027’de de fakirsin. Ama üzülme, umut fakirin ekmeğidir. 💪';
  } else {
    playChime(987);
    discoMode = true;
    sceneState = 'DIALOGUE';
    if (modalBadge) modalBadge.textContent = '🪩 DİSKO MODU AKTİF';
    if (modalYear) modalYear.textContent = '2027!';
    if (modalText) modalText.textContent = 'Yine de mutlu yıllar kral! 🥂✨';
  }
  surpriseModal?.classList.remove('hidden');
}

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

window.addEventListener('pointermove', (e) => {
  mouseParallax.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouseParallax.y = (e.clientY / window.innerHeight) * 2 - 1;
});

renderer.domElement.addEventListener('pointerup', (e) => {
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(interactables, false);
  if (!hits.length) return;
  const hit = hits[0];
  const data = hit.object.userData || {};
  if (data.type === 'fireplace') {
    if (sceneState === 'WAITING') triggerSantaFromFireplace();
    else if (toastMsg) toastMsg.textContent = '💨 Şömine söndü, Noel Baba içeriden çıktı!';
  } else if (data.type === 'santa') {
    tellRandomJoke();
  } else if (data.type === 'trapGift' && sceneState === 'GIFT_PICK') {
    handleTrapGift(data.trapId);
  } else if (data.type === 'tree' || data.type === 'trapGift') {
    if (sceneState === 'SANTA_OUT' || sceneState === 'DIALOGUE') triggerTreeRoast();
    else {
      playChime(784);
      spawn3DSparks(hit.point, 0xffd166);
    }
  } else if (data.type === 'door') {
    playChime(520);
    openDoorModal();
  } else if (data.type === 'flowerNote') {
    openFlowerNoteModal();
  }
});

let prevStateBeforeDoor = 'WAITING';
function openDoorModal() {
  if (sceneState !== 'DOOR_LOOK' && sceneState !== 'SECRET_ROOM') prevStateBeforeDoor = sceneState;
  sceneState = 'DOOR_LOOK';
  if (doorHintText) doorHintText.textContent = DOOR_HINT;
  if (doorPassInput) doorPassInput.value = '';
  if (doorErrorMsg) doorErrorMsg.textContent = '';
  if (doorModalTitle) doorModalTitle.textContent = '🔒 Bu Kapı Kilitli';
  doorLockArea?.classList.remove('hidden');
  doorSecretArea?.classList.add('hidden');
  doorModal?.classList.remove('hidden');
  trackEvent('door_click');
  setTimeout(() => doorPassInput?.focus(), 100);
}

function tryUnlockDoor() {
  if ((doorPassInput?.value || '').trim() === DOOR_PASSWORD) {
    playChime(987);
    trackEvent('door_success');
    doorModal?.classList.add('hidden');
    doorOpen = true;
    sceneState = 'SECRET_ROOM';
    openSurpriseBtn?.classList.add('hidden');
    santaDialog?.classList.add('hidden');
    backToRoomBtn?.classList.remove('hidden');
    if (toastMsg) toastMsg.textContent = '🌸 Çiçeğin üzerindeki nota dokun...';
    spawnBurst(new THREE.Vector3(2.75, 1.3, -4.8), [0xff4d6d, 0xffd166, 0xffffff], 55, 0.16, 0.14);
  } else {
    playChime(240);
    trackEvent('door_fail');
    if (doorErrorMsg) doorErrorMsg.textContent = '❌ Yanlış şifre! Dedim sana kapıya tıklama diye...';
    doorModalCard?.classList.remove('shake');
    void doorModalCard?.offsetWidth;
    doorModalCard?.classList.add('shake');
  }
}

function openFlowerNoteModal() {
  playChime(880);
  if (doorModalTitle) doorModalTitle.textContent = '🌹 Çiçekteki Not';
  if (doorHintText) doorHintText.textContent = '';
  doorLockArea?.classList.add('hidden');
  if (doorSecretMsg) doorSecretMsg.textContent = DOOR_SECRET_MESSAGE;
  doorSecretArea?.classList.remove('hidden');
  doorModal?.classList.remove('hidden');
  trackEvent('not_okundu');
}

function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();

  let tgtP = baseCamPos;
  let tgtL = baseLookAt;
  if (sceneState === 'SECRET_ROOM') {
    tgtP = secretCamPos;
    tgtL = secretLookTarget;
  } else if (sceneState === 'DOOR_LOOK') {
    tgtP = doorLookCamPos;
    tgtL = doorLookTarget;
  } else if (sceneState === 'GIFT_PICK') {
    tgtP = zoomCamPos;
    tgtL = zoomLookAt;
  } else if ((sceneState === 'SANTA_OUT' || sceneState === 'DIALOGUE') && !discoMode) {
    tgtP = fpCamPos;
    tgtL = fpLookAt;
  }

  doorPivot.rotation.y += ((doorOpen ? -Math.PI * 0.55 : 0) - doorPivot.rotation.y) * 0.08;
  doorArrowGroup.visible = !doorOpen;
  doorArrowGroup.position.y = 2.72 + Math.sin(t * 4.2) * 0.11;

  const targetPos = tgtP.clone();
  targetPos.x += mouseParallax.x * 0.14;
  targetPos.y -= mouseParallax.y * 0.08;
  if (t < shakeUntil) {
    targetPos.x += (Math.random() - 0.5) * 0.18;
    targetPos.y += (Math.random() - 0.5) * 0.14;
  }
  camera.position.lerp(targetPos, 0.055);
  currentLookAt.lerp(tgtL, 0.055);
  camera.lookAt(currentLookAt);

  if (santaGroup.visible && santaLaunchTime >= 0) {
    const elapsed = t - santaLaunchTime;
    const dur = 0.85;
    if (elapsed < dur) {
      const p = elapsed / dur;
      santaGroup.position.lerpVectors(santaStartPos, santaLandPos, p);
      santaGroup.position.y += Math.sin(p * Math.PI) * 0.95;
      santaGroup.rotation.y = p * Math.PI * 2 + santaTargetRotY;
    } else {
      santaGroup.position.copy(santaLandPos);
      santaGroup.rotation.y += (santaTargetRotY - santaGroup.rotation.y) * 0.1;
      if (sceneState === 'SANTA_OUT') sceneState = 'DIALOGUE';
    }
  }

  if (fireLit) {
    fireLight.intensity = 3.2 + Math.sin(t * 13) * 0.42;
    updateFireCanvas(t);
  } else {
    fireLight.intensity += (0.35 - fireLight.intensity) * 0.08;
  }

  giftBoxes.forEach((gb, idx) => {
    if (sceneState === 'GIFT_PICK') {
      gb.mat.emissive.setHex(0xffb703);
      gb.mat.emissiveIntensity = 0.35 + Math.sin(t * 5 + idx) * 0.25;
    } else {
      gb.mat.emissiveIntensity = 0;
    }
  });

  star.rotation.y = t * (discoMode ? 3.5 : 0.7);
  const crazy = t < treeCrazyUntil || discoMode;
  ornaments.forEach((orb, idx) => {
    if (discoMode) orb.material.emissive.setHSL((t * 0.8 + idx * 0.08) % 1, 0.9, 0.55);
    else orb.material.emissiveIntensity = crazy ? (Math.sin(t * 28 + idx) > 0 ? 2.6 : 0.1) : 0.85;
  });

  for (let i = sparks.length - 1; i >= 0; i--) {
    const sp = sparks[i];
    sp.position.add(sp.userData.vel);
    sp.userData.vel.y -= 0.004;
    sp.userData.life -= 0.025;
    if (sp.userData.life <= 0) {
      scene.remove(sp);
      sparks.splice(i, 1);
    }
  }

  for (let i = confettiPieces.length - 1; i >= 0; i--) {
    const cp = confettiPieces[i];
    cp.position.add(cp.userData.vel);
    cp.userData.vel.y -= 0.0045;
    cp.userData.life -= 0.014;
    if (cp.userData.life <= 0 || cp.position.y < 0.02) {
      scene.remove(cp);
      confettiPieces.splice(i, 1);
    }
  }

  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
  camera.fov = getResponsiveFov();
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const targetDate = new Date('2027-01-01T00:00:00').getTime();
function updateCountdown() {
  if (!countdownText) return;
  const diff = targetDate - Date.now();
  if (diff <= 0) {
    countdownText.textContent = '🎉 2027!';
    return;
  }
  const h = String(Math.floor(diff / 3600000)).padStart(2, '0');
  const m = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
  const s = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
  countdownText.textContent = `${h}:${m}:${s}`;
}
setInterval(updateCountdown, 1000);
updateCountdown();

soundToggle?.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  soundToggle.textContent = soundEnabled ? '🔊' : '🔇';
});
openSurpriseBtn?.addEventListener('click', triggerSantaFromFireplace);
btnWhereGift?.addEventListener('click', triggerTreeRoast);
btnJoke?.addEventListener('click', tellRandomJoke);
btnPickGift?.addEventListener('click', startGiftPick);
closeModalBtn?.addEventListener('click', () => surpriseModal?.classList.add('hidden'));
okGiftBtn?.addEventListener('click', () => surpriseModal?.classList.add('hidden'));
unlockDoorBtn?.addEventListener('click', tryUnlockDoor);
doorPassInput?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') tryUnlockDoor();
});
closeDoorModalBtn?.addEventListener('click', () => {
  doorModal?.classList.add('hidden');
  if (sceneState === 'DOOR_LOOK') sceneState = prevStateBeforeDoor;
});
backToRoomBtn?.addEventListener('click', () => {
  doorOpen = false;
  sceneState = 'WAITING';
  backToRoomBtn.classList.add('hidden');
  openSurpriseBtn?.classList.remove('hidden');
  if (toastMsg) toastMsg.textContent = '🔥 Salona döndün!';
});

trackEvent('site_open');