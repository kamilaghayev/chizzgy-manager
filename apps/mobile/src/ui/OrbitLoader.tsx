import { useEffect, useRef } from 'react'
import { Animated, Easing } from 'react-native'
import { SvgXml } from 'react-native-svg'

import { useTheme } from '../theme'
import { logo } from './icons.gen'
import { useReduceMotion } from './useReduceMotion'

const CYCLE = 1600
const ease = Easing.bezier(0.42, 0, 0.58, 1)
const STEPS = 64
const INPUT = Array.from({ length: STEPS + 1 }, (_, step) => step / STEPS)

/** The web's `orbit-chase` keyframes: 0.3, up to 1 at 20%, back to 0.3 at 60%, then rest. */
function chase(at: number): number {
  if (at < 0.2) return 0.3 + 0.7 * ease(at / 0.2)
  if (at < 0.6) return 1 - 0.7 * ease((at - 0.2) / 0.4)
  return 0.3
}

/**
 * Chizzgy mark as a loader (the web's `OrbitLoader`): the glyph pulses while the app waits on the server.
 * The chase runs on the wall clock, so the next loader goes on where the last one was.
 */
export function OrbitLoader() {
  const { colors } = useTheme()
  const reduceMotion = useReduceMotion()
  const clock = useRef(new Animated.Value(0)).current
  const start = useRef((Date.now() % CYCLE) / CYCLE).current

  useEffect(() => {
    if (reduceMotion) return
    const loop = Animated.loop(Animated.timing(clock, { toValue: 1, duration: CYCLE, easing: Easing.linear, useNativeDriver: true }))
    loop.start()
    return () => loop.stop()
  }, [clock, reduceMotion])

  const phase = (at: number) => chase((((at + start) % 1) + 1) % 1)
  const opacity = reduceMotion ? phase(0) : clock.interpolate({ inputRange: INPUT, outputRange: INPUT.map(phase) })

  return (
    <Animated.View accessibilityRole="progressbar" accessibilityLabel="Loading" style={{ width: 66, height: 66, opacity }}>
      <SvgXml xml={logo} width={66} height={66} color={colors.foreground} />
    </Animated.View>
  )
}
