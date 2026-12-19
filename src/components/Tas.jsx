import { motion } from 'framer-motion';

const RENK_MAP = {
  kirmizi: { bg: '#fff', text: '#e53e3e', border: '#e53e3e' },
  mavi:    { bg: '#fff', text: '#3182ce', border: '#3182ce' },
  sari:    { bg: '#fff', text: '#d69e2e', border: '#d69e2e' },
  siyah:   { bg: '#fff', text: '#1a202c', border: '#1a202c' },
  joker:   { bg: '#fef3c7', text: '#92400e', border: '#d97706' },
};

export default function Tas({
  tas,
  secili = false,
  onClick,
  kucuk = false,
  jokerSayi,
  jokerRenk,
  disabled = false,
}) {
  const isJoker =
    tas.joker ||
    (jokerSayi && jokerRenk && tas.sayi === jokerSayi && tas.renk === jokerRenk);

  const renk = isJoker ? RENK_MAP.joker : RENK_MAP[tas.renk] || RENK_MAP.siyah;

  const w = kucuk ? 'w-9 h-12' : 'w-12 h-16';
  const textSize = kucuk ? 'text-sm' : 'text-lg';

  return (
    <motion.div
      whileHover={!disabled ? { y: -4, scale: 1.05 } : {}}
      whileTap={!disabled ? { scale: 0.95 } : {}}
      animate={secili ? { y: -10, scale: 1.08 } : { y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      onClick={!disabled ? onClick : undefined}
      className={`
        ${w} rounded-lg flex flex-col items-center justify-center
        font-bold select-none cursor-pointer
        ${disabled ? 'cursor-default opacity-70' : 'cursor-pointer'}
        relative
      `}
      style={{
        background: renk.bg,
        color: renk.text,
        border: `2px solid ${secili ? '#f59e0b' : renk.border}`,
        boxShadow: secili
          ? '0 0 0 3px #f59e0b, 0 4px 12px rgba(0,0,0,0.4)'
          : '0 2px 8px rgba(0,0,0,0.3)',
      }}
    >
      {isJoker ? (
        <span className={`${textSize} font-black`}>★</span>
      ) : (
        <>
          <span className={`${textSize} font-black leading-none`}>{tas.sayi}</span>
          <span className="text-xs leading-none mt-0.5 opacity-70">
            {tas.renk === 'kirmizi' ? '●' : tas.renk === 'mavi' ? '◆' : tas.renk === 'sari' ? '▲' : '■'}
          </span>
        </>
      )}
      {/* Joker işareti */}
      {isJoker && !tas.joker && (
        <div className="absolute -top-1 -right-1 w-3 h-3 bg-amber-400 rounded-full border border-amber-600" />
      )}
    </motion.div>
  );
}
