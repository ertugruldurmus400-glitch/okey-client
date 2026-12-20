import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import socket from '../socket';
import Tas from './Tas';

const SURE = 60;

// Otomatik seri dizme: renk bazlı sırala
function seriDiz(el) {
  return [...el].sort((a, b) => {
    const renkSira = { kirmizi: 0, mavi: 1, sari: 2, siyah: 3, joker: 4 };
    if (a.renk !== b.renk) return renkSira[a.renk] - renkSira[b.renk];
    return a.sayi - b.sayi;
  });
}

// Otomatik çift dizme: çiftleri yan yana getir
function ciftDiz(el) {
  const sayildi = {};
  el.forEach(t => {
    const key = `${t.renk}-${t.sayi}`;
    if (!sayildi[key]) sayildi[key] = [];
    sayildi[key].push(t);
  });
  const ciftler = [], tekler = [];
  Object.values(sayildi).forEach(grup => {
    if (grup.length >= 2) {
      for (let i = 0; i < Math.floor(grup.length / 2); i++) ciftler.push(grup[i * 2], grup[i * 2 + 1]);
      if (grup.length % 2 === 1) tekler.push(grup[grup.length - 1]);
    } else {
      tekler.push(...grup);
    }
  });
  return [...ciftler, ...tekler];
}

function perKontrol(taslar, jokerSayi, jokerRenk) {
  if (taslar.length < 3) return false;
  const isJ = t => t.joker || (t.sayi === jokerSayi && t.renk === jokerRenk);
  const jokerler = taslar.filter(isJ);
  const normal = taslar.filter(t => !isJ(t));
  if (!normal.length) return false;
  const renk = normal[0].renk;
  if (!normal.every(t => t.renk === renk)) return false;
  const sayilar = normal.map(t => t.sayi).sort((a, b) => a - b);
  if (new Set(sayilar).size !== sayilar.length) return false;
  let j = jokerler.length;
  for (let i = 1; i < sayilar.length; i++) { const f = sayilar[i] - sayilar[i-1] - 1; if (f<0) return false; j-=f; if(j<0) return false; }
  return true;
}

function grupKontrol(taslar, jokerSayi, jokerRenk) {
  if (taslar.length < 3 || taslar.length > 4) return false;
  const isJ = t => t.joker || (t.sayi === jokerSayi && t.renk === jokerRenk);
  const normal = taslar.filter(t => !isJ(t));
  if (!normal.length) return false;
  const sayi = normal[0].sayi;
  if (!normal.every(t => t.sayi === sayi)) return false;
  const renkler = normal.map(t => t.renk);
  return new Set(renkler).size === renkler.length;
}

