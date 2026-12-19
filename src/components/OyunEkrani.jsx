import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import socket from '../socket';
import Tas from './Tas';

export default function OyunEkrani({ oyunData, socketId, odaAdi }) {
  const [el, setEl] = useState(oyunData.el);
  const [secili, setSecili] = useState(null); // seçili taş id
  const [siradaki, setSiradaki] = useState(oyunData.siradaki);
  const [oyuncular, setOyuncular] = useState(oyunData.oyuncular);
  const [desteSayisi, setDesteSayisi] = useState(oyunData.desteSayisi);
  const [copTas, setCopTas] = useState(null);
  const [tasCekildi, setTasCekildi] = useState(false); // bu turda taş çekildi mi
  const [mesaj, setMesaj] = useState('');

  const benimSiram = siradaki === socketId;

  useEffect(() => {
    socket.on('el_guncellendi', ({ el }) => {
      setEl(el);
      setTasCekildi(false);
    });

    socket.on('tas_cekildi', ({ tas, el }) => {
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

    socket.on('cop_guncellendi', ({ copSayisi, sonCop, oyuncular }) => {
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
    if (!benimSiram || !tasCekildi || secili === null) {
      if (!tasCekildi) setMesaj('Önce taş çekmelisin!');
      else if (secili === null) setMesaj('Atacak taşı seç!');
      return;
    }
    socket.emit('tas_at', { tasId: secili });
    setSecili(null);
    setMesaj('');
  }

  function tasSecToggle(id) {
    setSecili(prev => prev === id ? null : id);
  }

  // El sıralaması: sayıya göre, sonra renge göre
  const siraliEl = [...el].sort((a, b) => {
    if (a.renk !== b.renk) return a.renk.localeCompare(b.renk);
    return a.sayi - b.sayi;
  });

  const benimOyuncu = oyuncular.find(o => o.id === socketId);
  const digerOyuncular = oyuncular.filter(o => o.id !== socketId);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-green-950 to-slate-900 flex flex-col">
      {/* Üst Bar */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-900/80 backdrop-blur border-b border-slate-700">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🀱</span>
          <span className="text-white font-bold">101 Okey</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-slate-400 text-sm">Oda:</span>
          <span className="text-amber-400 font-mono font-bold">{odaAdi}</span>
        </div>
        <div className="flex items-center gap-1">
          {benimSiram ? (
            <span className="bg-green-500 text-white text-xs font-bold px-3 py-1 rounded-full animate-pulse">
              Senin Sıran!
            </span>
          ) : (
            <span className="bg-slate-700 text-slate-300 text-xs px-3 py-1 rounded-full">
              Bekleniyor...
            </span>
          )}
        </div>
      </div>

      {/* Ana Oyun Alanı */}
      <div className="flex-1 flex flex-col items-center justify-between p-4 gap-4">

        {/* Diğer Oyuncular */}
        <div className="flex gap-4 flex-wrap justify-center">
          {digerOyuncular.map((o) => (
            <OyuncuKarti key={o.id} oyuncu={o} aktif={siradaki === o.id} />
          ))}
        </div>

        {/* Orta Alan: Deste, Gösterge, Çöp */}
        <div className="flex items-center gap-6">
          {/* Deste */}
          <div className="flex flex-col items-center gap-2">
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={tasCek}
              className={`w-12 h-16 rounded-lg flex items-center justify-center cursor-pointer
                ${benimSiram && !tasCekildi ? 'bg-blue-600 hover:bg-blue-500 shadow-lg shadow-blue-500/30' : 'bg-slate-700 cursor-not-allowed opacity-60'}
                border-2 border-slate-500 transition-colors`}
            >
              <span className="text-white font-bold text-xs">{desteSayisi}</span>
            </motion.div>
            <span className="text-slate-400 text-xs">Deste</span>
          </div>

          {/* Gösterge */}
          <div className="flex flex-col items-center gap-2">
            <Tas
              tas={oyunData.gosterge}
              jokerSayi={oyunData.jokerSayi}
              jokerRenk={oyunData.jokerRenk}
              disabled
            />
            <span className="text-slate-400 text-xs">Gösterge</span>
          </div>

          {/* Çöp */}
          <div className="flex flex-col items-center gap-2">
            {copTas ? (
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={coptenCek}
                className={`${benimSiram && !tasCekildi ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'}`}
              >
                <Tas
                  tas={copTas}
                  jokerSayi={oyunData.jokerSayi}
                  jokerRenk={oyunData.jokerRenk}
                  disabled={!benimSiram || tasCekildi}
                />
              </motion.div>
            ) : (
              <div className="w-12 h-16 rounded-lg border-2 border-dashed border-slate-600 flex items-center justify-center">
                <span className="text-slate-600 text-xs">-</span>
              </div>
            )}
            <span className="text-slate-400 text-xs">Çöp</span>
          </div>
        </div>

        {/* Mesaj */}
        <AnimatePresence>
          {mesaj && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="bg-amber-500/20 border border-amber-500/50 text-amber-300 text-sm px-4 py-2 rounded-xl"
            >
              {mesaj}
            </motion.div>
          )}
        </AnimatePresence>

        {/* El */}
        <div className="w-full">
          <div className="flex items-center justify-between mb-3 px-2">
            <div className="flex items-center gap-2">
              <span className="text-white font-semibold">{benimOyuncu?.isim || 'Sen'}</span>
              <span className="text-slate-400 text-sm">({el.length} taş)</span>
            </div>
            <div className="flex gap-2">
              {benimSiram && tasCekildi && (
                <motion.button
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  onClick={tasAt}
                  disabled={secili === null}
                  className={`px-4 py-2 rounded-xl font-bold text-sm transition-all
                    ${secili !== null
                      ? 'bg-red-500 hover:bg-red-400 text-white shadow-lg shadow-red-500/30'
                      : 'bg-slate-700 text-slate-500 cursor-not-allowed'
                    }`}
                >
                  Taş At
                </motion.button>
              )}
            </div>
          </div>

          {/* Taşlar */}
          <div className="bg-slate-800/60 rounded-2xl p-3 border border-slate-700">
            <div className="flex flex-wrap gap-2 justify-center">
              {siraliEl.map((tas) => (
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
          </div>
        </div>
      </div>
    </div>
  );
}

function OyuncuKarti({ oyuncu, aktif }) {
  return (
    <div className={`
      flex items-center gap-3 px-4 py-2 rounded-xl border transition-all
      ${aktif
        ? 'bg-green-500/20 border-green-500/50 shadow-lg shadow-green-500/20'
        : 'bg-slate-800/60 border-slate-700'
      }
    `}>
      <div className={`w-2 h-2 rounded-full ${aktif ? 'bg-green-400 animate-pulse' : 'bg-slate-500'}`} />
      <span className={`font-medium text-sm ${aktif ? 'text-green-300' : 'text-slate-300'}`}>
        {oyuncu.isim}
      </span>
      <span className="text-slate-500 text-xs">{oyuncu.elSayisi} taş</span>
    </div>
  );
}
