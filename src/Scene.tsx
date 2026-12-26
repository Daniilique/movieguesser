import type { ReactNode } from 'react'

/** Movie silhouettes, drawn on a 160 x 90 stage with the ground at the bottom edge. */
const scenes: Record<string, ReactNode> = {
  screenshot: <>
    <path d="M0 90V70h13v-9h15v13h9V58h5v-5h8v5h6v18h9v14zM160 90V66h-9v-8h-14v14h-8v-8h-10v26z" />
    <path d="M78 90V66h4V54h30v12h4v24z" />
    <path d="M79 31c1-10 9-14 18-14s17 4 18 14c1 11-6 20-8 27H87c-2-7-9-16-8-27z" />
    <path d="M89 14c0-8 4-11 8-11s8 3 8 11c2 2 1 6-1 7-2 4-12 4-14 0-2-1-3-5-1-7z" />
    <g className="limb" strokeWidth="9.500"><path d="M83 27 68 21 65 8M111 27l12 12-6 16" /></g>
    <circle cx="65" cy="7" r="6.200" /><circle cx="117" cy="56" r="6" />
    <g className="limb" strokeWidth="9"><path d="M90 52l-7 6 3 8M104 52l6 6-2 8" /></g>
    <g transform="translate(34 20) rotate(8)"><path d="M-15 0c8-4 20-4 27-1l3 2-3 2c-8 2-18 2-27-1zM-17-7h4l3 8h-6z" /><g className="limb" strokeWidth="2.200"><path d="M-4-8H9M-4 7H9M-1-8V7M6-8V7M16-6V8" /></g></g>
  </>,
  cast: <>
    {/* the boss */}
    <g transform="translate(26 0)"><path d="M-10 24h20l1 2.500h-22zM-6.500 24c0-6 2-8 6.500-7 4.500-1 6.500 1 6.500 7z" /><circle cy="28" r="5.500" /><path d="M-10 36c5-3 15-3 20 0l2 27h-24z" /><g className="limb" strokeWidth="6.500"><path d="M-4 60-9 87M4 60l7 26" /></g><g className="limb" strokeWidth="5"><path d="M-9 39l-6 11 3 11M9 39l6 11-2 10" /></g></g>
    {/* the muscle */}
    <g transform="translate(62 0)"><circle cy="19" r="6" /><path d="M-15 32c6-7 24-7 30 0l-4 30h-22z" /><g className="limb" strokeWidth="8"><path d="M-5 60-8 86M5 60l8 25" /></g><g className="limb" strokeWidth="7"><path d="M-13 34l-5 13 3 13M13 34l6 12-3 13" /></g></g>
    {/* the brains */}
    <g transform="translate(98 0)"><circle cy="29" r="5.500" /><path d="M-6 27c0-7 12-8 12 0 5 2 7 8 11 9-6 3-10 0-12-4z" /><path d="M-7 37c4-2 10-2 14 0l-1 13 6 20h-24l6-20z" /><g className="limb" strokeWidth="4.500"><path d="M-3 68-7 87M4 68l6 18" /></g><g className="limb" strokeWidth="4"><path d="M-6 39l-8 9 7 7M6 39l7 10-1 10" /></g></g>
    {/* the driver, with the bag */}
    <g transform="translate(133 0)"><circle cy="26" r="5.500" /><path d="M-6 24c0-6 11-7 12-1l5 1.500-1 1.500H-6z" /><path d="M-9 34c5-3 13-3 18 0l1 28h-20z" /><g className="limb" strokeWidth="6.500"><path d="M-4 60-8 87M4 60l7 26" /></g><g className="limb" strokeWidth="5"><path d="M-8 37l-7 11 4 9M8 37l7 12v10" /></g><path d="M8 60h15l2 12H6z" /></g>
  </>,
  soundtrack: <>
    <path d="M66 88c17-7 25-36 60-58-9 17-11 38-2 58z" />
    <path d="M140 88c6-3 9-10 17-15-3 5-3 10-1 15z" />
    <g><circle cx="29" cy="69" r="6" /><path d="M20 90c0-9 3-14 9-14s9 5 9 14z" /><g className="limb" strokeWidth="4.500"><path d="M22 81 13 68l3-13M36 81l9-12-2-13" /></g></g>
    <path d="M0 90v-7q8-7 16 0t16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0v7z" />
  </>,
  quote: <>
    <path className="glow" d="M53 21h23l27 69H26z" />
    <path d="M37 90v-3h4l1.500-68h3L47 87h4v3zM42.500 21C42 9 54 6 63 9l-1 3c-8-3-16 0-16 9z" />
    <path d="M56 12h17l4 9H52z" />
    <g transform="translate(86 0)"><path d="M-15 31c8 3 22 3 31-1l1 2.500c-9 5-25 5-32 1zM-9 31c0-9 3-13 9-11 6-2 10 2 10 10z" /><path d="M-6 33h13l1 5-3 7h-8z" /><path d="M-15 48c5-5 10-6 15-6s11 1 15 6l1 16 5 20c-12 4-30 4-41 0l5-20z" /><path d="M-9 82h6v8h-10zM3 82h6l5 8H3zM-10 45l5-7 4 6zM10 45l-4-7-5 6z" /></g>
  </>,
  moviedle: <>
    <path d="M64 13c1-9 9-12 16-12s15 3 16 12z" />
    <path d="M40 20c4-6 20-9 40-9s36 3 40 9c-4 6-20 9-40 9s-36-3-40-9z" />
    <path d="M58 26h6l-2 6h-6zM77 28h6v6h-6zM96 26h6l2 6h-6z" />
    <path className="glow" d="M62 30h36l22 60H40z" />
    <g transform="translate(79 60) rotate(-13)"><path d="M-17-7c8-3 23-3 31 0 4 2 4 11 0 14h-29c-5-2-6-11-2-14z" /><path d="M11-10c4-4 10-4 12-1l5 7c1 4-3 6-6 5l-9 1z" /><path d="M12-10l-3-5 5 2zM20-11l3-5 1 5z" /><path d="M-6 6h9l-2 5h-5z" /><g className="limb" strokeWidth="3.500"><path d="M-14 5l-4 12M-9 6l1 12M8 6l-1 12M12 5l5 10" /></g><g className="limb" strokeWidth="1.800"><path d="M-18-5c-6 0-6 8-9 9" /></g></g>
    <path d="M0 90c4-8 10-10 17-7 5-6 14-4 17 7zM126 90c3-9 11-11 17-6 6-4 13-2 17 6z" />
  </>,
}

export const Scene = ({ id }: { id: string }) => <svg className="scene" viewBox="0 0 160 90" aria-hidden="true">{scenes[id]}</svg>
export const SCENES = Object.keys(scenes)
