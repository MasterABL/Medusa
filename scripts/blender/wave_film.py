"""Illustrative transverse wave, rendered in Blender. Output path follows --."""
import bpy, math, os, sys
from mathutils import Vector

out = os.path.abspath(sys.argv[sys.argv.index('--') + 1])
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
scene = bpy.context.scene
def material(name, rgb, metallic=0, roughness=.4, emission=0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*rgb, 1)
    m.use_nodes = True
    m.node_tree.nodes.clear()
    p = m.node_tree.nodes.new('ShaderNodeBsdfPrincipled')
    output = m.node_tree.nodes.new('ShaderNodeOutputMaterial')
    m.node_tree.links.new(p.outputs['BSDF'], output.inputs['Surface'])
    p.inputs['Base Color'].default_value = (*rgb,1)
    p.inputs['Metallic'].default_value = metallic
    p.inputs['Roughness'].default_value = roughness
    p.inputs['Emission Color'].default_value = (*rgb,1)
    p.inputs['Emission Strength'].default_value = emission
    return m
rope_mat = material('Cyan rope', (.025,.55,.72), .35, .24, .18)
metal = material('Brushed steel', (.15,.22,.27), .72, .31)
gold = material('Reference particle', (1,.43,.055), .3, .25, .35)
floor = material('Studio floor', (.025,.045,.065), .2, .38)
line = material('Ruler', (.25,.52,.58), .4, .38, .12)
def cube(loc, scale, mat):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.scale = scale
    o.data.materials.append(mat)
    return o
def ball(loc, radius, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=radius, location=loc)
    o = bpy.context.object
    o.data.materials.append(mat)
    for p in o.data.polygons: p.use_smooth = True
    return o
cube((0,0,-.15),(14,8,.25),floor)
for i in range(41):
    x = -4+i*.2
    cube((x,-.65,.005),(.018,.24 if i%5==0 else .10,.018),line)
for x in [-4.3,4.3]:
    cube((x,0,.11),(.8,.9,.22),metal)
    cube((x,0,.7),(.18,.22,1.2),metal)
    ball((x,0,1.28),.18,metal)
curve = bpy.data.curves.new('Transverse wave', 'CURVE')
curve.dimensions = '3D'
curve.bevel_depth = .052
curve.bevel_resolution = 4
curve.resolution_u = 2
spline = curve.splines.new('POLY')
spline.points.add(160)
rope = bpy.data.objects.new('Traveling rope', curve)
bpy.context.collection.objects.link(rope)
curve.materials.append(rope_mat)
markers = [ball((0,0,0),.092,gold) for _ in range(5)]
xs = [-3.1,-1.5,.1,1.7,3.3]
def height(x, frame):
    # Slow motion for observation. The marked particles oscillate in place.
    return 1.28 + .48*math.sin(2*math.pi*(x/2.4 - (frame-1)/24))
def update(scene, depsgraph=None):
    for i, p in enumerate(spline.points):
        x = -4.2 + 8.4*i/160
        p.co = (x,0,height(x,scene.frame_current),1)
    for x, obj in zip(xs,markers):
        obj.location = (x,0,height(x,scene.frame_current))
bpy.app.handlers.frame_change_pre.append(update)
world = bpy.data.worlds.new('Studio')
scene.world = world
world.use_nodes = True
world.node_tree.nodes.clear()
bg = world.node_tree.nodes.new('ShaderNodeBackground')
bg.inputs['Color'].default_value = (.11,.20,.3,1)
bg.inputs['Strength'].default_value = .4
wo = world.node_tree.nodes.new('ShaderNodeOutputWorld')
world.node_tree.links.new(bg.outputs[0],wo.inputs['Surface'])
def light(pos, power, color, size):
    bpy.ops.object.light_add(type='AREA', location=pos)
    o = bpy.context.object
    o.data.energy, o.data.color, o.data.size = power, color, size
    o.rotation_euler = (Vector((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler()
light((-3,-4,7),850,(.65,.86,1),5)
light((3,2,5),700,(.13,.7,1),4)
light((-4,2,3),350,(1,.48,.18),3)
bpy.ops.object.camera_add(location=(3,-10,5))
cam = bpy.context.object
cam.rotation_euler = (Vector((0,0,1.15))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens = 40
scene.camera = cam
scene.render.engine = 'CYCLES'
scene.cycles.samples = 8
scene.cycles.use_denoising = True
scene.render.resolution_x, scene.render.resolution_y = 720,406
scene.render.resolution_percentage = 100
scene.frame_start,scene.frame_end,scene.frame_step = 1,48,3
scene.render.fps = 4
scene.render.image_settings.media_type = 'VIDEO'
scene.render.image_settings.file_format = 'FFMPEG'
scene.render.ffmpeg.format = 'MPEG4'
scene.render.ffmpeg.codec = 'H264'
scene.render.filepath = out
scene.frame_set(1)
bpy.ops.render.render(animation=True)
