import * as T from 'three';
function random(seed = 42) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
function canvas(kind) {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d'), r = random();
    const fill = (color) => { g.fillStyle = color; g.fillRect(0, 0, 512, 512); };
    const line = (color, width, points) => { g.strokeStyle = color; g.lineWidth = width; g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
    if (kind === 'marble' || kind === 'granite') {
        fill(kind === 'marble' ? '#e9e5db' : '#343a3c');
        for (let i = 0; i < 180; i++) {
            let x = r() * 650 - 70;
            let points = Array.from({ length: 15 }, (_, j) => [x + j * 9 + Math.sin(j * .55 + i) * 24, j * 42 - 40]);
            line(kind === 'marble' ? `rgba(103,107,103,${r() * .12})` : `rgba(222,215,200,${r() * .09})`, r() * 3 + .3, points);
        }
        if (kind === 'marble')
            for (let i = 0; i < 3; i++) {
                line('#b4b0a5', 1, [[i * 256, 0], [i * 256, 512]]);
                line('#b4b0a5', 1, [[0, i * 256], [512, i * 256]]);
            }
    }
    else if (kind === 'oak') {
        fill('#b48c60');
        for (let i = 0; i < 280; i++) {
            let x = r() * 512;
            line(`rgba(74,43,22,${r() * .22})`, r() * 1.6 + .2, Array.from({ length: 12 }, (_, j) => [x + Math.sin(j * .65 + i) * 5, j * 49]));
        }
        for (let i = 0; i < 5; i++)
            line('#8d6844', 2, [[i * 128, 0], [i * 128, 512]]);
    }
    else if (kind === 'fabric' || kind === 'rug') {
        fill(kind === 'rug' ? '#c2b19b' : '#b9b8ad');
        for (let i = 0; i < 512; i += 4) {
            line('#ffffff35', 1, [[0, i], [512, i]]);
            line('#22222230', 1, [[i, 0], [i, 512]]);
        }
        if (kind === 'rug') {
            for (let i = 20; i < 100; i += 16) {
                g.strokeStyle = i % 32 === 20 ? '#656e68' : '#f1e4cf';
                g.lineWidth = 5;
                g.strokeRect(i, i, 512 - i * 2, 512 - i * 2);
            }
            for (let y = 120; y < 430; y += 60)
                for (let x = 120; x < 430; x += 60)
                    line('#747c70', 2, [[x, y - 18], [x + 18, y], [x, y + 18], [x - 18, y], [x, y - 18]]);
        }
    }
    else if (kind === 'tile') {
        fill('#d2d5cf');
        for (let i = 0; i <= 512; i += 128) {
            line('#9ea9a5', 3, [[i, 0], [i, 512]]);
            line('#9ea9a5', 3, [[0, i], [512, i]]);
        }
    }
    else if (kind === 'glass') {
        const gr = g.createLinearGradient(0, 0, 512, 512);
        gr.addColorStop(0, '#c2e0e1');
        gr.addColorStop(.48, '#6e9b9e');
        gr.addColorStop(.52, '#d1e7e5');
        gr.addColorStop(1, '#719599');
        g.fillStyle = gr;
        g.fillRect(0, 0, 512, 512);
    }
    else if (kind === 'metal') {
        fill('#aeb7b9');
        for (let i = 0; i < 512; i++) {
            line(`rgba(255,255,255,${r() * .2})`, 1, [[0, i], [512, i]]);
        }
    }
    else if (kind === 'tv') {
        const gr = g.createLinearGradient(0, 0, 512, 512);
        gr.addColorStop(0, '#1b3c55');
        gr.addColorStop(1, '#14242d');
        g.fillStyle = gr;
        g.fillRect(0, 0, 512, 512);
        g.fillStyle = '#e6e8df';
        g.font = 'bold 34px sans-serif';
        g.fillText('VULTUSGO', 35, 70);
        g.font = '22px sans-serif';
        g.fillText('Your home, your world', 35, 104);
        ['#466b7c', '#8e795d', '#57817a', '#655b80'].forEach((v, i) => { g.fillStyle = v; g.fillRect(32 + i * 115, 185, 100, 130); g.fillStyle = '#fff'; g.font = '16px sans-serif'; g.fillText(['Films', 'Music', 'Living', 'Nature'][i], 39 + i * 115, 344); });
    }
    else {
        fill(kind === 'grass' ? '#74845c' : '#e7e3d9');
        for (let i = 0; i < 17000; i++) {
            g.fillStyle = `rgba(${r() > .5 ? '255,255,255' : '45,50,45'},${r() * .09})`;
            g.fillRect(r() * 512, r() * 512, 2 + r() * 3, 1 + r() * 3);
        }
    }
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4;
    return t;
}
export function createMaterials() { const tex = Object.fromEntries(['marble', 'oak', 'fabric', 'rug', 'tile', 'glass', 'metal', 'plaster', 'granite', 'grass', 'tv'].map(k => [k, canvas(k)])); const m = {}; const plain = (n, color, extra = {}) => m[n] = new T.MeshStandardMaterial({ color, roughness: .65, ...extra }); const textured = (n, k, extra = {}) => m[n] = new T.MeshStandardMaterial({ map: tex[k], roughness: .65, ...extra }); textured('marble', 'marble', { roughness: .28, bumpMap: tex.marble, bumpScale: .015 }); textured('oak', 'oak', { roughness: .48, bumpMap: tex.oak, bumpScale: .025 }); textured('fabric', 'fabric', { bumpMap: tex.fabric, bumpScale: .018 }); textured('rug', 'rug', { bumpMap: tex.rug, bumpScale: .025 }); textured('tile', 'tile', { roughness: .38, bumpMap: tex.tile, bumpScale: .012 }); textured('plaster', 'plaster', { bumpMap: tex.plaster, bumpScale: .017 }); textured('granite', 'granite', { roughness: .24 }); textured('grass', 'grass'); textured('metal', 'metal', { metalness: .72, roughness: .3 }); textured('glass', 'glass', { transparent: true, opacity: .38, roughness: .12, metalness: .18, depthWrite: false, side: T.DoubleSide }); textured('tv', 'tv', { emissive: '#6c9cbd', emissiveMap: tex.tv, emissiveIntensity: .75, roughness: .35 }); plain('concrete', '#b9b5ab'); plain('dark', '#263b3c'); plain('white', '#f4f1e9'); plain('black', '#252928'); plain('gold', '#b99a65', { metalness: .6, roughness: .25 }); plain('green', '#577b50'); plain('green2', '#8b9b61'); plain('earth', '#685143'); plain('water', '#5ba9ac', { roughness: .12, metalness: .25 }); plain('window', '#739899', { roughness: .19, metalness: .35, emissive: '#ffc287', emissiveIntensity: .12 }); plain('light', '#fff1c9', { emissive: '#ffc77d', emissiveIntensity: .7 }); plain('linen', '#e7dfce'); plain('sage', '#7e9187'); plain('rust', '#ac7b62'); plain('asphalt', '#525b5a'); plain('solar', '#244359', { metalness: .5, roughness: .25 }); plain('mirror', '#a6bdc5', { metalness: .8, roughness: .12 }); return { m, tex, dispose() { Object.values(m).forEach(x => x.dispose()); Object.values(tex).forEach(x => x.dispose()); } }; }

