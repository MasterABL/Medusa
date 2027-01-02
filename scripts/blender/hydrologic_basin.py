"""Original procedural basin, Cycles. blender -b -t 8 -P this.py -- <output-directory>"""
import bpy, math, random, os, sys
from mathutils import Vector

out = os.path.abspath(sys.argv[sys.argv.index('--')+1])
os.makedirs(out, exist_ok=True)
random.seed(42)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
scene = bpy.context.scene

def material(name, low, high, scale, rough, bump):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    n.clear()
    p = n.new('ShaderNodeBsdfPrincipled')
    output = n.new('ShaderNodeOutputMaterial')
    l.new(p.outputs['BSDF'], output.inputs['Surface'])
    p.inputs['Roughness'].default_value = rough
    noise = n.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = scale
    noise.inputs['Detail'].default_value = 4
    coord = n.new('ShaderNodeTexCoord')
    l.new(coord.outputs['Generated'], noise.inputs['Vector'])
    ramp = n.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (*low,1)
    ramp.color_ramp.elements[1].color = (*high,1)
    l.new(noise.outputs['Fac'], ramp.inputs[0])
    l.new(ramp.outputs[0], p.inputs['Base Color'])
    b = n.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = bump
    b.inputs['Distance'].default_value = .09
    l.new(noise.outputs['Fac'],b.inputs['Height'])
    l.new(b.outputs[0],p.inputs['Normal'])
    return m

grass=material('Vegetação e relevo',(.035,.085,.018),(.25,.36,.095),85,.9,.35)
soil=material('Solo exposto',(.09,.045,.018),(.33,.18,.07),35,.95,.4)
water=material('Água superficial',(.012,.11,.19),(.055,.36,.48),24,.22,.14)
leaf=material('Copas',(.025,.08,.018),(.18,.3,.055),8,.85,.25)
wood=material('Troncos',(.07,.03,.01),(.2,.10,.035),8,.9,.2)

def mesh(name, verts, faces, mat):
    data=bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces); data.update()
    obj=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return obj

def height(x,y):
    hills=3.6*(1-math.exp(-x*x/38))*(.78+.22*math.cos(y*.42))
    return 2.3-.065*y+hills+.10*math.sin(x*1.3+y*.6)*(1-math.exp(-x*x/12))

nx,ny=81,81
verts=[(x/4-10,y/4-10,height(x/4-10,y/4-10)) for y in range(ny) for x in range(nx)]
faces=[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)]
terrain=mesh('Bacia topográfica',verts,faces,grass)
for f in terrain.data.polygons: f.use_smooth=True
# Exposed front cut shows the soil profile.
v=[]
for i in range(nx):
    x=i/4-10
    v.extend([(x,-10,height(x,-10)),(x,-10,-1)])
mesh('Perfil do solo',v,[(i*2,i*2+1,i*2+3,i*2+2) for i in range(nx-1)],soil)
def river_x(y): return .65*math.sin(y*.55)
v=[]
for j in range(81):
    y=j/4-10; x=river_x(y)
    for dx in (-.48,.48):
        v.append((x+dx,y,height(x+dx,y)+.12))
mesh('Canal principal',v,[(i*2,i*2+1,i*2+3,i*2+2) for i in range(80)],water)
for side in (-1,1):
    for end in (-5,2,8):
        v=[]
        for i in range(33):
            t=i/32; x=side*6*(1-t)+river_x(end)*t; y=end-3*(1-t)
            for d in (-.10,.10): v.append((x,y+d,height(x,y+d)+.06))
        mesh('Afluente',v,[(i*2,i*2+1,i*2+3,i*2+2) for i in range(32)],water)

