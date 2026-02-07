# AI Mood Camera — React Native (Expo) scaffold

This repo contains a minimal Expo React Native scaffold for an "AI Mood Camera" MVP.

What this scaffold does:
- Shows a camera preview (front camera)
- Captures a photo and runs a placeholder emotion predictor
- Displays the detected "mood" label and changes background color

Next steps:
- Integrate a real emotion model (TensorFlow.js with `tfjs-react-native`, a remote inference API, or native ML Kit)
- Add saving/mood-tagged photos, better UI, continuous inference

On-device TFJS (optional)

- This scaffold includes initialization hooks for `@tensorflow/tfjs` + `@tensorflow/tfjs-react-native` in `App.js`.
- To enable on-device inference:
	1. Install the TF dependencies:

```bash
npm install @tensorflow/tfjs @tensorflow/tfjs-react-native expo-file-system
```

	2. Provide a TFJS model (hosted URL to `model.json`) and set `MODEL_URL` in `App.js`.
	3. Implement preprocessing in `analyzeWithModel()` in `App.js` (decode the captured image into a tensor, resize, normalize) and call `model.predict()`.

Notes on preprocessing
- Models vary: some accept 224x224 RGB float tensors, others expect different shapes.
- For decoding images, `expo-file-system` can read files as Base64; you then convert into a Uint8Array and a tensor. See `@tensorflow/tfjs-react-native` docs for helpers and examples.


Quick start

1. Install `expo-cli` if you don't have it:

```bash
npm install -g expo-cli
```

2. Install dependencies:

```bash
npm install
```

3. Run the app:

```bash
npm start
# then open on device via Expo Go or run on simulator
```
# AI Mood Camera — React Native (Expo)

This repository is a complete starter scaffold for an "AI Mood Camera" — a React Native (Expo) app that captures a face image, runs an emotion classifier, and updates the UI color and label accordingly.

Contents
- `App.js` — main app: camera preview, capture button, TF initialization stub and `analyzeWithModel()` placeholder.
- `package.json` — dependencies and scripts.
- `assets/` — simple logo SVGs you can use in the UI or launcher.

Goals (MVP)
- Capture image from the front camera.
- Run an emotion classifier on-device (via `@tensorflow/tfjs-react-native`).
- Display detected mood label and change background color.

Quick start

1. Install the Expo CLI (if needed):

```bash
npm install -g expo-cli
```

2. Install project dependencies (including TFJS runtime):

```bash
npm install
npm install @tensorflow/tfjs @tensorflow/tfjs-react-native expo-file-system
```

3. Start the app:

```bash
npm start
# Open on device with Expo Go or run on simulator
```

Enable on-device TFJS inference

1. tfjs initialization

- `App.js` contains code that calls `await tfReactNative.ready()` and attempts to set the `rn-webgl` backend (if available). This prepares the native TFJS bindings.

2. Provide a model

Option A — Convert a public Keras emotion model into TFJS format:

- A commonly-used FER resource is Oarriaaga's repository: https://github.com/oarriaga/face_classification
- Steps:
	1. Download the Keras model weights (or train your own).
	2. Convert to TFJS format with `tensorflowjs_converter`:

```bash
pip install tensorflowjs
tensorflowjs_converter --input_format=keras /path/to/model.h5 /path/to/tfjs_model_dir
# then host the generated directory and use the model.json URL
```

Option B — Use a hosted TFJS model

- If you already have a `model.json` hosted (S3, GitHub Pages, Firebase Hosting, etc.), set `MODEL_URL` in `App.js` to the full URL.

3. Preprocessing & inference (example)

Below is an example preprocessing pipeline for `analyzeWithModel()` (replace the placeholder in `App.js`). The exact preprocessing depends on the model input shape (commonly 224x224 RGB, normalized to [0,1] or mean-subtracted).

Example (to paste into `analyzeWithModel()` in `App.js`):

```js
import * as tf from '@tensorflow/tfjs';
import {decodeJpeg} from '@tensorflow/tfjs-react-native';
import * as FileSystem from 'expo-file-system';

async function analyzeWithModel(uri) {
	// Read file as base64
	const b64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
	// Convert base64 to UInt8Array
	const imgBuffer = tf.util.encodeString(b64, 'base64').buffer;
	const raw = new Uint8Array(imgBuffer);

	// Decode JPEG to a tensor (uint8 [height, width, channels])
	let imageTensor = decodeJpeg(raw);

	// Resize to expected size (example: 224x224) and normalize to [0,1]
	imageTensor = tf.image.resizeBilinear(imageTensor, [224, 224]);
	imageTensor = imageTensor.expandDims(0).toFloat().div(255.0);

	// Run inference (model should be loaded earlier via tf.loadGraphModel)
	const logits = await model.predict(imageTensor);
	const probabilities = await logits.data();
	// Choose argmax and map to emotion labels
	const idx = probabilities.indexOf(Math.max(...probabilities));
	// Map idx -> label (depends on your model's output order)
	// e.g. const label = ['Angry','Disgust','Fear','Happy','Sad','Surprise','Neutral'][idx];
	return { idx, probabilities };
}
```

