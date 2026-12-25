// Illustration-only paths in local coordinates. No data is encoded in the silhouette.
export function phoenix(){
  const quills=Array.from({length:9},(_,i)=>`
    <g transform="rotate(${i*9-33} -52 18)">
      <path d="M-46 28Q-100 -22 -82 -161Q-37 -100 -46 28Z" fill="${i%2?'#26685d':'#185549'}" stroke="#d9c18b" stroke-width="1.6"/>
      <path d="M-49 18Q-76 -59 -78 -140M-62 -33l-15 -20M-66 -56l-14 -18M-70 -78l-10 -14M-66 -59l7 -20" fill="none" stroke="#d9c18b"/>
    </g>`).join('')
  return `<g transform="translate(465 617) scale(.94)">
    <circle r="181" fill="#e8dfc9" stroke="#aa8a55"/>
    <circle r="172" fill="none" stroke="#aa8a55"/>
    <circle cx="36" cy="-30" r="117" fill="#c85a36"/>
    <g transform="rotate(-13)">${quills}</g>
    <g stroke="#e4ca93" stroke-width="2" stroke-linejoin="round">
      <path fill="#174f49" d="M53 22C28 118 -108 74 -127 17C-143 118 6 157 99 70Q137 30 116 -7C181 89 44 165 -35 145Q79 190 150 75C125 188 -45 221 -137 79Q-94 186 58 176C-128 213 -215 37 -115 -13Z"/>
      <path fill="#33796c" d="M-32 34Q-12 123 103 67Q51 137 -66 80Q2 144 101 105Q-21 194 -122 44L-104 -2Z"/>
      <path fill="#f1e5c8" d="M-110 -29C-77 -22 -21 -4 10 -27C38 -49 2 -89 37 -111Q63 -127 82 -103L103 -93L80 -89Q44 -87 63 -45C97 18 47 69 -19 69Q-90 68 -110 -29Z"/>
      <path fill="#164c45" d="M-121 -87Q-77 -23 -16 -17Q11 -8 40 27Q-89 77 -121 -87Z"/>
      <path fill="#f0c877" d="M73 -102Q101 -105 112 -87L79 -89Z"/>
      <path fill="#a53c28" d="M79 -106Q60 -139 21 -127Q-2 -121 -19 -151Q-20 -115 34 -118Q-3 -109 -16 -81Q19 -110 51 -109Z"/>
    </g>
    <path d="M-111 -59Q-61 -2 10 6M-99 -32Q-52 13 12 14M-82 -9Q-43 22 20 23M-33 84Q-84 74 -111 30M72 11Q118 100 -2 122M126 66Q84 149 -19 141M35 -86Q16 -48 49 -9" stroke="#dab470" stroke-width="2" fill="none"/>
    <path d="M46 -98Q60 -108 75 -98Q60 -88 46 -98" fill="#153e38"/><circle cx="62" cy="-99" r="2.6" fill="#fdf0bc"/>
    <path d="M-34 36Q-52 79 9 72Q46 69 22 43Q39 82 -34 36" fill="#ca5233"/>
  </g>`
}
export function glyph(i,x,y){
  const marks=[
    'M-32 14L-24 -9L-4 -13L14 -8L22 -26L34 -19L26 -6L14 -4L12 18L5 18L3 0L-13 2L-20 18L-26 18L-23 1M-24 -9Q-42 -26 -34 -32',
    'M0 25Q-20 14 -18 -4L-28 -26L-8 -15H8L28 -26L18 -4Q20 14 0 25ZM-12 -4L-4 2M12 -4L4 2M-4 12H4L0 16Z',
    'M-32 0Q0 -34 32 0Q0 34 -32 0ZM-10 0A10 10 0 1 0 10 0A10 10 0 1 0 -10 0M-22 -20L-27 -27M0 -24V-32M22 -20L27 -27',
    'M-21 25Q-27 -10 27 -27Q24 14 -21 25ZM-27 32L17 -17M-11 14L-9 -3M-2 5L2 -12M-2 5L15 2M-10 14L5 11',
    'M-27 23C25 27 44 -9 17 -22C-13 -37 -34 -2 -11 6C13 14 24 -15 3 -13C-9 -11 -7 -1 0 -2M-27 23Q-1 17 -1 7',
    'M-33 -15Q-17 -44 0 -15Q17 -44 33 -15M-33 2Q-17 -26 0 2Q17 -26 33 2M-33 19Q-17 -10 0 19Q17 -10 33 19M-33 -15V19M33 -15V19'
  ]
  return '<path transform="translate('+x+' '+y+')" d="'+marks[i]+'" stroke="#225b52" stroke-width="3" fill="none"/>'
}

export function bamboo(){
  const leaves=Array.from({length:16},(_,i)=>{
    const x=1120+18*i,y=308-.18*(x-1120)-.00046*(x-1120)**2
    const d=i%2?-1:1
    return '<path transform="translate('+x+' '+y+') rotate('+(d*(i%3*13+21)-21)+')" d="M0 0 Q30 -13 83 -8 Q43 10 0 0" fill="'+(i%3?'#305f4b':'#65896d')+'"/>'
  }).join('')
  return '<path d="M1070 318 Q1292 280 1442 204" stroke="#235244" stroke-width="4" fill="none"/>'+leaves
}