for i in range(70):
    x=random.uniform(-9.5,9.5); y=random.uniform(-9.5,9.5)
    if abs(x)<1.2: continue
    z=height(x,y)
    bpy.ops.mesh.primitive_cone_add(vertices=7,radius1=.055,radius2=.03,depth=.48,location=(x,y,z+.2))
    bpy.context.object.data.materials.append(wood)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=(x,y,z+.65))
    obj=bpy.context.object; obj.scale=(.32,.32,random.uniform(.42,.66)); obj.data.materials.append(leaf)
    for k in range(3):
        a=k*2.094+random.random()*.4
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1,location=(x+.21*math.cos(a),y+.21*math.sin(a),z+.58+random.random()*.22))
        obj=bpy.context.object; obj.scale=(.21,.21,.28); obj.data.materials.append(leaf)

# Animated droplets indicate precipitation and infiltration at different locations.
for i in range(65):
    x=random.uniform(-8,8); y=random.uniform(-8,8); z=height(x,y)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=8,ring_count=4,radius=1)
    obj=bpy.context.object; obj.name='Precipitação'; obj.data.materials.append(water)
    obj.scale=(.018,.018,.16)
    phase=random.randint(0,12)
    for frame in (1,17,33,49):
        obj.location=(x,y,z+4); obj.keyframe_insert(data_path='location',frame=frame-1)
        obj.location=(x,y,z+.08); obj.keyframe_insert(data_path='location',frame=frame+12)
for i in range(12):
    x=random.choice((-1,1))*random.uniform(1,4); y=-9.8; z=height(x,y)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=8,ring_count=4,radius=.045)
    obj=bpy.context.object; obj.name='Infiltração'; obj.data.materials.append(water)
    for f in (1,25,49):
        obj.location=(x,y,z+.04); obj.keyframe_insert(data_path='location',frame=f)
        obj.location=(x,y,z-.85); obj.keyframe_insert(data_path='location',frame=f+18)

# Schematic vapor tracers rise above the channel toward a cloud.
cloud=material('Nuvem',(.55,.61,.65),(.9,.94,.96),5,.95,.15)
for i in range(12):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,
        location=(random.uniform(-2,2),random.uniform(5,7),random.uniform(8.5,9.2)))
    obj=bpy.context.object; obj.scale=(.8,.7,.36); obj.data.materials.append(cloud)
for i in range(20):
    x=random.uniform(-.4,.4); y=random.uniform(0,5); z=height(x,y)+.2
    bpy.ops.mesh.primitive_uv_sphere_add(segments=8,ring_count=4,radius=.035)
    obj=bpy.context.object; obj.name='Traçador de vapor'; obj.data.materials.append(water)
    for f in (1,25,49):
        obj.location=(x,y,z); obj.keyframe_insert(data_path='location',frame=f)
        obj.location=(x*.5,y+2,8.5); obj.keyframe_insert(data_path='location',frame=f+23)

bpy.ops.object.camera_add()
cam=bpy.context.object; scene.camera=cam; cam.data.lens=42
for f,pos,target in [(1,(16,-22,18),(0,0,2)),(25,(12,-18,16),(0,0,2)),(49,(8,-16,14),(0,-1,2))]:
    cam.location=pos; cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.keyframe_insert(data_path='location',frame=f); cam.keyframe_insert(data_path='rotation_euler',frame=f)
bpy.ops.object.light_add(type='SUN')
bpy.context.object.data.energy=3; bpy.context.object.data.angle=.2
bpy.context.object.rotation_euler=(.5,-.5,-.6)
scene.world.color=(.35,.43,.52)
scene.render.engine='CYCLES'; scene.cycles.samples=4; scene.cycles.use_denoising=True
scene.render.resolution_x=640; scene.render.resolution_y=360; scene.render.resolution_percentage=100
scene.render.fps=6; scene.frame_start=1; scene.frame_end=48; scene.frame_step=4
scene.view_settings.view_transform='AgX'
scene.render.image_settings.file_format='PNG'
scene.render.filepath=os.path.join(out,'frame-')
bpy.ops.render.render(animation=True)
