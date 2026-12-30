import numpy as np
#make path as object readeble on different operative system 
from pathlib import Path
#will be necessary for cleaning the pattern text sequence
import re
#useful for translating the amplitude numbers in byte
import struct
#adds an header that gives infornation about byte reading
import wave

# the key is how many subdivision in a bar, the value divides the duration in seconds of a beat (in 4/4 signature)
STEP_DIVISORS = {
    4: 1,
    8: 2,
    12: 3,
    16: 4,
    24: 6,
    32: 8,
}

#sums two different audio signals applying chosen gain to each of them
#a nd b list of samples that have to be of equal length
def mix(a, b, a_gain=1.0, b_gain=1.0):
    
    if len(a) != len(b):
        raise ValueError('Length, does not match, add silence to the shortest one')
    
    return [x * a_gain + y * b_gain for x, y in zip(a, b)]

#fits either too shorts or too long list of samples to the chosen number of samples, padding with silence the void if the list is too short
def fit(wave_data, n_samples):
    if n_samples < 0:
        raise ValueError('Number of samples must be non-negative')
    
    void_samples = max(0, n_samples - len(wave_data))
    return wave_data[:n_samples] + [0.0] * void_samples

#normalize all amplitude samples, scaling the peak 0.95 and keeping the ratio with the rest of the samples
def normalize(wave_data, peak = 0.95):
    #stops if void wave_data
    if not wave_data:
        return []
    #finds the highest value in absolute value (either positive or negative)
    max_val = max(abs(s) for s in wave_data)
    #if silence, no division for zero, returns the silence signal
    if max_val == 0:
        return list(wave_data)
    #computes the normalizing factor for getting the wanted peak out of the max_value
    scale = peak / max_val
    #multiplies all samples for the scaling factor
    return [s * scale for s in wave_data]

#leaving the pattern with only information string
def _clean_pattern(pattern):
    #substituting with ""(void string) all spacings (\s), tab, and let it read consequential characters with +
    #pattern is the string to clear
    return re.sub(r"[\s|]+", "", pattern)

#translates x and . into 1 fof active steps, 0 for resting steps
def read_pattern(pattern):
    steps = []
    for symbol in _clean_pattern(pattern):
        if symbol == 'x':
            steps.append(1)
        elif symbol == '.':
            steps.append(0)
        else:
            raise ValueError('Use only x for a hit and . for a rest')
    return steps

#manages velocity (gain) depending on wheter there are accents X, normal hits x or either silence .
def read_accents(pattern):
    gains = []
    for symbol in _clean_pattern(pattern):
        if symbol == "x":
            gains.append(0.5)
        elif symbol == "X":
            gains.append(1.0)
        elif symbol == ".":
            gains.append(0.0)
        else:
            raise ValueError("Use only x, X and . in an accented pattern.")
    return gains


def _render_gains(
    gains,
    instrument,
    step=16,
    bpm=128,
    sample_rate=48000,
    accent_gains=(1.0, 0.5),
    preserve_tails=True,
    wrap_loop=False,
):
    if step not in STEP_DIVISORS:
        raise ValueError(f'Unsupported step subdivision: {step}')
    
    #
    if not gains:
        return []
    #
    step_dur = (60/bpm) / STEP_DIVISORS[step]
    high_gain, low_gain = accent_gains
    #
    total_samples = round(len(gains) * step_dur *sample_rate)

    if not preserve_tails:
        out = []
        for i, gain in enumerate(gains):
            start = round(i * step_dur * sample_rate)
            end = round((i+1) * step_dur * sample_rate)
            slot_len = end - start
            if gain > 0:
                scale = high_gain if gain == 1.0 else low_gain
                wave_data = [s * scale for s in instrument(sample_rate=sample_rate)]
            else: 
                wave_data = []
            #
            out.extend(fit(wave_data, slot_len))
        return out

    buffer = [0.0] * total_samples
    for i, gain in enumerate(gains):
        if gain == 0:
            continue
        scale = high_gain if gain == 1.0 else low_gain
        hit = instrument(sample_rate=sample_rate)
        start = round(i * step_dur * sample_rate)

        if wrap_loop:
            for offset, sample in enumerate(hit):
                buffer[(start + offset) % total_samples] += sample * scale
        else:
            needed = start + len(hit)
            if needed > len(buffer):
                buffer.extend([0.0] * (needed - len(buffer)))
            for offset, sample in enumerate(hit):
                buffer[start + offset] += sample * scale
    return buffer


def render_pattern(pattern,
                   instrument,
                   step = 16,
                   bpm = 128,
                   sample_rate=48000,
                   preserve_tails=True,
                   wrap_loop=False,
):
    gains = read_pattern(pattern)
    return _render_gains(
        gains,
        instrument,
        step=step,
        bpm=bpm,
        sample_rate=sample_rate,
        accents_gains=(1.0,1.0),
        preserve_tails=preserve_tails,
        wrap_loop=wrap_loop,
    )


