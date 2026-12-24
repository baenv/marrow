"""The film's first two seconds: a bone in the dark, a drop, and what is inside the bone.
Everything is a distance function, marched pixel by pixel and printed as square dots two pixels wide.
Run from this folder: uv run --with numpy --with numba python bone.py [seconds to look at...]
With no seconds it writes assets/app/bone.mp4."""
import sys, subprocess, numpy as np
from numba import njit, prange

W, H, FPS, LONG = 960, 540, 60, 2.0
HIT = 1.0                                                  # when the drop lands: cues.json, "crack"
RED, GROUND, WHITE = (220, 31, 58), (10, 10, 10), (255, 255, 255)
rng = np.random.default_rng(4)

def blue(n=128):
    """Dots that keep their distance from each other: white noise with its slow part taken out, again and again."""
    f = np.fft.fftfreq(n); g = np.exp(-(f[:, None] ** 2 + f[None] ** 2) * 2 * (np.pi * 1.6) ** 2); v = rng.random((n, n))
    for _ in range(40):
        v = v - np.fft.ifft2(np.fft.fft2(v) * g).real
        o = np.empty(n * n); o[np.argsort(v.ravel())] = (np.arange(n * n) + .5) / (n * n); v = o.reshape(n, n)
    return v

def turn(axis, a):
    x, y, z = np.asarray(axis, float) / np.linalg.norm(axis); c, s, k = np.cos(a), np.sin(a), 1 - np.cos(a)
    return np.array([[c + x*x*k, x*y*k - z*s, x*z*k + y*s], [y*x*k + z*s, c + y*y*k, y*z*k - x*s], [z*x*k - y*s, z*y*k + x*s, c + z*z*k]])

@njit(fastmath=True)
def smin(a, b, k):
    h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * .25

@njit(fastmath=True)
def bone(x, y, z):
    """A shaft that thickens to its ends, and two knuckles on each."""
    c = min(1.12, max(-1.12, x)); u = c / 1.12
    d = np.sqrt((x - c) ** 2 + y * y + z * z) - (.17 + .075 * u * u)
    ax, ay = abs(x), abs(y)
    k = np.sqrt((ax - 1.24) ** 2 + (ay - .215) ** 2 + z * z) - .30
    return smin(d, k, .16) + .0035 * np.sin(23 * x + 5 * y) * np.sin(31 * y + 9 * z) * np.sin(27 * z + 4 * x)

@njit(fastmath=True)
def shard(x, y, z, near, n):
    """The bone, cut to one cell. Says too whether the cut or the bone is the surface."""
    d, inner = bone(x, y, z), False
    for i in range(n):
        q = near[i, 0] * x + near[i, 1] * y + near[i, 2] * z - near[i, 3]
        if q > d: d, inner = q, True
    return d, inner

@njit(fastmath=True)
def blood(x, y, z, balls, n):
    d = 9.0
    for i in range(n):
        q = np.sqrt((x - balls[i, 0]) ** 2 + (y - balls[i, 1]) ** 2 + (z - balls[i, 2]) ** 2) - balls[i, 3]
        d = smin(d, q, .17) if d < 8 else q
    return d

@njit(fastmath=True)
def drop(x, y, z, cy, r, tail):
    """A round cone: a ball, and a point above it."""
    y = y - cy; q = np.sqrt(x * x + z * z); b = (r - .012) / tail; a = np.sqrt(max(1e-6, 1 - b * b)); k = -b * q + a * y
    if k < 0: return np.sqrt(q * q + y * y) - r
    if k > a * tail: return np.sqrt(q * q + (y - tail) ** 2) - .012
    return q * a + y * b - r

