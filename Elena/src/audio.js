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
function playSoundAt(buffer, time) {
  const src = audioCtx.createBufferSource();      // Each time we want to play something we create a Buffer (it is like we record the sound in a Tape)
  src.buffer = buffer;    // here we record the sound in the tape
  src.connect(audioCtx.destination);   // we conect this tape to the speakers (we conect the tape and the speakers with a cable)
  src.start(time);    // function .start() is the actual function that starts the playing !!It's not same function as start(), this one is native to the BufferSource object!!
}

// We load the sounds ONE TIME. We don't have to load it each time we play it
let rhythmPromise = null;   // promesa de la carga de audios

function loadRhythm() {
  rhythmPromise = Promise.all([
    loadSound("audio/kick1.wav"),
    loadSound("audio/high_hat.wav"),
    loadSound("audio/snare1.wav")
  ]).then(([kick, hat, snare]) => {
    tracks[0].buffer = kick;
    tracks[1].buffer = hat;
    tracks[2].buffer = snare;
  });
}


// 2. Patterns

const STEPS = 16;   // How many steps do we want

// One list for each sound, this way we can play multiple sounds at the same time easily

const tracks = [
  { name: "kick",    buffer: null, active : true, pattern: [1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0] },
  { name: "highHat", buffer: null, active : false, pattern: [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1] },
  { name: "snare",   buffer: null, active : false, pattern: [0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0] }
];

//see why we 


// 3. Time and Step variables

let bpm = 70;
let isPlaying = false;  //indicates if sounds are playing or not
let rhythmReady = false; //to know if the sounds are loaded properly

let currentStep = 0;      // indicates the next step to be played. A step refers to the rythmic pattern (in this case each step represents a sixtinth note)
let nextNoteTime = 0.0;   // Time Stamp associated with the currentStep (when are we playing the next step? -> at nextNoteTime)

let timerID = null;       // ID of setInterval

const lookahead = 25.0;        // JS checks the present time (cxt.CurrentTime) each 25 ms 
const scheduleAheadTime = 0.1; // The code programs sounds to be played at a future time to have maximum precision (it doesn't play sounds on the go)
                               // The "horizon interval" is 100 ms
                               // This is complex, look at the part 4 to understand better


// 4. Time logic 

// This function updates the values of nextNoteTime and currentStep. We call it when we have programed a step, so we can start to prepare for the next one
function nextStep() {
  const secondsPerBeat = 60.0 / bpm;
  const secondsPerStep = secondsPerBeat / 4;   // seconds per sixtinth notes (0.125 s for 60bpm)

  nextNoteTime += secondsPerStep;              // we add 0.125 secs
  currentStep = (currentStep + 1) % STEPS;     // vwe add one step and when we reach 16, it goes back to zero
}

// We play it when we are at least 100 ms away from the next step
function scheduleStep(stepIndex, time) {  
  for (const track of tracks) { // we check which note(s) to play (we have in this case two tracks, note1 and note2) 
    if (track.active && track.buffer && track.pattern[stepIndex] === 1) {   // If there is a 1 in track[currentStep] ([stepIndex]) in a track we play it at nextNoteTime (time). We also verify that the sounds have been loaded and that the track is active
      playSoundAt(track.buffer, time);  // function already explained that plays a sound at a certain time 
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


// 5. startLoop(), stopLoop() functions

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

loadRhythm();   // loading the sounds

const gameAudio = {   // Audio object with two functions start and stop
  start() { 
    audioCtx.resume();    // restarts the context -> the internal clock starts running
    tracks.forEach((track, i) => { track.active = (i === 0); });  // if i == 0 only activates the first position (kick) at the beggining of the game. The other elements activate when you eat a note  
    startLoop();  // isPlaying = true ; Restarts the pattern
  },
  stop: stopLoop,   // We reasign the function stopLoop to the function stop (just changes the name)
  addNextTrack() {
    const next = tracks.find((track) => !track.active);   // Checks the next not activated track and puts the dictionary element (with all variables) into a variable for ex: highhat
    if (next) next.active = true;   // activates the next drum instrument (in the same order as in the dictionary)
  }
};
