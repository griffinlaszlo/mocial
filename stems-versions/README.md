Earlier stem player designs, rebuilt from the edits that made them. Pick one
with the V switch in the title bar (`player-versions.js`); the older ones load
the first time you pick them, V2 is the live `stems.js`. They run on
today's audio in `stems/`: Howl's pads play its line clips, since the old vox
clips were re-cut.

- `v0-first-desk` - the first desk: long chops of each song, a crossfader and a
  fader per deck.
- `v1-short-shots` - short vocal shots on a 4x4 grid and buttons that fire on
  the press.
- V2 (live: `../stems.js`) - Howl's acapella cut by lyric line in tabs, ad-libs,
  and REC / SAVE MP3.
- `v3-decks` - DJ-software style. The two songs scroll past a fixed playhead
  as coloured waveforms, with the instrumentals on top and the acapellas
  below. The acapella lanes stay empty until a voice actually plays (the VOX
  stem or a vocal pad), and it scrolls away from there. Each deck has a jog
  wheel you can grab and scratch, an overview you can click to jump,
  INST / VOX and SYNC. SYNC
  matches the other deck's tempo without changing pitch and keeps the bars
  lined up. The mixer has three-band EQ per deck, channel faders with
  meters, a pads knob and a crossfader. The waveforms come from
  `../stems/waveforms.json`: low / mid / high loudness at 100 frames a
  second. V3 is the newest, so the icon opens it first, but it lives here
  and loads on first use; `stems.js` is still V2.
  Scratching: once a deck has loaded, its instrumental and acapella are
  decoded into mono copies, about 30 MB a deck, and an AudioWorklet plays
  them at the hand's speed, either way. The playback follows the hand on a
  spring; one turn of the wheel is 1.8 s of music, like a 33 1/3 record.
  Letting go of a playing deck spins it back up and hands back to the
  stems.
