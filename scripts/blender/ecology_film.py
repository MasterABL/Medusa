"""Render an illustrative underwater film from the existing Medusa ecology assets.
Usage: blender -b -t 12 -P scripts/blender/ecology_film.py -- <output.mp4>
"""
import bpy, gzip, os, random, shutil, sys, tempfile, math
from mathutils import Vector

out = os.path.abspath(sys.argv[sys.argv.index('--') + 1])
root = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
assets = os.path.join(root, 'public', 'lessons')
scratch = tempfile.mkdtemp(prefix='medusa-ecology-')
def unpack(name, count):
    path = os.path.join(scratch, name + '.glb')
    packed = path + '.gz'
    with open(packed, 'wb') as target:
        for i in range(count):
            with open(os.path.join(assets, name + '.glb.gz.' + str(i).zfill(2)), 'rb') as part:
                shutil.copyfileobj(part, target)
    with gzip.open(packed, 'rb') as source, open(path, 'wb') as target:
        shutil.copyfileobj(source, target)
    return path

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
bed = unpack('cinematic-riverbed', 5)
fish = unpack('cinematic-perch', 2)
bpy.ops.import_scene.gltf(filepath=bed)

def add_fish(index, scale, start, end):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=fish)
    objects = list(set(bpy.data.objects) - before)
    parent = bpy.data.objects.new('Swimming fish ' + str(index), None)
    bpy.context.collection.objects.link(parent)
    for obj in objects:
        if obj.parent is None:
            obj.parent = parent
        anim = obj.animation_data
        if anim:
            for n, track in enumerate(anim.nla_tracks):
                track.mute = n != 0
    parent.scale = (scale,) * 3
    for frame, pos in [(1, start), (24, tuple((a+b)/2 for a,b in zip(start,end))), (48, end)]:
        parent.location = pos
        parent.keyframe_insert(data_path='location', frame=frame)
    return parent

add_fish(0, 1.05, (-1.2,-.7,1.5), (2,-.5,1.55))
add_fish(1, .75, (-3,1.4,1.1), (.5,1.6,1.3))
add_fish(2, .60, (-1,2.4,1.8), (2.7,2.5,1.9))
add_fish(3, .48, (-3,3,1.7), (.2,3.2,1.8))
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 6
scene.cycles.use_denoising = True
scene.render.resolution_x = 720
scene.render.resolution_y = 406
scene.render.resolution_percentage = 100
scene.render.fps = 4
scene.frame_start, scene.frame_end, scene.frame_step = 1, 48, 3
world = bpy.data.worlds.new('Submerged ambient')
scene.world = world
world.use_nodes = True
world.node_tree.nodes.clear()
bg = world.node_tree.nodes.new('ShaderNodeBackground')
world_output = world.node_tree.nodes.new('ShaderNodeOutputWorld')
world.node_tree.links.new(bg.outputs[0], world_output.inputs['Surface'])
bg.inputs['Color'].default_value = (.018,.07,.08,1)
bg.inputs['Strength'].default_value = .42
def light(loc, target, power, color, size):
    bpy.ops.object.light_add(type='AREA', location=loc)
    obj = bpy.context.object
    obj.rotation_euler = (Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
    obj.data.energy, obj.data.color, obj.data.size = power, color, size
light((-3,-1,7),(0,0,0),2000,(.84,.94,.74),2)
light((4,4,4),(0,0,1),650,(.29,.59,.66),5)
light((-1,2,5),(0,-1,0),1800,(.77,.92,.82),1.5)
volume = bpy.data.materials.new('Water scattering')
volume.use_nodes = True
nodes = volume.node_tree.nodes
nodes.clear()
output = nodes.new('ShaderNodeOutputMaterial')
scatter = nodes.new('ShaderNodeVolumePrincipled')
scatter.inputs['Density'].default_value = .014
scatter.inputs['Color'].default_value = (.23,.48,.41,1)
scatter.inputs['Anisotropy'].default_value = .5
volume.node_tree.links.new(scatter.outputs['Volume'],output.inputs['Volume'])
bpy.ops.mesh.primitive_cube_add(size=2, location=(0,0,2))
bpy.context.object.scale = (11,8,2.6)
bpy.context.object.data.materials.append(volume)
random.seed(73)
particle = bpy.data.materials.new('Suspended particles')
particle.diffuse_color = (.36,.52,.43,1)
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1)
template = bpy.context.object
template.data.materials.append(particle)
for i in range(100):
    obj = template.copy()
    bpy.context.collection.objects.link(obj)
    obj.location = (random.uniform(-6,6),random.uniform(-3,5),random.uniform(.2,3.4))
    obj.scale = (random.uniform(.003,.009),) * 3
    for frame, dx in [(1,0),(48,.5)]:
        obj.location.x += dx
        obj.keyframe_insert(data_path='location',frame=frame)
bpy.data.objects.remove(template,do_unlink=True)
bpy.ops.object.camera_add()
camera = bpy.context.object
scene.camera = camera
camera.data.lens = 43
for frame, pos, target in [(1,(1.4,-7.3,2.1),(0,.2,1.13)),(48,(.3,-6.8,2.1),(.4,.2,1.2))]:
    camera.location = pos
    camera.rotation_euler = (Vector(target)-camera.location).to_track_quat('-Z','Y').to_euler()
    camera.keyframe_insert(data_path='location',frame=frame)
    camera.keyframe_insert(data_path='rotation_euler',frame=frame)
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = -.15
scene.render.image_settings.media_type = 'VIDEO'
scene.render.image_settings.file_format = 'FFMPEG'
scene.render.ffmpeg.format = 'MPEG4'
scene.render.ffmpeg.codec = 'H264'
scene.render.filepath = out
bpy.ops.render.render(animation=True)
