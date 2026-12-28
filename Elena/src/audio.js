// Ioannis's part 

// ==========================================
// 9. SIMPLE DRUM LOOP
// ==========================================


// 1. Context object and loading of the sounds

const audioCtx = new AudioContext();   // The context is like the studio, it's an object that lets you control everything
// something important about de ctx: it has three possible states Active,

// Downloads a sound and decodifies it
async function loadSound(url) {
  const answer = await fetch(url);           // Checks the link, return a "promise object" wich contains information about the link (Error 404 for example)
  if (!answer.ok) {                          // we check the state of the link
    throw new Error(`Couldn't load ${url}`);   
  }
  const data = await answer.arrayBuffer();   // .arrayBuffer() loads the raw bits contained in the link
  return await audioCtx.decodeAudioData(data);    // .decodeAudioData() decodes a raw file and returns a playable file
}

// Lets you play a decoded file at a specific point in time
function playSoundAt(buffer, time, volume = 1) {
  const src = audioCtx.createBufferSource();      // Each time we want to play something we create a Buffer (it is like we record the sound in a Tape)
  const gain = audioCtx.createGain();     // gain object
  src.buffer = buffer;    // here we record the sound in the tape
  gain.gain.value = volume; // we give the atribute gain of the gain object the desired value
  src.connect(gain);  // we connect the source (tape) to a gain object
  gain.connect(audioCtx.destination);   // we conect the gain object to the speakers (we conect the tape and the speakers with a cable)
  src.start(time);    // function .start() is the actual function that starts the playing !!It's not same function as start(), this one is native to the BufferSource object!!
}

let song = LOOPS.default;   // We take the default object in LOOPS (there can be different loops depending on the level)
const eatenNotes = new Set();   // already eaten good notes
const buffers = {};   // We  load the already loaded sounds and their name in this dictionary


// In this function we go through the SOUNDS object (created in song.js) and load it using the argument "sound" which contains the url of each sound
function loadSounds() {
  for (const [name, url] of Object.entries(SOUNDS)) { // Object.entries trasnforms the dictionary data  kick : <sound>  to a tuple format [["kick", "audio/kick1.wav"], ["highHat", …], …]
    loadSound(url)  // loads the sounds and returns a playable file
      .then((buffer) => { buffers[name] = buffer; })  // When the loading beggins, we receive a promise object and when the loading is completed we put the returned playable file in the variable buffer.
       //  This variable is then inserted into the dictionary
      .catch(console.error);
  }
}

// 2. Time and Step variables

let isPlaying = false;  //indicates if sounds are playing or not

let currentStep = 0;      // indicates the next step to be played. A step refers to the rythmic pattern (in this case each step represents a sixtinth note)
let nextNoteTime = 0.0;   // Time Stamp associated with the currentStep (when are we playing the next step? -> at nextNoteTime)

let timerID = null;       // ID of setInterval

const lookahead = 25.0;        // JS checks the present time (cxt.CurrentTime) each 25 ms 
const scheduleAheadTime = 0.1; // The code programs sounds to be played at a future time to have maximum precision (it doesn't play sounds on the go)
                               // The "horizon interval" is 100 ms
                               // This is complex, look at the part 4 to understand better


// 3. Time logic 

// This function updates the values of nextNoteTime and currentStep. We call it when we have programed a step, so we can start to prepare for the next one
function nextStep() {
  const secondsPerBeat = 60.0 / song.bpm;
  const secondsPerStep = secondsPerBeat / 4;   // seconds per sixtinth notes (0.125 s for 60bpm)

  nextNoteTime += secondsPerStep;              // we add 0.125 secs
  currentStep = (currentStep + 1) % song.steps;     // we add one step and when we reach 16, it goes back to zero
}

