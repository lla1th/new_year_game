"""Игровые эффекты и шумы. Запуск из корня: uv run --with numpy tools/audio/build_game_sounds.py"""
import subprocess
from pathlib import Path

import numpy as np

from build_express_departure import SR, encode, fade, load, lowpass, mix, normalize, resample

ROOT = Path(__file__).resolve().parents[2] / 'public/assets/audio'
SFX = ROOT / 'sfx'
AMB = ROOT / 'ambient'
RNG = np.random.default_rng(31227)


def time(sec):
    return np.arange(round(sec * SR)) / SR


def tone(hz, sec, end=None, decay=5, vibrato=0):
    t = time(sec)
    freq = hz + ((end or hz) - hz) * t / sec + vibrato * np.sin(2*np.pi*9*t)
    return np.sin(2*np.pi*np.cumsum(freq)/SR) * np.exp(-decay*t/sec) * np.minimum(1, t/.002)


def noise(sec, low, high):
    x = RNG.standard_normal(len(time(sec)))
    return normalize(lowpass(x, high) - lowpass(x, low), 0)


def hit(hz, sec, brightness=1):
    return (tone(hz, sec, hz*.89) + .36*tone(hz*2.7, sec, decay=11)
            + brightness*noise(sec, 230, 3800)*np.exp(-22*time(sec)/sec))


def bell(hz, sec=.72):
    return sum(gain*tone(hz*ratio, sec, decay=decay)
               for ratio, gain, decay in [(1, 1, 5), (2.01, .4, 7), (2.67, .23, 10), (4.1, .12, 14)])


def puff(sec, low, high, attack=.15):
    t = time(sec) / sec
    return noise(sec, low, high) * np.minimum(t/attack, (1-t)/(1-attack))**1.5


def effects():
    yield 'click', hit(790, .065), -17
    yield 'typing', hit(490, .043, .5), -25
    yield 'step_floor', mix(.22, [(0, hit(145,.18),1), (.076,hit(215,.12),.52)]), -16
    yield 'step_metal', hit(185,.29) + .32*bell(932,.29), -17
    crunch = [(RNG.uniform(0,.15),hit(RNG.uniform(600,1800),.035),.08) for _ in range(35)]
    yield 'step_snow', mix(.24, crunch + [(0,puff(.23,190,3600),1), (0,hit(112,.16),.32)]), -15
    yield 'pickup', tone(590,.18,1310,3) + .22*tone(1180,.18,2620), -14
    yield 'nope', tone(225,.23,102,3) + .22*tone(451,.23,204,3), -14
    yield 'combine', mix(.43, [(0,hit(340,.11),1),(.055,hit(410,.11),.8),(.09,bell(923,.34),.6)]), -12
    yield 'solve', bell(846,.93) + .55*bell(1269,.93), -13
    yield 'part', hit(375,.57) + .41*bell(1610,.57), -12
    yield 'hihik', mix(.44, [(0,tone(1250,.19,2200),1),(.125,bell(1760,.31),.64)]), -16
    yield 'spitz_bark', resample(load(SFX/'voice_spitz.ogg'),1.08), -10
    yield 'meow', resample(load(SFX/'voice_cat.ogg'),.94), -11
    yield 'cat_giggle', mix(.56, [(i*.115,tone(h,.17,h*.7,4,36),1-i*.13)
                                   for i,h in enumerate([720,813,746,606])]), -15
    yield 'spitz_sneeze', mix(.54, [(0,puff(.21,710,2400,.83),.25),(.2,puff(.32,530,7200,.04),1),
                                    (.2,tone(550,.14,152),.36)]), -11
    yield 'fridge', mix(.62, [(0,hit(111,.24),1),(.05,puff(.41,150,970),.65),(.41,hit(329,.18),.18)]), -12
    for name,h,d in [('door_creak',306,.74),('gate',125,1.26)]:
        t = time(d)
        hinge = (tone(h,d,h*1.65,.6,12) + .35*tone(2*h,d,3.3*h,.65,24))
        hinge *= (.6+.4*np.sin(t*89)) * np.sin(np.pi*t/d)
        yield name, mix(d+.26, [(0,hinge,.55),(0,puff(d,145,1760),.52),(d-.05,hit(h*.61,.3),1)]), -12
    yield 'bulb_in', mix(.25, [(0,hit(476,.11),1),(.065,bell(1750,.18),.55)]), -14
    yield 'bulb_wrong', tone(147,.25,82,3,17) + .23*noise(.25,570,2500), -15
    yield 'garland_on', mix(.96, [(i*.054,bell(RNG.uniform(1300,2700),.46),.6) for i in range(10)]), -15
    for i, hz in enumerate([523,659,784,1047], 1):
        yield f'bell_{i}', bell(hz), -13
    yield 'bell_wrong', bell(283,.34)+bell(306,.34), -15
    yield 'ice_slide', puff(.45,1200,6800,.35)+.14*tone(1600,.45,720,2,43), -16
    yield 'crate_hit', hit(95,.33) + .45*hit(157,.33), -10
    yield 'page_swap', puff(.29,1250,7200,.57)+.38*puff(.29,460,1600,.13), -16
    yield 'whoosh', puff(.44,110,1100,.43), -12
    yield 'tile_slide', mix(.17, [(0,puff(.13,620,3700,.45),.69),(.103,hit(395,.065),1)]), -15
    yield 'box_open', mix(.51, [(0,hit(550,.15),.53),(.08,puff(.3,450,1570),.41),(.31,hit(135,.2),1)]), -12
    yield 'portal', puff(1.05,150,2200,.68) + .22*tone(231,1.05,1190,1.4,27), -13
    yield 'transition', puff(.67,80,900,.29)+.3*puff(.67,1100,3600,.49), -17
    yield 'chime', bell(1230,1.15), -16
    bursts = []
    for t in [.02,.43,.98]:
        bursts += [(t,hit(69,.62),.8), (t,puff(.75,180,5200,.015),1)]
        bursts += [(t+RNG.uniform(.04,.67),hit(RNG.uniform(900,3200),.05),.13) for _ in range(48)]
    yield 'fireworks', mix(1.85, bursts), -11
    yield 'thaw', mix(1.18, [(0,puff(.93,450,5400,.24),1)] +
                       [(i*.081,bell(RNG.uniform(970,2360),.5),.31) for i in range(9)]), -14


