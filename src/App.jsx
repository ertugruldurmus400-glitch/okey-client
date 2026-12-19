import { useState, useEffect } from 'react';
import socket from './socket';
import Lobi from './components/Lobi';
import OyunEkrani from './components/OyunEkrani';
import OyunBitti from './components/OyunBitti';

export default function App() {
  const [ekran, setEkran] = useState('lobi'); // lobi | bekleme | oyun | bitti
  const [odaAdi, setOdaAdi] = useState('');
  const [isim, setIsim] = useState('');
  const [oyunData, setOyunData] = useState(null);
  const [bitisData, setBitisData] = useState(null);
  const [hata, setHata] = useState('');
  const [odaBilgisi, setOdaBilgisi] = useState(null);

  useEffect(() => {
    socket.connect();

    socket.on('oda_olusturuldu', ({ odaAdi }) => {
      setOdaAdi(odaAdi);
      setEkran('bekleme');
      setHata('');
    });

    socket.on('odaya_katilindi', ({ odaAdi }) => {
      setOdaAdi(odaAdi);
      setEkran('bekleme');
      setHata('');
    });

    socket.on('oda_guncellendi', (bilgi) => {
      setOdaBilgisi(bilgi);
    });

    socket.on('oyun_basladi', (data) => {
      setOyunData(data);
      setEkran('oyun');
      setBitisData(null);
    });

    socket.on('oyun_bitti', (data) => {
      setBitisData(data);
      setEkran('bitti');
    });

    socket.on('tekrar_bekleniyor', () => {
      setEkran('bekleme');
      setOyunData(null);
    });

    socket.on('oyuncu_ayrildi', ({ isim }) => {
      setHata(`${isim} oyundan ayrıldı.`);
      setEkran('bekleme');
    });

    socket.on('hata', ({ mesaj }) => {
      setHata(mesaj);
      setTimeout(() => setHata(''), 3000);
    });

    return () => {
      socket.off('oda_olusturuldu');
      socket.off('odaya_katilindi');
      socket.off('oda_guncellendi');
      socket.off('oyun_basladi');
      socket.off('oyun_bitti');
      socket.off('tekrar_bekleniyor');
      socket.off('oyuncu_ayrildi');
      socket.off('hata');
    };
  }, []);

  return (
    <div className="min-h-screen">
      {hata && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-red-500 text-white px-6 py-3 rounded-xl shadow-lg font-semibold">
          {hata}
        </div>
      )}

      {ekran === 'lobi' && (
        <Lobi
          isim={isim}
          setIsim={setIsim}
          setHata={setHata}
        />
      )}

      {ekran === 'bekleme' && (
        <BeklemeEkrani odaAdi={odaAdi} odaBilgisi={odaBilgisi} isim={isim} />
      )}

      {ekran === 'oyun' && oyunData && (
        <OyunEkrani
          oyunData={oyunData}
          socketId={socket.id}
          odaAdi={odaAdi}
        />
      )}

      {ekran === 'bitti' && bitisData && (
        <OyunBitti
          bitisData={bitisData}
          socketId={socket.id}
          onTekrar={() => socket.emit('tekrar_oyna')}
          onCikis={() => { setEkran('lobi'); setOyunData(null); setBitisData(null); }}
        />
      )}
    </div>
  );
}

function BeklemeEkrani({ odaAdi, odaBilgisi, isim }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="text-center">
        <div className="mb-8">
          <div className="text-6xl mb-4">🀱</div>
          <h1 className="text-3xl font-bold text-white mb-2">Oyuncular Bekleniyor</h1>
          <p className="text-slate-400">Arkadaşlarınla bu kodu paylaş:</p>
        </div>

        <div className="bg-slate-800 border-2 border-amber-500 rounded-2xl px-12 py-6 mb-8 inline-block">
          <p className="text-sm text-slate-400 mb-1">Oda Kodu</p>
          <p className="text-5xl font-black text-amber-400 tracking-widest">{odaAdi}</p>
        </div>

        {odaBilgisi && (
          <div className="space-y-3">
            <p className="text-slate-400 text-sm">
              {odaBilgisi.oyuncular.length} / {odaBilgisi.maxOyuncu} oyuncu
            </p>
            <div className="flex gap-3 justify-center flex-wrap">
              {odaBilgisi.oyuncular.map((o) => (
                <div key={o.id} className="bg-slate-700 rounded-xl px-4 py-2 flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-400"></div>
                  <span className="text-white font-medium">{o.isim}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-8 flex gap-2 justify-center">
          <div className="w-2 h-2 bg-amber-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
          <div className="w-2 h-2 bg-amber-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
          <div className="w-2 h-2 bg-amber-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
        </div>
      </div>
    </div>
  );
}
