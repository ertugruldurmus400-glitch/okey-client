import { motion } from 'framer-motion';

export default function OyunBitti({ bitisData, socketId, onTekrar, onCikis }) {
  const benKazandim = bitisData.kazanan.id === socketId;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4">
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
        className="text-center max-w-md w-full"
      >
        {/* Emoji */}
        <motion.div
          animate={{ rotate: benKazandim ? [0, -10, 10, -10, 10, 0] : [0, 5, -5, 0] }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="text-8xl mb-6"
        >
          {benKazandim ? '🏆' : '😔'}
        </motion.div>

        {/* Başlık */}
        <h1 className={`text-4xl font-black mb-2 ${benKazandim ? 'text-amber-400' : 'text-slate-300'}`}>
          {benKazandim ? 'Kazandın!' : 'Oyun Bitti'}
        </h1>

        <p className="text-slate-400 text-lg mb-8">
          {benKazandim
            ? 'Tebrikler, harika oynadın!'
            : `${bitisData.kazanan.isim} kazandı.`}
        </p>

        {/* Konfeti efekti */}
        {benKazandim && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {[...Array(20)].map((_, i) => (
              <motion.div
                key={i}
                initial={{ y: -20, x: Math.random() * window.innerWidth, opacity: 1 }}
                animate={{ y: window.innerHeight + 20, opacity: 0 }}
                transition={{ duration: 2 + Math.random() * 2, delay: Math.random() * 1 }}
                className="absolute w-3 h-3 rounded-sm"
                style={{
                  background: ['#f59e0b', '#3b82f6', '#ef4444', '#22c55e'][i % 4],
                  transform: `rotate(${Math.random() * 360}deg)`,
                }}
              />
            ))}
          </div>
        )}

        {/* Butonlar */}
        <div className="flex gap-3 justify-center">
          <button
            onClick={onTekrar}
            className="bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold px-8 py-4 rounded-xl text-lg transition-all hover:scale-105 active:scale-95"
          >
            Tekrar Oyna
          </button>
          <button
            onClick={onCikis}
            className="bg-slate-700 hover:bg-slate-600 text-white font-bold px-8 py-4 rounded-xl text-lg transition-all hover:scale-105 active:scale-95"
          >
            Çıkış
          </button>
        </div>
      </motion.div>
    </div>
  );
}
