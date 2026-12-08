import sys, json, subprocess, numpy as np, soundfile as sf
from faster_whisper import WhisperModel
m = WhisperModel("small.en", device="cpu", compute_type="int8")
for f in sys.argv[1:]:
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',f,'-ar','16000','-ac','1','/tmp/claude-0/s/741733306567/scratchpad/a16.wav'])
    a,_ = sf.read('/tmp/claude-0/s/741733306567/scratchpad/a16.wav', dtype='float32')
    segs,_ = m.transcribe(a, word_timestamps=True)
    W = [(w.word.strip(), w.start, w.end) for s in segs for w in s.words]
    gaps = [W[i+1][1]-W[i][2] for i in range(len(W)-1)]
    text = ' '.join(w for w,_,_ in W)
    hook_end = next((e for w,s,e in W if w.endswith(('.', '?', '!'))), None)
    print(json.dumps(dict(file=f, words=len(W), speech_s=round(W[-1][2]-W[0][1],1), wps=round(len(W)/(W[-1][2]-W[0][1]),2),
        longest_pause=round(max(gaps),2), hook_end=hook_end, end_after_last_word=None, text=text[:600])))
