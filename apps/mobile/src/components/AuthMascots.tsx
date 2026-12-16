import { Image, type ImageProps } from 'expo-image'
import { useEffect, useRef } from 'react'
import { Animated, StyleSheet, View } from 'react-native'

const BASE_SIZE = 110

type SquadMascot = {
  id: string
  source: ImageProps['source']
  /** Yatay konum (negatif = sola, pozitif = saga) */
  x: number
  /** Dikey konum (negatif = asagi, pozitif = yukari) */
  y: number
  /** Boyut olcegi (1 = BASE_SIZE) */
  scale: number
  /** Dondurme acisi (orn. '0deg', '-8deg') */
  rotate: string
  /** Yatayda ters cevirme */
  flipX: boolean
  /** Katman sirasi (buyuk olan onde durur) */
  zIndex: number
  /** Giris animasyonu gecikmesi (ms) */
  delay: number
}

const MASCOTS: readonly SquadMascot[] = [
  { id: 'blue', source: require('../../assets/mascots/mascot-blue.webp'), x: -18, y: 15, scale: 1.2, rotate: '-2deg', flipX: true, zIndex: 1, delay: 590 },
  { id: 'green', source: require('../../assets/mascots/mascot-green.webp'), x: 48, y: 35, scale: 1.1, rotate: '-8deg', flipX: true, zIndex: 1, delay: 470 },
  { id: 'orange', source: require('../../assets/mascots/mascot-orange.webp'), x: -60, y: -22, scale: 1.14, rotate: '0deg', flipX: false, zIndex: 2, delay: 350 },
  { id: 'pink', source: require('../../assets/mascots/mascot-pink.webp'), x: 51, y: -8, scale: 1.12, rotate: '0deg', flipX: false, zIndex: 2, delay: 230 },
  { id: 'purple', source: require('../../assets/mascots/mascot-purple.webp'), x: 0, y: -11, scale: 1.14, rotate: '0deg', flipX: false, zIndex: 3, delay: 100 },
]

function PoppingMascot({ mascot }: { mascot: SquadMascot }) {
  const progress = useRef(new Animated.Value(0)).current

  useEffect(() => {
    progress.setValue(0)
    const animation = Animated.sequence([
      Animated.delay(mascot.delay),
      Animated.spring(progress, {
        toValue: 1,
        tension: 80,
        friction: 7,
        useNativeDriver: true,
      }),
    ])
    animation.start()
    return () => animation.stop()
  }, [mascot.delay, progress])

  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [BASE_SIZE * mascot.scale, -mascot.y] })
  const scaleY = progress.interpolate({ inputRange: [0, 1], outputRange: [mascot.scale * 0.76, mascot.scale] })
  const scaleX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [(mascot.flipX ? -1 : 1) * mascot.scale * 0.76, (mascot.flipX ? -1 : 1) * mascot.scale],
  })
  const opacity = progress.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, 1, 1] })

  return (
    <Animated.View
      style={[
        styles.mascot,
        {
          zIndex: mascot.zIndex,
          opacity,
          transform: [{ translateX: mascot.x }, { translateY }, { rotate: mascot.rotate }, { scaleX }, { scaleY }],
        },
      ]}
    >
      <Image source={mascot.source} contentFit="contain" style={styles.image} />
    </Animated.View>
  )
}

/** Chizzgy mascot squad perched on the right of the sign-in card header, popping up front-to-back. */
export function AuthMascots() {
  return (
    <View pointerEvents="none" style={styles.stage}>
      {MASCOTS.map((mascot) => (
        <PoppingMascot key={mascot.id} mascot={mascot} />
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  stage: {
    position: 'absolute',
    right: 2,
    bottom: 0,
    width: 188,
    height: 170,
    overflow: 'hidden',
  },
  mascot: {
    position: 'absolute',
    left: '50%',
    bottom: 0,
    width: BASE_SIZE,
    height: BASE_SIZE,
    marginLeft: -BASE_SIZE / 2,
  },
  image: {
    width: '100%',
    height: '100%',
  },
})
