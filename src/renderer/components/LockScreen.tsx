import { useState, type FormEvent } from 'react';
import { Lock } from 'lucide-react';

interface LockScreenProps {
  onUnlock: (pin: string) => Promise<boolean>;
}

export function LockScreen({ onUnlock }: LockScreenProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!pin.trim()) return;
    setChecking(true);
    setError(null);
    try {
      const ok = await onUnlock(pin);
      if (!ok) {
        setError('PIN hatalı. Tekrar deneyin.');
        setPin('');
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="lock-screen">
      <form className="lock-card" onSubmit={handleSubmit}>
        <div className="lock-icon-wrap">
          <Lock size={28} />
        </div>
        <h2>MasterProAdmin Kilitli</h2>
        <p>Devam etmek için PIN kodunuzu girin.</p>

        <input
          type="password"
          inputMode="numeric"
          maxLength={8}
          className="form-input lock-input"
          placeholder="••••"
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
          autoFocus
        />

        {error && <div className="form-error">{error}</div>}

        <button type="submit" className="btn-primary lock-submit" disabled={checking || pin.length < 4}>
          {checking ? 'Doğrulanıyor...' : 'Kilidi Aç'}
        </button>
      </form>
    </div>
  );
}
