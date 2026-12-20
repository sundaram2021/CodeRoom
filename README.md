# CodeRoom

[![Verify CodeRoom](https://github.com/sundaram2021/CodeRoom/actions/workflows/verify.yml/badge.svg)](https://github.com/sundaram2021/CodeRoom/actions/workflows/verify.yml)

[**Open CodeRoom**](https://coderoom-six.vercel.app) · [Play the checkout mission](https://coderoom-six.vercel.app/?mode=missions&mission=route.web.payment) · [Inspect PlaceOrder](https://coderoom-six.vercel.app/?in=checkout.n0&node=s230&lens=1)

CodeRoom turns a repository into a 3D map you can play. Start with a service, step into a file and follow a call to the line that connects two functions.

[![A 3D map of Online Boutique with 12 custom islands](docs/playground.jpg)](https://coderoom-six.vercel.app)

## Try it in a minute

1. Click **Teach me this repo** in the built-in [Online Boutique](https://github.com/GoogleCloudPlatform/microservices-demo/tree/a90a1c8ae12a847ede134c2c2731e7af721cd437) room. Play the guided tour. The camera follows the route and the sidebar explains each stop alongside its source.
2. At Checkout, open **Enter component** → **main.go** → **Map functions**. Select **PlaceOrder** and switch on **Code lens**. Click **L252** on the connection to see where Checkout calls `chargeCard`.
3. Return to the map. Pick **Missions** → **Deliver the order** and rebuild the route yourself. A hint and source clue are available if you get stuck.
4. In **Trace**, run 800 requests per second. Scale Payment up once and watch the bottleneck move to Checkout. Ask **What if Redis fails?** to see the callers at risk.

[![PlaceOrder surrounded by the functions it calls, with five clickable source lines](docs/functions.jpg)](https://coderoom-six.vercel.app/?in=checkout.n0&node=s230&lens=1)

The playground simulates traffic with illustrative capacities. It never sends load to the repository's services. Missions use actual paths and dependencies from the current map. Each unique mission awards 100 XP once per view. Public progress stays in browser storage and private folder progress stays in memory.

## Run locally

Use Node.js 24 and npm.

```sh
git clone https://github.com/sundaram2021/CodeRoom.git
cd CodeRoom
npm ci
npm run dev
```

Open the URL printed by Vite. All exploration tools work without an API key.

For a portable version, run `npm run standalone` and open `standalone/coderoom.html`. You can also download **coderoom-playground** from the [latest successful workflow](https://github.com/sundaram2021/CodeRoom/actions/workflows/verify.yml), unzip it and open the HTML file. That build includes a saved Nebius checkout example when the live integration check ran. Other offline queries use local graph rules. Public imports and uncached source previews need internet access.

## Ask CodeRoom

Copy `.env.example` to `.env.local`, set `NEBIUS_OPENUI_API_KEY` and restart Vite for live AI responses. Override `NEBIUS_MODEL` to choose another available Nebius chat model.

Nebius receives your question, selected component, public file paths, node metadata, sampled declaration names and directed links. It composes an OpenUI Lang panel from eleven interactive controls. A tour can include a short teaching note for each stop. The browser attaches the corresponding source location and reads the snippet directly. Source bodies are excluded from the model request. CodeRoom checks each ID and path against the graph before rendering the controls with [OpenUI](https://www.openui.com/docs). The model cannot execute commands or modify the repository.

- **Try a question** like “Teach me how a request gets from Frontend to Redis, then quiz me” or “Give me an impact quiz about Cart.”
- **Local folders** use the browser only. Source text stays in memory and no model request is made.
- **Server configuration** lives in [api/ask.ts](api/ask.ts). Vite serves this endpoint during development and preview. On Vercel, set the secret in the project's server environment. A static host supports local tools only. Never put the key in a `VITE_` variable.
- **CI** reads the repository secret only on trusted main builds. The live check makes one small inference request per run. Before exposing an inference endpoint publicly, configure provider spending limits and shared rate limiting. The included request limit is per process.

## Bring your own code

Select **Import repo** and paste a public GitHub URL or open a local folder. Public imports pin a commit so source links and shared rooms refer to the same revision.

The importer groups paths, samples entry points and infers links from imports, service configuration and Go symbols. It looks at up to 42 source files on GitHub or 200 locally, up to 80,000 characters each. Rooms display up to 24 groups and 72 directed links. Generated code, tests and dependency folders are filtered. A link indicates a source reference, which may be conditional or unused. Dynamic routing and reflection can leave gaps.

**File and function maps** show up to 20 source files per component and 24 declarations per file. CodeRoom fetches additional public files on demand. It recognizes common declaration patterns, including Go, JavaScript, TypeScript, Python and C#. A function link matches a call to a unique declaration name in the same file. Names, scope boundaries and type references are inferred, so check the highlighted source for overloads, shadowed names and dynamic calls. Processor height reflects the estimated length of a function.

**Share** reopens a public snapshot at the chosen component, file or declaration. It preserves the code lens, route, experiment settings or mission where applicable. Questions, generated teaching notes and progress stay out of the URL.

Trace follows a shortest directed path. The failure lab walks dependencies in reverse to find callers at risk. The load model forwards successful requests through a single path and drops overflow at each stage. It assumes equal replicas, with no retries or queuing.

| Control | Action |
| --- | --- |
| Click a model or label | Inspect, select a trace destination or toggle a failure |
| Code lens | Isolate direct neighbors or a trace and open source line pins |
| / | Search the current map |
| Drag a model with the mouse | Rearrange it and reroute its connections |
| Drag the background | Orbit |
| Shift + drag or right drag | Pan |
| Wheel or pinch | Zoom |
| R / L | Reset layout and view / toggle labels |
| Ctrl/⌘ + K | Ask a question |

The scene uses custom Three.js models and a separate canvas for moving packets. It pauses while the tab is hidden and respects reduced motion. Browsers without WebGL fall back to a 2D map.

## Development

| Command | Checks |
| --- | --- |
| `npm run check` | Lowercase hyphenated source names and 200-line limit |
| `npm test` | Graph analysis, OpenUI validation, traffic and server behavior |
| `npm run build` | TypeScript and production bundling |
| `npx playwright install chromium` | Install the browser for local tests |
| `npm run e2e` | Production preview in Chromium after a build |

The [graph](src/graph) is independent of rendering. [Models](src/models) define geometry, [scene](src/scene) owns the camera and traffic, and [OpenUI components](src/ai) connect model output to the same controls as the sidebar.
