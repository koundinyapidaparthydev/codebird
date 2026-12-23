"""Regenerate the public replay data from deterministic, local runs."""
import json
import math
import subprocess
import tempfile
from pathlib import Path

root = Path(__file__).resolve().parent

def robot(patched):
    # Differential drive, 0.4 m track width, 100 ms ticks.
    x, y, heading = 0, 0, 0
    trace = [[x,y,heading]]
    for tick in range(50):
        left, right = (0.8,0.8) if tick < 20 or tick >= 30 else (-math.pi/10,math.pi/10)
        omega = (right-left)/0.4 if patched else (left-right)/0.4
        x += (left+right)*0.05*math.cos(heading)
        y += (left+right)*0.05*math.sin(heading)
        heading += omega*0.1
        trace.append([x,y,heading])
    return trace

def train(patched):
    # Least squares y = 3x, initialized at w = 0.
    w = 0
    xs = [-2,-1,1,2]
    trace = []
    for epoch in range(31):
        loss = sum((w*x-3*x)**2 for x in xs)/len(xs)
        trace.append([loss,w])
        gradient = sum(2*x*(w*x-3*x) for x in xs)
        if patched:
            gradient /= len(xs)
        w -= 0.105*gradient
    return trace

def chip(patched):
    with tempfile.TemporaryDirectory() as tmp:
        exe = str(Path(tmp)/'core')
        subprocess.run(['iverilog',*(['-DPATCH'] if patched else []),'-o',exe,str(root/'core.v')],check=True)
        rows = subprocess.check_output(['vvp',exe],text=True).splitlines()
        return [[0,0]]+[list(map(int,line.split())) for line in rows[:4]]

runs = [[f(False),f(True)] for f in (robot,chip,train)]
assert math.dist(runs[0][1][-1][:2],(1.6,1.6))<1e-6
assert runs[1][0][-1]==[4,0] and runs[1][1][-1]==[5,0]
assert runs[2][0][-1][0]>1000 and runs[2][1][-1][0]<1e-12
(root.parent/'demo'/'traces.js').write_text('export default '+json.dumps(runs)+';\n')
