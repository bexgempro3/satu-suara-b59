#!/usr/bin/env python3
"""
Bespoke diegetic SFX & frame-locked emotional score generator for
"Satu Suara di Bawah Laut" (Submarine B-59, Oct 27, 1962).

Outputs 48 kHz 16-bit stereo WAVs in public/audio/sfx/:
- ambience-sub.wav      (49.0s, -6 dBFS): diesel-electric hum, pipe hiss, hull creaks
- ambience-ocean.wav    (16.0s, -6 dBFS): night Sargasso Sea swells + wind
- sfx-depth-charge.wav  (4.8s,  -2 dBFS): underwater shockwave + convolved hull ring
- sfx-sonar-ping.wav    (2.2s,  -2 dBFS): modal ASW sonar ping + ocean echo
- sfx-panel-latch.wav   (1.4s,  -2 dBFS): heavy steel safety shield + key lock click
- sfx-ballast-blow.wav  (4.5s,  -2 dBFS): brass valve squeak + compressed-air blow roar
- sfx-transition.wav    (0.8s,  -2 dBFS): subtle metallic air-shift cut riser
- score-film.wav        (60.0s, -6 dBFS): frame-locked bowed strings + 0.8s pre-climax dropout + calm chord bloom
"""

import os
import wave
import numpy as np
from scipy import signal

SR = 48000
OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "audio", "sfx")


