# CodeRoom

[![Verify CodeRoom](https://github.com/sundaram2021/CodeRoom/actions/workflows/verify.yml/badge.svg)](https://github.com/sundaram2021/CodeRoom/actions/workflows/verify.yml)

[**Try CodeRoom**](https://coderoom-six.vercel.app/explorer.html) · [Run checkout](https://coderoom-six.vercel.app/explorer.html?lab=order) · [Replay a shipping failure](https://coderoom-six.vercel.app/explorer.html?lab=order&at=3&fail=shipping) · [Follow a call](https://coderoom-six.vercel.app/explorer.html?in=checkout.n0&node=s230&lens=1)

**Explore a repository by playing through it.** Start with a suggested question, then follow the request or break a dependency. CodeRoom builds an interactive 3D experiment with a timeline, controls and the source lines behind each step.

[![Checkout stopped after payment at the shipping call](docs/checkout.jpg)](https://coderoom-six.vercel.app/explorer.html?lab=order&at=3&fail=shipping)

## Try it in a minute

1. Open [CodeRoom](https://coderoom-six.vercel.app/explorer.html) and press **Show me**. Follow the courier through checkout. With reduced motion enabled, press **Place order** to start.
2. Tap the arrow beside **What if shipping fails?** Payment goes through, the shipment fails and the cart stays full. Open the [source at the shipping call](https://github.com/GoogleCloudPlatform/microservices-demo/blob/a90a1c8ae12a847ede134c2c2731e7af721cd437/src/checkoutservice/main.go#L258-L263) to see why.
3. Try **What if we refund the charge?** The refund is hypothetical. This revision returns an error before cleanup.
4. Open **More ideas → Find the bottleneck**. Increase Payment capacity and watch the constraint move to Checkout.
5. Choose **Inspect OpenUI** in the workspace header to see how the program connects controls, state and the source query.

**Browse** lists components, files or functions. **Tools** opens tracing, simulation and missions. The camera button holds view controls. Select any component to change the suggested question. **Shuffle** rotates the options, and **Ask my own** lets you write a custom question.

## Explore another repository

[![A 3D map of Online Boutique with custom service models](docs/playground.jpg)](https://coderoom-six.vercel.app/explorer.html)

| Try this | What you can do |
| --- | --- |
| **More ideas → Teach me this repo** | Follow a route through real references, inspect source and try a mission for 100 XP. |
| **More ideas → What if Redis fails?** | See upstream callers at risk, then reproduce the failure on the map. |
| Import [distributed-cache](https://github.com/sundaram2021/distributed-cache) and press **Show me** on the election question | Elect a leader, follow the gold replication links, partition voters and restore quorum. Check the source alongside the exercise. |
| Import [Online Boutique PR #3592](https://github.com/GoogleCloudPlatform/microservices-demo/pull/3592) | Switch between merge base and head, read the patch, check inferred dependency changes and review affected callers. |
| **Pair** | Open a public map and share a private invitation link. Two browsers can select services, trace a request or switch off dependencies together. |
| **Share** | Replay a snapshot without the original question or another model request. Saved experiment settings include the timeline position, failure, recovery and traffic controls. |

Open **Checkout → Enter component → main.go → Map functions → PlaceOrder → Code lens**. Click **L252** to see where checkout calls `chargeCard`.

[![PlaceOrder surrounded by the functions it calls, with five clickable source lines](docs/functions.jpg)](https://coderoom-six.vercel.app/explorer.html?in=checkout.n0&node=s230&lens=1)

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

[Suggested questions](src/guide) use local graph traversal and the current experiment state. The app suggests paths that exist in the map, callers of the selected node, or a next step such as restoring a failed service. Changing suggestions never calls a model. Starting a public workspace sends the chosen question to Nebius. Local actions like scaling a replica or switching PR revisions run in the existing workspace.

Copy `.env.example` to `.env.local`, set `NEBIUS_OPENUI_API_KEY` and restart Vite for live AI responses. Override `NEBIUS_MODEL` to choose another available Nebius chat model.

Nebius receives the question, public filenames, selected node, sampled declaration names, PR change status and line counts, directed links and a compact description of the previous workspace for follow-ups. The model chooses a scene, tools, teaching notes and optional presets. A validator checks graph membership, reachability and allowed actions, then compiles the result to [OpenUI Lang](https://www.openui.com/docs). OpenUI's reactive fields drive the 3D view, timeline, fault controls, traffic rate and revision. A bound query loads the relevant source directly in the browser. Raw source and patches are excluded from model requests.

An immediately playable local version stays available while Nebius streams. If you start interacting first, **Apply AI update** gives you control over the switch. Temporary provider failures retry once before any tokens reach the client. Interrupted or malformed answers retain local controls with a manual retry. Model output cannot execute code, fetch arbitrary URLs or change the repository.

- **Try a question** like “Teach me how a request gets from Frontend to Redis, then quiz me” or “Give me an impact quiz about Cart.”
- **Local folders** use the browser only. Source text stays in memory and no model request is made.
- **Server configuration** lives in [api/ask.ts](api/ask.ts). Vite serves this endpoint during development and preview. On Vercel, set the secret in the project's server environment. A static host supports local tools only. Never put the key in a `VITE_` variable.
- **CI** reads the repository secret only on trusted main builds. The live check makes one small inference request per run. Before exposing an inference endpoint publicly, configure provider spending limits and shared rate limiting. The included request limit is per process.

## Bring your own code

Select **Import repo** and paste a public GitHub URL or open a local folder. Public imports pin a commit so source links and shared rooms refer to the same revision.

The importer groups paths, samples entry points and infers links from imports, named calls, JSX component uses, service configuration and Go symbols. It looks at up to 42 source files on GitHub or 200 locally, up to 80,000 characters each. Rooms display up to 24 groups and 72 directed links. Generated code, tests and dependency folders are filtered. A link indicates a source reference, which may be conditional or unused. Dynamic routing and reflection can leave gaps.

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

## What the models mean

- **Execution** follows static reference paths. The six-step checkout exercise models a particular pinned Online Boutique revision, including its return and logging branches. It never executes imported code or processes a real payment.
- **Traffic** in the generated workspace models a one-second burst. It has finite per-stage buffers, configurable replica counts and illustrative step-two cache hits. Service and queue estimates are teaching aids. The original trace view uses a simpler unbuffered model.
- **Raft** uses a five-voter teaching model with committed log lengths, majority voting, isolation and follower catch-up. It omits randomized timers, competing candidates and uncommitted entries. Sharing reopens the exercise without the vote history.
- **PR review** compares up to 100 changed files from GitHub's compare response. The two 3D maps prioritize changed files, then related entry points, up to 24 files each. Patches are capped at 36,000 characters. Missing or unsampled links can change the inferred impact. PR links reopen the latest PR state. Checklists stay in memory.
- **Pairing** uses a random link capability. Anyone with that link can change the shared view. The endpoint caches only selections, failed node IDs and trace positions for up to 15 minutes in Vercel Runtime Cache or local process memory. A guest can retry a transient connection failure once automatically. The active tab polls about every 1.2 seconds and backs off on errors. Cache eviction can end a session early. Moving to another map disconnects. AI workspaces and missions pause sync.

## Development

| Command | Checks |
| --- | --- |
| `npm run check` | Lowercase hyphenated source names and 200-line limit |
| `npm test` | Graph analysis, OpenUI validation, traffic and server behavior |
| `npm run build` | TypeScript and production bundling |
| `npx playwright install chromium` | Install the browser for local tests |
| `npm run e2e` | Production preview in Chromium after a build |

The [graph](src/graph) is independent of rendering. [Models](src/models) define geometry, [scene](src/scene) owns the camera and traffic, and [the studio](src/studio) validates and renders generated workspaces. [Server functions](api) handle inference and temporary pairing. The original [panel components](src/ai) still render older responses.