def ambience():
    # Целое число периодов за цикл, шум фильтруется в частотной области.
    d = 12
    t = time(d)
    def wave(hz):
        return np.sin(2*np.pi*hz*t)
    yield 'freezer', noise(d,55,390)*.45 + .22*wave(100) + .08*wave(200)*(1+.3*wave(.5))
    yield 'city', noise(d,60,520)*(.62+.19*wave(.25)) + .3*noise(d,320,1750)
    yield 'forest', noise(d,140,1320)*(.63+.3*wave(1/d)+.15*wave(4/d)) + .12*noise(d,1750,4600)
    yield 'factory', noise(d,72,640)*.5 + .13*wave(75) + mix(d, [
        (i*.48, hit(118 if i%2 else 238,.21),.32) for i in range(25)])
    yield 'station', noise(d,80,590)*.43 + mix(d, [
        (1.2,puff(3.2,820,5700),.47), (7.4,puff(2.5,340,3500),.29),
        *[(5+i*.33,hit(132,.26),.34) for i in range(6)]])
    yield 'fair', noise(d,230,1210)*.62 + mix(d, [
        (RNG.uniform(0,d-.5), bell(RNG.uniform(1360,2340),.46),.1) for _ in range(24)])


if __name__ == '__main__':
    AMB.mkdir(exist_ok=True)
    for name, sound, peak in effects():
        encode(normalize(fade(sound,.001,min(.033,len(sound)/SR/4)),peak), SFX, 'sfx_'+name)
    for name, sound in ambience():
        encode(normalize(fade(sound,.008,.008),-16), AMB, 'amb_'+name)
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(SFX/'sfx_clock_tick.ogg'),
                    '-c:a','aac','-b:a','96k',str(SFX/'sfx_clock_tick.m4a')], check=True)
