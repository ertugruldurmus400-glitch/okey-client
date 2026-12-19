import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import socket from '../socket';
import Tas from './Tas';

const SURE = 60;

export default function OyunEkrani({ oyunData, socketId, odaAdi }) {
  const [el, setEl] = useState(oyunData.el);
  const [secili, setSecili] = useState(null);
  const [siradaki, setSiradaki] = useState(oyunData.siradaki);
  const [oyuncular, setOyuncular] = useState(oyunData.oyuncular);
  const [desteSayisi, setDesteSayisi] = useState(oyunData.desteSayisi);
  const [copTas, setCopTas] = useState(null);
  const [tasCekildi, setTasCekildi] = useState(false);
  const [mesaj, setMesaj] = useState('');
  const [sure, setSure] = useState(SURE);
  const sureRef = useRef(SURE);
  const timerRef = useRef(null);
  const benimSiram = siradaki === socketId;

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
    socket.on('el_guncellendi', ({ el }) => { setEl(el); setTasCekildi(false); setSecili(null); });
    socket.on('tas_cekildi', ({ el }) => { setEl(el); setTasCekildi(true); setMesaj(''); });
    socket.on('tas_atildi', ({ atilanTas, siradaki, oyuncular }) => {
      setCopTas(atilanTas); setSiradaki(siradaki); setOyuncular(oyuncular); setSecili(null);
    });
    socket.on('deste_guncellendi', ({ desteSayisi, oyuncular }) => { setDesteSayisi(desteSayisi); setOyuncular(oyuncular); });
    socket.on('cop_guncellendi', ({ sonCop, oyuncular }) => { setCopTas(sonCop); setOyuncular(oyuncular); });
    return () => {
      socket.off('el_guncellendi'); socket.off('tas_cekildi'); socket.off('tas_atildi');
      socket.off('deste_guncellendi'); socket.off('cop_guncellendi');
    };
  }, []);

  function msg(m) { setMesaj(m); setTimeout(() => setMesaj(''), 2500); }
  function tasCek() { if (!benimSiram || tasCekildi) { msg('Önce sıranı bekle!'); return; } socket.emit('tas_cek'); }
  function coptenCek() { if (!benimSiram || tasCekildi || !copTas) return; socket.emit('copten_cek'); }
  function tasAt() {
    if (!tasCekildi) { msg('Önce taş çekmelisin!'); return; }
    if (!secili) { msg('Atacak taşı seç!'); return; }
    socket.emit('tas_at', { tasId: secili });
  }
  function tasSecToggle(id) {
    if (!benimSiram || !tasCekildi) return;
    setSecili(p => p === id ? null : id);
  }

  const ista1 = el.slice(0, Math.ceil(el.length / 2));
  const ista2 = el.slice(Math.ceil(el.length / 2));
  const benimOyuncu = oyuncular.find(o => o.id === socketId);
  const digerOyuncular = oyuncular.filter(o => o.id !== socketId);
  const surePct = (sure / SURE) * 100;
  const sureRenk = sure > 20 ? '#22c55e' : sure > 10 ? '#f59e0b' : '#ef4444';

  return (
    <div style={{
      width: '100vw', height: '100vh',
      display: 'flex', flexDirection: 'column',
      background: '#1e7a40',
      fontFamily: 'Inter, sans-serif',
      overflow: 'hidden',
      userSelect: 'none',
    }}>

      {/* ÜST BAR */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '6px 14px',
        background: 'rgba(0,0,0,0.55)',
        borderBottom: '1px solid rgba(255,255,255,0.08)',
        flexShrink: 0, zIndex: 10,
      }}>
        {/* Sol: 101 + oda */}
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

        {/* Orta: Süre */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {benimSiram && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ width: 100, height: 6, background: 'rgba(0,0,0,0.5)', borderRadius: 3, overflow: 'hidden' }}>
                <motion.div animate={{ width: `${surePct}%` }} style={{ height: '100%', background: sureRenk, borderRadius: 3 }} transition={{ duration: 0.8 }} />
              </div>
              <span style={{ color: sureRenk, fontWeight: 900, fontSize: 20, minWidth: 28 }}>{sure}</span>
            </div>
          )}
          {benimSiram
            ? <span style={{ background: '#16a34a', color: '#fff', fontSize: 11, fontWeight: 800, padding: '3px 10px', borderRadius: 20 }}>✦ SENİN SIRAN</span>
            : <span style={{ color: '#94a3b8', fontSize: 12 }}>{oyuncular.find(o => o.id === siradaki)?.isim} oynuyor...</span>
          }
        </div>

        {/* Sağ: Gösterge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ color: '#94a3b8', fontSize: 11 }}>Gösterge:</span>
          <Tas tas={oyunData.gosterge} jokerSayi={oyunData.jokerSayi} jokerRenk={oyunData.jokerRenk} disabled kucuk />
          <span style={{
            background: 'rgba(245,158,11,0.2)', border: '1px solid rgba(245,158,11,0.5)',
            color: '#fbbf24', fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 6,
          }}>Joker: {oyunData.jokerSayi}</span>
        </div>
      </div>

      {/* ORTA MASA ALANI */}
      <div style={{ flex: 1, display: 'flex', position: 'relative' }}>

        {/* Diğer oyuncular üstte */}
        <div style={{
          position: 'absolute', top: 10, left: '50%', transform: 'translateX(-50%)',
          display: 'flex', gap: 12, zIndex: 5,
        }}>
          {digerOyuncular.map(o => (
            <OyuncuKarti key={o.id} oyuncu={o} aktif={siradaki === o.id} />
          ))}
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
                top: i === 0 ? 0 : i * -4,
                left: i === 0 ? 0 : i * 2,
                width: 56, height: 76,
                background: i === 0 ? 'linear-gradient(145deg, #2a4a7a, #1a3060)' : 'linear-gradient(145deg, #1e3a5f, #0f2440)',
                border: `2px solid ${i === 0 ? '#5a8abf' : '#1e3a5f'}`,
                borderRadius: 8,
                boxShadow: i === 0 ? '0 6px 18px rgba(0,0,0,0.7)' : 'none',
                display: i === 0 ? 'flex' : 'block',
                flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                zIndex: 5 - i,
              }}>
                {i === 0 && <>
                  <span style={{ color: '#fff', fontWeight: 900, fontSize: 22 }}>{desteSayisi}</span>
                  <span style={{ color: '#7cb3e8', fontSize: 9, fontWeight: 700, letterSpacing: 1 }}>DESTE</span>
                </>}
              </div>
            ))}
          </motion.div>
          {benimSiram && !tasCekildi && (
            <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 1, repeat: Infinity }}
              style={{ color: '#fbbf24', fontSize: 10, fontWeight: 800 }}>TAP</motion.div>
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
              <div style={{ opacity: benimSiram && !tasCekildi ? 1 : 0.65 }}>
                <Tas tas={copTas} jokerSayi={oyunData.jokerSayi} jokerRenk={oyunData.jokerRenk} disabled />
              </div>
            ) : (
              <div style={{
                width: 46, height: 64,
                border: '2.5px dashed rgba(255,255,255,0.2)',
                borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <span style={{ color: 'rgba(255,255,255,0.15)', fontSize: 24 }}>✕</span>
              </div>
            )}
          </motion.div>
          <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: 10, fontWeight: 700 }}>ÇÖP</span>
          {benimSiram && !tasCekildi && copTas && (
            <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 1, repeat: Infinity }}
              style={{ color: '#fbbf24', fontSize: 10, fontWeight: 800 }}>AL</motion.div>
          )}
        </div>

        {/* Mesaj */}
        <AnimatePresence>
          {mesaj && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              style={{
                position: 'absolute', bottom: 10, left: '50%', transform: 'translateX(-50%)',
                background: 'rgba(220,38,38,0.9)', color: '#fff',
                padding: '8px 20px', borderRadius: 12,
                fontSize: 13, fontWeight: 700, zIndex: 20, whiteSpace: 'nowrap',
                boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
              }}
            >{mesaj}</motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ALT: ISTAKA */}
      <div style={{
        background: 'linear-gradient(180deg, #c8b89a 0%, #b8a080 100%)',
        borderTop: '3px solid #8b7355',
        padding: '8px 10px 10px',
        flexShrink: 0,
        boxShadow: '0 -4px 20px rgba(0,0,0,0.4)',
      }}>
        {/* İstaka başlık + butonlar */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          marginBottom: 6, paddingLeft: 2, paddingRight: 2,
        }}>
          <div style={{
            background: 'rgba(0,0,0,0.3)', borderRadius: 8,
            padding: '2px 10px', color: '#fff', fontSize: 12, fontWeight: 700,
          }}>
            {benimOyuncu?.isim || 'Sen'} · {el.length} taş
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            {benimSiram && !tasCekildi && (
              <motion.button
                initial={{ scale: 0 }} animate={{ scale: 1 }}
                whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.94 }}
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
              <motion.button
                initial={{ scale: 0 }} animate={{ scale: 1 }}
                whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.94 }}
                onClick={tasAt}
                disabled={!secili}
                style={{
                  background: secili ? 'linear-gradient(135deg, #dc2626, #b91c1c)' : 'rgba(0,0,0,0.3)',
                  color: secili ? '#fff' : '#888',
                  border: 'none', borderRadius: 8,
                  padding: '7px 14px', fontWeight: 800, fontSize: 12,
                  cursor: secili ? 'pointer' : 'not-allowed',
                  boxShadow: secili ? '0 3px 10px rgba(220,38,38,0.5)' : 'none',
                }}
              >🗑️ Taş At</motion.button>
            )}
          </div>
        </div>

        {/* Istaka iki sıra */}
        <div style={{
          background: 'linear-gradient(180deg, #d4c4a0 0%, #c8b48a 100%)',
          border: '2px solid #8b7355',
          borderRadius: 10,
          padding: '8px 6px',
          display: 'flex', flexDirection: 'column', gap: 5,
        }}>
          <div style={{ display: 'flex', gap: 3, flexWrap: 'nowrap', overflowX: 'auto', paddingBottom: 2 }}>
            {ista1.map(tas => (
              <Tas key={tas.id} tas={tas}
                secili={secili === tas.id}
                onClick={() => tasSecToggle(tas.id)}
                jokerSayi={oyunData.jokerSayi}
                jokerRenk={oyunData.jokerRenk}
                disabled={!benimSiram || !tasCekildi}
              />
            ))}
          </div>
          {ista2.length > 0 && (
            <div style={{ display: 'flex', gap: 3, flexWrap: 'nowrap', overflowX: 'auto' }}>
              {ista2.map(tas => (
                <Tas key={tas.id} tas={tas}
                  secili={secili === tas.id}
                  onClick={() => tasSecToggle(tas.id)}
                  jokerSayi={oyunData.jokerSayi}
                  jokerRenk={oyunData.jokerRenk}
                  disabled={!benimSiram || !tasCekildi}
                />
              ))}
            </div>
          )}
        </div>

        {benimSiram && (
          <div style={{ textAlign: 'center', marginTop: 4, color: 'rgba(0,0,0,0.4)', fontSize: 10 }}>
            {!tasCekildi ? '← Desteden veya çöpten taş çek' : 'Bir taş seçip "Taş At" a bas'}
          </div>
        )}
      </div>
    </div>
  );
}

