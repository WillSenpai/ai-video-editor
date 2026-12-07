from pathlib import Path
import subprocess
from faster_whisper import WhisperModel
import numpy as np
original=Path(__file__).resolve().parents[1] / 'motion-system/apertura-camera/voce.m4a'
v2=Path(__file__).resolve().parents[1] / 'claude-code-cinema-voce-v2/voce-montata.m4a'
import sys
model=WhisperModel(sys.argv[1],device='cpu',compute_type='int8',local_files_only=True,cpu_threads=8)
chunks=[(original,45.3,9.5), (original,47.6,3), (original,50.55,4.3),(v2,43.7,7.5)]
if len(sys.argv)>2:
    chunks=[(Path(sys.argv[2]),43.55,5.25)]
for path,a,n in chunks:
    pcm=subprocess.check_output(['ffmpeg','-v','error','-ss',str(a),'-i',str(path),'-t',str(n),'-ac','1','-ar','16000','-f','f32le','-'])
    seq,info=model.transcribe(np.frombuffer(pcm,dtype=np.float32),language='it',beam_size=5,word_timestamps=True,vad_filter=False)
    print(path.name,a,n,flush=True)
    for s in seq:
        print(s.text,flush=True)
        print([(round(a+w.start,2),round(a+w.end,2),w.word) for w in s.words],flush=True)
