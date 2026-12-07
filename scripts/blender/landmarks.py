"""Kamayo landmarks (2026-12-07): leaf arch, bahay kubo, sari-sari store, jeepney, story tree and the sign-book library hut."""
import bpy, bmesh, math, sys, random
from mathutils import Vector
import pathlib
# Run: python landmarks.py (Blender's bpy), then for each model:
#   gltf-transform optimize out/<name>.glb ../../public/world/models/<name>.glb --compress meshopt
OUT = str(pathlib.Path(__file__).resolve().parent / 'out') + '/'
import os; os.makedirs(OUT, exist_ok=True)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name, hexc, rough=0.8, emit=None, emitstr=0):
    if name in bpy.data.materials: return bpy.data.materials[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    h = hexc.lstrip('#'); c = [int(h[i:i+2],16)/255 for i in (0,2,4)]
    lin = [((x+0.055)/1.055)**2.4 if x>0.04045 else x/12.92 for x in c]
    b.inputs['Base Color'].default_value = (*lin, 1); b.inputs['Roughness'].default_value = rough
    if emit:
        h=emit.lstrip('#'); e=[int(h[i:i+2],16)/255 for i in (0,2,4)]; e=[((x+0.055)/1.055)**2.4 if x>0.04045 else x/12.92 for x in e]
        b.inputs['Emission Color'].default_value=(*e,1); b.inputs['Emission Strength'].default_value=emitstr
    return m
def finish(o, m, bevel=0.02, seg=2, sub=0, smooth=True):
    o.data.materials.append(m)
    if bevel:
        bv = o.modifiers.new('b','BEVEL'); bv.width = bevel; bv.segments = seg; bv.limit_method = 'ANGLE'
    if sub:
        s = o.modifiers.new('s','SUBSURF'); s.levels = sub; s.render_levels = sub
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    return o
def box(name, size, loc, m, bevel=0.02, rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.object; o.name = name; o.scale = size
    bpy.ops.object.transform_apply(scale=True); return finish(o, m, bevel)
def cyl(name, r, h, loc, m, verts=16, rot=(0,0,0), bevel=0.01, r2=None):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=loc, rotation=rot)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=h, location=loc, rotation=rot)
    o = bpy.context.object; o.name = name; return finish(o, m, bevel)
def ball(name, r, loc, m, scale=(1,1,1), sub=2):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r, location=loc); o = bpy.context.object; o.name = name; o.scale = scale
    bpy.ops.object.transform_apply(scale=True); return finish(o, m, 0)
def export(name):
    for o in bpy.data.objects: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=OUT + name + '.glb', export_format='GLB', export_apply=True, use_selection=False, export_yup=True)

random.seed(4)
# ------------------------- 1. Leaf arch (Stage 1) -------------------------
reset()
leafA, leafB, leafC = mat('leafA','#6f9e6a',0.85), mat('leafB','#87b273',0.85), mat('leafC','#5d8a5b',0.85)
stone = mat('stone','#d8cdb8',0.9); vine = mat('vine','#4f7d4c',0.85); flower = mat('flower','#f3a3b4',0.7); flower2=mat('flower2','#ffe08a',0.7)
# two stone pillars
for s in (-1,1):
    cyl('pillar',0.16,0.5,(s*0.85,0,0.25),stone,verts=10,bevel=0.03)
# arch: torus half
bpy.ops.mesh.primitive_torus_add(major_radius=0.85, minor_radius=0.1, major_segments=48, minor_segments=12, location=(0,0,0.5), rotation=(math.pi/2,0,0))
o=bpy.context.object; bm=bmesh.new(); bm.from_mesh(o.data)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y < -0.02], context='VERTS'); bm.to_mesh(o.data); bm.free()
finish(o, vine)
# leaves along the arch
for i in range(26):
    a = math.pi * i/25; x=math.cos(a)*0.85; z=0.5+math.sin(a)*0.85
    for side in (-1,1):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=1, location=(x+side*0.06*math.sin(a), side*0.09, z+side*0.05*math.cos(a)))
        l=bpy.context.object; l.scale=(0.07,0.03,0.16); l.rotation_euler=(side*0.6, a, random.uniform(-0.4,0.4)+ (math.pi/2 - a))
        bpy.ops.object.transform_apply(scale=True, rotation=True); finish(l, random.choice([leafA,leafB,leafC]), 0)
