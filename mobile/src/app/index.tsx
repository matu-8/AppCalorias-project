import { KCAL_POR_KG } from '@appcalorias/shared';
import { StyleSheet, Text, View } from 'react-native';

// Pantalla provisoria hasta que se arme el login (issue #13).
export default function Index() {
  return (
    <View style={styles.container}>
      <Text>AppCalorias</Text>
      <Text>Constante compartida: {KCAL_POR_KG} kcal por kg</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
});
