# CodeRoom

[![Verify CodeRoom](https://github.com/sundaram2021/CodeRoom/actions/workflows/verify.yml/badge.svg)](https://github.com/sundaram2021/CodeRoom/actions/workflows/verify.yml)

Explore a repository as a 3D system. Trace a checkout request, open the line that connects two services, and see what happens if a dependency goes down.

![CodeRoom showing the 12 components in Online Boutique](docs/playground.jpg)

## Take a tour

1. Open **Trace checkout** in the built-in [Online Boutique](https://github.com/GoogleCloudPlatform/microservices-demo/tree/a90a1c8ae12a847ede134c2c2731e7af721cd437) room. Follow the request from Frontend through Checkout to Payment.
2. Select a filename beside a hop. The source preview highlights the exact line behind the connection.
3. Raise the request rate to **800/s**. Payment starts with capacity for 300/s. Add a replica and the bottleneck moves to Checkout. Try scaling both.
4. Ask **What if Redis fails?** and run the outage. The map highlights Cart, Checkout and Frontend. Restore Redis to clear the failure.

The playground simulates traffic. The capacities are illustrative. It never runs a load generator against your services.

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

Nebius receives your question, selected component, public file paths, node metadata and directed links. It composes an OpenUI Lang panel from seven interactive controls. CodeRoom checks each ID and path against the graph before rendering the controls with [OpenUI](https://www.openui.com/docs). The model cannot execute commands or modify the repository.

- **Try a question** like “Compare Cart and Checkout” or “Show the path from Frontend to Redis and let me change the request rate.”
- **Local folders** use the browser only. Source text stays in memory and no model request is made.
- **Server configuration** lives in [api/ask.ts](api/ask.ts). Vite serves this endpoint during development and preview. On Vercel, set the secret in the project's server environment. A static host supports local tools only. Never put the key in a `VITE_` variable.
- **CI** reads the repository secret only on trusted main builds. The live check makes one small inference request per run. Before exposing an inference endpoint publicly, configure provider spending limits and shared rate limiting. The included request limit is per process.

## Bring your own code

Select **Import repo** and paste a public GitHub URL or open a local folder. Public imports pin a commit so source links and shared rooms refer to the same revision.

The importer groups paths, samples entry points and infers links from imports, service configuration and Go symbols. It looks at up to 42 source files on GitHub or 200 locally, up to 80,000 characters each. Rooms display up to 24 groups and 72 directed links. Generated code, tests and dependency folders are filtered. A link indicates a source reference, which may be conditional or unused. Dynamic routing and reflection can leave gaps.

Trace follows a shortest directed path. The failure lab walks dependencies in reverse to find callers at risk. The load model forwards successful requests through a single path and drops overflow at each stage. It assumes equal replicas, with no retries or queuing.

| Control | Action |
| --- | --- |
| Click a model or label | Inspect, select a trace destination or toggle a failure |
| Drag a model with the mouse | Rearrange it and reroute its connections |
| Drag the background | Orbit |
| Shift + drag or right drag | Pan |
| Wheel or pinch | Zoom |
| R / L | Reset layout and view / toggle labels |
| / or Ctrl/⌘ + K | Find a component or ask a question |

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
