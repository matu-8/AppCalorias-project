import { RegistroEntrada, type Rol, type Usuario } from '@appcalorias/shared';
import { useMutation } from '@tanstack/react-query';
import { useRef, useState, type ComponentRef } from 'react';
import { View, type TextInput } from 'react-native';
import { registrar } from '../../api/auth.ts';
import { BotonPrincipal, Enlace } from '../../components/Botones.tsx';
import { Campo } from '../../components/Campo.tsx';
import { Texto } from '../../components/Texto.tsx';
import { aErrorApi } from '../../lib/errores.ts';
import { ItemAnimado } from './ItemAnimado.tsx';
import { SelectorTipo } from './SelectorTipo.tsx';
import { useDisponibilidad } from './useDisponibilidad.ts';
import { estadoRegistro, type ValoresRegistro } from './validacion.ts';

export interface FormularioRegistroProps {
  visible: boolean;
  onIrALogin: () => void;
  onSesionIniciada: (usuario: Usuario) => void;
}

const VALORES_INICIALES: ValoresRegistro = { role: 'alumno', firstname: '', lastname: '', username: '', email: '', password: '' };

export function FormularioRegistro({ visible, onIrALogin, onSesionIniciada }: FormularioRegistroProps) {
  const [valores, setValores] = useState(VALORES_INICIALES);
  const [intentado, setIntentado] = useState(false);
  const [erroresServidor, setErroresServidor] = useState<Record<string, string[]>>({});
  const refs = {
    lastname: useRef<ComponentRef<typeof TextInput>>(null),
    username: useRef<ComponentRef<typeof TextInput>>(null),
    email: useRef<ComponentRef<typeof TextInput>>(null),
    password: useRef<ComponentRef<typeof TextInput>>(null),
  };

  const disponibilidad = {
    username: useDisponibilidad('username', valores.username),
    email: useDisponibilidad('email', valores.email),
  };
  const estado = estadoRegistro(valores, intentado, disponibilidad, erroresServidor);

  const alta = useMutation({
    mutationFn: (datos: RegistroEntrada) => registrar(datos),
    onSuccess: onSesionIniciada,
    onError: (error) => setErroresServidor(aErrorApi(error).campos),
  });
  const errorGeneral = alta.error && Object.keys(aErrorApi(alta.error).campos).length === 0 ? aErrorApi(alta.error).message : undefined;

  function cambiar<K extends keyof ValoresRegistro>(campo: K, valor: ValoresRegistro[K]) {
    setValores((v) => ({ ...v, [campo]: valor }));
    if (erroresServidor[campo]) setErroresServidor(({ [campo]: _, ...resto }) => resto);
    if (alta.error) alta.reset();
  }

  function enviar() {
    setIntentado(true);
    const datos = RegistroEntrada.safeParse(valores);
    if (!estado.listo || !datos.success || alta.isPending) return;
    alta.mutate(datos.data);
  }

  return (
    <View className="gap-3.5">
      <ItemAnimado visible={visible} indice={0}>
        <Texto peso={700} accessibilityRole="header" className="text-[28px] leading-[34px] tracking-tight">
          Crear cuenta
        </Texto>
      </ItemAnimado>
      <ItemAnimado visible={visible} indice={1}>
        <SelectorTipo valor={valores.role} onCambio={(rol: Rol) => cambiar('role', rol)} />
      </ItemAnimado>
      <ItemAnimado visible={visible} indice={2}>
        <View className="flex-row gap-2.5">
          <View className="min-w-0 flex-1">
            <Campo
              id="registro-nombre"
              etiqueta="Nombre"
              placeholder="Juan"
              value={valores.firstname}
              onChangeText={(v) => cambiar('firstname', v)}
              ayuda={estado.firstname.ayuda}
              ayudaEsError={estado.firstname.esError}
              correcto={estado.firstname.correcto}
              autoComplete="given-name"
              textContentType="givenName"
              autoCapitalize="words"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => refs.lastname.current?.focus()}
            />
          </View>
          <View className="min-w-0 flex-1">
            <Campo
              ref={refs.lastname}
              id="registro-apellido"
              etiqueta="Apellido"
              placeholder="Pérez"
              value={valores.lastname}
              onChangeText={(v) => cambiar('lastname', v)}
              ayuda={estado.lastname.ayuda}
              ayudaEsError={estado.lastname.esError}
              correcto={estado.lastname.correcto}
              autoComplete="family-name"
              textContentType="familyName"
              autoCapitalize="words"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => refs.username.current?.focus()}
            />
          </View>
        </View>
      </ItemAnimado>
      <ItemAnimado visible={visible} indice={3}>
        <Campo
          ref={refs.username}
          id="registro-usuario"
          etiqueta="Nombre de usuario"
          placeholder="tu_usuario"
          value={valores.username}
          onChangeText={(v) => cambiar('username', v)}
          ayuda={estado.username.ayuda}
          ayudaEsError={estado.username.esError}
          correcto={estado.username.correcto}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username-new"
          textContentType="username"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => refs.email.current?.focus()}
        />
      </ItemAnimado>
      <ItemAnimado visible={visible} indice={4}>
        <Campo
          ref={refs.email}
          id="registro-email"
          etiqueta="Email"
          placeholder="tu@email.com"
          value={valores.email}
          onChangeText={(v) => cambiar('email', v)}
          ayuda={estado.email.ayuda}
          ayudaEsError={estado.email.esError}
          correcto={estado.email.correcto}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => refs.password.current?.focus()}
        />
      </ItemAnimado>
      <ItemAnimado visible={visible} indice={5}>
        <Campo
          ref={refs.password}
          id="registro-contrasena"
          etiqueta="Contraseña"
          placeholder="••••••••"
          value={valores.password}
          onChangeText={(v) => cambiar('password', v)}
          ayuda={errorGeneral ?? estado.password.ayuda}
          ayudaEsError={Boolean(errorGeneral) || estado.password.esError}
          correcto={estado.password.correcto}
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="go"
          onSubmitEditing={enviar}
        />
      </ItemAnimado>
      <ItemAnimado visible={visible} indice={6}>
        <BotonPrincipal testID="registro-enviar" texto={alta.isPending ? 'Creando cuenta…' : 'Crear cuenta'} cargando={alta.isPending} onPress={enviar} />
      </ItemAnimado>
      <ItemAnimado visible={visible} indice={7}>
        <View className="flex-row items-center justify-center gap-1">
          <Texto className="text-[15px] leading-[18px]">¿Ya tenés cuenta?</Texto>
          <Enlace testID="ir-a-login" texto="Ingresá" onPress={onIrALogin} />
        </View>
      </ItemAnimado>
    </View>
  );
}
