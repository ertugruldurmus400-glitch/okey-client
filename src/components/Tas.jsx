import { motion } from 'framer-motion';

const RENK_STIL = {
  kirmizi: { sayi: '#c0392b', sembol: '#c0392b', bg: 'linear-gradient(145deg, #fff9f9, #fff0f0)' },
  mavi:    { sayi: '#1a6fc4', sembol: '#1a6fc4', bg: 'linear-gradient(145deg, #f0f6ff, #e8f0ff)' },
  sari:    { sayi: '#c48f00', sembol: '#c48f00', bg: 'linear-gradient(145deg, #fffdf0, #fff8e0)' },
  siyah:   { sayi: '#1a1a2e', sembol: '#1a1a2e', bg: 'linear-gradient(145deg, #f8f8f8, #efefef)' },
  joker:   { sayi: '#7c3aed', sembol: '#7c3aed', bg: 'linear-gradient(145deg, #faf5ff, #ede9fe)' },
};

const SEMBOL = {
  kirmizi: '♦',
  mavi: '♣',
  sari: '♠',
  siyah: '●',
  joker: '★',
};

export default function Tas({
  tas,
  secili = false,
  onClick,
  kucuk = false,
  jokerSayi,
  jokerRenk,
  disabled = false,
  arkayuzMu = false,
}) {
  if (arkayuzMu) {
    return (
      <div
        className="rounded-lg select-none"
        style={{
          width: kucuk ? 32 : 44,
          height: kucuk ? 44 : 60,
          background: 'linear-gradient(145deg, #1e3a5f, #0f2440)',
          border: '2px solid #2d5a8e',
          boxShadow: '2px 2px 6px rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <span style={{ fontSize: kucuk ? 10 : 14, color: '#2d5a8e' }}>⬡</span>
      </div>
    );
  }

  const isJoker =
    tas.joker ||
    (jokerSayi && jokerRenk && tas.sayi === jokerSayi && tas.renk === jokerRenk);

  const stil = isJoker ? RENK_STIL.joker : (RENK_STIL[tas.renk] || RENK_STIL.siyah);
  const sembol = isJoker ? SEMBOL.joker : SEMBOL[tas.renk];

  const w = kucuk ? 32 : 44;
  const h = kucuk ? 44 : 60;
  const sayiFontSize = kucuk ? 13 : 18;
  const sembolFontSize = kucuk ? 8 : 11;

  return (
    <motion.div
      whileHover={!disabled ? { y: -6, scale: 1.06 } : {}}
      whileTap={!disabled ? { scale: 0.93 } : {}}
      animate={secili ? { y: -14, scale: 1.1 } : { y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      onClick={!disabled ? onClick : undefined}
      style={{
        width: w,
        height: h,
        background: stil.bg,
        border: secili ? '2.5px solid #f59e0b' : '1.5px solid #ccc',
        borderRadius: 8,
        boxShadow: secili
          ? '0 0 0 3px #f59e0b88, 0 6px 16px rgba(0,0,0,0.5)'
          : '2px 3px 8px rgba(0,0,0,0.35)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: disabled ? 'default' : 'pointer',
        userSelect: 'none',
        position: 'relative',
        flexShrink: 0,
      }}
    >
      {isJoker ? (
        <>
          <span style={{ fontSize: sayiFontSize, fontWeight: 900, color: stil.sayi, lineHeight: 1 }}>
            OK
          </span>
          <span style={{ fontSize: sembolFontSize, color: stil.sembol, lineHeight: 1, marginTop: 2 }}>
            {sembol}
          </span>
        </>
      ) : (
        <>
          <span style={{ fontSize: sayiFontSize, fontWeight: 900, color: stil.sayi, lineHeight: 1 }}>
            {tas.sayi}
          </span>
          <span style={{ fontSize: sembolFontSize, color: stil.sembol, lineHeight: 1, marginTop: 1 }}>
            {sembol}
          </span>
        </>
      )}
      {/* Joker işareti (normal taş ama joker sayısı) */}
      {isJoker && !tas.joker && (
        <div style={{
          position: 'absolute', top: -4, right: -4,
          width: 10, height: 10, borderRadius: '50%',
          background: '#f59e0b', border: '1.5px solid #d97706',
        }} />
      )}
      {/* Köşe sayıları */}
      {!isJoker && (
        <>
          <span style={{
            position: 'absolute', top: 2, left: 3,
            fontSize: kucuk ? 7 : 9, fontWeight: 700,
            color: stil.sayi, lineHeight: 1, opacity: 0.7,
          }}>{tas.sayi}</span>
          <span style={{
            position: 'absolute', bottom: 2, right: 3,
            fontSize: kucuk ? 7 : 9, fontWeight: 700,
            color: stil.sayi, lineHeight: 1, opacity: 0.7,
            transform: 'rotate(180deg)',
          }}>{tas.sayi}</span>
        </>
      )}
    </motion.div>
  );
}
