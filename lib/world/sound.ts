/**
 * The city's sound, made from oscillators and noise. There are no audio files.
 * Nothing here runs until the visitor turns it on.
 */
export interface Drive {
  /** 0 is parked, 1 is full boost. */
  rush: number;
  /** 0 is on the street, 1 is inside the black hole. */
  swallow: number;
}

const MASTER = 0.5;
/** Seconds. Long enough that changes never click. */
const GLIDE = 0.08;
const FADE = 0.25;

/** How loud and how high each part is. The engine dies away in the black hole. */
export function mixSound({ rush, swallow }: Drive) {
  const outside = 1 - swallow;
  return {
    engineHz: 48 + rush * 74 - swallow * 20,
    engineGain: (0.1 + rush * 0.1) * outside,
    brightnessHz: 160 + rush * 900,
    windHz: 300 + rush * 1500,
    windGain: rush * rush * 0.16 * outside,
    rumbleGain: swallow * 0.35,
  };
}

function noise(context: AudioContext) {
  const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  return source;
}

/** Call from a press: browsers refuse to start sound any other way. */
export function startSound() {
  const context = new AudioContext();
  const { currentTime, destination } = context;
  const master = context.createGain();
  master.gain.setValueAtTime(0, currentTime);
  master.gain.linearRampToValueAtTime(MASTER, currentTime + FADE);
  master.connect(destination);

  const engineGain = context.createGain();
  const brightness = context.createBiquadFilter();
  brightness.type = "lowpass";
  brightness.connect(engineGain).connect(master);
  // Two almost equal notes beat against each other, like a motor turning over.
  const engine = [1, 1.012, 0.5].map((ratio) => {
    const note = context.createOscillator();
    note.type = "sawtooth";
    note.connect(brightness);
    note.start();
    return { note, ratio };
  });

  const wind = noise(context);
  const windBand = context.createBiquadFilter();
  windBand.type = "bandpass";
  windBand.Q.value = 0.7;
  const windGain = context.createGain();
  wind.connect(windBand).connect(windGain).connect(master);
  wind.start();

  // High enough to be heard on a phone's speaker.
  const rumble = noise(context);
  const rumbleLow = context.createBiquadFilter();
  rumbleLow.type = "lowpass";
  rumbleLow.frequency.value = 140;
  const rumbleGain = context.createGain();
  rumble.connect(rumbleLow).connect(rumbleGain).connect(master);
  rumble.start();

  const glide = (param: AudioParam, value: number) =>
    param.setTargetAtTime(value, context.currentTime, GLIDE);
  const update = (drive: Drive) => {
    const mix = mixSound(drive);
    engine.forEach(({ note, ratio }) => glide(note.frequency, mix.engineHz * ratio));
    glide(engineGain.gain, mix.engineGain);
    glide(brightness.frequency, mix.brightnessHz);
    glide(windBand.frequency, mix.windHz);
    glide(windGain.gain, mix.windGain);
    glide(rumbleGain.gain, mix.rumbleGain);
  };
  engineGain.gain.value = windGain.gain.value = rumbleGain.gain.value = 0;

  return {
    update,
    /** While the tab is hidden. */
    pause: () => void context.suspend().catch(() => {}),
    resume: () => void context.resume().catch(() => {}),
    stop() {
      master.gain.cancelScheduledValues(context.currentTime);
      master.gain.setTargetAtTime(0, context.currentTime, FADE / 5);
      setTimeout(() => void context.close().catch(() => {}), FADE * 1000);
    },
  };
}
