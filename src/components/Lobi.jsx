import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import socket from '../socket';

export default function Lobi({ isim, setIsim, setHata }) {
  const [mod, setMod] = useState(null);
  const [odaKodu, setOdaKodu] = useState('');
  const [maxOyuncu, setMaxOyuncu] = useState(2);

  function odaOlustur() {
    if (!isim.trim()) { setHata('İsim gir!'); return; }
    socket.emit('oda_olustur', { isim: isim.trim(), maxOyuncu });
  }

  function odayaKatil() {
    if (!isim.trim()) { setHata('İsim gir!'); return; }
    if (!odaKodu.trim()) { setHata('Oda kodu gir!'); return; }
    socket.emit('odaya_katil', { odaAdi: odaKodu.trim().toUpperCase(), isim: isim.trim() });
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a0a1a 0%, #0d1b2a 50%, #0a1628 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 16,
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Arka plan efekti */}
      <div style={{
        position: 'absolute', inset: 0, opacity: 0.03,
        backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)',
        backgroundSize: '30px 30px',
      }} />

      {/* Yeşil masa efekti */}
      <div style={{
        position: 'absolute', bottom: 0, left: '50%', transform: 'translateX(-50%)',
        width: '140%', height: '45%',
        background: 'radial-gradient(ellipse at center bottom, #0d5c35 0%, transparent 70%)',
        opacity: 0.4,
      }} />

      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        style={{
          width: '100%', maxWidth: 400,
          background: 'rgba(15,23,42,0.85)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: 24,
          padding: 32,
          boxShadow: '0 25px 60px rgba(0,0,0,0.6)',
          position: 'relative',
          zIndex: 1,
        }}
      >
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <motion.div
            animate={{ rotateY: [0, 360] }}
            transition={{ duration: 4, repeat: Infinity, repeatDelay: 4, ease: 'easeInOut' }}
            style={{ fontSize: 64, marginBottom: 12, display: 'inline-block' }}
          >
            🀱
          </motion.div>
          <h1 style={{
            fontSize: 36, fontWeight: 900, color: '#fff',
            letterSpacing: '-1px', margin: 0,
          }}>101 Okey</h1>
          <p style={{ color: '#64748b', fontSize: 14, marginTop: 6 }}>
            Arkadaşlarınla oyna
          </p>
        </div>

        {/* İsim */}
        <div style={{ marginBottom: 20 }}>
          <input
            type="text"
            placeholder="Kullanıcı adın"
            value={isim}
            onChange={(e) => setIsim(e.target.value)}
            maxLength={16}
            style={{
              width: '100%', background: 'rgba(255,255,255,0.05)',
              border: '1.5px solid rgba(255,255,255,0.1)',
              color: '#fff', borderRadius: 12, padding: '14px 16px',
              fontSize: 16, outline: 'none', boxSizing: 'border-box',
              fontFamily: 'Inter, sans-serif',
              transition: 'border-color 0.2s',
            }}
            onFocus={e => e.target.style.borderColor = '#f59e0b'}
            onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
          />
        </div>

        <AnimatePresence mode="wait">
          {!mod && (
            <motion.div
              key="menu"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
            >
              <button
                onClick={() => setMod('olustur')}
                style={{
                  width: '100%',
                  background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                  color: '#000', border: 'none', borderRadius: 12,
                  padding: '16px', fontSize: 17, fontWeight: 800,
                  cursor: 'pointer', letterSpacing: '0.3px',
                  boxShadow: '0 6px 20px rgba(245,158,11,0.35)',
                  transition: 'transform 0.15s, box-shadow 0.15s',
                }}
                onMouseEnter={e => { e.target.style.transform = 'scale(1.03)'; e.target.style.boxShadow = '0 8px 24px rgba(245,158,11,0.5)'; }}
                onMouseLeave={e => { e.target.style.transform = 'scale(1)'; e.target.style.boxShadow = '0 6px 20px rgba(245,158,11,0.35)'; }}
              >
                🎮 Oda Oluştur
              </button>
              <button
                onClick={() => setMod('katil')}
                style={{
                  width: '100%',
                  background: 'rgba(255,255,255,0.07)',
                  color: '#fff', border: '1.5px solid rgba(255,255,255,0.12)',
                  borderRadius: 12, padding: '16px', fontSize: 17, fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'background 0.15s',
                }}
                onMouseEnter={e => e.target.style.background = 'rgba(255,255,255,0.12)'}
                onMouseLeave={e => e.target.style.background = 'rgba(255,255,255,0.07)'}
              >
                🚪 Odaya Katıl
              </button>
            </motion.div>
          )}

          {mod === 'olustur' && (
            <motion.div
              key="olustur"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              <div>
                <p style={{ color: '#94a3b8', fontSize: 13, marginBottom: 10, fontWeight: 600 }}>
                  OYUNCU SAYISI
                </p>
                <div style={{ display: 'flex', gap: 8 }}>
                  {[2, 3, 4].map((n) => (
                    <button
                      key={n}
                      onClick={() => setMaxOyuncu(n)}
                      style={{
                        flex: 1, padding: '12px 0', borderRadius: 10,
                        border: maxOyuncu === n ? '2px solid #f59e0b' : '1.5px solid rgba(255,255,255,0.1)',
                        background: maxOyuncu === n ? 'rgba(245,158,11,0.15)' : 'rgba(255,255,255,0.05)',
                        color: maxOyuncu === n ? '#fbbf24' : '#94a3b8',
                        fontWeight: 700, fontSize: 15, cursor: 'pointer',
                      }}
                    >
                      {n} Kişi
                    </button>
                  ))}
                </div>
              </div>
              <button
                onClick={odaOlustur}
                style={{
                  background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                  color: '#000', border: 'none', borderRadius: 12,
                  padding: '15px', fontSize: 16, fontWeight: 800, cursor: 'pointer',
                  boxShadow: '0 6px 20px rgba(245,158,11,0.35)',
                }}
              >
                Oda Oluştur
              </button>
              <button
                onClick={() => setMod(null)}
                style={{
                  background: 'none', border: 'none',
                  color: '#64748b', cursor: 'pointer', fontSize: 14, padding: '6px',
                }}
              >
                ← Geri
              </button>
            </motion.div>
          )}

          {mod === 'katil' && (
            <motion.div
              key="katil"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              <input
                type="text"
                placeholder="ODA KODU"
                value={odaKodu}
                onChange={(e) => setOdaKodu(e.target.value.toUpperCase())}
                maxLength={6}
                style={{
                  width: '100%', background: 'rgba(255,255,255,0.05)',
                  border: '1.5px solid rgba(255,255,255,0.1)',
                  color: '#fbbf24', borderRadius: 12, padding: '14px 16px',
                  fontSize: 28, fontWeight: 900, textAlign: 'center',
                  letterSpacing: 8, outline: 'none', boxSizing: 'border-box',
                  fontFamily: 'monospace',
                }}
                onFocus={e => e.target.style.borderColor = '#f59e0b'}
                onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
              />
              <button
                onClick={odayaKatil}
                style={{
                  background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                  color: '#000', border: 'none', borderRadius: 12,
                  padding: '15px', fontSize: 16, fontWeight: 800, cursor: 'pointer',
                  boxShadow: '0 6px 20px rgba(245,158,11,0.35)',
                }}
              >
                Katıl
              </button>
              <button
                onClick={() => setMod(null)}
                style={{
                  background: 'none', border: 'none',
                  color: '#64748b', cursor: 'pointer', fontSize: 14, padding: '6px',
                }}
              >
                ← Geri
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