for i in range(7):
    a = math.pi*(0.1+0.8*i/6); ball('f',0.045,(math.cos(a)*0.85, 0.12, 0.5+math.sin(a)*0.85), random.choice([flower,flower2]), sub=1)
# stepping slab under the arch
cyl('slab',0.45,0.06,(0,0,0.03),stone,verts=8,bevel=0.02)
export('arch')

# ------------------------- 2. Bahay kubo (Stage 2) -------------------------
reset()
bamboo = mat('bamboo','#c9a46a',0.75); bamboo2 = mat('bamboo2','#b38d55',0.75); thatch = mat('thatch','#d6b36a',0.95); thatch2 = mat('thatch2','#bf9a52',0.95); wood = mat('wood','#8f5f3f',0.85); win = mat('win','#4a3a2c',0.9)
for x in (-0.5,0.5):
    for y in (-0.38,0.38): cyl('stilt',0.05,0.55,(x,y,0.275),wood,verts=8)
box('floor',(1.2,0.95,0.08),(0,0,0.58),bamboo2,0.02)
# walls made of vertical bamboo slats
for side,(w,ax) in {'f':(1.1,'x'),'b':(1.1,'x'),'l':(0.85,'y'),'r':(0.85,'y')}.items():
    n=int(w/0.07)
    for i in range(n):
        t=-w/2+0.035+i*0.07
        if side=='f': loc=(t,-0.45,0.86)
        elif side=='b': loc=(t,0.45,0.86)
        elif side=='l': loc=(-0.55,t,0.86)
        else: loc=(0.55,t,0.86)
        if side=='f' and abs(t)<0.16: continue  # door gap
        cyl('slat',0.034,0.52,loc,bamboo if i%2 else bamboo2,verts=8,bevel=0)
box('door',(0.3,0.02,0.44),(0,-0.43,0.84),win,0.01)
box('window',(0.02,0.26,0.2),(0.56,0,0.92),win,0.01)
box('beam',(1.24,0.98,0.06),(0,0,1.13),wood,0.02)
# thatch roof: stacked pyramids with fringe
for k,(s,z) in enumerate([(1.0,1.28),(0.78,1.46),(0.52,1.64)]):
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=s, radius2=s*0.35, depth=0.32, location=(0,0,z), rotation=(0,0,math.pi/4))
    o=bpy.context.object; o.scale=(1.25,1.0,1); bpy.ops.object.transform_apply(scale=True); finish(o, thatch if k%2==0 else thatch2, 0.03, 2)
cyl('ridge',0.05,0.2,(0,0,1.86),wood,verts=8)
# ladder
for x in (-0.13,0.13): box('rail',(0.04,0.04,0.7),(x,-0.72,0.3),wood,0.01,rot=(-0.55,0,0))
for i in range(4): box('rung',(0.3,0.03,0.03),(0,-0.62-0.09*i,0.5-0.13*i),wood,0.005)
export('kubo')

# ------------------------- 3. Sari-sari store (Stage 3) -------------------------
reset()
wall = mat('wall','#f1e4c9',0.9); trim = mat('trim','#2f7d6b',0.7); red = mat('red','#d4573f',0.7); white = mat('white','#fff7ea',0.8); roof = mat('roof','#9aa7ad',0.5); grille = mat('grille','#3a4b4f',0.5); sign = mat('sign','#f2c14e',0.6); wood=mat('wood','#8f5f3f',0.85)
prod = [mat('p1','#e0603a',0.6), mat('p2','#4d8fc4',0.6), mat('p3','#f5d27a',0.6), mat('p4','#6cc48a',0.6)]
box('body',(1.3,0.95,0.95),(0,0,0.475),wall,0.03)
box('base',(1.34,0.99,0.12),(0,0,0.06),trim,0.02)
box('counter',(1.0,0.12,0.08),(0,-0.52,0.45),wood,0.01)
box('opening',(0.95,0.04,0.42),(0,-0.47,0.7),grille,0.0)
for i in range(10): cyl('bar',0.012,0.42,(-0.45+i*0.1,-0.5,0.7),grille,verts=6,bevel=0)
# shelves with products inside the window
for r_,z in enumerate((0.56,0.74)):
    box('shelf',(0.9,0.2,0.02),(0,-0.36,z),wood,0.003)
    for i in range(8): cyl('can',0.035,0.1,(-0.38+i*0.11,-0.38,z+0.06),prod[(i+r_)%4],verts=10,bevel=0.005)
