import { motion } from 'framer-motion';

const RENK_STIL = {
  kirmizi: { sayi: '#c0392b', bg: '#fff9f9', border: '#e8c0c0' },
  mavi:    { sayi: '#1a6fc4', bg: '#f0f6ff', border: '#b0ccf0' },
  sari:    { sayi: '#b8860b', bg: '#fffdf0', border: '#e8d87a' },
  siyah:   { sayi: '#111', bg: '#f8f8f8', border: '#ccc' },
  joker:   { sayi: '#7c3aed', bg: '#faf5ff', border: '#c4b5fd' },
};

export default function Tas({ tas, secili, onClick, kucuk, jokerSayi, jokerRenk, disabled }) {
  const isJoker = tas.joker || (jokerSayi && jokerRenk && tas.sayi === jokerSayi && tas.renk === jokerRenk);
  const stil = isJoker ? RENK_STIL.joker : (RENK_STIL[tas.renk] || RENK_STIL.siyah);

  const W = kucuk ? 36 : 54;
  const H = kucuk ? 50 : 74;
  const FS = kucuk ? 15 : 24;
  const FS2 = kucuk ? 7 : 10;

  return (
    <motion.div
      whileHover={!disabled ? { y: -5, scale: 1.07 } : {}}
      whileTap={!disabled ? { scale: 0.93 } : {}}
      animate={secili ? { y: -16, scale: 1.1 } : { y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 500, damping: 28 }}
      onClick={!disabled ? onClick : undefined}
      style={{
        width: W, height: H,
        background: stil.bg,
        border: `2px solid ${secili ? '#f59e0b' : stil.border}`,
        borderRadius: 7,
        boxShadow: secili
          ? '0 0 0 3px rgba(245,158,11,0.5), 0 8px 20px rgba(0,0,0,0.5)'
          : '1px 3px 6px rgba(0,0,0,0.4)',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        cursor: disabled ? 'default' : 'pointer',
        userSelect: 'none',
        position: 'relative',
        flexShrink: 0,
      }}
    >
      {/* Üst sol köşe */}
      {!isJoker && (
        <span style={{
          position: 'absolute', top: 2, left: 3,
          fontSize: FS2, fontWeight: 800, color: stil.sayi, lineHeight: 1,
        }}>{tas.sayi}</span>
      )}

      {/* Orta */}
      {isJoker ? (
        <span style={{ fontSize: FS, fontWeight: 900, color: stil.sayi, lineHeight: 1 }}>OK</span>
      ) : (
        <span style={{ fontSize: FS, fontWeight: 900, color: stil.sayi, lineHeight: 1 }}>{tas.sayi}</span>
      )}

      {/* Alt sağ köşe (ters) */}
      {!isJoker && (
        <span style={{
          position: 'absolute', bottom: 2, right: 3,
          fontSize: FS2, fontWeight: 800, color: stil.sayi, lineHeight: 1,
          transform: 'rotate(180deg)',
        }}>{tas.sayi}</span>
      )}

      {/* Joker noktası */}
      {isJoker && !tas.joker && (
        <div style={{
          position: 'absolute', top: -4, right: -4,
          width: 10, height: 10, borderRadius: '50%',
          background: '#f59e0b', border: '2px solid #d97706',
        }} />
      )}
    </motion.div>
  );
}
