import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ActivityIndicator, Image } from 'react-native';
import { Camera } from 'expo-camera';
import { StatusBar } from 'expo-status-bar';
import * as FileSystem from 'expo-file-system';

// No on-device TF integration in this build; use API-based inference or mock predictor

const EMOTIONS = [
  { label: 'Happy', color: '#FFD54F' },
  { label: 'Sad', color: '#90CAF9' },
  { label: 'Angry', color: '#EF9A9A' },
  { label: 'Surprised', color: '#CE93D8' },
  { label: 'Neutral', color: '#BDBDBD' }
];

// API endpoint for server-based inference. Set to e.g. 'http://10.0.2.2:5000/predict' for emulator.
const API_URL = ''; // leave empty to use mock predictor / on-device model

function mapLabelToColor(label) {
  const found = EMOTIONS.find(e => e.label.toLowerCase() === label.toLowerCase());
  return found ? found.color : '#ffffff';
}

function mockPredictEmotion() {
  const idx = Math.floor(Math.random() * EMOTIONS.length);
  return EMOTIONS[idx];
}

export default function App() {
  const [hasPermission, setHasPermission] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [mood, setMood] = useState({ label: '—', color: '#ffffff' });
  const [photoUri, setPhotoUri] = useState(null);
  const [model, setModel] = useState(null);
  const cameraRef = useRef(null);
  const MODEL_URL = ''; // optional: set to your hosted TFJS model URL (e.g. 'https://.../model.json')

  useEffect(() => {
    (async () => {
      const { status } = await Camera.requestCameraPermissionsAsync();
      setHasPermission(status === 'granted');
    })();
    // No on-device TF initialization in this branch — use API or mock predictor.
  }, []);

  const takePictureAndAnalyze = async () => {
    if (!cameraRef.current) return;
    setProcessing(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({ base64: false });
      setPhotoUri(photo.uri);
      // Priority: API_URL -> model (on-device) -> mock
      if (API_URL) {
        try {
          await sendToApi(photo.uri);
        } catch (e) {
          console.warn('API inference failed, falling back to model/mock', e.message || e);
          if (model) await analyzeWithModel(photo.uri);
          else setMood(mockPredictEmotion());
        }
      } else if (model) {
        try { await analyzeWithModel(photo.uri); } catch (e) { setMood(mockPredictEmotion()); }
      } else {
        setMood(mockPredictEmotion());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setProcessing(false);
    }
  };

  async function analyzeWithModel(uri) {
    // If you add an on-device model, implement preprocessing and inference here.
    // For now this is a no-op fallback.
    console.log('analyzeWithModel called for', uri);
    setMood(mockPredictEmotion());
  }

  async function sendToApi(uri) {
    if (!API_URL) throw new Error('API_URL not set');
    const form = new FormData();
    form.append('photo', { uri, name: 'photo.jpg', type: 'image/jpeg' });
    const res = await fetch(API_URL, { method: 'POST', body: form });
    if (!res.ok) throw new Error('API request failed: ' + res.status);
    const json = await res.json();
    // Expecting { label: 'Happy', probabilities: {...} }
    if (json && json.label) {
      setMood({ label: json.label, color: mapLabelToColor(json.label) });
    } else {
      setMood(mockPredictEmotion());
    }
  }

  if (hasPermission === null) {
    return <View style={styles.center}><Text>Requesting camera permission...</Text></View>;
  }
  if (hasPermission === false) {
    return <View style={styles.center}><Text>No access to camera</Text></View>;
  }

  return (
    <View style={[styles.container, { backgroundColor: mood.color }]}>
      <StatusBar style="auto" />
      <View style={styles.header}>
        <Text style={styles.title}>AI Mood Camera</Text>
        <Text style={styles.subtitle}>Mood: {mood.label}</Text>
      </View>

      <View style={styles.cameraContainer}>
        <Camera style={styles.camera} type={Camera.Constants.Type.front} ref={cameraRef} />
        {photoUri && (
          <Image source={{ uri: photoUri }} style={styles.preview} />
        )}
      </View>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.button} onPress={takePictureAndAnalyze} disabled={processing}>
          {processing ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Capture & Analyze</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { paddingTop: 48, paddingHorizontal: 16 },
  title: { fontSize: 24, fontWeight: '700' },
  subtitle: { fontSize: 16, marginTop: 4 },
  cameraContainer: { flex: 1, margin: 16, borderRadius: 12, overflow: 'hidden', backgroundColor: '#000' },
  camera: { flex: 1 },
  footer: { padding: 16, alignItems: 'center' },
  button: { backgroundColor: '#333', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 8 },
  buttonText: { color: '#fff', fontWeight: '600' },
  preview: { position: 'absolute', right: 8, bottom: 8, width: 80, height: 120, borderRadius: 6, borderWidth: 2, borderColor: '#fff' }
});
