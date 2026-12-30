import React, { useState } from 'react';
import { Lock } from 'lucide-react';
import { sha256Simple } from '../utils/helpers';

export const PinLock: React.FC<{
  pinHash: string;
  projectTitle: string;
  onUnlock: () => void;
}> = ({ pinHash, projectTitle, onUnlock }) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const h = await sha256Simple(pin);
    if (h === pinHash) {
      setError('');
      onUnlock();
    } else {
      setError('PIN incorrecto. Volvé a intentar.');
      setPin('');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 paper-bg">
      <div className="card-paper max-w-sm w-full p-8 text-center">
        <div className="w-12 h-12 rounded-full bg-accent-soft text-accent flex items-center justify-center mx-auto mb-4">
          <Lock className="w-5 h-5" />
        </div>
        <h1 className="font-editorial text-3xl font-semibold text-ink">{projectTitle}</h1>
        <p className="text-sm text-muted mt-1 mb-6">Ingresá tu PIN privado para abrir tu cuaderno.</p>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="password"
            inputMode="numeric"
            autoFocus
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="••••"
            className="input-paper w-full text-center tracking-[0.4em] text-lg"
          />
          {error && <p className="text-xs text-danger">{error}</p>}
          <button type="submit" className="btn-primary w-full">
            Desbloquear
          </button>
        </form>
      </div>
    </div>
  );
};
