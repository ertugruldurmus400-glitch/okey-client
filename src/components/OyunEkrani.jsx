import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import socket from '../socket';
import Tas from './Tas';

const SURE = 60;

export default function OyunEkrani({ oyunData, socketId, odaAdi }) {
  const [el, setEl] = useState(oyunData.el);
  const [siradaki, setSiradaki] = useState(oyunData.siradaki);
  const [oyuncular, setOyuncular] = useState(oyunData.oyuncular);
  const [desteSayisi, setDesteSayisi] = useState(oyunData.desteSayisi);
  const [copTas, setCopTas] = useState(null);
  const [tasCekildi, setTasCekildi] = useState(false);
  const [mesaj, setMesaj] = useState('');
  const [mesajTip, setMesajTip] = useState('hata'); // hata | bilgi
  const [sure, setSure] = useState(SURE);
  const [cikisEkrani, setCikisEkrani] = useState(false);
  const sureRef = useRef(SURE);
  const timerRef = useRef(null);
  const dragItem = useRef(null);
  const dragOver = useRef(null);
  const benimSiram = siradaki === socketId;

  // Süre sayacı
  useEffect(() => {
    if (benimSiram) {
      sureRef.current = SURE;
      setSure(SURE);
      clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        sureRef.current -= 1;
        setSure(sureRef.current);
        if (sureRef.current <= 0) {
          clearInterval(timerRef.current);
          if (el.length > 0) {
            socket.emit('tas_at', { tasId: el[Math.floor(Math.random() * el.length)].id });
          }
        }
      }, 1000);
    } else {
      clearInterval(timerRef.current);
      setSure(SURE);
    }
    return () => clearInterval(timerRef.current);
  }, [siradaki]);

  useEffect(() => {
    socket.on('el_guncellendi', ({ el }) => { setEl(el); setTasCekildi(false); });
    socket.on('tas_cekildi', ({ el }) => { setEl(el); setTasCekildi(true); setMesaj(''); });
    socket.on('tas_atildi', ({ atilanTas, siradaki, oyuncular }) => {
      setCopTas(atilanTas); setSiradaki(siradaki); setOyuncular(oyuncular);
    });
    socket.on('deste_guncellendi', ({ desteSayisi, oyuncular }) => { setDesteSayisi(desteSayisi); setOyuncular(oyuncular); });
    socket.on('cop_guncellendi', ({ sonCop, oyuncular }) => { setCopTas(sonCop); setOyuncular(oyuncular); });
    return () => {
      socket.off('el_guncellendi'); socket.off('tas_cekildi'); socket.off('tas_atildi');
      socket.off('deste_guncellendi'); socket.off('cop_guncellendi');
    };
  }, []);

  function msg(m, tip = 'hata') {
    setMesaj(m); setMesajTip(tip);
    setTimeout(() => setMesaj(''), 2500);
  }

  function tasCek() {
    if (!benimSiram) { msg('Senin sıran değil!'); return; }
    if (tasCekildi) { msg('Bu tur zaten taş çektin!'); return; }
    socket.emit('tas_cek');
  }

  function coptenCek() {
    if (!benimSiram || tasCekildi || !copTas) return;
    socket.emit('copten_cek');
  }

  function tasAt(tasId) {
    if (!benimSiram) { msg('Senin sıran değil!'); return; }
    if (!tasCekildi) { msg('Önce taş çekmelisin!'); return; }
    socket.emit('tas_at', { tasId });
  }

  function ciftGit() {
    if (!benimSiram) { msg('Senin sıran değil!'); return; }
    if (tasCekildi) { msg('Çift gitmek için taş çekmeden önce dene!'); return; }
    socket.emit('cift_git');
  }

  // Sürükle-bırak ile ıstakada taş sıralama
  function dragStart(index) { dragItem.current = index; }
  function dragEnter(index) { dragOver.current = index; }
  function dragEnd() {
    if (dragItem.current === null || dragOver.current === null) return;
    if (dragItem.current === dragOver.current) return;
    const yeniEl = [...el];
    const [sürüklenen] = yeniEl.splice(dragItem.current, 1);
    yeniEl.splice(dragOver.current, 0, sürüklenen);
    setEl(yeniEl);
    dragItem.current = null;
    dragOver.current = null;
  }

  // Istaka iki sıra
  const ista1 = el.slice(0, Math.ceil(el.length / 2));
  const ista2 = el.slice(Math.ceil(el.length / 2));
  const benimOyuncu = oyuncular.find(o => o.id === socketId);
  const digerOyuncular = oyuncular.filter(o => o.id !== socketId);
  const surePct = (sure / SURE) * 100;
  const sureRenk = sure > 20 ? '#22c55e' : sure > 10 ? '#f59e0b' : '#ef4444';

  if (cikisEkrani) {
    return (
      <CikisEkrani
        el={el}
        oyunData={oyunData}
        socketId={socketId}
        onGeriDon={() => setCikisEkrani(false)}
        onAtarak={(kombinasyonlar, atilanTasId) => {
          socket.emit('okey_ac', { kombinasyonlar, atilanTasId });
          setCikisEkrani(false);
        }}
      />
    );
  }

  return (
    <div style={{
      width: '100vw', height: '100vh',
      display: 'flex', flexDirection: 'column',
      background: '#1e7a40',
      fontFamily: 'Inter, sans-serif',
      overflow: 'hidden',
    }}>
      {/* Masa dokusu */}
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 40%, #24904a 0%, #1a6b35 60%, #145a2c 100%)', zIndex: 0 }} />

      {/* ÜST BAR */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '7px 16px',
        background: 'rgba(0,0,0,0.6)',
        borderBottom: '1px solid rgba(255,255,255,0.08)',
        flexShrink: 0, zIndex: 10, position: 'relative',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            background: 'linear-gradient(135deg, #1a3a5c, #0f2440)',
            border: '2px solid #4a7abf', borderRadius: 8,
            padding: '2px 10px', color: '#fff', fontWeight: 900, fontSize: 18,
          }}>101</div>
          <span style={{ color: '#94a3b8', fontSize: 12 }}>
            Oda: <span style={{ color: '#fbbf24', fontFamily: 'monospace', fontWeight: 700 }}>{odaAdi}</span>
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {benimSiram && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ width: 90, height: 5, background: 'rgba(0,0,0,0.5)', borderRadius: 3, overflow: 'hidden' }}>
                <motion.div animate={{ width: `${surePct}%` }} style={{ height: '100%', background: sureRenk, borderRadius: 3 }} transition={{ duration: 0.8 }} />
              </div>
              <span style={{ color: sureRenk, fontWeight: 900, fontSize: 18, minWidth: 26 }}>{sure}</span>
            </div>
          )}
          {benimSiram
            ? <span style={{ background: '#16a34a', color: '#fff', fontSize: 11, fontWeight: 800, padding: '3px 10px', borderRadius: 20, animation: 'pulse 1.5s infinite' }}>✦ SENİN SIRAN</span>
            : <span style={{ color: '#94a3b8', fontSize: 12 }}>{oyuncular.find(o => o.id === siradaki)?.isim} oynuyor...</span>
          }
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ color: '#94a3b8', fontSize: 11 }}>Gösterge:</span>
          <Tas tas={oyunData.gosterge} jokerSayi={oyunData.jokerSayi} jokerRenk={oyunData.jokerRenk} disabled kucuk />
          <span style={{
            background: 'rgba(245,158,11,0.15)', border: '1px solid rgba(245,158,11,0.4)',
            color: '#fbbf24', fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 6,
          }}>Joker: {oyunData.jokerSayi}</span>
        </div>
      </div>

      {/* ORTA MASA */}
      <div style={{ flex: 1, position: 'relative', zIndex: 1 }}>

        {/* Diğer oyuncular */}
        <div style={{
          position: 'absolute', top: 10, left: '50%', transform: 'translateX(-50%)',
          display: 'flex', gap: 12, zIndex: 5,
        }}>
          {digerOyuncular.map(o => <OyuncuKarti key={o.id} oyuncu={o} aktif={siradaki === o.id} />)}
        </div>

        {/* Sol: DESTE */}
        <div style={{
          position: 'absolute', left: 20, top: '50%', transform: 'translateY(-50%)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, zIndex: 5,
        }}>
          <motion.div
            whileHover={benimSiram && !tasCekildi ? { scale: 1.1, y: -6 } : {}}
            whileTap={benimSiram && !tasCekildi ? { scale: 0.95 } : {}}
            onClick={tasCek}
            style={{ cursor: benimSiram && !tasCekildi ? 'pointer' : 'default', position: 'relative' }}
          >
            {[4,3,2,1,0].map(i => (
              <div key={i} style={{
                position: i === 0 ? 'relative' : 'absolute',
                top: i === 0 ? 0 : i * -4, left: i === 0 ? 0 : i * 2,
                width: 56, height: 76,
                background: i === 0 ? 'linear-gradient(145deg, #2a4a7a, #1a3060)' : 'linear-gradient(145deg, #1e3a5f, #0f2440)',
                border: `2px solid ${i === 0 ? '#5a8abf' : '#1e3a5f'}`,
                borderRadius: 8,
                boxShadow: i === 0 ? '0 6px 18px rgba(0,0,0,0.6)' : 'none',
                display: i === 0 ? 'flex' : 'block',
                flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                zIndex: 5 - i,
              }}>
                {i === 0 && <>
                  <span style={{ color: '#fff', fontWeight: 900, fontSize: 20 }}>{desteSayisi}</span>
                  <span style={{ color: '#7cb3e8', fontSize: 9, fontWeight: 700, letterSpacing: 1 }}>DESTE</span>
                </>}
              </div>
            ))}
          </motion.div>
          {benimSiram && !tasCekildi && (
            <motion.span animate={{ opacity: [0.5, 1, 0.5] }} transition={{ duration: 1, repeat: Infinity }}
              style={{ color: '#fbbf24', fontSize: 10, fontWeight: 800 }}>ÇEK</motion.span>
          )}
        </div>

        {/* Sağ: ÇÖP */}
        <div style={{
          position: 'absolute', right: 20, top: '50%', transform: 'translateY(-50%)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, zIndex: 5,
        }}>
          <motion.div
            whileHover={benimSiram && !tasCekildi && copTas ? { scale: 1.1, y: -6 } : {}}
            whileTap={benimSiram && !tasCekildi && copTas ? { scale: 0.95 } : {}}
            onClick={coptenCek}
            style={{ cursor: benimSiram && !tasCekildi && copTas ? 'pointer' : 'default' }}
          >
            {copTas ? (
              <div style={{ opacity: benimSiram && !tasCekildi ? 1 : 0.6 }}>
                <Tas tas={copTas} jokerSayi={oyunData.jokerSayi} jokerRenk={oyunData.jokerRenk} disabled />
              </div>
            ) : (
              <div style={{
                width: 46, height: 64, border: '2px dashed rgba(255,255,255,0.2)',
                borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <span style={{ color: 'rgba(255,255,255,0.15)', fontSize: 24 }}>✕</span>
              </div>
            )}
          </motion.div>
          <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: 10, fontWeight: 700 }}>ÇÖP</span>
        </div>

        {/* Mesaj */}
        <AnimatePresence>
          {mesaj && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0 }}
              style={{
                position: 'absolute', bottom: 10, left: '50%', transform: 'translateX(-50%)',
                background: mesajTip === 'hata' ? 'rgba(220,38,38,0.92)' : 'rgba(22,163,74,0.92)',
                color: '#fff', padding: '8px 20px', borderRadius: 12,
                fontSize: 13, fontWeight: 700, zIndex: 20, whiteSpace: 'nowrap',
                boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
              }}
            >{mesaj}</motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ALT: ISTAKA */}
      <div style={{
        background: 'linear-gradient(180deg, #c8b48a 0%, #b8a070 100%)',
        borderTop: '3px solid #8b7355',
        padding: '8px 10px 10px',
        flexShrink: 0,
        boxShadow: '0 -4px 20px rgba(0,0,0,0.5)',
        position: 'relative', zIndex: 10,
      }}>
        {/* Başlık + butonlar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7 }}>
          <div style={{
            background: 'rgba(0,0,0,0.3)', borderRadius: 8,
            padding: '3px 10px', color: '#fff', fontSize: 12, fontWeight: 700,
          }}>
            {benimOyuncu?.isim || 'Sen'} · {el.length} taş
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            {/* Çift git butonu */}
            {benimSiram && !tasCekildi && (
              <motion.button
                whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                onClick={ciftGit}
                style={{
                  background: 'linear-gradient(135deg, #7c3aed, #5b21b6)',
                  color: '#fff', border: 'none', borderRadius: 8,
                  padding: '7px 12px', fontWeight: 800, fontSize: 11,
                  cursor: 'pointer', boxShadow: '0 3px 10px rgba(124,58,237,0.5)',
                }}
              >♦♦ Çift Git</motion.button>
            )}

            {/* Okey aç butonu */}
            {benimSiram && tasCekildi && (
              <motion.button
                whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                onClick={() => setCikisEkrani(true)}
                style={{
                  background: 'linear-gradient(135deg, #d97706, #b45309)',
                  color: '#fff', border: 'none', borderRadius: 8,
                  padding: '7px 12px', fontWeight: 800, fontSize: 11,
                  cursor: 'pointer', boxShadow: '0 3px 10px rgba(217,119,6,0.5)',
                }}
              >🏆 Okey Aç</motion.button>
            )}

            {benimSiram && !tasCekildi && (
              <motion.button
                whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                onClick={tasCek}
                style={{
                  background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
                  color: '#fff', border: 'none', borderRadius: 8,
                  padding: '7px 14px', fontWeight: 800, fontSize: 12,
                  cursor: 'pointer', boxShadow: '0 3px 10px rgba(37,99,235,0.5)',
                }}
              >📥 Taş Çek</motion.button>
            )}

            {benimSiram && tasCekildi && (
              <div style={{ color: 'rgba(0,0,0,0.5)', fontSize: 11, alignSelf: 'center', fontStyle: 'italic' }}>
                Atmak için taşa tıkla
              </div>
            )}
          </div>
        </div>

        {/* Istaka */}
        <div style={{
          background: 'linear-gradient(180deg, #d4c4a0, #c8b48a)',
          border: '2px solid #8b7355',
          borderRadius: 10, padding: '8px 6px',
          display: 'flex', flexDirection: 'column', gap: 5,
        }}>
          {/* 1. sıra */}
          <div style={{ display: 'flex', gap: 3, overflowX: 'auto', paddingBottom: 2, alignItems: 'flex-end' }}>
            {ista1.map((tas, i) => (
              <div
                key={tas.id}
                draggable
                onDragStart={() => dragStart(i)}
                onDragEnter={() => dragEnter(i)}
                onDragEnd={dragEnd}
                onDragOver={e => e.preventDefault()}
                style={{ cursor: 'grab' }}
              >
                <Tas
                  tas={tas}
                  onClick={() => benimSiram && tasCekildi && tasAt(tas.id)}
                  jokerSayi={oyunData.jokerSayi}
                  jokerRenk={oyunData.jokerRenk}
                  disabled={false}
                />
              </div>
            ))}
          </div>
          {/* 2. sıra */}
          {ista2.length > 0 && (
            <div style={{ display: 'flex', gap: 3, overflowX: 'auto', alignItems: 'flex-end' }}>
              {ista2.map((tas, i) => (
                <div
                  key={tas.id}
                  draggable
                  onDragStart={() => dragStart(ista1.length + i)}
                  onDragEnter={() => dragEnter(ista1.length + i)}
                  onDragEnd={dragEnd}
                  onDragOver={e => e.preventDefault()}
                  style={{ cursor: 'grab' }}
                >
                  <Tas
                    tas={tas}
                    onClick={() => benimSiram && tasCekildi && tasAt(tas.id)}
                    jokerSayi={oyunData.jokerSayi}
                    jokerRenk={oyunData.jokerRenk}
                    disabled={false}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {benimSiram && (
          <div style={{ textAlign: 'center', marginTop: 4, color: 'rgba(0,0,0,0.4)', fontSize: 10 }}>
            {!tasCekildi ? 'Desteden veya çöpten taş çek' : 'Taşa tıklayarak at • Sürükleyerek sırala • Okey Aç ile çıkış yap'}
          </div>
        )}
      </div>

      <style>{`
        @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.7; } }
      `}</style>
    </div>
  );
}

// Çıkış ekranı: taşları gruplara böl, 1 taş at
function CikisEkrani({ el, oyunData, socketId, onGeriDon, onAtarak }) {
  const [gruplar, setGruplar] = useState([[], [], [], [], []]);
  const [secili, setSecili] = useState(null); // { tasId, grupIndex ya da 'el' }
  const [atilanTas, setAtilanTas] = useState(null);

  // El kopyası (atılan taş çıkarılmış)
  const kalanEl = el.filter(t => !atilanTas || t.id !== atilanTas.id)
    .filter(t => !gruplar.flat().find(g => g.id === t.id));

  function tasGrubaEkle(tas, grupIndex) {
    const yeniGruplar = gruplar.map((g, i) => i === grupIndex ? [...g, tas] : g);
    setGruplar(yeniGruplar);
  }

  function tasiGruptanCikar(tasId, grupIndex) {
    const yeniGruplar = gruplar.map((g, i) => i === grupIndex ? g.filter(t => t.id !== tasId) : g);
    setGruplar(yeniGruplar);
  }

  function grubuTemizle(grupIndex) {
    const yeniGruplar = gruplar.map((g, i) => i === grupIndex ? [] : g);
    setGruplar(yeniGruplar);
  }

  function grubunGecerliligini(grup) {
    if (grup.length < 3) return 'bos';
    const { jokerSayi, jokerRenk } = oyunData;
    const per = perKontrolSimple(grup, jokerSayi, jokerRenk);
    const grup2 = grupKontrolSimple(grup, jokerSayi, jokerRenk);
    return per || grup2 ? 'gecerli' : 'gecersiz';
  }

  function cikisYap() {
    if (!atilanTas) { alert('Atmak istediğin taşı seç!'); return; }
    const doluGruplar = gruplar.filter(g => g.length > 0);
    const toplamTas = doluGruplar.reduce((s, g) => s + g.length, 0);
    if (toplamTas !== 14) { alert(`Gruplarda toplam 14 taş olmalı (şu an: ${toplamTas})`); return; }
    const hepsiGecerli = doluGruplar.every(g => grubunGecerliligini(g) === 'gecerli');
    if (!hepsiGecerli) { alert('Bazı gruplar geçerli değil!'); return; }
    onAtarak(doluGruplar, atilanTas.id);
  }

  const taşRenkleri = { gecerli: '#16a34a', gecersiz: '#dc2626', bos: 'rgba(255,255,255,0.1)' };

  return (
    <div style={{
      width: '100vw', height: '100vh', background: '#0f172a',
      fontFamily: 'Inter, sans-serif', overflow: 'auto',
      display: 'flex', flexDirection: 'column', padding: 16, gap: 16,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <button onClick={onGeriDon} style={{
          background: 'rgba(255,255,255,0.1)', color: '#fff', border: 'none',
          borderRadius: 8, padding: '8px 16px', cursor: 'pointer', fontWeight: 700,
        }}>← Geri Dön</button>
        <h2 style={{ color: '#fbbf24', fontWeight: 900, margin: 0 }}>Çıkış Yap</h2>
        <button onClick={cikisYap} style={{
          background: 'linear-gradient(135deg, #16a34a, #15803d)',
          color: '#fff', border: 'none', borderRadius: 8,
          padding: '8px 20px', cursor: 'pointer', fontWeight: 800, fontSize: 14,
          boxShadow: '0 4px 14px rgba(22,163,74,0.5)',
        }}>🏆 Çıkışı Onayla</button>
      </div>

      <p style={{ color: '#94a3b8', fontSize: 12, textAlign: 'center', margin: 0 }}>
        Taşları gruplarına sürükle veya tıkla. 14 taşı gruplara böl, 1 taşı "Atacak Taş" a ekle.
      </p>

      {/* Gruplar */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {gruplar.map((grup, gi) => {
          const durum = grubunGecerliligini(grup);
          return (
            <div key={gi} style={{
              background: 'rgba(255,255,255,0.04)',
              border: `2px solid ${taşRenkleri[durum]}`,
              borderRadius: 12, padding: '10px 12px',
              minHeight: 80, transition: 'border-color 0.2s',
            }}
              onDragOver={e => e.preventDefault()}
              onDrop={() => {
                if (secili) {
                  tasGrubaEkle(secili, gi);
                  setSecili(null);
                }
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ color: '#64748b', fontSize: 11, fontWeight: 700 }}>
                  Grup {gi + 1}
                  {durum === 'gecerli' && <span style={{ color: '#22c55e', marginLeft: 6 }}>✓ Geçerli</span>}
                  {durum === 'gecersiz' && <span style={{ color: '#ef4444', marginLeft: 6 }}>✗ Geçersiz</span>}
                </span>
                {grup.length > 0 && (
                  <button onClick={() => grubuTemizle(gi)} style={{
                    background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: 11,
                  }}>Temizle</button>
                )}
              </div>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {grup.map(tas => (
                  <div key={tas.id} onClick={() => tasiGruptanCikar(tas.id, gi)}>
                    <Tas tas={tas} jokerSayi={oyunData.jokerSayi} jokerRenk={oyunData.jokerRenk} kucuk />
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Atacak Taş */}
      <div style={{
        background: 'rgba(220,38,38,0.1)', border: '2px dashed rgba(220,38,38,0.4)',
        borderRadius: 12, padding: '10px 12px', minHeight: 70,
      }}
        onDragOver={e => e.preventDefault()}
        onDrop={() => {
          if (secili) { setAtilanTas(secili); setSecili(null); }
        }}
      >
        <div style={{ color: '#f87171', fontSize: 11, fontWeight: 700, marginBottom: 6 }}>
          Atacak Taş (1 taş)
          {atilanTas && <button onClick={() => setAtilanTas(null)} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', marginLeft: 10, fontSize: 11 }}>Geri al</button>}
        </div>
        {atilanTas
          ? <Tas tas={atilanTas} jokerSayi={oyunData.jokerSayi} jokerRenk={oyunData.jokerRenk} kucuk />
          : <span style={{ color: 'rgba(255,255,255,0.2)', fontSize: 12 }}>Buraya sürükle veya tıkla</span>
        }
      </div>

      {/* Elde Kalan Taşlar */}
      <div style={{
        background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 12, padding: '10px 12px',
      }}>
        <div style={{ color: '#94a3b8', fontSize: 11, fontWeight: 700, marginBottom: 8 }}>
          Elde Kalan ({kalanEl.length} taş) — gruba veya atacak alana ekle
        </div>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {kalanEl.map(tas => (
            <div key={tas.id}
              draggable
              onDragStart={() => setSecili(tas)}
              onDragEnd={() => setSecili(null)}
            >
              <Tas
                tas={tas}
                onClick={() => {
                  // Tıklayınca önce gruba, yoksa atacak alana
                  const bosGrup = gruplar.findIndex(g => g.length < 4);
                  if (bosGrup !== -1 && !atilanTas) {
                    tasGrubaEkle(tas, bosGrup);
                  } else if (!atilanTas) {
                    setAtilanTas(tas);
                  } else {
                    const bosGrup2 = gruplar.findIndex(g => g.length < 4);
                    if (bosGrup2 !== -1) tasGrubaEkle(tas, bosGrup2);
                  }
                }}
                jokerSayi={oyunData.jokerSayi}
                jokerRenk={oyunData.jokerRenk}
                kucuk
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function perKontrolSimple(taslar, jokerSayi, jokerRenk) {
  if (taslar.length < 3) return false;
  const isJ = t => t.joker || (t.sayi === jokerSayi && t.renk === jokerRenk);
  const jokerler = taslar.filter(isJ);
  const normal = taslar.filter(t => !isJ(t));
  if (normal.length === 0) return false;
  const renk = normal[0].renk;
  if (!normal.every(t => t.renk === renk)) return false;
  const sayilar = normal.map(t => t.sayi).sort((a, b) => a - b);
  if (new Set(sayilar).size !== sayilar.length) return false;
  let j = jokerler.length;
  for (let i = 1; i < sayilar.length; i++) {
    const f = sayilar[i] - sayilar[i - 1] - 1;
    if (f < 0) return false;
    j -= f; if (j < 0) return false;
  }
  return true;
}

function grupKontrolSimple(taslar, jokerSayi, jokerRenk) {
  if (taslar.length < 3 || taslar.length > 4) return false;
  const isJ = t => t.joker || (t.sayi === jokerSayi && t.renk === jokerRenk);
  const normal = taslar.filter(t => !isJ(t));
  if (normal.length === 0) return false;
  const sayi = normal[0].sayi;
  if (!normal.every(t => t.sayi === sayi)) return false;
  const renkler = normal.map(t => t.renk);
  return new Set(renkler).size === renkler.length;
}

function OyuncuKarti({ oyuncu, aktif }) {
  return (
    <motion.div
      animate={aktif ? { boxShadow: ['0 0 0px rgba(34,197,94,0)', '0 0 20px rgba(34,197,94,0.7)', '0 0 0px rgba(34,197,94,0)'] } : {}}
      transition={{ duration: 1.5, repeat: Infinity }}
      style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '6px 14px',
        background: aktif ? 'rgba(22,163,74,0.2)' : 'rgba(0,0,0,0.5)',
        border: `1.5px solid ${aktif ? 'rgba(34,197,94,0.6)' : 'rgba(255,255,255,0.1)'}`,
        borderRadius: 12, backdropFilter: 'blur(8px)',
      }}
    >
      <div style={{
        width: 8, height: 8, borderRadius: '50%',
        background: aktif ? '#22c55e' : '#475569',
        boxShadow: aktif ? '0 0 8px #22c55e' : 'none',
      }} />
      <div>
        <div style={{ color: aktif ? '#86efac' : '#cbd5e1', fontWeight: 700, fontSize: 13 }}>{oyuncu.isim}</div>
        <div style={{ color: '#64748b', fontSize: 10 }}>{oyuncu.elSayisi} taş</div>
      </div>
      <div style={{ display: 'flex' }}>
        {[...Array(Math.min(4, oyuncu.elSayisi))].map((_, i) => (
          <div key={i} style={{
            width: 10, height: 14, borderRadius: 2,
            background: 'linear-gradient(145deg, #2a4a7a, #0f2440)',
            border: '1px solid #4a7abf', marginLeft: i > 0 ? -4 : 0,
            boxShadow: '1px 1px 3px rgba(0,0,0,0.5)',
          }} />
        ))}
      </div>
    </motion.div>
  );
}
