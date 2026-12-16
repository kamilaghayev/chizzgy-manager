import mascotBlue from '@/features/auth/assets/mascot-blue.webp'
import mascotGreen from '@/features/auth/assets/mascot-green.webp'
import mascotOrange from '@/features/auth/assets/mascot-orange.webp'
import mascotPink from '@/features/auth/assets/mascot-pink.webp'
import mascotPurple from '@/features/auth/assets/mascot-purple.webp'

const MASCOTS = [
  { id: 'blue', src: mascotBlue, className: 'auth-squad-slot auth-squad-mascot--blue' },
  { id: 'green', src: mascotGreen, className: 'auth-squad-slot auth-squad-mascot--green' },
  { id: 'orange', src: mascotOrange, className: 'auth-squad-slot auth-squad-mascot--orange' },
  { id: 'pink', src: mascotPink, className: 'auth-squad-slot auth-squad-mascot--pink' },
  { id: 'purple', src: mascotPurple, className: 'auth-squad-slot auth-squad-mascot--purple' },
] as const

/** Chizzgy mascot squad perched on the right of the auth card header, popping up front-to-back. */
export function AuthMascots() {
  return (
    <div aria-hidden="true" className="auth-squad pointer-events-none select-none">
      {MASCOTS.map((mascot) => (
        <div key={mascot.id} className={mascot.className}>
          <img
            src={mascot.src}
            alt=""
            decoding="async"
            draggable={false}
            className="auth-squad-img"
          />
        </div>
      ))}
    </div>
  )
}
