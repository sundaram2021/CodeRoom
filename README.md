# CodeRoom · Live 3D camera

[Open the camera](https://coderoom-six.vercel.app/) · [Source](https://github.com/sundaram2021/CodeRoom) · [CI](https://github.com/sundaram2021/CodeRoom/actions/workflows/verify.yml)

CodeRoom builds a textured 3D surface from the view through a phone camera or webcam. Pan the camera, lift an object, or move your face. The pixels on the surface come directly from your camera. The camera stays in charge of the viewpoint.

[![Depth comparison sample from the camera landing page](public/studio-mesh.webp)](https://coderoom-six.vercel.app/)

## Try it

1. Press **Open camera**, allow video, and hold still while the depth model loads. Try a textured object in front of a distant background.
2. Tap **Depth** to see the reconstructed surface on the right. Toggle it off to return to the full view.
3. Open **Lenses** for Natural, Portrait, Clay, Comic, Voxel or Points. **Adjust** exposes the relevant depth, lighting and color controls for each lens.
4. Open **Director** for optional advice. Tap **Analyze one frame** to send one still to Nebius. Apply a suggested look to the moving surface. Expand **Inspect OpenUI** to see the generated program.
5. Use **Photo** or **Video** and the shutter. The mic starts off. Download or share before closing the preview.

In settings you can mirror the view, show a composition grid or enable face and hand tracking. Pinch to change lenses. Grid, face guides, menus and camera controls stay out of saved media. The depth split is part of the rendered shot.

## How it works

| Layer | Implementation |
| --- | --- |
| [Capture](src/capture) | Browser media streams, camera switching, optional microphone, snapshots and video recording |
| [Depth](src/depth) | The quantized Depth Anything V2 Small network runs in an ONNX Runtime Web worker. Inference samples one frame at a time at a resolution chosen for the device. |
| [Surface](src/lens) | Three.js reconstructs geometry along camera rays. Lighting uses estimated surface normals. On software-only WebGL, Natural and Portrait calculate the surface lighting on the CPU and reuse it across camera frames. New color frames can arrive between depth estimates. Large luminance changes reduce the influence of older geometry. |
| [Tracking](src/tracking) | Optional MediaPipe face and hand landmarks run in a separate worker. |
| [OpenUI](src/director) | OpenUI Lang renders the lens selector, lens-specific sliders and generated Director and Look components. These controls drive the actual WebGL uniforms. |
| [Nebius](server/vision) | A vision model inspects a still, describes the light and framing and generates a bounded OpenUI program. Both client and server validate components, style names, values and text. |

## Privacy and limits

- Camera permission is requested on **Open camera**. Local depth, tracking and recording work without an AI key. The preview on the start page uses a bundled sample.
- Each explicit Director request sends one downscaled JPEG to the server and Nebius. A transient failure can retry the same image. CodeRoom does not store frames on the server. The AI may misinterpret a scene. Its response can change camera settings only through the controls you select.
- Depth is a relative estimate from one view. There is no hidden-side reconstruction, metric scan, persistent room map, free camera or object replacement. Fast motion, glass, reflections, low light and featureless surfaces can confuse depth. The renderer reduces the effect when confidence falls.
- Output is a PNG or a rendered MP4/WebM, depending on browser support. Recordings use device memory until saved or discarded. The camera requires HTTPS or localhost, WebGL 2 and WebAssembly. Speed and recording support vary by device.

## Development

Use Node 24 and npm. Run these commands from the project root.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Set `NEBIUS_OPENUI_API_KEY` in the server environment for Director. Optional `NEBIUS_VISION_MODEL` selects a compatible image-input model. The camera uses the same Vite development and Vercel production route at `/api/vision`. Never expose a provider key through a browser variable.

Development and production builds fetch checksum-pinned model files into the ignored `public/models` directory. A first camera session loads the depth model and WebAssembly runtime. Tracking assets are loaded only when enabled.

```sh
npm run check
npm test
npm run build
npx playwright install chromium
npm run e2e
```

The browser suite exercises camera permission handling, an image-backed media stream, the real local depth worker, OpenUI, recorded video playback, capture and cleanup. On trusted main, CI also checks a generated image with a hidden color and shape against Nebius when the secret is configured.

## Assets

- [Studio sample photograph on Unsplash](https://images.unsplash.com/photo-1600210492486-724fe5c67fb0) and a precomputed depth illustration of the same image.
- [Depth Anything V2 Small](https://huggingface.co/onnx-community/depth-anything-v2-small) · [MediaPipe](https://github.com/google-ai-edge/mediapipe) · [ONNX Runtime](https://github.com/microsoft/onnxruntime) · [Three.js](https://threejs.org/) · [OpenUI](https://www.openui.com/).

The original repository exploration playground remains available at [explorer.html](https://coderoom-six.vercel.app/explorer.html). Its [documentation](explorer.md) covers repository imports, pair sessions and standalone builds.
