// Run from the repo with node scripts/generate-jarvis-flow.mjs
// Source: https://github.com/Toricane/jarvis/tree/5b6644d50b2650d3344ea2ace66785984ffadced
// Keep the routes explicit so the figure has the same layout without Graphviz or a browser.
import { writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import sharp from "sharp"

const name = "jarvis-raspberry-pi-flow"
const svgPath = fileURLToPath(new URL(`../content/assets/${name}.svg`, import.meta.url))
const pngPath = join(tmpdir(), `${name}.png`)
const width = 2640
const height = 1650
const paper = "#f7fafc"
const navy = "#102b46"
const ink = "#2b4862"
const blue = "#104ead"
const teal = "#00665f"
const shapes = []
const wires = []
const labels = []
const nodes = new Map()
const escape = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")

function text(x, y, value, size = 24, color = navy, anchor = "middle", weight = 700) {
  labels.push(
    `<text x="${x}" y="${y + Math.round(size * 0.34)}" font-size="${size}" fill="${color}" text-anchor="${anchor}" font-weight="${weight}">${escape(value)}</text>`,
  )
}

function section(x, y, number, title) {
  text(x, y, number, 24, blue, "start")
  text(x + 50, y, title, 29, navy, "start")
}

function node(id, x, y, w, h) {
  nodes.set(id, { l: [x - w / 2, y], r: [x + w / 2, y], t: [x, y - h / 2], b: [x, y + h / 2] })
}

function box(id, x, y, w, title, detail, accent = false) {
  const h = detail ? 88 : 64
  node(id, x, y, w, h)
  shapes.push(
    `<rect id="${id}" x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="5" stroke="${accent ? teal : ink}" fill="${accent ? "#e1f4ef" : "white"}"/>`,
  )
  text(x, detail ? y - 15 : y, title, 24, accent ? teal : navy)
  if (detail) text(x, y + 16, detail, 22, ink, "middle", 400)
}

function decision(id, x, y, w, first, second) {
  const h = second ? 144 : 118
  node(id, x, y, w, h)
  shapes.push(
    `<path id="${id}" d="M${x - w / 2} ${y} L${x} ${y - h / 2} ${x + w / 2} ${y} ${x} ${y + h / 2} Z" fill="#e2edff" stroke="${blue}"/>`,
  )
  text(x, second ? y - 14 : y, first, 24, blue)
  if (second) text(x, y + 14, second, 24, blue)
}

// Matching circles keep the two return loops and the shared speech routine local.
function connector(id, x, y, letter) {
  node(id, x, y, 54, 54)
  shapes.push(`<circle id="${id}" cx="${x}" cy="${y}" r="27" fill="${navy}" stroke="none"/>`)
  text(x, y, letter, 26, "white")
}

function port(value) {
  if (Array.isArray(value)) return value
  const [id, side] = value.split(".")
  return nodes.get(id)[side]
}

// Only orthogonal segments are allowed. Junctions without an arrow end at a dot.
function route(from, to, via = [], color = ink, arrow = true) {
  const points = [port(from), ...via, port(to)]
  for (let i = 1; i < points.length; i++) {
    if (points[i][0] !== points[i - 1][0] && points[i][1] !== points[i - 1][1])
      throw new Error(`Diagonal in ${from} to ${to}`)
  }
  const end = arrow ? `marker-end="url(#${color === teal ? "return" : "arrow"})"` : ""
  wires.push(
    `<polyline points="${points.map((p) => p.join(",")).join(" ")}" stroke="${color}" ${end}/>`,
  )
}
function dot(x, y, color = ink) {
  wires.push(`<circle cx="${x}" cy="${y}" r="6" fill="${color}"/>`)
}
const label = (x, y, s) => text(x, y, s, 21, teal)

text(48, 57, "JARVIS", 48, navy, "start")
text(254, 59, "Raspberry Pi control flow", 36, ink, "start", 400)
text(1310, 60, "A   Wake loop      ·      B   Next chat turn      ·      C   Speech", 23, navy)
text(2592, 60, "Toricane/jarvis    /    5b6644d    /    28 Aug 2024", 24, ink, "end", 400)

// main.py:4-5,203-219 and button.py:21-65. The first release starts both
// loops. Later releases test running before testing either duration.
box("boot", 200, 186, 304, "Start on GPIO 2", "Press and release")
box("time", 626, 186, 344, "Time the next press", "Measure on release")
decision("running", 1040, 186, 350, "button.running", "set?")
decision("long", 1480, 186, 310, "> 2.5 s?")
decision("medium", 1900, 186, 310, "> 0.6 s?")
box("tap", 2360, 186, 434, "Set the tap flag", "Read by the wake loop", true)
box("stop", 1040, 350, 344, "Interrupt Azure", "Call stop_speaking()", true)
box("exit", 1480, 350, 364, "Send SIGINT", "Close camera and exit")
box("save", 1900, 350, 372, "Take a still", "Save a timestamped JPEG")
route("boot.r", "time.l")
dot(398, 186)
route("time.r", "running.l")
route("running.r", "long.l")
route("long.r", "medium.l")
route("medium.r", "tap.l")
label(1270, 163, "No")
label(1690, 163, "No")
label(2100, 163, "No")
for (const [id, target, x] of [
  ["running", "stop", 1040],
  ["long", "exit", 1480],
  ["medium", "save", 1900],
]) {
  route(id + ".b", target + ".t")
  label(x + 39, 284, "Yes")
}
route(
  "tap.b",
  "time.b",
  [
    [2360, 435],
    [626, 435],
  ],
  teal,
)
for (const [id, x] of [
  ["stop", 1040],
  ["save", 1900],
]) {
  route(id + ".b", [x, 435], [], teal, false)
  dot(x, 435, teal)
}
label(2210, 410, "Next press")
text(50, 315, "GPIO monitor", 28, teal, "start")
text(50, 352, "Runs alongside the", 23, ink, "start", 400)
text(50, 382, "microphone loop.", 23, ink, "start", 400)

// voice.py:52-98, webcam.py:36-46 and superfastconvo.py:30-56,119-149.
section(48, 504, "01", "Wake and listen")
box("wake", 326, 610, 390, "Wait for a tap or “Jarvis”", "Clear tap or detect via Porcupine")
box("photo", 326, 742, 398, "Play cue and take a photo", "Picamera2 · 2304 × 1296")
box("stt", 326, 860, 398, "Transcribe one utterance", "Azure Speech")
decision("heard", 326, 1000, 352, "Got text?")
decision("mode", 326, 1170, 432, "Conversation", "request?")
box("chat", 326, 1320, 392, "Start a new chat", "Seed the system prompt")
box("turn", 326, 1440, 392, "Listen again with Azure", "Retry after 1 s if no speech")
box("history", 326, 1560, 420, "Append the user’s words", "Send history to Llama 3 on Groq")
connector("listen", 56, 610, "A")
connector("next", 72, 1440, "B")
connector("chatSpeech", 590, 1560, "C")
route([398, 186], "wake.r", [
  [398, 430],
  [572, 430],
  [572, 610],
])
route("listen.r", "wake.l")
route("wake.b", "photo.t")
route("photo.b", "stt.t")
route("stt.b", "heard.t")
route("heard.l", [101, 610], [[101, 1000]], teal, false)
dot(101, 610, teal)
label(53, 940, "Timeout")
label(53, 971, "or error")
route("heard.b", "mode.t")
label(366, 1079, "Yes")
route("mode.b", "chat.t")
label(366, 1257, "Yes")
route("chat.b", "turn.t")
route("next.r", "turn.l")
route(
  "turn.r",
  [455, 1396],
  [
    [573, 1440],
    [573, 1375],
    [455, 1375],
  ],
  teal,
)
route("turn.b", "history.t")
route("history.r", "chatSpeech.l")

// main.py:71-128 and ai.py:115-135,181-231. "Yes" to to_search means
// the model CAN answer without results. Both Gemini call sites retry.
section(683, 504, "02", "Single question")
box("check", 965, 610, 446, "Ask Gemini 1.5 Flash", "Send the question and photo")
decision("relevant", 965, 779, 420, "Is the photo", "relevant?")
box("gemini", 811, 948, 282, "Gemini 1.5 Flash", "Keep the photo")
box("groq", 1120, 948, 284, "Llama 3 70B", "Text only · Groq")
decision("enough", 965, 1116, 448, "Can it answer", "without search?")
box("direct", 965, 1388, 432, "Build the direct prompt", "Omit web results")
box("answer", 1250, 1560, 462, "Stream the selected model", "Include the photo if retained")
connector("singleSpeech", 1550, 1560, "C")
route("mode.r", "check.l", [
  [616, 1170],
  [616, 610],
])
label(578, 1147, "No")
route("check.b", "relevant.t")
route("relevant.l", "gemini.t", [
  [691, 779],
  [691, 876],
  [811, 876],
])
route("relevant.r", "groq.t", [
  [1239, 779],
  [1239, 876],
  [1120, 876],
])
label(729, 849, "Yes")
label(1204, 849, "No")
route("gemini.b", "enough.t", [
  [811, 1018],
  [965, 1018],
])
route("groq.b", [965, 1018], [[1120, 1018]], ink, false)
dot(965, 1018)
route("enough.b", "direct.t")
label(1004, 1238, "Yes")
route("direct.b", "answer.t", [
  [965, 1476],
  [1250, 1476],
])
route("answer.r", "singleSpeech.l")
text(685, 1520, "Gemini retries", 23, blue, "start")
text(685, 1552, "Up to two retries on", 22, ink, "start", 400)
text(685, 1582, "internal server errors", 22, ink, "start", 400)
text(685, 1612, "at prompt or stream start.", 22, ink, "start", 400)

// search.py:52-115,121-178,195-280. Even an explicit "No" in the
// follow-up falls through to formatted snippets. Only IndexError discards them.
section(1358, 504, "03", "Web search")
box("query", 1620, 610, 436, "Generate a text query", "Use photo context if available")
box("serper", 1620, 728, 436, "Search Google via Serper", "Ask for 10 results · keep up to 8")
box("snippets", 1620, 846, 436, "Show the model the results", "Titles, domains and snippets")
decision("more", 1620, 978, 430, "Open a page?")
decision("index", 1620, 1134, 408, "Page index", "in range?")
box("fetch", 1620, 1286, 448, "Fetch page and strip HTML", "Model extracts relevant text")
box("web", 1620, 1406, 448, "Build the search prompt", "Snippets plus any extracted text")
route("enough.r", "query.l", [
  [1304, 1116],
  [1304, 610],
])
label(1245, 1092, "No")
route("query.b", "serper.t")
route("serper.b", "snippets.t")
route("snippets.b", "more.t")
route("more.b", "index.t")
label(1659, 1049, "Yes")
route("more.r", "web.r", [
  [1918, 978],
  [1918, 1406],
])
label(1874, 954, "No")
route("index.l", "direct.r", [
  [1348, 1134],
  [1348, 1388],
])
label(1386, 1111, "No")
route("index.b", "fetch.t")
label(1659, 1224, "Yes")
route("fetch.b", "web.t")
route("web.b", [1250, 1476], [[1620, 1476]], ink, false)
dot(1250, 1476)

// Both main.py:130-187 and superfastconvo.py:58-116 launch an early
// speech worker and only set button.running around the final call and wait.
section(1998, 504, "04", "Streaming speech")
connector("speak", 2016, 610, "C")
box("buffer", 2298, 610, 400, "Buffer incoming text", "Read the next model chunk")
decision("split", 2298, 768, 448, "First punctuation", "break?")
box("worker", 2148, 914, 306, "Start TTS worker", "Speak opening words", true)
decision("end", 2298, 1064, 410, "Stream ended?")
box("join", 2298, 1200, 452, "Join the worker if started", "Set button.running to true", true)
box(
  "rest",
  2298,
  1318,
  480,
  "Speak remaining text with Azure",
  "Wait for 10 idle polls, 100 ms apart",
)
box("reset", 2298, 1422, 420, "Clear button.running", null, true)
decision("again", 2298, 1560, 456, "Chat reply with", "no farewell?")
connector("resume", 2016, 1560, "A")
connector("nextTurn", 2580, 1560, "B")
route("speak.r", "buffer.l")
route("buffer.b", "split.t")
route("split.l", "worker.t", [
  [2020, 768],
  [2020, 842],
  [2148, 842],
])
label(2058, 814, "Yes")
route("split.r", "end.t", [
  [2564, 768],
  [2564, 980],
  [2298, 980],
])
label(2529, 815, "No")
route("worker.b", [2298, 980], [[2148, 980]], ink, false)
dot(2298, 980)
route(
  "end.r",
  "buffer.r",
  [
    [2608, 1064],
    [2608, 610],
  ],
  teal,
)
label(2552, 1040, "No")
route("end.b", "join.t")
label(2337, 1139, "Yes")
route("join.b", "rest.t")
route("rest.b", "reset.t")
route("reset.b", "again.t")
route("again.l", "resume.r")
route("again.r", "nextTurn.l")
label(2016, 1490, "Single or")
label(2016, 1515, "farewell")
label(2580, 1512, "Yes")

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc" lang="en">
<title id="title">JARVIS on Raspberry Pi · 28 August 2024</title>
<desc id="desc">A button monitor runs alongside Porcupine. A tap or wake word triggers a photo and Azure transcription. Single questions use Gemini with a relevant photo or Llama on Groq without one. Either can request snippets and one page. Chat sends user turns to Llama until its reply contains a farewell. Both paths stream speech. A returns to wake detection, B to the next chat turn, and C enters speech output.</desc>
<defs>
${[
  ["arrow", ink],
  ["return", teal],
]
  .map(
    ([id, fill]) =>
      `<marker id="${id}" viewBox="0 0 14 14" refX="13" refY="7" markerWidth="14" markerHeight="14" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0 L14 7 L0 14 Z" fill="${fill}"/></marker>`,
  )
  .join("\n")}
</defs>
<rect width="100%" height="100%" fill="${paper}"/>
<path d="M48 101 H2592 M48 465 H2592" stroke="#adbfcf" stroke-width="2"/>
<g stroke-width="2.6" stroke-linejoin="round">
${shapes.join("\n")}
</g>
<g stroke-width="3.4" fill="none" stroke-linejoin="round">
${wires.join("\n")}
</g>
<g font-family="Arial, Helvetica, sans-serif">
${labels.join("\n")}
</g>
</svg>
`
await writeFile(svgPath, svg)
await sharp(Buffer.from(svg), { density: 144 }).png().toFile(pngPath)
console.log(svgPath, pngPath)
