/**
 * The pictures of Act III's cutscene (public/assets/cutscenes/act3/), never made by hand.
 *   node scripts/build-act-three.mjs "<folder of masters>"   cuts the graves into their wrecks, and the sky free of its city
 *   node scripts/build-act-three.mjs                         only the stills, taken from the living scene itself
 * Run it again after any change to src/components/cutscene/ or to the title's threads (title/titleRig, titleShaders).
 * `BOX` in actThreeScene.ts is where each wreck lay in the painting: another painting means other numbers there.
 */
import { buildAct } from './cutsceneArt.mjs';

/** The sky over a city, the drowned graves on nothing, the whole chapel, its front, and its front from the foot of it */
const masters = ['Gemini_Generated_Image_832db14e98a9d6b7.jpeg', 'Gemini_Generated_Image_7f65d2a2f1a77ed6.png', 'Gemini_Generated_Image_a454fb59970ed898.png', 'Gemini_Generated_Image_1bb3994bfe40a650.png', 'we n.png'];

/** Runs in the page. All outlines are read off the paintings at 1500 wide. */
const cut = async (sources) => {
  const load = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = s; });
  const sheet = (w, h) => { const k = document.createElement('canvas'); k.width = Math.round(w); k.height = Math.round(h); const x = k.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; return [k, x]; };
  const [city, graves, chapel, near, foot] = await Promise.all(sources.map(load));
  const out = {};
  const done = (name, c, q = 0.86) => { out[name] = c.toDataURL('image/webp', q); };

  // ---------- the sky: where the city stood, the clouds above it are folded down ----------
  {
    const W = 1500, H = 575, s = 1.5;
    const LINE = [[0, 105], [240, 110], [290, 230], [380, 238], [430, 315], [470, 330], [560, 425], [660, 505], [700, 550], [820, 550], [880, 435], [950, 395], [1030, 390], [1085, 365], [1112, 212], [1150, 190], [1230, 112], [1500, 105]];
    const [c, x] = sheet(W * s, H * s);
    x.drawImage(city, 0, 0, city.width, city.width * (H / W), 0, 0, c.width, c.height);
    const from = x.getImageData(0, 0, c.width, c.height), to = x.createImageData(c.width, c.height);
    const raw = Array.from({ length: c.width }, (_, i) => { const X = i / s; const k = LINE.findIndex((p) => p[0] >= X); if (k < 1) return LINE[0][1]; const [a, b] = [LINE[k - 1], LINE[k]]; return a[1] + ((b[1] - a[1]) * (X - a[0])) / (b[0] - a[0]); });
    // the fold itself must lie almost level, or the clouds smear along it
    const least = raw.map((_, i) => Math.min(...raw.slice(Math.max(0, i - 150), i + 151)));
    const line = least.map((_, i) => { let sum = 0; for (let j = -150; j <= 150; j++) sum += least[Math.min(raw.length - 1, Math.max(0, i + j))]; return (sum / 301) * s; });
    for (let X = 0; X < c.width; X++) for (let Y = 0; Y < c.height; Y++) {
      let y = Y; const l = line[X]; let fold = 0;
      while (y > l || y < 0) { y = y > l ? 2 * l - y : -y; fold = 1; }
      const p = (Math.round(y) * c.width + X) * 4, q = (Y * c.width + X) * 4, k = fold ? Math.max(0.55, 1 - (Y - l) / (260 * s)) : 1;
      for (let i = 0; i < 3; i++) to.data[q + i] = from.data[p + i] * k; to.data[q + 3] = 255;
    }
    x.putImageData(to, 0, 0); done('sky', c, 0.84);
  }

  // ---------- the wrecks, each cut at its own water line; the water is the game's ----------
  const PIECES = {
    angel: [[0, 0], [420, 0], [420, 260], [300, 440], [268, 540], [252, 575], [246, 600], [236, 625], [229, 650], [221, 676], [215, 698], [190, 706], [150, 709], [100, 712], [20, 715], [0, 715]],
    dome: [[300, 380], [560, 380], [568, 470], [572, 540], [578, 582], [587, 619], [560, 627], [520, 630], [478, 635], [440, 639], [395, 637], [380, 634], [350, 629], [338, 600], [332, 582], [310, 540]],
    cross: [[940, 350], [1112, 350], [1112, 500], [1040, 500], [1024, 545], [1012, 575], [1000, 600], [993, 616], [975, 622], [938, 621], [950, 590], [963, 550], [985, 480], [940, 460]],
    tower: [[1095, 100], [1440, 100], [1460, 380], [1492, 545], [1495, 582], [1488, 618], [1400, 625], [1380, 633], [1340, 635], [1290, 640], [1262, 636], [1160, 622], [1137, 619], [1139, 600], [1155, 575], [1150, 500], [1125, 440], [1095, 300]],
    rock_1: [[185, 764], [190, 756], [230, 742], [255, 731], [295, 726], [300, 689], [345, 683], [375, 680], [400, 700], [420, 722], [440, 725], [470, 748], [496, 768], [470, 777], [430, 786], [395, 785], [360, 781], [310, 793], [270, 797], [258, 792], [215, 781], [187, 781]],
    rock_2: [[478, 692], [500, 680], [515, 679], [518, 666], [530, 660], [560, 669], [585, 687], [604, 692], [618, 677], [632, 688], [630, 690], [600, 692], [570, 698], [545, 697], [480, 696]],
    rock_3: [[532, 789], [548, 763], [575, 757], [590, 760], [612, 774], [635, 786], [630, 790], [600, 796], [575, 792], [560, 787], [540, 789]],
    rock_4: [[832, 676], [862, 660], [883, 652], [902, 656], [918, 671], [890, 676], [870, 679]],
    rock_5: [[896, 727], [915, 712], [930, 702], [965, 698], [968, 686], [1000, 677], [1012, 681], [1030, 664], [1050, 650], [1055, 639], [1085, 630], [1105, 640], [1118, 668], [1122, 672], [1160, 680], [1162, 704], [1195, 699], [1230, 677], [1250, 697], [1278, 712], [1278, 719], [1240, 731], [1210, 734], [1160, 738], [1080, 741], [1045, 740], [1040, 751], [1010, 753], [956, 746], [965, 735], [945, 729]],
    rock_6: [[1269, 747], [1290, 724], [1310, 720], [1350, 715], [1388, 740], [1360, 744], [1325, 756]],
  };
  const g = graves.width / 1500;
  for (const [name, path] of Object.entries(PIECES)) {
    const x0 = Math.max(0, Math.min(...path.map((p) => p[0])) - 4), y0 = Math.max(0, Math.min(...path.map((p) => p[1])) - 4), x1 = Math.max(...path.map((p) => p[0])) + 4, y1 = Math.max(...path.map((p) => p[1])) + 4;
    const s = name.startsWith('rock') ? g : name === 'angel' ? g * 0.8 : g;
    const [mc, mx] = sheet((x1 - x0) * s, (y1 - y0) * s);
    mx.filter = `blur(${0.7 * s}px)`; mx.beginPath(); path.forEach(([X, Y]) => mx.lineTo((X - x0) * s, (Y - y0) * s)); mx.fill();
    const [c, x] = sheet((x1 - x0) * s, (y1 - y0) * s);
    x.drawImage(graves, x0 * g, y0 * g, (x1 - x0) * g, (y1 - y0) * g, 0, 0, c.width, c.height);
    x.globalCompositeOperation = 'destination-in'; x.drawImage(mc, 0, 0); done(name, c);
    console.log(name, x0, y0, x1, y1);
  }

  // ---------- the mound with the chapel on it, far off ----------
  {
    const s = 2.7, x0 = 480, y0 = 280, x1 = 1100, y1 = 586;
    const [c, x] = sheet((x1 - x0) * s, (y1 - y0) * s);
    x.fillStyle = '#020203'; x.beginPath();
    for (const [X, Y] of [[480, 583], [540, 575], [588, 556], [612, 534], [888, 534], [908, 549], [960, 566], [1050, 578], [1100, 583], [1100, 590], [480, 590]]) x.lineTo((X - x0) * s, (Y - y0) * s);
    x.fill();
    x.drawImage(chapel, (615 - x0) * s, (283 - y0) * s, 270 * s, 270 * s);
    done('hill', c);
  }
  const whole = (name, image, w, q) => { const [c, x] = sheet(w, (w * image.height) / image.width); x.drawImage(image, 0, 0, c.width, c.height); done(name, c, q); };
  whole('near', near, 2100, 0.84);
  whole('foot', foot, 2560, 0.84);
  return out;
};

await buildAct({ act: 3, masters, cut, folder: process.argv[2] });
