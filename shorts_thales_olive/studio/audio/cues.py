"""The sound list for the Thales short. Times are seconds on the voice clock.

EFFECTS: (time, sound, options)   the sound's audible start lands on `time`; peak = level in dBFS;
                                  duck=True makes it step right back while the narrator speaks
AMBIENCE / MUSIC: (from, to, sound, options)   level = loudness in dBFS; src = where in the recording to start
Sounds live in audio/lib (sources and licences: audio/LICENSES.csv).
"""

EFFECTS = [
    # hook: the rent is paid at the press
    (0.30, 'coin_bag_short', dict(peak=-13, pan_=0.15)),
    (1.08, 'wood_creak_b', dict(peak=-21, pan_=-0.3)),
    (1.96, 'coin_pouch_wood', dict(peak=-13)),
    # the winter grove
    (4.36, 'whoosh_fast_b', dict(peak=-13, anchor='peak')),
    (6.72, 'wood_creak', dict(peak=-13, pan_=-0.35, rate=0.8)),
    # Thales, famous for being broke: one lonely coin
    (8.12, 'whoosh_fast_c', dict(peak=-14, anchor='peak')),
    (10.60, 'whistle_down', dict(peak=-22, fout=0.1)),
    (11.17, 'coin_single', dict(peak=-11, trim=(0.40, 0.66))),
    # he walks into town and hands out coins; everyone stops
    (11.42, 'whoosh_fast_b', dict(peak=-13, anchor='peak', rate=1.1)),
    (11.78, 'steps_stone', dict(peak=-12, trim=(0.0, 1.75), pan_=-0.25, fout=0.15)),
    (13.30, 'coin_bag_shake', dict(peak=-15, pan_=-0.2)),
    (13.52, 'coin_drop_stone', dict(peak=-10, pan_=0.2)),
    (14.93, 'record_scratch', dict(peak=-11, trim=(0.1, 0.55), fout=0.12)),
    # the press owner grabs the coins
    (15.30, 'whoosh_fast_c', dict(peak=-14, anchor='peak', rate=0.92)),
    (16.82, 'boing', dict(peak=-15, trim=(0.0, 0.5), fout=0.2)),
    (18.90, 'coin_bag_shake', dict(peak=-11, pan_=0.15)),
    (19.62, 'coins_hand_b', dict(peak=-15, pan_=0.15)),
    # the next press, and the next: a sign goes up on each
    (21.68, 'whoosh_fast_d', dict(peak=-15, anchor='peak')),
    (21.95, 'steps_stone', dict(peak=-12, trim=(0.0, 1.2), pan_=0.2, fout=0.15)),
    (23.10, 'wood_hit', dict(peak=-10)),
    (23.10, 'pop', dict(peak=-18)),
    (24.00, 'wood_knock', dict(peak=-10, rate=0.92)),
    (24.00, 'pop', dict(peak=-18, rate=1.12)),
    (24.72, 'whoosh_fast_b', dict(peak=-13, anchor='peak', rate=0.9)),
    (25.80, 'wood_hit', dict(peak=-10, rate=1.1)),
    (25.80, 'pop', dict(peak=-18, rate=0.9)),
    # the whole town is laughing
    (27.16, 'whoosh_fast_d', dict(peak=-15, anchor='peak', rate=0.9)),
    (27.30, 'laugh_small_crowd', dict(peak=-9, fin=0.2, fout=1.0, duck=True)),
    (30.10, 'laugh_small_crowd', dict(peak=-10, trim=(0.2, 2.6), fin=0.15, fout=1.0, duck=True, pan_=-0.3)),
    (28.20, 'laugh_men', dict(peak=-10, trim=(0.3, 3.9), fin=0.2, fout=0.9, pan_=0.3, duck=True)),
    (32.08, 'wink_ting', dict(peak=-19)),
    (31.95, 'steps_stone', dict(peak=-16, trim=(0.0, 1.75), fout=0.3)),
    # spring: every tree explodes with olives
    (33.48, 'whoosh_fast_b', dict(peak=-12, anchor='peak')),
    (35.22, 'bush_move', dict(peak=-10, fout=0.5)),
    (35.24, 'pop', dict(peak=-14)),
    (35.36, 'pop', dict(peak=-16, rate=1.18, pan_=-0.4)),
    (35.47, 'pop', dict(peak=-16, rate=0.88, pan_=0.4)),
    (35.60, 'pop', dict(peak=-18, rate=1.3, pan_=0.15)),
    # every farmer grabs his baskets and runs
    (36.54, 'whoosh_fast_c', dict(peak=-13, anchor='peak')),
    (37.14, 'cloth_rustle', dict(peak=-13, trim=(0.0, 0.9), fout=0.2)),
    (38.40, 'zip_run', dict(peak=-19)),
    (38.36, 'run_gravel', dict(peak=-17, trim=(0.0, 1.9), pan_=-0.3, fout=0.4)),
    (38.60, 'run_gravel_stop', dict(peak=-17, trim=(0.7, 2.6), pan_=0.4, fout=0.4)),
    # the same name on every door
    (39.26, 'riser', dict(peak=-11, anchor='start', fin=0.3, fout=0.04)),
    (40.40, 'wood_hit', dict(peak=-11, pan_=-0.3)),
    (41.70, 'wood_knock', dict(peak=-11, pan_=0.3)),
    # Thales.
    (42.30, 'impact_boom', dict(peak=-8, trim=(0.0, 2.6), fout=1.2)),
    (42.30, 'tom_big', dict(peak=-15, lp=2500, fout=0.6)),
    (42.30, 'punch', dict(peak=-11, fout=0.3)),
    (42.30, 'sub_drop', dict(peak=-8, fout=0.3)),
    (42.30, 'stamp', dict(peak=-12, trim=(0.45, 1.3))),
    (42.30, 'sub_boom', dict(peak=-11, trim=(0.9, 2.4), lp=160, fout=0.7)),
    # on the roof, reading the sky
    (46.10, 'shimmer', dict(peak=-9)),
    (46.16, 'ding', dict(peak=-15)),
    (48.20, 'gem_sparkle', dict(peak=-20, fout=0.5)),
    # the line of farmers, coins in hand
    (48.96, 'whoosh_fast_b', dict(peak=-12, anchor='peak', rate=1.08)),
    (51.66, 'coins_hand_a', dict(peak=-7, trim=(0.4, 1.3), pan_=0.2)),
    (53.28, 'coins_fall', dict(peak=-12, trim=(0.38, 0.97), pan_=-0.2)),
    (54.30, 'coin_bag_drop', dict(peak=-10, trim=(0.65, 1.54))),
    # a fortune in one season
    (54.96, 'coins_dumped', dict(peak=-8, trim=(0.55, 2.4), fout=0.5)),
    (55.58, 'kaching_b', dict(peak=-12)),
    (55.62, 'sparkle', dict(peak=-15)),
    (54.82, 'whoosh_fast_d', dict(peak=-15, anchor='peak')),
    # back to the stars
    (56.36, 'whoosh_fast_c', dict(peak=-13, anchor='peak', rate=0.85)),
    (58.60, 'shimmer', dict(peak=-10, rate=0.9)),
]

