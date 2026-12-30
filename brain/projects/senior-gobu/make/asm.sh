# asm.sh N : 썸네일→조립→렌더→소리·받아쓰기·화면표
cd /tmp/claude-0/s/251241136872/scratchpad/v$1; P=env/bin/python
$P extra.py && $P build.py && $P build.py s && $P render.py s >/dev/null 2>&1 && $P render.py >/dev/null 2>&1
for f in out/ep.mp4 out/short.mp4; do echo $f $(ffprobe -v error -show_entries format=duration -of csv=p=0 $f) $(ffmpeg -nostats -i $f -af ebur128=peak=true -f null - 2>&1 | grep -E " I: |Peak:" | tail -2); done
ffmpeg -v error -y -i out/ep.voice.wav -ar 16000 -ac 1 out/e16.wav; $P ../v/asr5.py out/e16.wav
ffmpeg -v error -y -i out/ep.mp4 -vf "fps=1/5.5,scale=320:-1,tile=6x9" -frames:v 1 ../z1.jpg; ffmpeg -v error -y -i out/short.mp4 -vf "fps=1/2,scale=216:-1,tile=8x2" -frames:v 1 ../z2.jpg
for a in "ep.mp4 본편.mp4" "short.mp4 쇼츠.mp4" "thumb.png 썸네일.png"; do set -- $1 $a; cp out/$2 ../final/고부갈등_$1편_$3; done
