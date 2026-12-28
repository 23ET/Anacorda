// Sounds for practice mode
const SOUNDS = {
  kick:    "audio/kick1.wav",
  highHat: "audio/high_hat.wav",
  snare:   "audio/snare1.wav",
  bass:    "audio/bass_c2.wav",

  "C4":  "audio/Do4.wav",        "C#4": "audio/Do_sharp4.wav",
  "D4":  "audio/Re4.wav",        "D#4": "audio/Re_sharp4.wav",
  "E4":  "audio/Mi4.wav",
  "F4":  "audio/Fa4.wav",        "F#4": "audio/Fa_sharp4.wav",
  "G4":  "audio/Sol4.wav",       "G#4": "audio/Sol_sharp4.wav",
  "A4":  "audio/La4.wav",        "A#4": "audio/La_sharp4.wav",
  "B4":  "audio/Si4.wav"
};

const LOOPS = {
  default: {
    bpm: 70, steps: 16,
    tracks: [
      { name: "bass",    length: 4,  notes: [0] },
      { name: "kick",    length: 16, notes: [0, 8] },
      { name: "highHat", length: 16, notes: [1, 5, 9, 13] },
      { name: "snare",   length: 16, notes: [4.1, 12.1] }
    ]
  },
  1: {
  bpm: 112, steps: 32, noteVolume: 0.7, // noteVolume is the volume for the notes that play one time, instantly when you eat a note
  tracks: [
    { name: "kick",    length: 16, notes: [0, 8] , volume : 0.8},
    { name: "snare",   length: 16, notes: [4, 12] , volume : 1},
    { name: "highHat", length: 4,  notes: [2] , volume : 0.5},
    { name: "melody",  length: 32, onlyEaten: true, volume: 0.7,
      notes: [[0, "E4"], [6, "E4"], [8, "G4"], [11, "E4"], [14, "D4"], [16, "C4"],
              [24, "B4"]] }
  ]
  },
  2: {
  bpm: 120, steps: 32, noteVolume: 0.7, // noteVolume is the volume for the notes that play one time, instantly when you eat a note
  tracks: [
    { name: "kick",    length: 16, notes: [0, 8] , volume : 0.8},
    { name: "snare",   length: 16, notes: [4, 12] , volume : 1},
    { name: "highHat", length: 4,  notes: [2.3] , volume : 0.5},
    { name: "melody",  length: 16, onlyEaten: true, volume: 0.7,
      notes: [[0, "E4"], [2, "G4"], [4, "B4"], [6, "D4"], [8, "B4"], [10, "G4"],
              [12, "E4"], [14, "G4"]] }
  ]
 }
 
};
