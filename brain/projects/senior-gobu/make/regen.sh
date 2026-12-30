# regen.sh N SEED : 도는 음성 작업을 잠시 멈추고 빠진 그림만 다시 그린 뒤 이어서 돌린다
cd /tmp/claude-0/s/251241136872/scratchpad/v$1; P=$(pgrep -f "env/bin/python tts3.py"); [ -n "$P" ] && kill -STOP $P; trap '[ -n "$P" ] && kill -CONT $P' EXIT
SEED=$2 env2/bin/python img.py > fix.log 2>&1; tail -1 fix.log
PYTHONPATH=. env2/bin/python - <<'X'
import json,sys
sys.argv=['x'];exec(open('../sh12.py').read().split('I=[')[0])
F=list(json.load(open('../fix.json')));h=[i for i in F if i[0]!='v'];v=[i for i in F if i[0]=='v']
if h: sheet(h,512,292,3,'sh/y.jpg')
if v: sheet(v,300,530,5,'sh/yv.jpg')
X
