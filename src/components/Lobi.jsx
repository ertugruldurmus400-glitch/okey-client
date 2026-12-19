import { useState } from 'react';
import { motion } from 'framer-motion';
import socket from '../socket';

export default function Lobi({ isim, setIsim, setHata }) {
  const [mod, setMod] = useState(null); // null | 'olustur' | 'katil'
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
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        {/* Logo */}
        <div className="text-center mb-10">
          <motion.div
            animate={{ rotate: [0, 5, -5, 0] }}
            transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
            className="text-7xl mb-4"
          >
            🀱
          </motion.div>
          <h1 className="text-4xl font-black text-white tracking-tight">101 Okey</h1>
          <p className="text-slate-400 mt-2">Arkadaşlarınla oyna</p>
        </div>

        {/* İsim Girişi */}
        <div className="mb-6">
          <input
            type="text"
            placeholder="Kullanıcı adın"
            value={isim}
            onChange={(e) => setIsim(e.target.value)}
            maxLength={16}
            className="w-full bg-slate-800 border border-slate-600 text-white rounded-xl px-4 py-3 text-lg placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
          />
        </div>

        {/* Mod Seçimi */}
        {!mod && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-3"
          >
            <button
              onClick={() => setMod('olustur')}
              className="w-full bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold text-lg py-4 rounded-xl transition-all hover:scale-105 active:scale-95"
            >
              Oda Oluştur
            </button>
            <button
              onClick={() => setMod('katil')}
              className="w-full bg-slate-700 hover:bg-slate-600 text-white font-bold text-lg py-4 rounded-xl transition-all hover:scale-105 active:scale-95"
            >
              Odaya Katıl
            </button>
          </motion.div>
        )}

        {/* Oda Oluştur */}
        {mod === 'olustur' && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            <div>
              <p className="text-slate-400 text-sm mb-3">Oyuncu Sayısı</p>
              <div className="flex gap-3">
                {[2, 3, 4].map((n) => (
                  <button
                    key={n}
                    onClick={() => setMaxOyuncu(n)}
                    className={`flex-1 py-3 rounded-xl font-bold text-lg transition-all ${
                      maxOyuncu === n
                        ? 'bg-amber-500 text-slate-900'
                        : 'bg-slate-700 text-white hover:bg-slate-600'
                    }`}
                  >
                    {n} Kişi
                  </button>
                ))}
              </div>
            </div>
            <button
              onClick={odaOlustur}
              className="w-full bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold text-lg py-4 rounded-xl transition-all hover:scale-105 active:scale-95"
            >
              Oda Oluştur
            </button>
            <button
              onClick={() => setMod(null)}
              className="w-full text-slate-400 hover:text-white py-2 transition-colors"
            >
              ← Geri
            </button>
          </motion.div>
        )}

        {/* Odaya Katıl */}
        {mod === 'katil' && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            <input
              type="text"
              placeholder="Oda kodu (örn: ABC123)"
              value={odaKodu}
              onChange={(e) => setOdaKodu(e.target.value.toUpperCase())}
              maxLength={6}
              className="w-full bg-slate-800 border border-slate-600 text-white rounded-xl px-4 py-3 text-xl text-center tracking-widest placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors font-mono"
            />
            <button
              onClick={odayaKatil}
              className="w-full bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold text-lg py-4 rounded-xl transition-all hover:scale-105 active:scale-95"
            >
              Katıl
            </button>
            <button
              onClick={() => setMod(null)}
              className="w-full text-slate-400 hover:text-white py-2 transition-colors"
            >
              ← Geri
            </button>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
