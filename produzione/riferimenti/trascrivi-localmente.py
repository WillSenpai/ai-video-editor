from faster_whisper import WhisperModel
from pathlib import Path
base=Path(r'C:\Users\William Casotto\AI Video Editor\produzione\riferimenti')
model=WhisperModel('small',device='cpu',compute_type='int8',local_files_only=True,cpu_threads=8)
for i in range(1,5):
 print('Trascrizione video',i,flush=True)
 segments, info=model.transcribe(str(base/f'video-{i}.mp4'),language='it',beam_size=5,vad_filter=True)
 lines=[]
 for s in segments:
  lines.append(f'[{s.start:.2f}-{s.end:.2f}] {s.text.strip()}')
 (base/f'trascrizione-{i}.txt').write_text('\n'.join(lines)+'\n',encoding='utf-8')
 print('Completato video',i, 'segmenti',len(lines),flush=True)