def write_wav(path: str, stereo: np.ndarray, target_dbfs: float = -2.0, fade_in_ms: float = 10.0, fade_out_ms: float = 30.0):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    x = np.array(stereo, dtype=np.float64)
    if x.ndim == 1:
        x = np.stack([x, x], axis=0)
    assert x.shape[0] == 2

    # DC removal
    x = x - np.mean(x, axis=1, keepdims=True)

    # Smooth edge fades
    n = x.shape[1]
    fi = min(n // 4, int(SR * fade_in_ms / 1000.0))
    fo = min(n // 4, int(SR * fade_out_ms / 1000.0))
    if fi > 1:
        x[:, :fi] *= np.linspace(0.0, 1.0, fi)[None, :]
    if fo > 1:
        x[:, -fo:] *= np.linspace(1.0, 0.0, fo)[None, :]

    peak = np.max(np.abs(x))
    if peak > 1e-9:
        gain = (10.0 ** (target_dbfs / 20.0)) / peak
        x *= gain

    pcm = np.clip(x.T * 32767.0, -32768, 32767).astype("<i2")
    with wave.open(path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"wrote {os.path.basename(path)} ({n / SR:.2f}s, peak={target_dbfs} dBFS)")


def bandpass(x: np.ndarray, low: float, high: float, order: int = 3) -> np.ndarray:
    sos = signal.butter(order, [low, high], btype="bandpass", fs=SR, output="sos")
    return signal.sosfiltfilt(sos, x)


def lowpass(x: np.ndarray, cutoff: float, order: int = 3) -> np.ndarray:
    sos = signal.butter(order, cutoff, btype="lowpass", fs=SR, output="sos")
    return signal.sosfiltfilt(sos, x)


def highpass(x: np.ndarray, cutoff: float, order: int = 3) -> np.ndarray:
    sos = signal.butter(order, cutoff, btype="highpass", fs=SR, output="sos")
    return signal.sosfiltfilt(sos, x)


def make_room_ir(rng: np.random.Generator, dur: float = 1.6, rt60: float = 1.1, metallic: bool = True) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    decay = np.exp(-6.9078 * t / rt60)
    ir = noise * decay
    if metallic:
        for f, amp in [(142.0, 0.45), (268.0, 0.35), (415.0, 0.2), (690.0, 0.12)]:
            ir += amp * np.sin(2.0 * np.pi * f * t) * np.exp(-t * 3.8)
    ir = lowpass(ir, 3200.0)
    ir /= np.max(np.abs(ir)) + 1e-9
    return ir


def convolve_stereo(sig: np.ndarray, ir_l: np.ndarray, ir_r: np.ndarray, wet: float = 0.32) -> np.ndarray:
    wl = signal.fftconvolve(sig[0], ir_l, mode="full")[: sig.shape[1]]
    wr = signal.fftconvolve(sig[1], ir_r, mode="full")[: sig.shape[1]]
    return (1.0 - wet) * sig + wet * np.stack([wl, wr], axis=0)


def gen_ambience_sub(rng: np.random.Generator):
    dur = 49.0
    n = int(SR * dur)
    t = np.arange(n) / SR

    # Low diesel-electric battery drone + 55Hz/110Hz hum
    hum = (
        0.55 * np.sin(2 * np.pi * 55.0 * t)
        + 0.28 * np.sin(2 * np.pi * 110.2 * t + 0.3)
        + 0.16 * np.sin(2 * np.pi * 165.0 * t + 1.1)
    ) * (0.85 + 0.15 * np.sin(2 * np.pi * 0.35 * t))

    # Humid steam pipe hiss + ventilation rumble
    pink_l = lowpass(rng.standard_normal(n), 1400.0) * 0.22
    pink_r = lowpass(rng.standard_normal(n), 1400.0) * 0.22
    hiss_l = bandpass(rng.standard_normal(n), 2100.0, 5200.0) * 0.06 * (0.7 + 0.3 * np.sin(2 * np.pi * 0.24 * t))
    hiss_r = bandpass(rng.standard_normal(n), 2100.0, 5200.0) * 0.06 * (0.7 + 0.3 * np.sin(2 * np.pi * 0.24 * t + 0.7))

    # Stick-slip hull pressure creaks at realistic intervals
    creaks = np.zeros((2, n))
    for ct in [4.2, 11.8, 19.5, 25.0, 31.8, 37.9, 41.2]:
        idx = int(ct * SR)
        cdur = int(0.85 * SR)
        if idx + cdur >= n:
            continue
        tc = np.arange(cdur) / SR
        f0 = 92.0 + 35.0 * rng.random()
        sweep = np.sin(2 * np.pi * (f0 * tc - 18.0 * tc * tc))
        pulse = (0.6 + 0.4 * np.sin(2 * np.pi * 19.0 * tc)) * np.exp(-tc * 3.8) * np.sin(np.pi * tc / 0.85)
        pan = 0.3 + 0.4 * rng.random()
        creaks[0, idx:idx + cdur] += sweep * pulse * 0.35 * (1.0 - pan)
        creaks[1, idx:idx + cdur] += sweep * pulse * 0.35 * pan

    bed = np.stack([hum + pink_l + hiss_l, hum + pink_r + hiss_r], axis=0) + creaks
    # Smooth fade out as submarine surfaces around 47.7s
    fade_start = int(46.8 * SR)
    bed[:, fade_start:] *= np.linspace(1.0, 0.05, n - fade_start)[None, :]
    write_wav(os.path.join(OUT_DIR, "ambience-sub.wav"), bed, target_dbfs=-6.0)


def gen_ambience_ocean(rng: np.random.Generator):
    dur = 16.0
    n = int(SR * dur)
    t = np.arange(n) / SR
    wave_env_l = 0.55 + 0.45 * np.sin(2 * np.pi * 0.19 * t)
    wave_env_r = 0.55 + 0.45 * np.sin(2 * np.pi * 0.19 * t + 0.65)
    surf_l = bandpass(rng.standard_normal(n), 120.0, 2600.0) * wave_env_l
    surf_r = bandpass(rng.standard_normal(n), 120.0, 2600.0) * wave_env_r
    swell_sub = lowpass(rng.standard_normal(n), 140.0) * 0.65
    wind = bandpass(rng.standard_normal(n), 450.0, 1400.0) * (0.18 + 0.1 * np.sin(2 * np.pi * 0.11 * t))
    ocean = np.stack([surf_l + swell_sub + wind, surf_r + swell_sub + wind], axis=0)
    write_wav(os.path.join(OUT_DIR, "ambience-ocean.wav"), ocean, target_dbfs=-6.0, fade_in_ms=450.0, fade_out_ms=600.0)


def gen_depth_charge(rng: np.random.Generator):
    dur = 4.8
    n = int(SR * dur)
    t = np.arange(n) / SR

    # Sharp underwater cavitation crack + massive sub-bass drop (68Hz -> 28Hz)
    crack = highpass(rng.standard_normal(n), 900.0) * np.exp(-t * 36.0) * 0.75
    freq = 28.0 + 42.0 * np.exp(-t * 5.2)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    boom = np.sin(phase) * np.exp(-t * 1.45) * 1.25
    thump = lowpass(rng.standard_normal(n), 280.0) * np.exp(-t * 2.1) * 0.8

    # Metallic submarine hull rattle & bolt clinks (granular micro-impacts)
    rattle = np.zeros((2, n))
    for k in range(38):
        pos = int((0.04 + (rng.random() ** 1.6) * 2.1) * SR)
        mlen = int(0.18 * SR)
        if pos + mlen >= n:
            continue
        tm = np.arange(mlen) / SR
        mf = 380.0 + rng.random() * 1400.0
        clink = (np.sin(2 * np.pi * mf * tm) + 0.5 * np.sin(2 * np.pi * mf * 1.53 * tm)) * np.exp(-tm * 24.0)
        pan = rng.random()
        rattle[0, pos:pos + mlen] += clink * 0.25 * (1.0 - pan)
        rattle[1, pos:pos + mlen] += clink * 0.25 * pan

    dry = np.stack([boom + thump + crack, boom + thump + crack * 0.95], axis=0) + rattle
    ir_l = make_room_ir(rng, 2.2, 1.4, metallic=True)
    ir_r = make_room_ir(rng, 2.2, 1.45, metallic=True)
    wet = convolve_stereo(dry, ir_l, ir_r, wet=0.45)
    write_wav(os.path.join(OUT_DIR, "sfx-depth-charge.wav"), wet, target_dbfs=-2.0, fade_in_ms=4.0, fade_out_ms=250.0)


def gen_sonar_ping(rng: np.random.Generator):
    dur = 2.2
    n = int(SR * dur)
    t = np.arange(n) / SR
    # Classic ASW hull-penetrating ping (~1340 Hz modal bell + subtle second harmonic)
    env = np.minimum(1.0, t / 0.008) * np.exp(-t * 2.9)
    ping = (np.sin(2 * np.pi * 1340.0 * t) + 0.22 * np.sin(2 * np.pi * 2688.0 * t)) * env
    sig = np.stack([ping * 0.95, ping * 1.0], axis=0)
    ir_l = make_room_ir(rng, 1.5, 1.2, metallic=True)
    ir_r = make_room_ir(rng, 1.5, 1.25, metallic=True)
    wet = convolve_stereo(sig, ir_l, ir_r, wet=0.42)
    write_wav(os.path.join(OUT_DIR, "sfx-sonar-ping.wav"), wet, target_dbfs=-2.0, fade_in_ms=3.0, fade_out_ms=120.0)


def gen_panel_latch(rng: np.random.Generator):
    dur = 1.4
    n = int(SR * dur)
    t = np.arange(n) / SR
    out = np.zeros((2, n))

    # Impact 1 (t=0.02s): heavy steel T-5 safety shield slamming open
    for idx, freqs, amp in [
        (int(0.02 * SR), [210.0, 520.0, 940.0, 1780.0], 0.9),
        (int(0.45 * SR), [680.0, 1450.0, 2900.0], 0.55),
    ]:
        mlen = int(0.35 * SR)
        tm = np.arange(mlen) / SR
        hit = sum(np.sin(2 * np.pi * f * tm) * np.exp(-tm * (14.0 + i * 7.0)) for i, f in enumerate(freqs))
        hit += bandpass(rng.standard_normal(mlen), 800.0, 4500.0) * np.exp(-tm * 55.0) * 0.6
        out[0, idx:idx + mlen] += hit * amp
        out[1, idx:idx + mlen] += hit * amp * 0.92

    ir_l = make_room_ir(rng, 0.8, 0.55, metallic=True)
    ir_r = make_room_ir(rng, 0.8, 0.6, metallic=True)
    wet = convolve_stereo(out, ir_l, ir_r, wet=0.28)
    write_wav(os.path.join(OUT_DIR, "sfx-panel-latch.wav"), wet, target_dbfs=-2.0, fade_in_ms=3.0, fade_out_ms=60.0)


def gen_ballast_blow(rng: np.random.Generator):
    dur = 4.5
    n = int(SR * dur)
    t = np.arange(n) / SR

    # First 0.65s: heavy brass valve wheel turning squeak + ratchet clicks
    squeak_len = int(0.65 * SR)
    ts = np.arange(squeak_len) / SR
    squeak = np.sin(2 * np.pi * (310.0 * ts + 65.0 * np.sin(2 * np.pi * 6.0 * ts))) * np.sin(np.pi * ts / 0.65) * 0.45

    # 0.5s -> 4.5s: explosive compressed high-pressure air & bubbling water purge
    blast_env = np.clip((t - 0.45) / 0.18, 0.0, 1.0) * np.exp(-np.maximum(0.0, t - 0.65) * 0.52)
    air_hi = bandpass(rng.standard_normal(n), 900.0, 6200.0) * blast_env * 0.75
    air_lo = lowpass(rng.standard_normal(n), 380.0) * blast_env * 0.95
    air_r = bandpass(rng.standard_normal(n), 900.0, 6200.0) * blast_env * 0.75

    out = np.stack([air_hi + air_lo, air_r + air_lo], axis=0)
    out[:, :squeak_len] += squeak[None, :] * 0.65
    write_wav(os.path.join(OUT_DIR, "sfx-ballast-blow.wav"), out, target_dbfs=-2.0, fade_in_ms=8.0, fade_out_ms=250.0)


def gen_transition_riser(rng: np.random.Generator):
    dur = 0.8
    n = int(SR * dur)
    t = np.arange(n) / SR
    env = np.sin(np.pi * t / dur) ** 1.4
    whoosh_l = bandpass(rng.standard_normal(n), 180.0, 1100.0) * env
    whoosh_r = bandpass(rng.standard_normal(n), 180.0, 1100.0) * env
    sub = np.sin(2 * np.pi * (48.0 + 30.0 * t) * t) * env * 0.55
    write_wav(os.path.join(OUT_DIR, "sfx-transition.wav"), np.stack([whoosh_l + sub, whoosh_r + sub], axis=0), target_dbfs=-2.0)


def gen_score(rng: np.random.Generator):
    """
    60.0s frame-locked emotional score:
    - 0.0s..16.5s: Sparse bowed cello/contrabass drone (D2 + A2)
    - 16.5s..40.5s: Rising tension ostinato pulse + dissonant minor-2nd swell
    - 40.55s..42.15s: CRITICAL pre-climax musical dropout (silence before Arkhipov's refusal)
    - 42.20s..60.0s: Warm resonant chord bloom (Dm -> Bbmaj7 -> Dsus2) as B-59 surfaces
    - Midrange scoop (-4 dB around 800-2500 Hz) so narration cuts through cleanly
    """
    dur = 60.0
    n = int(SR * dur)
    t = np.arange(n) / SR

    def bowed_note(freq: float, start_s: float, end_s: float, amp: float = 0.3, pan: float = 0.5) -> np.ndarray:
        i0 = max(0, int(start_s * SR))
        i1 = min(n, int(end_s * SR))
        if i1 <= i0:
            return np.zeros((2, n))
        nt = np.arange(i1 - i0) / SR
        dur_n = (i1 - i0) / SR
        att = min(1.2, dur_n * 0.35)
        rel = min(1.5, dur_n * 0.35)
        env = np.minimum(1.0, nt / max(0.05, att)) * np.minimum(1.0, (dur_n - nt) / max(0.05, rel))
        vib = 1.0 + 0.0025 * np.sin(2 * np.pi * 4.8 * nt)
        # Detuned stereo pair (+/- 8 cents)
        f_l = freq * (2 ** (-8 / 1200)) * vib
        f_r = freq * (2 ** (8 / 1200)) * vib
        ph_l = 2 * np.pi * np.cumsum(f_l) / SR
        ph_r = 2 * np.pi * np.cumsum(f_r) / SR
        wave_l = np.sin(ph_l) + 0.42 * np.sin(2 * ph_l) + 0.18 * np.sin(3 * ph_l)
        wave_r = np.sin(ph_r) + 0.42 * np.sin(2 * ph_r) + 0.18 * np.sin(3 * ph_r)
        out = np.zeros((2, n))
        out[0, i0:i1] = wave_l * env * amp * (1.15 - 0.3 * pan)
        out[1, i0:i1] = wave_r * env * amp * (0.85 + 0.3 * pan)
        return out

    score = np.zeros((2, n))
    # Act 1: D2 (73.42), A2 (110.0)
    score += bowed_note(73.42, 0.5, 16.8, 0.42, 0.45)
    score += bowed_note(110.0, 5.5, 16.6, 0.24, 0.6)

    # Act 2 Escalation: rising tension D2, F2, Bb2, E3->Eb3 semitone rub
    score += bowed_note(73.42, 16.6, 40.55, 0.48, 0.5)
    score += bowed_note(116.54, 17.5, 29.0, 0.28, 0.35)  # Bb2
    score += bowed_note(155.56, 27.6, 40.55, 0.25, 0.68)  # Eb3 dissonant tension
    score += bowed_note(146.83, 28.0, 40.55, 0.28, 0.32)  # D3

    # Subtle rhythmic low-pulse ostinato (16.8s .. 40.4s)
    pulse_t = 16.8
    step = 0
    while pulse_t < 40.1:
        hit_idx = int((pulse_t + (rng.random() - 0.5) * 0.025) * SR)
        plen = int(0.55 * SR)
        if hit_idx + plen < n:
            tp = np.arange(plen) / SR
            pf = 73.42 if step % 2 == 0 else 82.41
            pwave = np.sin(2 * np.pi * pf * tp) * np.exp(-tp * 6.5) * np.minimum(1.0, tp / 0.015)
            intensity = 0.16 + 0.22 * ((pulse_t - 16.8) / 23.5)
            score[:, hit_idx:hit_idx + plen] += pwave[None, :] * intensity
        pulse_t += 0.92 if pulse_t < 28.0 else 0.62
        step += 1

    # Hard clean pre-climax musical dropout (40.55s .. 42.15s)
    d0 = int(40.50 * SR)
    d1 = int(40.68 * SR)
    d2 = int(42.15 * SR)
    score[:, d0:d1] *= np.linspace(1.0, 0.0, d1 - d0)[None, :]
    score[:, d1:d2] = 0.0

    # Act 3 Climax Bloom -> Calm ocean payoff (42.20s .. 60.0s)
    # Warm Dm -> Bbmaj7 -> Dsus2 resolution
    score += bowed_note(73.42, 42.20, 59.8, 0.52, 0.5)   # D2
    score += bowed_note(146.83, 42.35, 51.5, 0.34, 0.4)  # D3
    score += bowed_note(220.00, 43.20, 59.6, 0.28, 0.65) # A3
    score += bowed_note(261.63, 46.50, 53.5, 0.18, 0.35) # C4 gentle warmth
    score += bowed_note(164.81, 52.00, 59.8, 0.22, 0.55) # E3 open fifth/ninth calm

    # Warm lowpass & hall convolution reverb
    score[0] = lowpass(score[0], 1450.0)
    score[1] = lowpass(score[1], 1450.0)
    ir_l = make_room_ir(rng, 2.4, 2.0, metallic=False)
    ir_r = make_room_ir(rng, 2.4, 2.1, metallic=False)
    score = convolve_stereo(score, ir_l, ir_r, wet=0.38)

    # -4 dB vocal pocket scoop around 800-2500 Hz
    b_eq, a_eq = signal.butter(2, [800.0, 2500.0], btype="bandpass", fs=SR)
    mid_l = signal.filtfilt(b_eq, a_eq, score[0])
    mid_r = signal.filtfilt(b_eq, a_eq, score[1])
    score[0] -= mid_l * 0.37  # ~ -4 dB
    score[1] -= mid_r * 0.37

    write_wav(os.path.join(OUT_DIR, "score-film.wav"), score, target_dbfs=-6.0, fade_in_ms=250.0, fade_out_ms=1200.0)


def main():
    rng = np.random.default_rng(19621027)
    gen_ambience_sub(rng)
    gen_ambience_ocean(rng)
    gen_depth_charge(rng)
    gen_sonar_ping(rng)
    gen_panel_latch(rng)
    gen_ballast_blow(rng)
    gen_transition_riser(rng)
    gen_score(rng)


if __name__ == "__main__":
    main()
