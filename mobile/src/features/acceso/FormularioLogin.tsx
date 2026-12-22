import type { LoginEntrada, Usuario } from '@appcalorias/shared';
import { useMutation } from '@tanstack/react-query';
import { useRef, useState, type ComponentRef } from 'react';
import { View, type TextInput } from 'react-native';
import { iniciarSesion } from '../../api/auth.ts';
import { BotonPrincipal, Enlace } from '../../components/Botones.tsx';
import { Campo } from '../../components/Campo.tsx';
import { Texto } from '../../components/Texto.tsx';
import { aErrorApi } from '../../lib/errores.ts';
import { ItemAnimado } from './ItemAnimado.tsx';
import { estadoLogin } from './validacion.ts';

export interface FormularioLoginProps {
  /** Si este formulario es el que se ve (el otro está oculto mientras dura la animación). */
  visible: boolean;
  onIrARegistro: () => void;
  onSesionIniciada: (usuario: Usuario) => void;
}

export function FormularioLogin({ visible, onIrARegistro, onSesionIniciada }: FormularioLoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [intentado, setIntentado] = useState(false);
  const refContrasena = useRef<ComponentRef<typeof TextInput>>(null);

  const ingreso = useMutation({ mutationFn: (datos: LoginEntrada) => iniciarSesion(datos), onSuccess: onSesionIniciada });
  const estado = estadoLogin({ email, password }, intentado);
  // Error de la respuesta (credenciales, sin conexión): va debajo de la contraseña.
  const errorRespuesta = ingreso.error ? aErrorApi(ingreso.error).message : undefined;

  function enviar() {
    setIntentado(true);
    if (!estado.listo || ingreso.isPending) return;
    ingreso.mutate({ email: email.trim().toLowerCase(), password });
  }

  const alEscribir = (set: (v: string) => void) => (v: string) => {
    set(v);
    if (ingreso.error) ingreso.reset();
  };

  return (
    <View className="gap-3.5">
      <ItemAnimado visible={visible} indice={0}>
        <Texto peso={700} accessibilityRole="header" className="text-[28px] leading-[34px] tracking-tight">
          Bienvenido
        </Texto>
      </ItemAnimado>
      <ItemAnimado visible={visible} indice={1}>
        <Campo
          id="login-email"
          reservarAyuda={false}
          etiqueta="Email"
          placeholder="tu@email.com"
          value={email}
          onChangeText={alEscribir(setEmail)}
          ayuda={estado.email.ayuda}
          ayudaEsError={estado.email.esError}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => refContrasena.current?.focus()}
        />
      </ItemAnimado>
      <ItemAnimado visible={visible} indice={2}>
        <Campo
          ref={refContrasena}
          id="login-contrasena"
          reservarAyuda={false}
          etiqueta="Contraseña"
          placeholder="••••••••"
          value={password}
          onChangeText={alEscribir(setPassword)}
          ayuda={errorRespuesta ?? estado.password.ayuda}
          ayudaEsError={Boolean(errorRespuesta) || estado.password.esError}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={enviar}
        />
      </ItemAnimado>
      <ItemAnimado visible={visible} indice={3}>
        <BotonPrincipal testID="login-enviar" texto={ingreso.isPending ? 'Ingresando…' : 'Ingresar'} cargando={ingreso.isPending} onPress={enviar} />
      </ItemAnimado>
      <ItemAnimado visible={visible} indice={4}>
        <View className="flex-row items-center justify-center gap-1">
          <Texto className="text-[15px] leading-[18px]">¿No tenés cuenta?</Texto>
          <Enlace testID="ir-a-registro" texto="Registrate" onPress={onIrARegistro} />
        </View>
      </ItemAnimado>
    </View>
  );
}