export default function OyunEkrani({ oyunData, socketId, odaAdi }) {
  const [el, setEl] = useState(oyunData.el);
  const [siradaki, setSiradaki] = useState(oyunData.siradaki);
  const [oyuncular, setOyuncular] = useState(oyunData.oyuncular);
  const [desteSayisi, setDesteSayisi] = useState(oyunData.desteSayisi);
  const [copTas, setCopTas] = useState(null);
  const [tasCekildi, setTasCekildi] = useState(false);
  const [mesaj, setMesaj] = useState('');
  const [mesajTip, setMesajTip] = useState('hata');
  const [sure, setSure] = useState(SURE);
  const [cikisEkrani, setCikisEkrani] = useState(false);
  const [dragIdx, setDragIdx] = useState(null);
  const sureRef = useRef(SURE);
  const timerRef = useRef(null);
  const benimSiram = siradaki === socketId;

  useEffect(() => {
    if (benimSiram) {
      sureRef.current = SURE; setSure(SURE);
      clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        sureRef.current -= 1; setSure(sureRef.current);
        if (sureRef.current <= 0) {
          clearInterval(timerRef.current);
          if (el.length > 0) socket.emit('tas_at', { tasId: el[Math.floor(Math.random() * el.length)].id });
        }
      }, 1000);
    } else { clearInterval(timerRef.current); setSure(SURE); }
    return () => clearInterval(timerRef.current);
  }, [siradaki]);

  useEffect(() => {
    socket.on('el_guncellendi', ({ el }) => { setEl(el); setTasCekildi(false); });
    socket.on('tas_cekildi', ({ el }) => { setEl(el); setTasCekildi(true); setMesaj(''); });
    socket.on('tas_atildi', ({ atilanTas, siradaki, oyuncular }) => { setCopTas(atilanTas); setSiradaki(siradaki); setOyuncular(oyuncular); });
    socket.on('deste_guncellendi', ({ desteSayisi, oyuncular }) => { setDesteSayisi(desteSayisi); setOyuncular(oyuncular); });
    socket.on('cop_guncellendi', ({ sonCop, oyuncular }) => { setCopTas(sonCop); setOyuncular(oyuncular); });
    return () => { socket.off('el_guncellendi'); socket.off('tas_cekildi'); socket.off('tas_atildi'); socket.off('deste_guncellendi'); socket.off('cop_guncellendi'); };
  }, []);

  function msg(m, tip='hata') { setMesaj(m); setMesajTip(tip); setTimeout(() => setMesaj(''), 2500); }
  function tasCek() { if (!benimSiram || tasCekildi) { msg('Önce sıranı bekle!'); return; } socket.emit('tas_cek'); }
  function coptenCek() { if (!benimSiram || tasCekildi || !copTas) return; socket.emit('copten_cek'); }
  function tasAt(tasId) { if (!benimSiram || !tasCekildi) { msg('Önce taş çekmelisin!'); return; } socket.emit('tas_at', { tasId }); }
  function ciftGit() { if (!benimSiram || tasCekildi) { msg('Senin sıran değil veya taş çektin!'); return; } socket.emit('cift_git'); }

  // Sürükle bırak
  function onDragStart(i) { setDragIdx(i); }
  function onDragEnter(i) {
    if (dragIdx === null || dragIdx === i) return;
    const yeni = [...el];
    const [item] = yeni.splice(dragIdx, 1);
    yeni.splice(i, 0, item);
    setEl(yeni);
    setDragIdx(i);
  }
  function onDragEnd() { setDragIdx(null); }

  const ista1 = el.slice(0, Math.ceil(el.length / 2));
  const ista2 = el.slice(Math.ceil(el.length / 2));
  const benimOyuncu = oyuncular.find(o => o.id === socketId);
  const digerOyuncular = oyuncular.filter(o => o.id !== socketId);
  const surePct = (sure / SURE) * 100;
  const sureRenk = sure > 20 ? '#22c55e' : sure > 10 ? '#f59e0b' : '#ef4444';

  if (cikisEkrani) {
    return <CikisEkrani el={el} oyunData={oyunData} onGeriDon={() => setCikisEkrani(false)}
      onOnayla={(kombinasyonlar, atilanTasId) => { socket.emit('okey_ac', { kombinasyonlar, atilanTasId }); setCikisEkrani(false); }} />;
  }

  return (
    <div style={{ width:'100vw', height:'100vh', display:'flex', flexDirection:'column', fontFamily:'Inter,sans-serif', overflow:'hidden', background:'#1a5276', userSelect:'none' }}>

      {/* MASA ARKAPLAN */}
      <div style={{ position:'absolute', inset:0, background:'radial-gradient(ellipse at 50% 60%, #1f618d 0%, #154360 50%, #0e2f44 100%)', zIndex:0 }} />
      {/* Desen */}
      <div style={{ position:'absolute', inset:0, opacity:0.04, backgroundImage:"url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")", zIndex:0 }} />

      {/* ÜST BAR */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'6px 16px', background:'rgba(0,0,0,0.65)', borderBottom:'1px solid rgba(255,255,255,0.08)', flexShrink:0, zIndex:10, position:'relative' }}>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <div style={{ background:'linear-gradient(135deg,#c0392b,#922b21)', border:'2px solid #e74c3c', borderRadius:8, padding:'2px 12px', color:'#fff', fontWeight:900, fontSize:20, letterSpacing:1 }}>101</div>
          <span style={{ color:'#7fb3d3', fontSize:12 }}>Oda: <span style={{ color:'#fbbf24', fontFamily:'monospace', fontWeight:700 }}>{odaAdi}</span></span>
        </div>

        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          {benimSiram && (
            <div style={{ display:'flex', alignItems:'center', gap:6 }}>
              <div style={{ width:90, height:5, background:'rgba(0,0,0,0.5)', borderRadius:3, overflow:'hidden' }}>
                <motion.div animate={{ width:`${surePct}%` }} style={{ height:'100%', background:sureRenk, borderRadius:3 }} transition={{ duration:0.8 }} />
              </div>
              <span style={{ color:sureRenk, fontWeight:900, fontSize:20, minWidth:28 }}>{sure}</span>
            </div>
          )}
          {benimSiram
            ? <motion.span animate={{ scale:[1,1.05,1] }} transition={{ duration:1.5, repeat:Infinity }} style={{ background:'#16a34a', color:'#fff', fontSize:11, fontWeight:800, padding:'4px 12px', borderRadius:20, boxShadow:'0 0 12px rgba(22,163,74,0.6)' }}>✦ SENİN SIRAN</motion.span>
            : <span style={{ color:'#94a3b8', fontSize:12 }}>{oyuncular.find(o=>o.id===siradaki)?.isim} oynuyor...</span>
          }
        </div>

        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          <span style={{ color:'#7fb3d3', fontSize:11 }}>Gösterge:</span>
          <Tas tas={oyunData.gosterge} jokerSayi={oyunData.jokerSayi} jokerRenk={oyunData.jokerRenk} disabled kucuk />
          <div style={{ background:'rgba(245,158,11,0.15)', border:'1px solid rgba(245,158,11,0.4)', color:'#fbbf24', fontSize:11, fontWeight:700, padding:'2px 10px', borderRadius:6 }}>
            Joker: {oyunData.jokerSayi}
          </div>
        </div>
      </div>

      {/* OYUN ALANI */}
      <div style={{ flex:1, display:'flex', position:'relative', zIndex:1 }}>

        {/* Sol oyuncu */}
        {digerOyuncular[0] && (
          <div style={{ position:'absolute', left:8, top:'50%', transform:'translateY(-50%)', zIndex:5 }}>
            <OyuncuKarti oyuncu={digerOyuncular[0]} aktif={siradaki===digerOyuncular[0].id} yon="sol" />
          </div>
        )}

        {/* Sağ oyuncu */}
        {digerOyuncular[1] && (
          <div style={{ position:'absolute', right:8, top:'50%', transform:'translateY(-50%)', zIndex:5 }}>
            <OyuncuKarti oyuncu={digerOyuncular[1]} aktif={siradaki===digerOyuncular[1].id} yon="sag" />
          </div>
        )}

        {/* Üst oyuncu */}
        {digerOyuncular[2] && (
          <div style={{ position:'absolute', top:8, left:'50%', transform:'translateX(-50%)', zIndex:5 }}>
            <OyuncuKarti oyuncu={digerOyuncular[2]} aktif={siradaki===digerOyuncular[2].id} yon="ust" />
          </div>
        )}

        {/* Karşı oyuncu (2 kişilik için üstte) */}
        {digerOyuncular.length === 1 && (
          <div style={{ position:'absolute', top:8, left:'50%', transform:'translateX(-50%)', zIndex:5 }}>
            <OyuncuKarti oyuncu={digerOyuncular[0]} aktif={siradaki===digerOyuncular[0].id} yon="ust" />
          </div>
        )}

        {/* Orta: Deste + Çöp */}
        <div style={{ position:'absolute', left:'50%', top:'50%', transform:'translate(-50%,-50%)', display:'flex', gap:20, alignItems:'center', zIndex:5 }}>

          {/* DESTE */}
          <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:6 }}>
            <motion.div
              whileHover={benimSiram && !tasCekildi ? { scale:1.1, y:-6 } : {}}
              whileTap={benimSiram && !tasCekildi ? { scale:0.95 } : {}}
              onClick={tasCek}
              style={{ cursor: benimSiram && !tasCekildi ? 'pointer' : 'default', position:'relative' }}
            >
              {[4,3,2,1,0].map(i => (
                <div key={i} style={{
                  position: i===0 ? 'relative' : 'absolute',
                  top: i===0 ? 0 : i*-4, left: i===0 ? 0 : i*2,
                  width:56, height:76,
                  background: i===0 ? 'linear-gradient(145deg,#2471a3,#1a5276)' : 'linear-gradient(145deg,#1f618d,#154360)',
                  border:`2px solid ${i===0 ? '#5dade2' : '#1f618d'}`,
                  borderRadius:8,
                  boxShadow: i===0 ? '0 6px 18px rgba(0,0,0,0.6)' : 'none',
                  display: i===0 ? 'flex' : 'block',
                  flexDirection:'column', alignItems:'center', justifyContent:'center',
                  zIndex: 5-i,
                }}>
                  {i===0 && <>
                    <span style={{ color:'#fff', fontWeight:900, fontSize:22 }}>{desteSayisi}</span>
                    <span style={{ color:'#7fb3d3', fontSize:9, fontWeight:700, letterSpacing:1 }}>DESTE</span>
                  </>}
                </div>
              ))}
            </motion.div>
            {benimSiram && !tasCekildi && (
              <motion.span animate={{ opacity:[0.5,1,0.5] }} transition={{ duration:1, repeat:Infinity }}
                style={{ color:'#fbbf24', fontSize:10, fontWeight:800, background:'rgba(0,0,0,0.5)', padding:'2px 8px', borderRadius:6 }}>TAP</motion.span>
            )}
          </div>

          {/* ÇÖP */}
          <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:6 }}>
            <motion.div
              whileHover={benimSiram && !tasCekildi && copTas ? { scale:1.1, y:-6 } : {}}
              whileTap={benimSiram && !tasCekildi && copTas ? { scale:0.95 } : {}}
              onClick={coptenCek}
              style={{ cursor: benimSiram && !tasCekildi && copTas ? 'pointer' : 'default' }}
            >
              {copTas ? (
                <div style={{ opacity: benimSiram && !tasCekildi ? 1 : 0.6 }}>
                  <Tas tas={copTas} jokerSayi={oyunData.jokerSayi} jokerRenk={oyunData.jokerRenk} disabled />
                </div>
              ) : (
                <div style={{ width:46, height:64, border:'2.5px dashed rgba(255,255,255,0.15)', borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center' }}>
                  <span style={{ color:'rgba(255,255,255,0.1)', fontSize:22 }}>✕</span>
                </div>
              )}
            </motion.div>
            <span style={{ color:'rgba(255,255,255,0.35)', fontSize:10, fontWeight:700 }}>ÇÖP</span>
          </div>
        </div>

        {/* Mesaj */}
        <AnimatePresence>
          {mesaj && (
            <motion.div
              initial={{ opacity:0, y:10, scale:0.9 }}
              animate={{ opacity:1, y:0, scale:1 }}
              exit={{ opacity:0 }}
              style={{
                position:'absolute', bottom:10, left:'50%', transform:'translateX(-50%)',
                background: mesajTip==='hata' ? 'rgba(220,38,38,0.92)' : 'rgba(22,163,74,0.92)',
                color:'#fff', padding:'8px 20px', borderRadius:12,
                fontSize:13, fontWeight:700, zIndex:20, whiteSpace:'nowrap',
                boxShadow:'0 4px 16px rgba(0,0,0,0.5)',
              }}
            >{mesaj}</motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ALT: ISTAKA */}
      <div style={{
        background:'linear-gradient(180deg,#c8b48a,#b09060)',
        borderTop:'4px solid #8b6914',
        flexShrink:0, zIndex:10, position:'relative',
        boxShadow:'0 -6px 24px rgba(0,0,0,0.5)',
      }}>
        {/* Buton satırı */}
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'6px 10px 4px' }}>
          {/* Sol: ÇİFT DİZ */}
          <motion.button
            whileHover={{ scale:1.06 }} whileTap={{ scale:0.94 }}
            onClick={() => setEl(ciftDiz(el))}
            style={{
              background:'linear-gradient(135deg,#2c3e50,#1a252f)',
              color:'#fff', border:'2px solid #566573',
              borderRadius:10, padding:'8px 0', width:70,
              fontWeight:800, fontSize:11, cursor:'pointer',
              boxShadow:'0 3px 10px rgba(0,0,0,0.4)',
              display:'flex', flexDirection:'column', alignItems:'center', gap:2,
            }}
          >
            <span style={{ fontSize:16 }}>55</span>
            <span>ÇİFT</span>
            <span>DİZ</span>
          </motion.button>

          {/* Orta butonlar */}
          <div style={{ display:'flex', gap:6, alignItems:'center', flex:1, justifyContent:'center' }}>
            <div style={{ background:'rgba(0,0,0,0.3)', borderRadius:8, padding:'2px 10px', color:'#fff', fontSize:12, fontWeight:700 }}>
              {benimOyuncu?.isim} · {el.length} taş
            </div>

            {benimSiram && !tasCekildi && (
              <motion.button whileHover={{ scale:1.05 }} whileTap={{ scale:0.95 }} onClick={tasCek}
                style={{ background:'linear-gradient(135deg,#2563eb,#1d4ed8)', color:'#fff', border:'none', borderRadius:8, padding:'7px 14px', fontWeight:800, fontSize:12, cursor:'pointer', boxShadow:'0 3px 10px rgba(37,99,235,0.5)' }}>
                📥 Taş Çek
              </motion.button>
            )}

            {benimSiram && tasCekildi && (
              <>
                <motion.button whileHover={{ scale:1.05 }} whileTap={{ scale:0.95 }} onClick={() => setCikisEkrani(true)}
                  style={{ background:'linear-gradient(135deg,#d97706,#b45309)', color:'#fff', border:'none', borderRadius:8, padding:'7px 14px', fontWeight:800, fontSize:12, cursor:'pointer', boxShadow:'0 3px 10px rgba(217,119,6,0.5)' }}>
                  🏆 Okey Aç
                </motion.button>
                <div style={{ color:'rgba(0,0,0,0.5)', fontSize:11, fontStyle:'italic' }}>Taşa tıkla → at</div>
              </>
            )}

            {benimSiram && !tasCekildi && (
              <motion.button whileHover={{ scale:1.05 }} whileTap={{ scale:0.95 }} onClick={ciftGit}
                style={{ background:'linear-gradient(135deg,#7c3aed,#5b21b6)', color:'#fff', border:'none', borderRadius:8, padding:'7px 12px', fontWeight:800, fontSize:11, cursor:'pointer', boxShadow:'0 3px 10px rgba(124,58,237,0.5)' }}>
                ♦♦ Çift Git
              </motion.button>
            )}
          </div>

          {/* Sağ: SERİ DİZ */}
          <motion.button
            whileHover={{ scale:1.06 }} whileTap={{ scale:0.94 }}
            onClick={() => setEl(seriDiz(el))}
            style={{
              background:'linear-gradient(135deg,#2c3e50,#1a252f)',
              color:'#fff', border:'2px solid #566573',
              borderRadius:10, padding:'8px 0', width:70,
              fontWeight:800, fontSize:11, cursor:'pointer',
              boxShadow:'0 3px 10px rgba(0,0,0,0.4)',
              display:'flex', flexDirection:'column', alignItems:'center', gap:2,
            }}
          >
            <span style={{ fontSize:16 }}>123</span>
            <span>SERİ</span>
            <span>DİZ</span>
          </motion.button>
        </div>

        {/* Istaka taşlar */}
        <div style={{ background:'linear-gradient(180deg,#d4c4a0,#c8b080)', border:'2px solid #8b6914', borderRadius:10, margin:'0 8px 8px', padding:'8px 6px', display:'flex', flexDirection:'column', gap:5 }}>
          {/* 1. sıra */}
          <div style={{ display:'flex', gap:3, overflowX:'auto', paddingBottom:2, alignItems:'flex-end', minHeight:68 }}>
            {ista1.map((tas, i) => (
              <div key={tas.id} draggable onDragStart={() => onDragStart(i)} onDragEnter={() => onDragEnter(i)} onDragEnd={onDragEnd} onDragOver={e => e.preventDefault()}
                style={{ cursor:'grab', opacity: dragIdx===i ? 0.5 : 1 }}>
                <Tas tas={tas}
                  onClick={() => benimSiram && tasCekildi && tasAt(tas.id)}
                  jokerSayi={oyunData.jokerSayi} jokerRenk={oyunData.jokerRenk}
                />
              </div>
            ))}
          </div>
          {/* 2. sıra */}
          <div style={{ display:'flex', gap:3, overflowX:'auto', alignItems:'flex-end', minHeight:68 }}>
            {ista2.map((tas, i) => (
              <div key={tas.id} draggable onDragStart={() => onDragStart(ista1.length + i)} onDragEnter={() => onDragEnter(ista1.length + i)} onDragEnd={onDragEnd} onDragOver={e => e.preventDefault()}
                style={{ cursor:'grab', opacity: dragIdx===(ista1.length+i) ? 0.5 : 1 }}>
                <Tas tas={tas}
                  onClick={() => benimSiram && tasCekildi && tasAt(tas.id)}
                  jokerSayi={oyunData.jokerSayi} jokerRenk={oyunData.jokerRenk}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ---- ÇIKIŞ EKRANI ----
function CikisEkrani({ el, oyunData, onGeriDon, onOnayla }) {
  const [gruplar, setGruplar] = useState([[], [], [], [], [], []]);
  const [atilanTas, setAtilanTas] = useState(null);
  const [aktifHedef, setAktifHedef] = useState(null); // seçili taş

  const kullanilanIds = new Set([...gruplar.flat().map(t => t.id), atilanTas?.id].filter(Boolean));
  const kalanEl = el.filter(t => !kullanilanIds.has(t.id));

  function tasiYerles(tas, hedef) {
    if (hedef === 'at') {
      if (atilanTas) return; // zaten var
      setAtilanTas(tas);
    } else {
      const gi = hedef;
      setGruplar(prev => prev.map((g, i) => i === gi ? [...g, tas] : g));
    }
  }

  function tasiGruptanCikar(tasId, gi) {
    setGruplar(prev => prev.map((g, i) => i === gi ? g.filter(t => t.id !== tasId) : g));
  }

  function tasaKlikladim(tas) {
    if (aktifHedef === null) {
      setAktifHedef(tas);
    } else if (aktifHedef.id === tas.id) {
      setAktifHedef(null);
    }
  }

  function hedefSecildi(hedef) {
    if (!aktifHedef) return;
    tasiYerles(aktifHedef, hedef);
    setAktifHedef(null);
  }

  function grubunDurumu(grup) {
    if (!grup.length) return 'bos';
    const { jokerSayi, jokerRenk } = oyunData;
    return (perKontrol(grup, jokerSayi, jokerRenk) || grupKontrol(grup, jokerSayi, jokerRenk)) ? 'gecerli' : 'gecersiz';
  }

  function onayla() {
    if (!atilanTas) { alert('Atmak istediğin 1 taşı seç!'); return; }
    const doluGruplar = gruplar.filter(g => g.length > 0);
    const toplam = doluGruplar.reduce((s, g) => s + g.length, 0);
    if (toplam !== 14) { alert(`Gruplarda toplam 14 taş olmalı (şu an: ${toplam})`); return; }
    if (!doluGruplar.every(g => grubunDurumu(g) === 'gecerli')) { alert('Bazı gruplar geçersiz!'); return; }
    onOnayla(doluGruplar, atilanTas.id);
  }

  const durumRenk = { gecerli:'#16a34a', gecersiz:'#dc2626', bos:'rgba(255,255,255,0.08)' };

  return (
    <div style={{ width:'100vw', height:'100vh', background:'#0f172a', fontFamily:'Inter,sans-serif', overflow:'auto', display:'flex', flexDirection:'column', padding:14, gap:12 }}>
      {/* Başlık */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
        <button onClick={onGeriDon} style={{ background:'rgba(255,255,255,0.08)', color:'#fff', border:'1px solid rgba(255,255,255,0.15)', borderRadius:8, padding:'7px 14px', cursor:'pointer', fontWeight:700 }}>← Geri</button>
        <h2 style={{ color:'#fbbf24', fontWeight:900, margin:0, fontSize:18 }}>🏆 Çıkış Yap</h2>
        <button onClick={onayla} style={{ background:'linear-gradient(135deg,#16a34a,#15803d)', color:'#fff', border:'none', borderRadius:8, padding:'8px 20px', cursor:'pointer', fontWeight:800, fontSize:14, boxShadow:'0 4px 14px rgba(22,163,74,0.5)' }}>Onayla ✓</button>
      </div>

      <p style={{ color:'#64748b', fontSize:11, textAlign:'center', margin:0 }}>
        Taşa tıkla → sonra gruba veya "Atacak" alana tıkla. 14 taşı gruplara böl, 1 taşı at.
        {aktifHedef && <span style={{ color:'#fbbf24' }}> · Seçili: {aktifHedef.joker ? 'JOKER' : `${aktifHedef.sayi} ${aktifHedef.renk}`}</span>}
      </p>

      {/* Gruplar grid */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:8 }}>
        {gruplar.map((grup, gi) => {
          const durum = grubunDurumu(grup);
          return (
            <div key={gi}
              onClick={() => aktifHedef && hedefSecildi(gi)}
              style={{
                background:'rgba(255,255,255,0.03)',
                border:`2px solid ${aktifHedef ? '#fbbf24' : durumRenk[durum]}`,
                borderRadius:10, padding:'8px 10px', minHeight:76,
                cursor: aktifHedef ? 'pointer' : 'default',
                transition:'border-color 0.2s',
              }}>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:5, alignItems:'center' }}>
                <span style={{ color:'#64748b', fontSize:10, fontWeight:700 }}>
                  {durum === 'gecerli' && <span style={{ color:'#22c55e' }}>✓ </span>}
                  {durum === 'gecersiz' && <span style={{ color:'#ef4444' }}>✗ </span>}
                  Grup {gi+1}
                </span>
                {grup.length > 0 && <button onClick={e => { e.stopPropagation(); setGruplar(prev => prev.map((g,i) => i===gi ? [] : g)); }} style={{ background:'none', border:'none', color:'#475569', cursor:'pointer', fontSize:10 }}>✕</button>}
              </div>
              <div style={{ display:'flex', gap:3, flexWrap:'wrap' }}>
                {grup.map(tas => (
                  <div key={tas.id} onClick={e => { e.stopPropagation(); tasiGruptanCikar(tas.id, gi); }}>
                    <Tas tas={tas} jokerSayi={oyunData.jokerSayi} jokerRenk={oyunData.jokerRenk} kucuk />
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Atacak taş */}
      <div
        onClick={() => aktifHedef && hedefSecildi('at')}
        style={{
          background:'rgba(220,38,38,0.08)', border:`2px dashed ${aktifHedef ? '#fbbf24' : 'rgba(220,38,38,0.4)'}`,
          borderRadius:10, padding:'8px 12px', minHeight:60,
          cursor: aktifHedef ? 'pointer' : 'default',
        }}>
        <div style={{ color:'#f87171', fontSize:11, fontWeight:700, marginBottom:5, display:'flex', justifyContent:'space-between' }}>
          <span>🗑️ Atacak Taş (1 adet)</span>
          {atilanTas && <button onClick={e => { e.stopPropagation(); setAtilanTas(null); }} style={{ background:'none', border:'none', color:'#64748b', cursor:'pointer', fontSize:11 }}>Geri al</button>}
        </div>
        {atilanTas
          ? <Tas tas={atilanTas} jokerSayi={oyunData.jokerSayi} jokerRenk={oyunData.jokerRenk} kucuk />
          : <span style={{ color:'rgba(255,255,255,0.15)', fontSize:12 }}>{aktifHedef ? '← Buraya ekle' : 'Önce aşağıdan taş seç'}</span>
        }
      </div>

      {/* Elde kalan */}
      <div style={{ background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:10, padding:'8px 10px' }}>
        <div style={{ color:'#94a3b8', fontSize:11, fontWeight:700, marginBottom:7 }}>Elde Kalan ({kalanEl.length})</div>
        <div style={{ display:'flex', gap:4, flexWrap:'wrap' }}>
          {kalanEl.map(tas => (
            <div key={tas.id} onClick={() => tasaKlikladim(tas)}
              style={{ outline: aktifHedef?.id===tas.id ? '3px solid #fbbf24' : 'none', borderRadius:8, cursor:'pointer' }}>
              <Tas tas={tas} jokerSayi={oyunData.jokerSayi} jokerRenk={oyunData.jokerRenk} kucuk />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function OyuncuKarti({ oyuncu, aktif, yon }) {
  const isYatay = yon === 'ust';
  return (
    <motion.div
      animate={aktif ? { boxShadow:['0 0 0px rgba(34,197,94,0)','0 0 20px rgba(34,197,94,0.7)','0 0 0px rgba(34,197,94,0)'] } : {}}
      transition={{ duration:1.5, repeat:Infinity }}
      style={{
        display:'flex', flexDirection: isYatay ? 'row' : 'column',
        alignItems:'center', gap: isYatay ? 8 : 4,
        padding: isYatay ? '8px 14px' : '10px 8px',
        background: aktif ? 'rgba(22,163,74,0.2)' : 'rgba(0,0,0,0.55)',
        border:`1.5px solid ${aktif ? 'rgba(34,197,94,0.6)' : 'rgba(255,255,255,0.1)'}`,
        borderRadius:12, backdropFilter:'blur(8px)',
        minWidth: isYatay ? 120 : 60,
      }}
    >
      <div style={{ width:8, height:8, borderRadius:'50%', background: aktif ? '#22c55e' : '#475569', boxShadow: aktif ? '0 0 8px #22c55e' : 'none', flexShrink:0 }} />
      <div style={{ textAlign: isYatay ? 'left' : 'center' }}>
        <div style={{ color: aktif ? '#86efac' : '#cbd5e1', fontWeight:700, fontSize:12 }}>{oyuncu.isim}</div>
        <div style={{ color:'#64748b', fontSize:10 }}>{oyuncu.elSayisi} taş</div>
      </div>
      {/* Kapalı taşlar */}
      <div style={{ display:'flex', flexDirection: isYatay ? 'row' : 'column' }}>
        {[...Array(Math.min(3, oyuncu.elSayisi))].map((_,i) => (
          <div key={i} style={{
            width: isYatay ? 10 : 14, height: isYatay ? 14 : 10,
            borderRadius:2,
            background:'linear-gradient(145deg,#2a4a7a,#0f2440)',
            border:'1px solid #4a7abf',
            marginLeft: isYatay && i>0 ? -4 : 0,
            marginTop: !isYatay && i>0 ? -4 : 0,
            boxShadow:'1px 1px 3px rgba(0,0,0,0.5)',
          }} />
        ))}
      </div>
    </motion.div>
  );
}