# striped awning
for i in range(8):
    o=box('stripe',(0.18,0.5,0.025),(-0.63+i*0.18,-0.7,1.02),red if i%2==0 else white,0.008,rot=(0.45,0,0))
# corrugated roof
for i in range(14): cyl('corr',0.05,1.1,(-0.65+i*0.1,0.0,1.0),roof,verts=10,rot=(math.pi/2,0,0),bevel=0)
box('sign',(0.8,0.04,0.2),(0,-0.5,1.2),sign,0.015)
cyl('post',0.025,0.28,(-0.3,-0.48,1.08),wood,verts=6); cyl('post',0.025,0.28,(0.3,-0.48,1.08),wood,verts=6)
export('store')

# ------------------------- 4. Jeepney (Stage 4) -------------------------
reset()
body = mat('jbody','#3f86c6',0.45); body2 = mat('jbody2','#f2c14e',0.5); stripeR = mat('stripeR','#d4573f',0.5); chrome = mat('chrome','#e9eef2',0.2); tire = mat('tire','#2b2624',0.85); hub=mat('hub','#cfd6db',0.3); glass=mat('glass','#bfe3ef',0.15); seat=mat('seat','#7a3b2e',0.8)
# rear cabin
box('cabin',(1.25,0.72,0.42),(-0.18,0,0.5),body,0.04)
box('roof',(1.32,0.78,0.06),(-0.18,0,0.98),body2,0.03)
for x in (-0.75,-0.35,0.05,0.4): box('pillar',(0.04,0.74,0.27),(x,0,0.84),chrome,0.01)
box('stripe',(1.27,0.74,0.05),(-0.18,0,0.58),stripeR,0.01)
box('stripe2',(1.27,0.74,0.03),(-0.18,0,0.66),body2,0.01)
# hood and front
box('hood',(0.5,0.62,0.3),(0.66,0,0.44),body,0.06)
box('grill',(0.04,0.5,0.2),(0.92,0,0.42),chrome,0.01)
box('bumper',(0.08,0.72,0.06),(0.95,0,0.24),chrome,0.02)
box('windshield',(0.04,0.6,0.22),(0.44,0,0.82),glass,0.01, rot=(0,-0.25,0))
for y in (-0.22,0.22): ball('lamp',0.05,(0.93,y,0.5),chrome,sub=2)
# hood ornament: little stand with a flag
cyl('orn',0.012,0.16,(0.82,0,0.67),chrome,verts=6); box('flag',(0.12,0.01,0.07),(0.87,0,0.73),stripeR,0.005)
# seats visible
box('seat',(1.0,0.12,0.1),(-0.25,0.22,0.62),seat,0.02); box('seat',(1.0,0.12,0.1),(-0.25,-0.22,0.62),seat,0.02)
# wheels
for x in (-0.6,0.58):
    for y in (-0.38,0.38):
        cyl('tire',0.17,0.12,(x,y,0.17),tire,verts=24,rot=(math.pi/2,0,0),bevel=0.03)
        cyl('hub',0.08,0.13,(x,y,0.17),hub,verts=16,rot=(math.pi/2,0,0),bevel=0.01)
box('step',(0.3,0.62,0.04),(-0.9,0,0.22),chrome,0.01)
export('jeepney')

# ------------------------- 5. Story tree (Stage 5) -------------------------
reset()
bark = mat('bark','#7d5640',0.9); leafA, leafB, leafC = mat('leafA','#6f9e6a',0.85), mat('leafB','#87b273',0.85), mat('leafC','#5d8a5b',0.85)
lantern = mat('lantern','#ffd27a',0.4,'#ffb648',6.0); rope = mat('rope','#5a4636',0.9); plank=mat('plank','#b07a50',0.8)
# trunk: bent cylinder with taper and roots
bpy.ops.mesh.primitive_cone_add(vertices=14, radius1=0.3, radius2=0.14, depth=1.6, location=(0,0,0.8))
t=bpy.context.object; sd=t.modifiers.new('bend','SIMPLE_DEFORM'); sd.deform_method='BEND'; sd.angle=0.35; sd.deform_axis='Y'
finish(t, bark, 0.0, 0, sub=1)
for i in range(5):
    a=i*2*math.pi/5; bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.09, radius2=0.02, depth=0.5, location=(math.cos(a)*0.28,math.sin(a)*0.28,0.08), rotation=(math.sin(a)*1.2,-math.cos(a)*1.2,0))
    finish(bpy.context.object, bark, 0, 0, sub=1)
