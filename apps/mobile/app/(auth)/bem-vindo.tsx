import { useRef, useState } from 'react';
import { FlatList, Pressable, Text, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../src/lib/auth';
import { Button, Txt } from '../../src/components/ui';
import { colors, fonts } from '../../src/theme';

/**
 * Boas-vindas em 3 telas (padrão Strava / Nike Run Club): cada tela vende um benefício,
 * os botões de conta ficam sempre visíveis embaixo.
 */
const SLIDES = [
  {
    emoji: '🏃‍♀️🚴‍♂️🥾',
    title: 'Ache sua turma pra treinar',
    text: 'Grupos de corrida, pedal, trilha, beach tennis e mais 25 modalidades perto de você.',
    bg: [colors.quadra, colors.quadraEscuro] as const,
  },
  {
    emoji: '📍🗓️',
    title: 'Saiba onde e quando',
    text: 'Ponto de encontro no mapa, horário fixo, ritmo do grupo e quem já confirmou.',
    bg: ['#1f2427', '#2c3338'] as const,
  },
  {
    emoji: '🔥🏆',
    title: 'Treine junto, evolua junto',
    text: 'Confirme presença, mantenha a sequência e mostre seus recordes no seu perfil.',
    bg: ['#0b8457', '#1f2427'] as const,
  },
];

export default function BemVindo() {
  const { width } = useWindowDimensions();
  const { setGuest } = useAuth();
  const [index, setIndex] = useState(0);
  const [height, setHeight] = useState(0);
  const list = useRef<FlatList>(null);

  function onScroll(e: NativeSyntheticEvent<NativeScrollEvent>) {
    setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.asfalto }}>
      <View style={{ flex: 1 }} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      <FlatList
        ref={list}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScroll}
        keyExtractor={(s) => s.title}
        renderItem={({ item }) => (
          <LinearGradient colors={item.bg} style={{ width, height: height || undefined, paddingHorizontal: 28, justifyContent: 'center' }}>
            <SafeAreaView edges={['top']} style={{ gap: 18 }}>
              <Text style={{ fontFamily: fonts.displayHeavy, fontSize: 30, color: '#fff' }}>
                Partiu<Text style={{ color: colors.faixa }}>.</Text>
              </Text>
              <Text style={{ fontSize: 56 }}>{item.emoji}</Text>
              <Text accessibilityRole="header" style={{ fontFamily: fonts.displayHeavy, fontSize: 44, lineHeight: 44, color: '#fff' }}>
                {item.title}
              </Text>
              <Txt style={{ color: 'rgba(255,255,255,0.85)', fontSize: 18, lineHeight: 25 }}>{item.text}</Txt>
            </SafeAreaView>
          </LinearGradient>
        )}
      />
      </View>
      <SafeAreaView edges={['bottom']} style={{ backgroundColor: colors.papel, paddingHorizontal: 20, paddingTop: 16, gap: 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginBottom: 6 }} accessibilityLabel={`Tela ${index + 1} de ${SLIDES.length}`}>
          {SLIDES.map((_, i) => (
            <View key={i} style={{ width: i === index ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: i === index ? colors.quadra : colors.linha }} />
          ))}
        </View>
        <Button label="Criar conta grátis" onPress={() => router.push('/cadastro')} />
        <Button label="Já tenho conta" variant="outline" onPress={() => router.push('/entrar')} />
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setGuest(true);
            router.replace('/explorar');
          }}
          style={{ alignSelf: 'center', paddingVertical: 10 }}
        >
          <Txt muted weight="medium">
            Só quero dar uma olhada
          </Txt>
        </Pressable>
      </SafeAreaView>
    </View>
  );
}
