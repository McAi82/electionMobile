// src/services/faceAudio.js
import { Audio } from "expo-av";

let beepRef = null;
let successRef = null;
let beepBusy = false;
let successBusy = false;

/**
 * Safely set audio mode — handles expo-av version differences.
 * In expo-av v15 (SDK 54), some enum values were renamed/removed.
 */
async function configureAudioMode() {
  // Try the modern shape first (v14/v15)
  try {
    await Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      shouldDuckAndroid: true,
      staysActiveInBackground: false,
    });
    return;
  } catch (e) {
    console.warn("[faceAudio] modern setAudioModeAsync failed:", e?.message);
  }

  // Fallback — minimal shape that works on all versions
  try {
    await Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
    });
    return;
  } catch (e) {
    console.warn("[faceAudio] minimal setAudioModeAsync failed:", e?.message);
  }

  // Last resort — try setting individual properties
  try {
    await Audio.setAudioModeAsync({});
  } catch {}
}

export async function initFaceAudio() {
  try {
    await configureAudioMode();

    const { sound: beep } = await Audio.Sound.createAsync(
      require("../../assets/sounds/sound.mp3"),
      { shouldPlay: false, volume: 0.7 },
    );
    const { sound: success } = await Audio.Sound.createAsync(
      require("../../assets/sounds/success.mp3"),
      { shouldPlay: false, volume: 0.8 },
    );

    beepRef = beep;
    successRef = success;

    beep.setOnPlaybackStatusUpdate((s) => {
      if (s.isLoaded && s.didJustFinish) beepBusy = false;
    });
    success.setOnPlaybackStatusUpdate((s) => {
      if (s.isLoaded && s.didJustFinish) successBusy = false;
    });
  } catch (e) {
    console.warn("[faceAudio] init failed:", e?.message || e);
  }
}

export async function playBeep() {
  if (beepBusy || !beepRef) return;
  beepBusy = true;
  try {
    const st = await beepRef.getStatusAsync();
    if (!st.isLoaded) {
      beepBusy = false;
      return;
    }
    if (st.isPlaying) await beepRef.replayAsync();
    else {
      await beepRef.setPositionAsync(0);
      await beepRef.playAsync();
    }
  } catch {
    beepBusy = false;
  }
}

export async function playSuccess() {
  if (successBusy || !successRef) return;
  successBusy = true;
  try {
    const st = await successRef.getStatusAsync();
    if (!st.isLoaded) {
      successBusy = false;
      return;
    }
    if (st.isPlaying) await successRef.replayAsync();
    else {
      await successRef.setPositionAsync(0);
      await successRef.playAsync();
    }
  } catch {
    successBusy = false;
  }
}

export async function unloadFaceAudio() {
  try {
    await beepRef?.unloadAsync();
  } catch {}
  try {
    await successRef?.unloadAsync();
  } catch {}
  beepRef = null;
  successRef = null;
  beepBusy = false;
  successBusy = false;
}