// We play it when we are at least 100 ms away from the next step
function scheduleStep(stepIndex, time) {  // stepIndex is currentStep and time is nextNoteTime
  const stepDuration = 60 / song.bpm / 4;

  for (const track of song.tracks) {    // We go through every track (sound)
    if (!track.active) continue;                    // If not active (argument of the object SONG) go to the next track
    const localStep = stepIndex % track.length;     // Each track can have diff lengths!!! If it has reached it's end, it goes back to 0

    for (const note of track.notes) {     // We go through every note (actually it's a position array) of this track
      // batería: 4  
      const [position, sound] = Array.isArray(note) ? note : [note, track.name];   // Weird line. It means -> it checks if the format of the track is [position] or [position, note] *see song.js   [position, sound] is not an array, it's just a way of giving values to two variables at once
      //depending on the format it adds note or [note, track.name] // DESTINATION OF THE RESULT (const [position, sound]) = CONDITION CHECKS IF IT'S AN ARRAY (Array.isArray(note)) ? IF TRUE RETURN (note) : ELSE RETURN ([note, track.name]);
      if (Math.floor(position) !== localStep || !buffers[sound]) continue;  // position can be a floating number. We check if there is a note in this track in this current step and if the track has been loaded 
      if (track.onlyEaten && !eatenNotes.has(sound)) continue;
      let offset = position - localStep;            // if the position has decimals it checks this decimal (for ex if pos = 4.1 -> offset = 4.1 - 4 = 0.1)    
      playSoundAt(buffers[sound], time + offset * stepDuration, track.volume);   // We play the sound at time (nextNoteTime + offset * stepDuration) the offset is relative to the stepDuration. We pass the volume value defined in song.js
    }
  }
}

// MAIN LOOP - activates each 25 ms
function scheduler() {
  const horizon = audioCtx.currentTime + scheduleAheadTime;   // this variable indicates the present + 100ms (how far can we look in the future)
  while (nextNoteTime < horizon) {    // if from Now until Horizon there is a step, we call nextStep() and scheduleStep()
    scheduleStep(currentStep, nextNoteTime);
    nextStep();
  }
}


// 4. startLoop(), stopLoop() functions

function startLoop() {
  if (isPlaying) return; //sew if we are in "playing state". This is decided by the user if he presses a button

  isPlaying = true; //start playing (just a reference)
  currentStep = 0;  // we go to the beggining of the pattern
  nextNoteTime = audioCtx.currentTime + 0.05;   // This variable should be 0. This means that we want to play the first step at t = 0 but because the program can take a few ms to 

  scheduler();                                         // we call the scheduler from the start
  timerID = setInterval(scheduler, lookahead);         // the function setInterval (native to soundDevice) calls the function (in this case the scheduler) every lookahead ms (in this case 25 ms)
}                                                     // it's the actual function that starts the code

function stopLoop() {
  isPlaying = false;  //stop the playing (just the reference)
  clearInterval(timerID);     //oposite to setInterval, this one stops the scheduler()
}

/*
// 6. Interface

const button_1 = document.getElementById("boton");  // button object

button_1.addEventListener("click", async () => {
  await audioCtx.resume();   // .resume() brings the ctx to its "runing state"

  if (!isPlaying) {
    startLoop();
    button_1.innerText = "Detener ritmo";
  } else {
    stopLoop();
    button_1.innerText = "Reproducir ritmo";
  }
});

// Not so important note: in the start() function it's important to reinitialise the variables because the clock is actually still runing when we press stop. If we didn't all the sounds that we missed would be played at the same time 
*/

loadSounds();   // loading the sounds

const gameAudio = {
  start(levelIndex = 0) {
    stopLoop();
    song = LOOPS[levelIndex + 1] ?? LOOPS.default;   // We take the wanted loop object (if level 1, levelIndex = 0). If it doesn't exist we use the default
    audioCtx.resume();  // start the context
    song.tracks.forEach((track, i) => { track.active = (i === 0 || track.onlyEaten === true); });
    eatenNotes.clear();
    startLoop();
  },
  stop: stopLoop, // rename the stopLoop function as stop

  // Acción 1: añade un elemento al loop
  addNextTrack() {
    const next = song.tracks.find((track) => !track.active);   // We check the first track that is not active
    if (next) next.active = true; // and activate it
  },

  // Acción 2: toca una nota una vez

  playNote(label) {   //label is the name of the eaten note
    // nameToPc returns the number of the note (Do -> 0, Re = 2, Re# = 3)
    // SHARP_NAMES is a list of all the notes with sharps (no flats). We take the number of the note and read the equivalent in SHARP_NOTES
    // We add the 4 cause we want the notes un that octave  
    const sound = SHARP_NAMES[nameToPc(label)] + "4";   // "Bb" -> "A#4"
    if (buffers[sound]) playSoundAt(buffers[sound], audioCtx.currentTime, song.noteVolume);  
  },    //  if buffers[sound] existes we play the note instantly 

  // Lo que ocurre al comer
  eatNote(label, isGood) {
   gameAudio.playNote(label);                               // when you eat a note it plays instantly
    if (isGood) {
      eatenNotes.add(SHARP_NAMES[nameToPc(label)] + "4");    // We add the note to the eatenNotes list in its 4th octave sharp version (in case it's a bemol we change it to sharp)
      gameAudio.addNextTrack();                              // We add a drum element for every eaten note
    }
  }
};