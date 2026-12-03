import { useEffect, useRef } from 'react'
import { useAudioStore } from '../../store/audioStore'

const TRACK = `${import.meta.env.BASE_URL}audio/the-unresolved-tail.mp3`
const VOLUME = 0.35

/**
 * Looping background score. Browsers block audio until the player interacts
 * with the page, so playback starts on the first click or key press
 * (usually "Open the case file") and follows the mute toggle after that.
 */
export function BackgroundMusic() {
  const ref = useRef<HTMLAudioElement>(null)
  const muted = useAudioStore((s) => s.muted)

  useEffect(() => {
    const audio = ref.current
    if (!audio) return
    audio.volume = VOLUME
    if (muted) {
      audio.pause()
      return
    }

    const start = () => {
      audio.play().then(stopListening, () => {
        /* still blocked: wait for the next gesture */
      })
    }
    const stopListening = () => {
      window.removeEventListener('pointerdown', start)
      window.removeEventListener('keydown', start)
    }
    window.addEventListener('pointerdown', start)
    window.addEventListener('keydown', start)
    start() // works right away if the page already had a gesture (e.g. unmuting)
    return stopListening
  }, [muted])

  return <audio ref={ref} src={TRACK} loop preload="auto" aria-hidden="true" />
}
