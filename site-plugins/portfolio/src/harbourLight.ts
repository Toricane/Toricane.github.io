const rad = Math.PI / 180
const latitude = 49.28 * rad
const longitude = -123.12

export function smooth(value: number) {
  const t = Math.min(1, Math.max(0, value))
  return t * t * (3 - 2 * t)
}

export function mix(a: string, b: string, t: number) {
  const from = parseInt(a.slice(1), 16),
    to = parseInt(b.slice(1), 16)
  return (
    "#" +
    [16, 8, 0]
      .map((shift) =>
        Math.round(((from >> shift) & 255) * (1 - t) + ((to >> shift) & 255) * t)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  )
}

// Approximate solar elevation at False Creek. UTC and longitude make the light
// independent of the viewer's time zone, clock changes and daylight saving.
export function harbourLight(now: number) {
  const days = now / 86400000
  const orbit = ((days - 10957.5) * 2 * Math.PI) / 365.2422
  const declination = -23.44 * rad * Math.cos(orbit + 10 * rad)
  const b = orbit - 81 * rad
  const equation = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b)
  const angle = ((days % 1) * 360 + longitude + equation / 4 - 180) * rad
  const elevation =
    Math.asin(
      Math.sin(latitude) * Math.sin(declination) +
        Math.cos(latitude) * Math.cos(declination) * Math.cos(angle),
    ) / rad

  const daylight = smooth((elevation + 7) / 20)
  const amber = smooth((elevation + 10) / 10) * smooth((19 - elevation) / 17)
  const night = 1 - smooth((elevation + 15) / 14)
  const warm = smooth((Math.sin(orbit - 104 * rad) + 1) / 2)
  const spring = Math.pow((1 + Math.cos(orbit - 97 * rad)) / 2, 22)
  const autumn = Math.pow((1 + Math.cos(orbit - 291 * rad)) / 2, 14)
  // Blend neighbouring palettes around mid-January, April, July and October.
  const phase = ((((orbit - 10 * rad) / (Math.PI / 2)) % 4) + 4) % 4
  const index = Math.floor(phase)
  const progress = smooth(phase - index)
  const season = (...colors: [string, string, string, string]) =>
    mix(colors[index], colors[(index + 1) % 4], progress)
  const winter = index === 0 ? 1 - progress : index === 3 ? progress : 0
  const summer = index === 2 ? 1 - progress : index === 1 ? progress : 0
  const snow = (1 - smooth((warm - 0.12) / 0.74)) * (0.45 + 0.55 * winter)
  // Each channel passes continuously through blue hour, low sun and clear daylight.
  const shade = (midnight: string, day: string, dusk: string) =>
    mix(mix(midnight, day, daylight), dusk, amber)
  const sky = [
    shade(
      season("#0c203d", "#23163f", "#061334", "#24162f"),
      season("#8198bc", "#a995e4", "#299bfa", "#efa166"),
      "#403c76",
    ),
    shade(
      season("#284665", "#473368", "#103973", "#4b2b4b"),
      season("#ccdbe8", "#ffd9e5", "#8ee6ff", "#ffdf97"),
      "#966598",
    ),
    shade(
      season("#7397b1", "#aa6a95", "#387591", "#bd625b"),
      season("#f7ffff", "#fff0ec", "#d9fff3", "#fff3d7"),
      mix("#ff9565", "#ffb08e", smooth(0.5 - Math.sin(angle))),
    ),
    shade("#e58776", "#fff2ce", "#ffe493"),
  ]
  const leaves = mix(mix(mix("#595647", "#4e9549", warm), "#ffadc3", spring), "#e16327", autumn)
  return {
    sky,
    season,
    winter,
    summer,
    spring,
    autumn,
    daylight,
    amber,
    night,
    snow,
    leaves,
    shade,
    elevation,

    // Seen looking north, the morning glow is on the right.
    sunX: 0.5 + 0.418 * Math.sin(-angle),
    moonX: 0.5 + 0.41 * Math.sin(angle),
    moonHeight: Math.max(0, -elevation) / 75,
  }
}
