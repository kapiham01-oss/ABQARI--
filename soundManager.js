import { Audio } from 'expo-av';
import AsyncStorage from '@react-native-async-storage/async-storage';

const MUSIC_MUTED_KEY = '@abqari_music_muted_v1';

const sounds = {
  click: null,
  win: null,
  wrong: null,
  bgm: null,
};

let isMuted = false;
let isLoaded = false;

const sources = {
  click: require('./assets/click.wav'),
  win: require('./assets/winner-clapin.wav'),
  wrong: require('./assets/wrong.wav'),
  bgm: require('./assets/khalfiya.mp3'),
};

async function ensureLoaded() {
  if (isLoaded) return;

  try {
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      playsInSilentModeIOS: true,
      staysActiveInBackground: false,
      shouldDuckAndroid: true,
      playThroughEarpieceAndroid: false,
    });
  } catch (_) {}

  for (const key of Object.keys(sources)) {
    try {
      const { sound } = await Audio.Sound.createAsync(sources[key], {
        shouldPlay: false,
        isLooping: key === 'bgm',
        volume: key === 'bgm' ? 0.35 : 1.0,
      });
      sounds[key] = sound;
    } catch (_) {
      sounds[key] = null;
    }
  }

  isLoaded = true;
}

async function applyBgmState() {
  if (!sounds.bgm) return;
  try {
    const status = await sounds.bgm.getStatusAsync();
    if (!status.isLoaded) return;

    if (isMuted) {
      await sounds.bgm.setIsMutedAsync(true);
      if (status.isPlaying) {
        await sounds.bgm.pauseAsync();
      }
    } else {
      await sounds.bgm.setIsMutedAsync(false);
      if (!status.isPlaying) {
        await sounds.bgm.playAsync();
      }
    }
  } catch (_) {}
}

export async function initMusicState() {
  try {
    const saved = await AsyncStorage.getItem(MUSIC_MUTED_KEY);
    isMuted = saved === 'true';
  } catch (_) {
    isMuted = false;
  }

  await ensureLoaded();
  await applyBgmState();
  return isMuted;
}

export function getMusicMuted() {
  return isMuted;
}

export async function setMusicMuted(mute) {
  isMuted = Boolean(mute);
  try {
    await AsyncStorage.setItem(MUSIC_MUTED_KEY, isMuted ? 'true' : 'false');
  } catch (_) {}

  await ensureLoaded();
  await applyBgmState();
  return isMuted;
}

export async function toggleMusic() {
  return setMusicMuted(!isMuted);
}

export async function playSfx(key) {
  if (key === 'bgm' || isMuted) return;
  await ensureLoaded();
  if (!sounds[key]) return;

  try {
    await sounds[key].replayAsync();
  } catch (_) {}
}