# branches
for a,(l,z) in zip([0.4,2.3,4.1],[(0.7,1.3),(0.6,1.4),(0.55,1.2)]):
    bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.07, radius2=0.03, depth=l, location=(math.cos(a)*0.3,math.sin(a)*0.3,z), rotation=(math.sin(a)*0.9,-math.cos(a)*0.9,0))
    finish(bpy.context.object, bark, 0, 0)
# canopy: clustered blobs
for i in range(14):
    a=random.uniform(0,2*math.pi); r=random.uniform(0,0.75); z=random.uniform(1.6,2.3)
    ball('leaf',random.uniform(0.3,0.48),(math.cos(a)*r,math.sin(a)*r,z),random.choice([leafA,leafB,leafC]),scale=(1,1,0.85),sub=2)
# lanterns
for i in range(6):
    a=i*2*math.pi/6+0.3; x,y=math.cos(a)*0.85,math.sin(a)*0.85
    cyl('string',0.006,0.25,(x,y,1.42),rope,verts=4,bevel=0)
    ball('lantern',0.075,(x,y,1.25),lantern,scale=(1,1,1.2),sub=2)
# swing
cyl('rope',0.008,0.75,(-0.15,-0.62,1.0),rope,verts=4,bevel=0); cyl('rope',0.008,0.75,(0.15,-0.62,1.0),rope,verts=4,bevel=0)
box('swing',(0.38,0.14,0.03),(0,-0.62,0.62),plank,0.01)
export('storytree')

# ------------------------- 6. Library hut (Sign book) -------------------------
reset()
wall = mat('wall','#f3e7cf',0.9); roofm = mat('roof','#c4652c',0.75); wood=mat('wood','#8f5f3f',0.85); book=mat('book','#2f7d6b',0.6); page=mat('page','#fffaf0',0.8); gold=mat('gold','#e0a43a',0.4); win=mat('win','#4a3a2c',0.9)
spines=[mat('s1','#d4573f',0.6),mat('s2','#4d8fc4',0.6),mat('s3','#f2c14e',0.6),mat('s4','#6cc48a',0.6),mat('s5','#9b7bd0',0.6)]
cyl('base',0.62,0.12,(0,0,0.06),wood,verts=10,bevel=0.02)
cyl('wall',0.5,0.75,(0,0,0.5),wall,verts=10,bevel=0.03)
bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=0.72, radius2=0.04, depth=0.62, location=(0,0,1.18)); finish(bpy.context.object, roofm, 0.04, 2)
box('door',(0.26,0.04,0.45),(0,-0.49,0.36),win,0.02)
box('window',(0.04,0.2,0.18),(0.49,0,0.6),win,0.01)
# shelf of books outside
box('shelf',(0.5,0.16,0.04),(-0.55,-0.3,0.3),wood,0.01,rot=(0,0,0.5))
for i in range(5): box('spine',(0.05,0.12,0.17),(-0.73+i*0.075,-0.25+i*0.04,0.41),spines[i],0.008,rot=(0,0,0.5))
# giant open book on the roof as a sign
box('cover',(0.62,0.04,0.42),(0,-0.05,1.62),book,0.02,rot=(math.pi/2-0.35,0,0))
box('pageL',(0.28,0.02,0.38),(-0.15,-0.08,1.63),page,0.01,rot=(math.pi/2-0.35,0,0.12))
box('pageR',(0.28,0.02,0.38),(0.15,-0.08,1.63),page,0.01,rot=(math.pi/2-0.35,0,-0.12))
ball('bookmark',0.04,(0,-0.12,1.86),gold,sub=1)
export('library')
print('DONE')
