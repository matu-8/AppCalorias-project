import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { sesion } from '../lib/sesion.ts';

/** Al abrir la app: con sesión guardada va al inicio; si no, al login. */
export default function Index() {
  const [destino, setDestino] = useState<'/inicio' | '/acceso' | null>(null);

  useEffect(() => {
    sesion
      .leer()
      .then((tokens) => setDestino(tokens ? '/inicio' : '/acceso'))
      .catch(() => setDestino('/acceso'));
  }, []);

  return destino ? <Redirect href={destino} /> : null;
}
