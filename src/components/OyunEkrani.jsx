import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import socket from '../socket';
import Tas from './Tas';

const SURE = 60; // saniye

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
          // Süre doldu, rastgele taş at
          if (el.length > 0) {
            const rastgele = el[Math.floor(Math.random() * el.length)];
            socket.emit('tas_at', { tasId: rastgele.id });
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
    socket.on('el_guncellendi', ({ el }) => {
      setEl(el);
      setTasCekildi(false);
      setSecili(null);
    });

    socket.on('tas_cekildi', ({ el }) => {
      setEl(el);
      setTasCekildi(true);
      setMesaj('');
    });

    socket.on('tas_atildi', ({ atilanTas, siradaki, oyuncular }) => {
      setCopTas(atilanTas);
      setSiradaki(siradaki);
      setOyuncular(oyuncular);
      setSecili(null);
    });

    socket.on('deste_guncellendi', ({ desteSayisi, oyuncular }) => {
      setDesteSayisi(desteSayisi);
      setOyuncular(oyuncular);
    });

    socket.on('cop_guncellendi', ({ sonCop, oyuncular }) => {
      setCopTas(sonCop);
      setOyuncular(oyuncular);
    });

    return () => {
      socket.off('el_guncellendi');
      socket.off('tas_cekildi');
      socket.off('tas_atildi');
      socket.off('deste_guncellendi');
      socket.off('cop_guncellendi');
    };
  }, []);

  function tasCek() {
    if (!benimSiram || tasCekildi) return;
    socket.emit('tas_cek');
  }

  function coptenCek() {
    if (!benimSiram || tasCekildi || !copTas) return;
    socket.emit('copten_cek');
  }

  function tasAt() {
    if (!benimSiram) { setMesajGoster('Senin sıran değil!'); return; }
    if (!tasCekildi) { setMesajGoster('Önce taş çekmelisin!'); return; }
    if (secili === null) { setMesajGoster('Atacak taşı seç!'); return; }
    socket.emit('tas_at', { tasId: secili });
    setSecili(null);
  }

  function setMesajGoster(m) {
    setMesaj(m);
    setTimeout(() => setMesaj(''), 2500);
  }

  function tasSecToggle(id) {
    if (!benimSiram) return;
    setSecili(prev => prev === id ? null : id);
  }

  // Istaka düzeni: 2 sıra
  const ista1 = el.slice(0, Math.ceil(el.length / 2));
  const ista2 = el.slice(Math.ceil(el.length / 2));

  const benimOyuncu = oyuncular.find(o => o.id === socketId);
  const digerOyuncular = oyuncular.filter(o => o.id !== socketId);

  const surePct = (sure / SURE) * 100;
  const sureRenk = sure > 20 ? '#22c55e' : sure > 10 ? '#f59e0b' : '#ef4444';

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a4a2a 0%, #0d5c35 50%, #0a4a2a 100%)',
      display: 'flex',
      flexDirection: 'column',
      fontFamily: 'Inter, sans-serif',
    }}>
      {/* Üst Bar */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '10px 20px',
        background: 'rgba(0,0,0,0.4)',
        backdropFilter: 'blur(10px)',
        borderBottom: '1px solid rgba(255,255,255,0.1)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 24 }}>🀱</span>
          <span style={{ color: '#fff', fontWeight: 800, fontSize: 18 }}>101 Okey</span>
        </div>

        {/* Süre */}
        {benimSiram && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 120, height: 8, background: '#1a1a1a',
              borderRadius: 4, overflow: 'hidden',
            }}>
              <motion.div
                animate={{ width: `${surePct}%` }}
                style={{ height: '100%', background: sureRenk, borderRadius: 4 }}
                transition={{ duration: 0.5 }}
              />
            </div>
            <span style={{
              color: sureRenk, fontWeight: 700, fontSize: 20, minWidth: 30,
              fontVariantNumeric: 'tabular-nums',
            }}>{sure}</span>
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ color: '#94a3b8', fontSize: 13 }}>Oda:</span>
          <span style={{
            color: '#fbbf24', fontFamily: 'monospace', fontWeight: 700, fontSize: 16,
            background: 'rgba(251,191,36,0.1)', padding: '2px 10px', borderRadius: 8,
          }}>{odaAdi}</span>
        </div>
      </div>

      {/* Oyun Alanı */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '16px 12px', gap: 12 }}>

        {/* Diğer Oyuncular */}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          {digerOyuncular.map((o) => (
            <OyuncuPanel key={o.id} oyuncu={o} aktif={siradaki === o.id} />
          ))}
        </div>

        {/* Orta: Masa */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          gap: 24, padding: '16px 0',
        }}>
          {/* Deste */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <motion.div
              whileHover={benimSiram && !tasCekildi ? { scale: 1.08, y: -4 } : {}}
              whileTap={benimSiram && !tasCekildi ? { scale: 0.95 } : {}}
              onClick={tasCek}
              style={{
                position: 'relative', cursor: benimSiram && !tasCekildi ? 'pointer' : 'not-allowed',
                opacity: benimSiram && !tasCekildi ? 1 : 0.5,
              }}
            >
              {/* Deste yığın efekti */}
              {[2, 1, 0].map(i => (
                <div key={i} style={{
                  position: i === 0 ? 'relative' : 'absolute',
                  top: i === 0 ? 0 : i * -2,
                  left: i === 0 ? 0 : i * 1,
                  width: 48, height: 64,
                  background: 'linear-gradient(145deg, #1e3a5f, #0f2440)',
                  border: '2px solid #2d5a8e',
                  borderRadius: 8,
                  boxShadow: '2px 3px 8px rgba(0,0,0,0.5)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  zIndex: i === 0 ? 3 : i,
                }}>
                  {i === 0 && (
                    <span style={{
                      color: '#fff', fontWeight: 800, fontSize: 15,
                      textShadow: '0 1px 3px rgba(0,0,0,0.5)',
                    }}>{desteSayisi}</span>
                  )}
                </div>
              ))}
            </motion.div>
            <span style={{ color: '#94a3b8', fontSize: 11, fontWeight: 600 }}>DESTE</span>
          </div>

          {/* Gösterge */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <div style={{ position: 'relative' }}>
              <Tas
                tas={oyunData.gosterge}
                jokerSayi={oyunData.jokerSayi}
                jokerRenk={oyunData.jokerRenk}
                disabled
              />
              <div style={{
                position: 'absolute', bottom: -6, left: '50%', transform: 'translateX(-50%)',
                background: '#f59e0b', color: '#000', fontSize: 8, fontWeight: 800,
                padding: '1px 5px', borderRadius: 4, whiteSpace: 'nowrap',
              }}>GÖSTERGE</div>
            </div>
            <span style={{ color: '#94a3b8', fontSize: 11, fontWeight: 600, marginTop: 6 }}>
              Joker: <span style={{ color: '#fbbf24' }}>{oyunData.jokerSayi}</span>
            </span>
          </div>

          {/* Çöp */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <motion.div
              whileHover={benimSiram && !tasCekildi && copTas ? { scale: 1.08, y: -4 } : {}}
              whileTap={benimSiram && !tasCekildi && copTas ? { scale: 0.95 } : {}}
              onClick={coptenCek}
              style={{
                cursor: benimSiram && !tasCekildi && copTas ? 'pointer' : 'default',
                opacity: benimSiram && !tasCekildi && copTas ? 1 : 0.5,
              }}
            >
              {copTas ? (
                <Tas
                  tas={copTas}
                  jokerSayi={oyunData.jokerSayi}
                  jokerRenk={oyunData.jokerRenk}
                  disabled
                />
              ) : (
                <div style={{
                  width: 44, height: 60, border: '2px dashed rgba(255,255,255,0.2)',
                  borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <span style={{ color: 'rgba(255,255,255,0.2)', fontSize: 20 }}>+</span>
                </div>
              )}
            </motion.div>
            <span style={{ color: '#94a3b8', fontSize: 11, fontWeight: 600 }}>ÇÖP</span>
          </div>
        </div>

        {/* Mesaj */}
        <AnimatePresence>
          {mesaj && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              style={{
                textAlign: 'center',
                background: 'rgba(239,68,68,0.15)',
                border: '1px solid rgba(239,68,68,0.4)',
                color: '#fca5a5',
                padding: '8px 20px',
                borderRadius: 12,
                fontSize: 13,
                fontWeight: 600,
                maxWidth: 300,
                margin: '0 auto',
              }}
            >
              {mesaj}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Sıra Göstergesi */}
        <div style={{ textAlign: 'center' }}>
          {benimSiram ? (
            <motion.div
              animate={{ scale: [1, 1.03, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              style={{
                display: 'inline-block',
                background: 'linear-gradient(90deg, #16a34a, #22c55e)',
                color: '#fff', fontWeight: 800, fontSize: 14,
                padding: '6px 20px', borderRadius: 20,
                boxShadow: '0 0 20px rgba(34,197,94,0.4)',
              }}
            >
              🎯 Senin Sıran!
            </motion.div>
          ) : (
            <div style={{
              display: 'inline-block',
              background: 'rgba(255,255,255,0.08)',
              color: '#94a3b8', fontSize: 13,
              padding: '6px 20px', borderRadius: 20,
            }}>
              ⏳ {oyuncular.find(o => o.id === siradaki)?.isim || '...'} oynuyor
            </div>
          )}
        </div>

        {/* Istaka (El) */}
        <div style={{
          background: 'rgba(0,0,0,0.3)',
          borderRadius: 20,
          border: '1px solid rgba(255,255,255,0.1)',
          padding: '14px 10px',
          marginTop: 'auto',
        }}>
          {/* El başlığı ve butonlar */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            marginBottom: 12, paddingLeft: 4, paddingRight: 4,
          }}>
            <div>
              <span style={{ color: '#fff', fontWeight: 700, fontSize: 14 }}>
                {benimOyuncu?.isim || 'Sen'}
              </span>
              <span style={{ color: '#64748b', fontSize: 12, marginLeft: 6 }}>
                {el.length} taş
              </span>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {benimSiram && !tasCekildi && (
                <motion.button
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={tasCek}
                  style={{
                    background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
                    color: '#fff', border: 'none', borderRadius: 10,
                    padding: '8px 16px', fontWeight: 700, fontSize: 13,
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(37,99,235,0.4)',
                  }}
                >
                  📥 Taş Çek
                </motion.button>
              )}
              {benimSiram && tasCekildi && (
                <motion.button
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={tasAt}
                  disabled={secili === null}
                  style={{
                    background: secili !== null
                      ? 'linear-gradient(135deg, #dc2626, #b91c1c)'
                      : 'rgba(255,255,255,0.1)',
                    color: secili !== null ? '#fff' : '#64748b',
                    border: 'none', borderRadius: 10,
                    padding: '8px 16px', fontWeight: 700, fontSize: 13,
                    cursor: secili !== null ? 'pointer' : 'not-allowed',
                    boxShadow: secili !== null ? '0 4px 12px rgba(220,38,38,0.4)' : 'none',
                  }}
                >
                  🗑️ Taş At
                </motion.button>
              )}
            </div>
          </div>

          {/* Istaka */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}>
            {/* 1. Sıra */}
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'center' }}>
              {ista1.map((tas) => (
                <Tas
                  key={tas.id}
                  tas={tas}
                  secili={secili === tas.id}
                  onClick={() => tasSecToggle(tas.id)}
                  jokerSayi={oyunData.jokerSayi}
                  jokerRenk={oyunData.jokerRenk}
                  disabled={!benimSiram}
                />
              ))}
            </div>
            {/* 2. Sıra */}
            {ista2.length > 0 && (
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'center' }}>
                {ista2.map((tas) => (
                  <Tas
                    key={tas.id}
                    tas={tas}
                    secili={secili === tas.id}
                    onClick={() => tasSecToggle(tas.id)}
                    jokerSayi={oyunData.jokerSayi}
                    jokerRenk={oyunData.jokerRenk}
                    disabled={!benimSiram}
                  />
                ))}
              </div>
            )}
          </div>

          {/* İpucu */}
          {benimSiram && (
            <p style={{
              textAlign: 'center', color: '#475569', fontSize: 11,
              marginTop: 10, fontStyle: 'italic',
            }}>
              {!tasCekildi
                ? 'Desteden veya çöpten taş çek'
                : 'Bir taş seç ve at, ya da okey aç'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function OyuncuPanel({ oyuncu, aktif }) {
  return (
    <motion.div
      animate={aktif ? { boxShadow: ['0 0 0px rgba(34,197,94,0)', '0 0 16px rgba(34,197,94,0.6)', '0 0 0px rgba(34,197,94,0)'] } : {}}
      transition={{ duration: 1.5, repeat: Infinity }}
      style={{
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '8px 14px',
        background: aktif ? 'rgba(34,197,94,0.15)' : 'rgba(0,0,0,0.3)',
        border: `1px solid ${aktif ? 'rgba(34,197,94,0.5)' : 'rgba(255,255,255,0.08)'}`,
        borderRadius: 12,
        minWidth: 120,
      }}
    >
      <div style={{
        width: 8, height: 8, borderRadius: '50%',
        background: aktif ? '#22c55e' : '#475569',
        boxShadow: aktif ? '0 0 8px #22c55e' : 'none',
      }} />
      <div>
        <div style={{ color: aktif ? '#86efac' : '#cbd5e1', fontWeight: 700, fontSize: 13 }}>
          {oyuncu.isim}
        </div>
        <div style={{ color: '#64748b', fontSize: 11 }}>
          {oyuncu.elSayisi} taş
        </div>
      </div>
      {/* Taş arkaları */}
      <div style={{ display: 'flex', gap: -4 }}>
        {[...Array(Math.min(3, oyuncu.elSayisi))].map((_, i) => (
          <div key={i} style={{
            width: 14, height: 20, borderRadius: 3,
            background: 'linear-gradient(145deg, #1e3a5f, #0f2440)',
            border: '1px solid #2d5a8e',
            marginLeft: i > 0 ? -6 : 0,
            boxShadow: '1px 1px 4px rgba(0,0,0,0.5)',
          }} />
        ))}
      </div>
    </motion.div>
  );
}
