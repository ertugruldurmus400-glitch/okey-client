import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

export default function OyunBitti({ bitisData, socketId, onTekrar, onCikis }) {
  const benKazandim = bitisData.kazanan.id === socketId;
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!benKazandim) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const parcaciklar = Array.from({ length: 100 }, () => ({
      x: Math.random() * canvas.width,
      y: -20,
      vx: (Math.random() - 0.5) * 3,
      vy: Math.random() * 4 + 2,
      renk: ['#f59e0b', '#3b82f6', '#ef4444', '#22c55e', '#a855f7'][Math.floor(Math.random() * 5)],
      boyut: Math.random() * 8 + 4,
      aci: Math.random() * 360,
      aciHiz: (Math.random() - 0.5) * 10,
    }));

    let animId;
    function ciz() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      parcaciklar.forEach(p => {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.aci * Math.PI) / 180);
        ctx.fillStyle = p.renk;
        ctx.fillRect(-p.boyut / 2, -p.boyut / 2, p.boyut, p.boyut);
        ctx.restore();
        p.x += p.vx;
        p.y += p.vy;
        p.aci += p.aciHiz;
        if (p.y > canvas.height + 20) {
          p.y = -20;
          p.x = Math.random() * canvas.width;
        }
      });
      animId = requestAnimationFrame(ciz);
    }
    ciz();
    return () => cancelAnimationFrame(animId);
  }, [benKazandim]);

  return (
    <div style={{
      minHeight: '100vh',
      background: benKazandim
        ? 'linear-gradient(135deg, #0a2a0a, #0d3d1a, #0a2a0a)'
        : 'linear-gradient(135deg, #1a0a0a, #2a0d0d, #1a0a0a)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      position: 'relative', overflow: 'hidden',
    }}>
      {benKazandim && (
        <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} />
      )}

      <motion.div
        initial={{ scale: 0.3, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 250, damping: 18 }}
        style={{
          textAlign: 'center', maxWidth: 400, width: '100%', padding: 32,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(20px)',
          border: `1px solid ${benKazandim ? 'rgba(245,158,11,0.3)' : 'rgba(239,68,68,0.3)'}`,
          borderRadius: 28,
          boxShadow: benKazandim
            ? '0 0 60px rgba(245,158,11,0.2)'
            : '0 0 60px rgba(239,68,68,0.1)',
          position: 'relative', zIndex: 1, margin: 16,
        }}
      >
        <motion.div
          animate={benKazandim
            ? { scale: [1, 1.2, 1], rotate: [0, -10, 10, 0] }
            : { scale: [1, 0.95, 1] }}
          transition={{ duration: 0.6, delay: 0.3 }}
          style={{ fontSize: 80, marginBottom: 16 }}
        >
          {benKazandim ? '🏆' : '😔'}
        </motion.div>

        <h1 style={{
          fontSize: 42, fontWeight: 900, margin: '0 0 8px 0',
          color: benKazandim ? '#fbbf24' : '#f87171',
          textShadow: benKazandim ? '0 0 30px rgba(251,191,36,0.5)' : 'none',
        }}>
          {benKazandim ? 'Kazandın!' : 'Oyun Bitti'}
        </h1>

        <p style={{ color: '#94a3b8', fontSize: 18, marginBottom: 32 }}>
          {benKazandim
            ? 'Tebrikler, harika oynadın! 🎉'
            : `${bitisData.kazanan.isim} kazandı.`}
        </p>

        <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onTekrar}
            style={{
              background: 'linear-gradient(135deg, #f59e0b, #d97706)',
              color: '#000', border: 'none', borderRadius: 14,
              padding: '14px 28px', fontSize: 16, fontWeight: 800,
              cursor: 'pointer', boxShadow: '0 6px 20px rgba(245,158,11,0.35)',
            }}
          >
            🔄 Tekrar Oyna
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onCikis}
            style={{
              background: 'rgba(255,255,255,0.08)',
              color: '#fff', border: '1.5px solid rgba(255,255,255,0.1)',
              borderRadius: 14, padding: '14px 28px', fontSize: 16,
              fontWeight: 700, cursor: 'pointer',
            }}
          >
            🚪 Çıkış
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}