@njit(parallel=True, fastmath=True, cache=True)
def draw(R, broken, M, C, seeds, near, count, reach, balls, nb, dy, dr, dt, flat, tone, what):
    """`tone` is how much light a point gives back, `what` is 1 bone, 2 the inside of it, 3 blood."""
    LX, LY, LZ = -.46, .66, -.59; f = 5.0
    for py in prange(H):
        for px in range(W):
            vx, vy, vz = (px + .5 - W / 2) / (H / 2) / f, -(py + .5 - H / 2) / (H / 2) / f, 1.0
            l = np.sqrt(vx * vx + vy * vy + 1); vx /= l; vy /= l; vz /= l
            best, kind, nx, ny, nz, hot = 1e9, 0, 0.0, 0.0, 0.0, 0.0
            if not broken:
                t = 3.2
                for _ in range(80):
                    x, y, z = vx * t, vy * t, vz * t - f
                    ox, oy, oz = R[0,0]*x + R[1,0]*y + R[2,0]*z, R[0,1]*x + R[1,1]*y + R[2,1]*z, R[0,2]*x + R[1,2]*y + R[2,2]*z
                    d = bone(ox, oy, oz)
                    if d < .0012: break
                    t += d * .92
                    if t > 7: break
                if t < 7:
                    e = .004; d = bone(ox, oy, oz); a, b, c = bone(ox + e, oy, oz) - d, bone(ox, oy + e, oz) - d, bone(ox, oy, oz + e) - d
                    best, kind = t, 1; nx, ny, nz = R[0,0]*a + R[0,1]*b + R[0,2]*c, R[1,0]*a + R[1,1]*b + R[1,2]*c, R[2,0]*a + R[2,1]*b + R[2,2]*c
            else:
                for s in range(len(seeds)):
                    cx, cy, cz = C[s, 0], C[s, 1], C[s, 2] + f; b = cx * vx + cy * vy + cz * vz
                    q = cx * cx + cy * cy + cz * cz - b * b; r = reach[s]
                    if q > r * r or b < 0: continue
                    h = np.sqrt(r * r - q); t, far = max(.05, b - h), b + h
                    if t > best: continue
                    m = M[s]; hit = False; inner = False
                    for _ in range(70):
                        x, y, z = vx * t - cx, vy * t - cy, vz * t - cz
                        ox, oy, oz = m[0,0]*x + m[1,0]*y + m[2,0]*z + seeds[s,0], m[0,1]*x + m[1,1]*y + m[2,1]*z + seeds[s,1], m[0,2]*x + m[1,2]*y + m[2,2]*z + seeds[s,2]
                        d, inner = shard(ox, oy, oz, near[s], count[s])
                        if d < .0015: hit = True; break
                        t += d * .92
                        if t > far: break
                    if hit and t < best:
                        e = .004; d = shard(ox, oy, oz, near[s], count[s])[0]
                        a, b2, c = shard(ox + e, oy, oz, near[s], count[s])[0] - d, shard(ox, oy + e, oz, near[s], count[s])[0] - d, shard(ox, oy, oz + e, near[s], count[s])[0] - d
                        best, kind = t, 2 if inner else 1; nx, ny, nz = m[0,0]*a + m[0,1]*b2 + m[0,2]*c, m[1,0]*a + m[1,1]*b2 + m[1,2]*c, m[2,0]*a + m[2,1]*b2 + m[2,2]*c
            t, hit = 1.2, False
            for _ in range(70):
                x, y, z = vx * t, vy * t, vz * t - f
                d = blood(x, y, z, balls, nb) if broken else drop(x, y, z, dy, dr, dt)
                if d < .0015: hit = True; break
                t += d * .9
                if t > best or t > 8: break
            if hit and t < best:
                e = .004
                if broken: a, b, c = blood(x + e, y, z, balls, nb) - d, blood(x, y + e, z, balls, nb) - d, blood(x, y, z + e, balls, nb) - d
                else: a, b, c = drop(x + e, y, z, dy, dr, dt) - d, drop(x, y + e, z, dy, dr, dt) - d, drop(x, y, z + e, dy, dr, dt) - d
                best, kind = t, 3; nx, ny, nz = a, b, c
            if kind == 0: tone[py, px] = 0; what[py, px] = 0; continue
            l = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-9; nx /= l; ny /= l; nz /= l
            light = max(0.0, nx * LX + ny * LY + nz * LZ); rim = max(0.0, 1 + (nx * vx + ny * vy + nz * vz)) ** 3 * max(0.0, nx * .8 - ny * .3)
            if kind == 3:
                k = light * 2; rx, ry, rz = nx * k - LX, ny * k - LY, nz * k - LZ
                hot = max(0.0, -(rx * vx + ry * vy + rz * vz)) ** 26
                v = .30 + 1.05 * light + .5 * rim; v = v + (1.2 - v) * flat
                tone[py, px] = v + (2 + hot * 1.1 * (1 - flat) if hot * (1 - flat) > .12 and v > .6 else 0)
            elif kind == 2: tone[py, px] = .16 + .85 * light + .25 * rim
            else: tone[py, px] = .03 + 1.12 * light ** 1.15 + .55 * rim
            what[py, px] = kind

# ---- the pieces

N = 46
SEEDS = np.stack([np.concatenate([rng.uniform(-1.5, 1.5, N - 12), rng.uniform(-.4, .4, 12)]), rng.uniform(-.34, .34, N), rng.uniform(-.2, .2, N)], 1)
mid = np.abs(SEEDS[:, 0]) < .95; SEEDS[mid, 1] *= .45; SEEDS[mid, 2] *= .7
NEAR, COUNT = np.zeros((N, N, 4)), np.zeros(N, "i8")
for i in range(N):
    for j in range(N):
        if i == j or np.linalg.norm(SEEDS[i] - SEEDS[j]) > 1.1: continue
        n = SEEDS[j] - SEEDS[i]; n = n / np.linalg.norm(n); NEAR[i, COUNT[i]] = [*n, n @ (SEEDS[i] + SEEDS[j]) / 2 - .004]; COUNT[i] += 1
