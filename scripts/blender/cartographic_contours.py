"""Original analytic hill and elevation contours. Render PNG frames with Cycles."""
import bpy, math, os, random, sys
from mathutils import Vector

out=os.path.abspath(sys.argv[sys.argv.index('--')+1]); os.makedirs(out,exist_ok=True)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
random.seed(12)
def mat(name, low, high, rough, scale, bump):
    m=bpy.data.materials.new(name); m.use_nodes=True
    n=m.node_tree.nodes; l=m.node_tree.links; n.clear()
    p=n.new('ShaderNodeBsdfPrincipled'); o=n.new('ShaderNodeOutputMaterial')
    l.new(p.outputs[0],o.inputs['Surface']); p.inputs['Roughness'].default_value=rough
    noise=n.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value=scale
    noise.inputs['Detail'].default_value=4
    ramp=n.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].color=(*low,1)
    ramp.color_ramp.elements[1].color=(*high,1)
    l.new(noise.outputs['Fac'],ramp.inputs[0]); l.new(ramp.outputs[0],p.inputs['Base Color'])
    b=n.new('ShaderNodeBump'); b.inputs['Strength'].default_value=bump
    b.inputs['Distance'].default_value=.08
    l.new(noise.outputs['Fac'],b.inputs['Height']); l.new(b.outputs[0],p.inputs['Normal'])
    return m
earth=mat('Vegetação e rocha',(.045,.10,.025),(.36,.42,.15),.9,55,.32)
base=mat('Perfil rochoso',(.10,.055,.025),(.35,.20,.09),.95,28,.4)
line=mat('Isoipsa',(.35,.12,.015),(.95,.56,.08),.45,8,.08)
plane=mat('Plano de corte',(.035,.22,.32),(.09,.55,.65),.35,12,.05)
def mesh(name,v,f,m):
    d=bpy.data.meshes.new(name); d.from_pydata(v,[],f); d.update()
    obj=bpy.data.objects.new(name,d); bpy.context.collection.objects.link(obj)
    obj.data.materials.append(m); return obj
N=81
def height(x,y): return .18+4.8*math.exp(-((x/3.5)**2+(y/2.6)**2))
v=[(-7+14*i/(N-1),-6+12*j/(N-1),height(-7+14*i/(N-1),-6+12*j/(N-1))) for j in range(N) for i in range(N)]
f=[(j*N+i,j*N+i+1,(j+1)*N+i+1,(j+1)*N+i) for j in range(N-1) for i in range(N-1)]
hill=mesh('Morro analítico',v,f,earth)
for p in hill.data.polygons: p.use_smooth=True
bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,-.35))
obj=bpy.context.object; obj.scale=(14,12,.7); obj.data.materials.append(base)
def ring(z, name):
    r=math.sqrt(-math.log((z-.18)/4.8))
    curve=bpy.data.curves.new(name,'CURVE'); curve.dimensions='3D'
    curve.bevel_depth=.025; curve.resolution_u=2
    s=curve.splines.new('POLY'); s.points.add(127)
    for i,p in enumerate(s.points):
        a=2*math.pi*i/128
        p.co=(3.5*r*math.cos(a),2.6*r*math.sin(a),0,1)
    s.use_cyclic_u=True
    obj=bpy.data.objects.new(name,curve); bpy.context.collection.objects.link(obj)
    obj.location.z=z+.025; obj.data.materials.append(line); return obj
for z in (1,2,3,4): ring(z,'Curva '+str(z))
# Moving horizontal plane and intersection at the same elevation.
bpy.ops.mesh.primitive_plane_add(size=2)
cut=bpy.context.object; cut.scale=(5.7,4.5,1); cut.data.materials.append(plane)
cut.display_type='WIRE'
# Transparent shader lets the terrain remain visible.
n=plane.node_tree.nodes; l=plane.node_tree.links
p=next(x for x in n if x.type=='BSDF_PRINCIPLED')
o=next(x for x in n if x.type=='OUTPUT_MATERIAL')
transparent=n.new('ShaderNodeBsdfTransparent'); mix=n.new('ShaderNodeMixShader')
mix.inputs[0].default_value=.20
l.new(transparent.outputs[0],mix.inputs[1]); l.new(p.outputs[0],mix.inputs[2])
l.new(mix.outputs[0],o.inputs['Surface'])
moving=ring(1,'Interseção móvel')
for frame in range(1,49,4):
    z=1+3*(frame-1)/44
    cut.location.z=z; cut.keyframe_insert(data_path='location',frame=frame)
    r=math.sqrt(-math.log((z-.18)/4.8))
    r0=math.sqrt(-math.log((1-.18)/4.8))
    moving.scale=(r/r0,r/r0,1); moving.location.z=z+.04
    moving.keyframe_insert(data_path='scale',frame=frame)
    moving.keyframe_insert(data_path='location',frame=frame)
cut.scale=(5.7,4.5,1); cut.keyframe_insert(data_path='scale',frame=1)
cut.keyframe_insert(data_path='scale',frame=32)
cut.scale=(.001,.001,.001); cut.keyframe_insert(data_path='scale',frame=45)
bpy.ops.object.camera_add()
cam=bpy.context.object; scene.camera=cam; cam.data.lens=45
for frame,pos in [(1,(13,-17,13)),(25,(9,-14,13)),(45,(0,-.1,22))]:
    cam.location=pos; cam.rotation_euler=(Vector((0,0,1.5))-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.keyframe_insert(data_path='location',frame=frame); cam.keyframe_insert(data_path='rotation_euler',frame=frame)
bpy.ops.object.light_add(type='SUN'); bpy.context.object.data.energy=3
bpy.context.object.data.angle=.18; bpy.context.object.rotation_euler=(.5,-.5,-.6)
scene.world.color=(.3,.35,.4)
scene.render.engine='CYCLES'; scene.cycles.samples=4; scene.cycles.use_denoising=True
scene.render.resolution_x=640; scene.render.resolution_y=360; scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'; scene.render.filepath=os.path.join(out,'frame-')
scene.frame_start=1; scene.frame_end=45; scene.frame_step=4
bpy.ops.render.render(animation=True)
