import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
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
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'linear-gradient(135deg, #0a0a1a 0%, #0d1b2a 50%, #0a1628 100%)',
    }}>
      <div style={{ textAlign: 'center', padding: 24 }}>
        <div style={{ marginBottom: 32 }}>
          <div style={{ fontSize: 64, marginBottom: 12 }}>🀱</div>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: '#fff', margin: '0 0 8px 0' }}>Oyuncular Bekleniyor</h1>
          <p style={{ color: '#64748b', fontSize: 15 }}>Arkadaşlarınla bu kodu paylaş</p>
        </div>

        <div style={{
          background: 'rgba(245,158,11,0.1)',
          border: '2px solid rgba(245,158,11,0.5)',
          borderRadius: 20, padding: '16px 48px', marginBottom: 32, display: 'inline-block',
        }}>
          <p style={{ color: '#94a3b8', fontSize: 12, marginBottom: 4, letterSpacing: 2 }}>ODA KODU</p>
          <p style={{ fontSize: 48, fontWeight: 900, color: '#fbbf24', letterSpacing: 10, fontFamily: 'monospace' }}>{odaAdi}</p>
        </div>

        {odaBilgisi && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
            <p style={{ color: '#64748b', fontSize: 14 }}>
              {odaBilgisi.oyuncular.length} / {odaBilgisi.maxOyuncu} oyuncu bağlandı
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
              {odaBilgisi.oyuncular.map((o) => (
                <div key={o.id} style={{
                  background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)',
                  borderRadius: 12, padding: '8px 16px', display: 'flex', alignItems: 'center', gap: 8,
                }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#22c55e', boxShadow: '0 0 8px #22c55e' }} />
                  <span style={{ color: '#86efac', fontWeight: 600 }}>{o.isim}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{ marginTop: 32, display: 'flex', gap: 8, justifyContent: 'center' }}>
          {[0, 1, 2].map(i => (
            <div
              key={i}
              style={{
                width: 8, height: 8, borderRadius: '50%', background: '#f59e0b',
                animation: `bounce 0.8s infinite`,
                animationDelay: `${i * 150}ms`,
              }}
            />
          ))}
        </div>
        <style>{`
          @keyframes bounce {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-8px); }
          }
        `}</style>
      </div>
    </div>
  );
}