g = np.stack(np.meshgrid(np.linspace(-1.6, 1.6, 110), np.linspace(-.6, .6, 44), np.linspace(-.4, .4, 30), indexing="ij"), -1).reshape(-1, 3)
g = g[np.array([bone(*p) for p in g]) < .02]; own = ((g[:, None] - SEEDS[None]) ** 2).sum(-1).argmin(1)
REACH = np.array([np.linalg.norm(g[own == s] - SEEDS[s], axis=1).max() + .05 if (own == s).any() else 0.0 for s in range(N)])
AXIS, SPIN = rng.standard_normal((N, 3)), rng.uniform(2.5, 7, N) * rng.choice([-1, 1], N)
PUSH = rng.uniform(.55, 1.35, N)
DROPS = 44; A, UP = rng.uniform(0, 2 * np.pi, DROPS), rng.uniform(-1.6, .5, DROPS); FAR, BIG = rng.uniform(.55, 2.3, DROPS), rng.uniform(.03, .13, DROPS) ** 1.0
NOISE = np.tile(blue(), (H // 128 + 1, W // 128 + 1))[:H, :W]

def frame(t):
    base = turn([0, 0, 1], .27) @ turn([0, 1, 0], .30) @ turn([1, 0, 0], .35 + .5 * t); 
    tone, what = np.zeros((H, W)), np.zeros((H, W), "i8"); beat = lambda at: np.exp(-((t - at - .06) / .06) ** 2) if t >= at - .1 else 0
    balls, nb, dy, dr, dt, flat = np.zeros((DROPS + 6, 4)), 1, 9., .1, .3, 0.
    M, C = np.zeros((N, 3, 3)), np.zeros((N, 3)); after = t - HIT
    if after < 0:
        swell = 1 + .10 * beat(0) + .10 * beat(.5); dr = .165 * (.92 + .1 * min(1, t / .58)) * swell; fall = max(0, (t - .58) / .42)
        dy = .80 - .05 * t + -.44 * fall ** 2; dt = dr * (2.5 + .9 * fall ** 1.5)
    else:
        go = (1 - np.exp(-after * 5.2)) * .62 + after * .28       # thrown hard, then it hangs
        for s in range(N):
            at = base @ SEEDS[s]; way = np.array([at[0] * 1.15, at[1] * 2.2 - .15 + .1 * np.sin(s), at[2] - .35 - .5 * (s % 3 == 0)]); way = way / (np.linalg.norm(way) + .25)
            C[s] = at + way * go * PUSH[s] * np.array([2.5, 1.9, 2.0]); M[s] = turn(AXIS[s], SPIN[s] * go) @ base
        grow = min(1, after / .16); u = np.clip((after - .38) / .50, 0, 1); r = .30 * grow ** .5 + .12 * go + 2.3 * u ** 2.6
        balls[0] = [0, .12 - .1 * go, -.1, r]; nb = 1; flat = np.clip((after - .62) / .26, 0, 1)
        for k in range(DROPS):
            s = go * FAR[k] * 1.25; balls[nb] = [np.cos(A[k]) * s * 1.35, .12 + np.sin(A[k]) * s * .85 - .35 * after ** 2, UP[k] * s * .6, BIG[k] * (1.25 - .25 * min(1, after / .5)) + r * .05]; nb += 1
        for k in range(5):
            a = k * 1.257 + .4; balls[nb] = [np.cos(a) * r * .8, balls[0, 1] + np.sin(a) * r * .72, -.15, r * .52]; nb += 1
    draw(base, after >= 0, M, C, SEEDS, NEAR, COUNT, REACH, balls, nb, dy, dr, dt, flat, tone, what)
    out = np.zeros((H, W, 3), "uint8"); out[:] = GROUND; flash = 0 <= after < .05
    if flash: out[:] = WHITE
    lit = tone > NOISE
    if flash: out[(what == 1) & ~lit] = GROUND; out[(what == 1) & lit] = WHITE; out[what == 2] = GROUND
    else: out[(what == 1) & lit] = WHITE; out[(what == 2) & lit] = RED
    out[(what == 3)] = GROUND; b = tone.copy(); b[tone >= 2] = 1.5; out[(what == 3) & (b > NOISE)] = RED
    h = np.where((what == 3) & (tone >= 2), np.minimum(1, (tone - 2 - .9) * .9), 0); out[h > NOISE] = WHITE
    if after >= .90: out[:] = RED
    return out.repeat(2, 0).repeat(2, 1)

if __name__ == "__main__":
    size = ["-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W * 2}x{H * 2}"]
    if len(sys.argv) > 1:
        for s in sys.argv[1:]: subprocess.run(["ffmpeg", "-y", "-v", "error", *size, "-i", "-", "-update", "1", "-frames:v", "1", f"/tmp/film/look/bone-{float(s):.3f}.png"], input=frame(float(s)).tobytes(), check=True)
    else:
        p = subprocess.Popen(["ffmpeg", "-y", "-v", "error", *size, "-r", str(FPS), "-i", "-", "-vf", "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-c:v", "libx264", "-crf", "12", "-preset", "medium", "-g", "10", "assets/app/bone.mp4"], stdin=subprocess.PIPE)
        for i in range(round(LONG * FPS)): p.stdin.write(frame(i / FPS).tobytes())
        p.stdin.close(); p.wait()