function OyuncuKarti({ oyuncu, aktif }) {
  return (
    <motion.div
      animate={aktif ? { boxShadow: ['0 0 0px rgba(34,197,94,0)', '0 0 20px rgba(34,197,94,0.7)', '0 0 0px rgba(34,197,94,0)'] } : {}}
      transition={{ duration: 1.5, repeat: Infinity }}
      style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '6px 14px',
        background: aktif ? 'rgba(22,163,74,0.25)' : 'rgba(0,0,0,0.45)',
        border: `1.5px solid ${aktif ? 'rgba(34,197,94,0.6)' : 'rgba(255,255,255,0.1)'}`,
        borderRadius: 12,
        backdropFilter: 'blur(8px)',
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
      {/* Küçük taş görseli */}
      <div style={{ display: 'flex', marginLeft: 4 }}>
        {[...Array(Math.min(4, oyuncu.elSayisi))].map((_, i) => (
          <div key={i} style={{
            width: 10, height: 14, borderRadius: 2,
            background: 'linear-gradient(145deg, #2a4a7a, #0f2440)',
            border: '1px solid #4a7abf',
            marginLeft: i > 0 ? -4 : 0,
            boxShadow: '1px 1px 3px rgba(0,0,0,0.5)',
          }} />
        ))}
      </div>
    </motion.div>
  );
}