AMBIENCE = [
    (0.0, 4.5, 'birds_town', dict(level=-41, src=5, fin=0.05, fout=0.4)),
    (4.3, 8.3, 'wind_bare_trees', dict(level=-31, src=4, fin=0.4, fout=0.6)),
    (8.1, 11.6, 'birds_town', dict(level=-39, src=20, fin=0.4, fout=0.4)),
    (11.4, 14.52, 'market_esperaza', dict(level=-30, src=10, fin=0.3, fout=0.07)),  # cut: "everyone stops"
    (15.3, 27.4, 'crowd_walla', dict(level=-38, src=2, fin=0.5, fout=0.6)),
    (27.2, 33.6, 'market_esperaza', dict(level=-36, src=50, fin=0.6, fout=1.2)),
    (33.4, 39.9, 'birds_town', dict(level=-33, src=30, fin=0.3, fout=0.8)),
    (36.5, 42.26, 'market_esperaza', dict(level=-34, src=40, fin=0.5, fout=0.05)),  # cut: silence before "Thales."
    (43.0, 49.1, 'crickets_night', dict(level=-36, src=3, fin=0.5, fout=0.6)),
    (43.0, 49.1, 'wind_bare_trees', dict(level=-41, src=20, lp=1200, fin=0.8, fout=0.8)),
    (48.9, 55.0, 'market_esperaza', dict(level=-34, src=25, fin=0.4, fout=0.5)),
    (54.8, 56.5, 'birds_town', dict(level=-40, src=12, fin=0.3, fout=0.4)),
    (56.3, 64.13, 'crickets_night', dict(level=-36, src=30, fin=0.5, fout=3.0)),
    (56.3, 64.13, 'wind_bare_trees', dict(level=-42, src=35, lp=1200, fin=0.8, fout=3.0)),
]

MUSIC = [
    # one driving bed, made for this film; it stops dead on "everyone stops" and for the beat before "Thales."
    (0.0, 64.13, 'music_bed', dict(level=-25.5, fin=0.03, fout=1.2, curve=[
        (0, 4), (14.40, 4), (14.50, -40), (15.20, -40), (15.40, 4), (16, 4), (19, 0),
        (41.9, 0), (42.12, -45), (42.28, -45), (42.36, 1.5), (44, 0), (60.5, 0), (64.13, -3)])),
]

# Overall trims in dB: effects and ambience against the voice.
FX_GAIN = 5.0
AMB_GAIN = 4.0