def render_accents(
    pattern,
    instrument,
    step=16,
    bpm=128,
    sample_rate=48000,
    accent_gains=(1.0, 0.5),
    preserve_tails=True,
    wrap_loop=False,
):
    gains = read_accents(pattern)
    return _render_gains(
        gains,
        instrument,
        step=step,
        bpm=bpm,
        sample_rate=sample_rate,
        accent_gains=accent_gains,
        preserve_tails=preserve_tails,
        wrap_loop=wrap_loop,
    )
    quarter_step_dur = 60 / bpm
    step_map = {
        4:  quarter_step_dur,
        8:  quarter_step_dur / 2,
        12: quarter_step_dur / 3, 
        16: quarter_step_dur / 4,
        24: quarter_step_dur / 6, 
        32: quarter_step_dur / 8,
    }
    if step not in step_map:
        raise ValueError(f"Unsupported step subdivision: {step}")

    sequencer_step = round(step_map[step] * sample_rate)

    steps = read_pattern(pattern)
    slots = []
    for hit in steps:
        if hit == 1:
            wave = instrument(sample_rate=sample_rate)
        else:
            wave = []
        slots.append(fit(wave, sequencer_step))
    return sum(slots, [])


def mix_tracks(waves, gains=None):
    if not waves:
        return []
    if gains is None:
        gains = [1.0] * len(waves)
    if len(gains) != len(waves):
        raise ValueError('Gains length must match waves lengtj')
    
    longest = max([len(wave) for wave in waves])
    result = [0.0] * longest
    for wave, gain in zip(waves, gains):
        result = mix(result, fit(wave, longest), a_gain=1.0, b_gain=g)
    
    return result


def render_track(
    track,
    bpm=128,
    sample_rate=48000,
    accent_gains=(1.0, 0.5),
    preserve_tails=True,
    wrap_loop=False,
):
    if len(track) == 3:
        pattern, instrument, step_s = track
        track_gain = 1.0
    elif len(track) == 4:
        pattern, instrument, step_s, track_gain = track
    else:
        raise ValueError(
            "Tracks need (pattern, instrument, step) or (pattern, instrument, step, gain)"
        )

    wave_data = render_accents(
        pattern,
        instrument,
        step=step_s,
        bpm=bpm,
        sample_rate=sample_rate,
        accent_gains=accent_gains,
        preserve_tails=preserve_tails,
        wrap_loop=wrap_loop,
    )
    if track_gain != 1.0:
        wave_data = [s * track_gain for s in wave_data]
    return wave_data


def render_tracks(
    tracks,
    bpm=128,
    sample_rate=48000,
    accent_gains=(1.0, 0.5),
    preserve_tails=True,
    wrap_loop=False,
    peak=0.95,
):
    waves = [
        render_track(
            track,
            bpm=bpm,
            sample_rate=sample_rate,
            accent_gains=accent_gains,
            preserve_tails=preserve_tails,
            wrap_loop=wrap_loop,
        )
        for track in tracks
    ]
    mixed = mix_tracks(waves)
    if peak is not None and mixed and max(abs(s) for s in mixed) > peak:
        return normalize(mixed, peak=peak)
    return mixed


#for importing sounds


def _resample_linear(samples, src_sr, target_sr):
    if not samples or src_sr == target_sr:
        return samples
    ratio = src_sr / target_sr
    out_len = max(1, round(len(samples) * target_sr / src_sr))
    last = len(samples) - 1
    out = []
    for i in range(out_len):
        pos = i * ratio
        idx = int(pos)
        frac = pos - idx
        if idx >= last:
            out.append(samples[last])
        else:
            out.append(samples[idx] * (1.0 - frac) + samples[idx + 1] * frac)
    return out


def _load_wav_mono(path, trim_tail_db=-80.0):
    try:
        import soundfile as sf
        data, src_sr = sf.read(str(path), dtype="float64", always_2d=True)
        samples = data.mean(axis=1)
    except ImportError:
        from scipy.io import wavfile
        src_sr, data = wavfile.read(str(path))
        if data.ndim > 1:
            data = data.mean(axis=1)

        if data.dtype == np.uint8:
            samples = (data.astype(np.float64) - 128.0) / 128.0
        elif data.dtype == np.int16:
            samples = data.astype(np.float64) / 32768.0
        elif data.dtype == np.int32:
            samples = data.astype(np.float64) / 2147483648.0
        elif data.dtype in (np.float32, np.float64):
            samples = data.astype(np.float64)
        else:
            raise ValueError(f"Unsupported WAV dtype {data.dtype} in {path}")
    # Taglia solo la coda muta preservando l'attacco dal campione 0
    if trim_tail_db is not None and len(samples) > 0:
        threshold = 10 ** (trim_tail_db / 20.0)
        active = np.flatnonzero(np.abs(samples) > threshold)
        samples = samples[: active[-1] + 1] if len(active) > 0 else np.array([], dtype=np.float64)

    return samples.tolist(), int(src_sr)


def make_wav_instrument(wav_path):
    """Converte un file .wav in una funzione instrument(sample_rate=...) con cache."""
    path = Path(wav_path)
    cache = {}

    def instrument(sample_rate=48000):
        if sample_rate not in cache:
            samples, src_sr = _load_wav_mono(path)
            cache[sample_rate] = _resample_linear(samples, src_sr, sample_rate)
        return cache[sample_rate]

    return instrument


def save_wav(path, wave_data, sample_rate=48000, peak=0.95):
    data = wave_data
    if peak is not None and data and max(abs(s) for s in data) > peak:
        data = normalize(data, peak=peak)

    pcm = [round(max(-1.0, min(1.0, s)) * 32767) for s in data]
    out_path = Path(path)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(out_path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sample_rate)
        w.writeframes(struct.pack(f"<{len(pcm)}h", *pcm))