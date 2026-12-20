import { useState, useRef } from 'react';
import Tas from './Tas';

const SATIR = 2;
const SUTUN = 16;
const TOPLAM = SATIR * SUTUN; // 32 hücre

function bosGrid() {
  return Array(TOPLAM).fill(null);
}

function eldenGrideYerles(el) {
  const grid = bosGrid();
  el.forEach((tas, i) => {
    if (i < TOPLAM) grid[i] = tas;
  });
  return grid;
}

export default function Istaka({ el, oyunData, benimSiram, tasCekildi, onTasAt }) {
  const [grid, setGrid] = useState(() => eldenGrideYerles(el));
  const dragFrom = useRef(null); // sürüklenen hücre indexi

  // Dışarıdan el değişince grid'i güncelle (taş çekilince yeni taş eklenir)
  // Sadece yeni taş eklendiğinde ilk boş hücreye koy
  const prevElLen = useRef(el.length);
  if (el.length !== prevElLen.current) {
    prevElLen.current = el.length;
    // El dışarıdan değişti, grid'i yeniden hesapla ama mevcut sırayı koru
    const mevcutTasIds = new Set(grid.filter(Boolean).map(t => t.id));
    const yeniTaslar = el.filter(t => !mevcutTasIds.has(t.id));
    const silinen = new Set(grid.filter(Boolean).map(t => t.id).filter(id => !el.find(t => t.id === id)));
    const yeniGrid = grid.map(t => (t && silinen.has(t.id)) ? null : t);
    yeniTaslar.forEach(tas => {
      const bosIndex = yeniGrid.findIndex(h => h === null);
      if (bosIndex !== -1) yeniGrid[bosIndex] = tas;
    });
    // setState zamanlama sorunu yaratır, useEffect daha iyi ama burada direkt return
    setTimeout(() => setGrid([...yeniGrid]), 0);
  }

  function onDragStart(e, index) {
    if (!grid[index]) return;
    dragFrom.current = index;
    e.dataTransfer.effectAllowed = 'move';
  }

  function onDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }

  function onDrop(e, toIndex) {
    e.preventDefault();
    const from = dragFrom.current;
    if (from === null || from === toIndex) return;
    const yeni = [...grid];
    // Hedef doluysa yer değiştir, boşsa taşı oraya taşı
    const temp = yeni[toIndex];
    yeni[toIndex] = yeni[from];
    yeni[from] = temp;
    setGrid(yeni);
    dragFrom.current = null;
  }

  function onDragEnd() {
    dragFrom.current = null;
  }

  // Tıklayınca taş at
  function onTasClick(tas) {
    if (!benimSiram || !tasCekildi) return;
    onTasAt(tas.id);
  }

  // Seri diz
  function seriDiz() {
    const taslar = grid.filter(Boolean);
    taslar.sort((a, b) => {
      const r = { kirmizi: 0, mavi: 1, sari: 2, siyah: 3, joker: 4 };
      if (a.renk !== b.renk) return r[a.renk] - r[b.renk];
      return a.sayi - b.sayi;
    });
    const yeni = bosGrid();
    taslar.forEach((t, i) => { yeni[i] = t; });
    setGrid(yeni);
  }

  // Çift diz
  function ciftDiz() {
    const taslar = grid.filter(Boolean);
    const sayildi = {};
    taslar.forEach(t => {
      const k = `${t.renk}-${t.sayi}`;
      if (!sayildi[k]) sayildi[k] = [];
      sayildi[k].push(t);
    });
    const ciftler = [], tekler = [];
    Object.values(sayildi).forEach(g => {
      for (let i = 0; i + 1 < g.length; i += 2) { ciftler.push(g[i], g[i + 1]); }
      if (g.length % 2 === 1) tekler.push(g[g.length - 1]);
    });
    const yeni = bosGrid();
    [...ciftler, ...tekler].forEach((t, i) => { yeni[i] = t; });
    setGrid(yeni);
  }

  // Mevcut sıralamayı dışarıya ver (çıkış ekranı için)
  Istaka.getEl = () => grid.filter(Boolean);
  Istaka.seriDiz = seriDiz;
  Istaka.ciftDiz = ciftDiz;

  const W = 54, H = 74, GAP = 4;

  return (
    <div style={{
      background: 'linear-gradient(180deg,#d4c4a0,#c8b080)',
      border: '2px solid #8b6914',
      borderRadius: 10,
      padding: '8px 4px',
      width: '100%',
      boxSizing: 'border-box',
    }}>
      {[0, 1].map(satir => (
        <div key={satir} style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${SUTUN}, 1fr)`,
          gap: GAP,
          marginBottom: satir === 0 ? GAP : 0,
        }}>
          {Array.from({ length: SUTUN }, (_, sutun) => {
            const idx = satir * SUTUN + sutun;
            const tas = grid[idx];
            return (
              <div
                key={idx}
                draggable={!!tas}
                onDragStart={e => onDragStart(e, idx)}
                onDragOver={onDragOver}
                onDrop={e => onDrop(e, idx)}
                onDragEnd={onDragEnd}
                style={{
                  height: H,
                  borderRadius: 7,
                  border: tas ? 'none' : '1.5px dashed rgba(0,0,0,0.18)',
                  background: tas ? 'transparent' : 'rgba(0,0,0,0.07)',
                  cursor: tas ? 'grab' : 'default',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transition: 'background 0.15s, border-color 0.15s',
                  minWidth: 0,
                }}
                onDragEnter={e => { e.currentTarget.style.background = 'rgba(245,158,11,0.2)'; e.currentTarget.style.borderColor = '#f59e0b'; }}
                onDragLeave={e => { e.currentTarget.style.background = tas ? 'transparent' : 'rgba(0,0,0,0.07)'; e.currentTarget.style.borderColor = ''; }}
              >
                {tas && (
                  <Tas
                    tas={tas}
                    onClick={() => onTasClick(tas)}
                    jokerSayi={oyunData.jokerSayi}
                    jokerRenk={oyunData.jokerRenk}
                  />
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
