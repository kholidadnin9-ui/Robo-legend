const top = `M0 0H98L116 18V62L100 78H88L120 118H76L44 79H37V118H0Z M37 30V51H76L80 47V34L76 30Z
M142 0H221L240 19V99L221 118H142L123 99V19Z M165 31L160 36V82L165 87H198L203 82V36L198 31Z
M248 0H344L362 18V47L350 58L364 71V100L346 118H248Z M284 28V46H322L326 42V32L322 28Z M284 70V90H324L328 86V74L324 70Z
M390 0H469L488 19V99L469 118H390L371 99V19Z M413 31L408 36V82L413 87H446L451 82V36L446 31Z
M493 0H611L604 33H569V118H532V33H493Z`

const lower = `M0 0H34V80H92L86 109H0Z
M97 0H196L191 28H131V41H186V66H131V81H196L190 109H97Z
M221 0H310L304 28H240L236 32V78L240 82H275V67H252V44H309V109H220L202 91V19Z
M316 0H415L410 28H350V41H405V66H350V81H415L409 109H316Z
M421 0H456L498 53V0H531V109H498L454 55V109H421Z
M539 0H625L646 21V88L625 109H539Z M573 29V80H606L612 74V35L606 29Z
M671 0H756L750 28H691L687 32V38L690 41H736L754 59V90L735 109H650L656 81H716L720 77V70L716 66H670L653 49V18Z`

const wings = 'M-78 2H-10V20H-56Z M-57 29H-10V46H-36Z M-35 55H-10V72H-15Z M626 2H693L669 20H622Z M620 29H660L639 46H616Z M614 55H630L610 72Z'

export function Wordmark() {
  return (
    <h1 className="wordmark" aria-label="Robot Legends: Battle Arena">
      <svg viewBox="0 0 790 328" aria-hidden="true">
        <defs>
          <linearGradient id="titanium" x2="0" y2="1">
            <stop stopColor="#fff" /><stop offset=".34" stopColor="#f7fbff" />
            <stop offset=".52" stopColor="#ecf2fa" /><stop offset=".54" stopColor="#d7e0ea" />
            <stop offset=".93" stopColor="#acbdd1" /><stop offset="1" stopColor="#e0e9fc" />
          </linearGradient>
          <linearGradient id="gold" x2="0" y2="1">
            <stop stopColor="#fff0a2" /><stop offset=".06" stopColor="#ffdc57" />
            <stop offset=".49" stopColor="#ffbf17" /><stop offset=".52" stopColor="#ffb309" />
            <stop offset=".93" stopColor="#f49306" /><stop offset="1" stopColor="#ffba23" />
          </linearGradient>
          <linearGradient id="bevel" x2="0" y2="1">
            <stop stopColor="#fff"/><stop offset=".48" stopColor="#f0f8ff"/><stop offset=".98" stopColor="#526987"/>
          </linearGradient>
          <linearGradient id="gilt" x2="0" y2="1">
            <stop stopColor="#fff7c0"/><stop offset=".68" stopColor="#ffc943"/><stop offset="1" stopColor="#cb6403"/>
          </linearGradient>
          <pattern id="steel" patternUnits="userSpaceOnUse" width="173" height="95">
            <path fill="#251304" fillOpacity=".3" d="m4 17 8-7 1 2-4 1zm135 42 25-14-12 8-5 1zm-9 7h2l-9 5zm-38-43 40-18-32 15-5 1-15 8zm-25-2-3 4h-6zM0 73l42-19-5 4-2-1zM64 86l4 1-19 4zM80 45h2v2h-2zm42-32h3v2h-3zM27 80l1-3 5-1z"/>
            <path fill="#fff" fillOpacity=".54" d="m2 73 33-15-28 14zm62-39 35-14-7 4-4 1zm13 14 22-8-2 2zM147 55l17-9-11 7zM25 82l12-7-6 5z"/>
          </pattern>
          <path id="robot" d={top} fillRule="evenodd" />
          <path id="legends" d={lower} fillRule="evenodd" />
        </defs>
        <g transform="translate(103 10) skewX(-12)" strokeLinejoin="bevel">
          <path d={wings} fill="#375b83" transform="translate(0 4)"/>
          <path d={wings} fill="url(#titanium)" />
          <use href="#robot" y="5" stroke="#050e20" strokeWidth="13"/>
          <use href="#robot" y="5" stroke="#435673" strokeWidth="4"/>
          <use href="#robot" y="1" fill="url(#titanium)" stroke="url(#bevel)" strokeWidth="4"/>
          <use href="#robot" fill="url(#steel)"/>
        </g>
        <g transform="translate(29 145) skewX(-12)" strokeLinejoin="bevel">
          <use href="#legends" y="6" stroke="#100f1d" strokeWidth="13"/>
          <use href="#legends" y="6" stroke="#8d3e06" strokeWidth="4" />
          <use href="#legends" y="1" fill="url(#gold)" stroke="url(#gilt)" strokeWidth="4"/>
          <use href="#legends" fill="url(#steel)"/>
        </g>
        <g fill="#ffbc21">
          <path d="M22 291H142L136 302H64Z M148 291H158L152 302H142Z M768 291H650L644 302H726Z M644 291H634L628 302H638Z" />
        </g>
        <text x="398" y="310" textAnchor="middle" textLength="441" lengthAdjust="spacingAndGlyphs" fontFamily="Orbitron,sans-serif" letterSpacing="9" fontWeight="800" fontSize="35" fill="#fff">BATTLE ARENA</text>
      </svg>
      <i className="gleam" />
    </h1>
  )
}