Notes on decode step
- `decodeJpeg` is provided by `@tensorflow/tfjs-react-native`. The code above uses `tf.util.encodeString()` to convert a base64 string into a buffer; this approach works in many RN environments. If you prefer, you can use `Buffer.from(b64, 'base64')` to get a `Uint8Array` if your environment provides `Buffer`.

Hosting your model

- After converting with `tensorflowjs_converter`, host the resulting folder (containing `model.json` and shard files) on any static host. Use that `model.json` URL for `MODEL_URL` in `App.js`.

Mapping model outputs to UI

- Make sure you know your model's label order (the label-to-index mapping). Use that mapping to pick the label and a color for the UI.

Logos / assets

- I added two simple SVG logos in `assets/`:
	- `assets/logo.svg` — primary logo with app name styling
	- `assets/logo-mark.svg` — small mark (badge) style

You can use them in `App.js` with `react-native-svg` or convert to PNG if your launcher needs a raster icon.

Privacy & ethics

- Emotion recognition is probabilistic and imperfect. Avoid phrasing that implies deterministic knowledge of internal states.
- Get user consent before capturing or storing images. If storing images locally or remotely, ensure secure storage and explicit consent.

Troubleshooting

- If `@tensorflow/tfjs-react-native` fails to initialize, confirm you installed the package and configured native modules per its docs.
- For large models, use a smaller/lightweight model (MobileNet-based) to keep inference fast on mobile.

If you want, I can:
- Add a ready-to-run `analyzeWithModel()` implementation wired to a public model (if you allow me to fetch/host one), or
- Convert a known Keras FER model to TFJS and include it in the repo (I can do the conversion and add the files, then you can host or embed them).

API-based inference (quick testing)

1. Run the mock Flask server included in `/server`:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r server/requirements.txt
python server/app.py
```

2. In `kamera/App.js` set `API_URL` to your server address, for example:

- Android emulator (default): `http://10.0.2.2:5000/predict`
- iOS simulator: `http://localhost:5000/predict`
- Physical device: use the machine's LAN IP, e.g. `http://192.168.1.42:5000/predict`

3. Use the app's "Capture & Analyze" button — the app will POST the captured image to the server and show the predicted label.

Flutter vs React Native

- This repo provides a React Native (Expo) implementation.
- If you prefer Flutter, the same architecture applies:
	- Use the `camera` plugin to capture frames.
	- Use `google_mlkit_face_detection` or an on-device TFLite model for face detection.
	- Convert/host a TFLite or TFJS model for emotion classification.
	- Send images to an API fallback if on-device inference isn't possible.

Features roadmap (ideas to implement)

- Color grading based on mood: map each label to a color and apply as background or camera filter.
- Auto-play music: integrate with platform audio APIs and pick tracks by mood.
- Mood journal: save timestamped mood entries and images locally (`AsyncStorage` / SQLite) or remotely.
- Save "Mood Moments": save mood-tagged photos to local storage or cloud storage.
- AR filters per emotion: overlay effects per label on the camera preview (use GL or Lottie animations).
- Ambient lighting: add integrations with smart bulbs (e.g., Philips Hue, LIFX) and send color commands when mood changes.

Detailed workflow (implementation checklist)

1. Capture video frame or still image from the `Camera` preview.
2. Detect face (on-device with ML Kit, MediaPipe, or by running a face-detector model in TFJS/TFLite).
3. Crop the face region to reduce model input size and improve accuracy.
4. Preprocess the image for the classifier (resize, normalize, add batch dimension).
5. Run the emotion model (on-device TFJS / TFLite or server API).
6. Read probabilities and choose the strongest emotion.
7. Update UI and trigger actions (color, music, save entry).

Implementation options per step

- Face detection:
	- React Native: `@react-native-ml-kit/face-detection`, `@react-native-camera`, or TFJS face detector.
	- Flutter: `google_mlkit_face_detection` or TFLite model.
- Model formats:
	- On-device JS: TFJS GraphModel (`model.json` + shards) via `@tensorflow/tfjs-react-native`.
	- On-device native: TFLite model embedded in the app.
	- Server: any Python/Node service running DeepFace / FER -> host TF/PyTorch model.

Next steps I can take for you

- Wire a full `analyzeWithModel()` implementation that decodes the captured image into a TFJS tensor and runs inference against a hosted TFJS model (I can host a small model for you), or
- Add a Flutter minimal starter that implements the same capture → detect → predict → UI flow.

