"""Render a lightweight cinematic MP4 + poster JPG for Faculdade Logística/Estoque (dem-mod-5).
Reuses the existing approved public/lessons/medusa-deposito-abc.glb.gz asset.
Usage:
  blender -b -t 8 -P scripts/blender/warehouse_film.py -- <output.mp4> <poster.jpg>
"""
import bpy
import gzip
import math
import os
import shutil
import sys
import tempfile
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:]
out_mp4 = os.path.abspath(args[0])
out_jpg = os.path.abspath(args[1]) if len(args) > 1 else os.path.splitext(out_mp4)[0] + '.jpg'

os.makedirs(os.path.dirname(out_mp4), exist_ok=True)
os.makedirs(os.path.dirname(out_jpg), exist_ok=True)

root = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
packed_glb = os.path.join(root, 'public', 'lessons', 'medusa-deposito-abc.glb.gz')
scratch = tempfile.mkdtemp(prefix='medusa-warehouse-film-')
glb_path = os.path.join(scratch, 'deposito.glb')

with gzip.open(packed_glb, 'rb') as src, open(glb_path, 'wb') as dst:
    shutil.copyfileobj(src, dst)

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=glb_path)

# Optional object references (gracefully ignored if absent)
forklift = bpy.data.objects.get('Empilhadeira_Root')
forks = bpy.data.objects.get('Empilhadeira_Garfos_Root')
dock_door = bpy.data.objects.get('Doca_Corrugated_Door')
dock_pallet = bpy.data.objects.get('Doca_Palete_Pronto_Root')
totem_light = bpy.data.objects.get('Totem_Light')

# Record base transforms
f_base = tuple(forklift.location) if forklift else (0, 0, 0)
f_rot = tuple(forklift.rotation_euler) if forklift else (0, 0, 0)
forks_base = tuple(forks.location) if forks else (0, 0, 0)
door_base = tuple(dock_door.location) if dock_door else (0, 0, 0)
door_scale = tuple(dock_door.scale) if dock_door else (1, 1, 1)
dp_base = tuple(dock_pallet.location) if dock_pallet else (0, 0, 0)

def key_loc(obj, frame, loc):
    if not obj:
        return
    obj.location = loc
    obj.keyframe_insert(data_path='location', frame=frame)

def key_rot(obj, frame, rot):
    if not obj:
        return
    obj.rotation_euler = rot
    obj.keyframe_insert(data_path='rotation_euler', frame=frame)

def key_scale(obj, frame, sc):
    if not obj:
        return
    obj.scale = sc
    obj.keyframe_insert(data_path='scale', frame=frame)

# 4 causal stages across frames 1..64 (Blender Z-up after glTF import)
# Stage 1 (1..16): Recebimento — dock door opens, pallet advances
# Stage 2 (17..32): Armazenamento — forklift drives toward Zona A and lifts forks
# Stage 3 (33..48): Separacao — camera glides across Zona A (high-value ABC aisle)
# Stage 4 (49..64): Expedicao — pullback showing full ABC balance & dispatch dock
if dock_door:
    key_loc(dock_door, 1, door_base)
    key_scale(dock_door, 1, door_scale)
    key_loc(dock_door, 12, (door_base[0], door_base[1], door_base[2] + 1.4))
    key_scale(dock_door, 12, (door_scale[0], door_scale[1], max(0.12, door_scale[2] * 0.2)))
    key_loc(dock_door, 52, (door_base[0], door_base[1], door_base[2] + 1.4))
    key_scale(dock_door, 52, (door_scale[0], door_scale[1], max(0.12, door_scale[2] * 0.2)))
    key_loc(dock_door, 64, door_base)
    key_scale(dock_door, 64, door_scale)

if dock_pallet:
    key_loc(dock_pallet, 1, (dp_base[0], dp_base[1] - 0.6, dp_base[2]))
    key_loc(dock_pallet, 16, dp_base)
    key_loc(dock_pallet, 48, dp_base)
    key_loc(dock_pallet, 64, (dp_base[0], dp_base[1] - 0.6, dp_base[2]))

if forklift:
    key_loc(forklift, 1, (f_base[0] - 0.9, f_base[1], f_base[2]))
    key_rot(forklift, 1, f_rot)
    key_loc(forklift, 20, (f_base[0] + 0.5, f_base[1], f_base[2]))
    key_rot(forklift, 20, f_rot)
    key_loc(forklift, 28, (f_base[0] + 0.5, f_base[1], f_base[2]))
    key_rot(forklift, 28, (f_rot[0], f_rot[1], f_rot[2] + math.pi * 0.45))
    key_loc(forklift, 44, (f_base[0] + 0.5, f_base[1], f_base[2]))
    key_rot(forklift, 44, (f_rot[0], f_rot[1], f_rot[2] + math.pi * 0.45))
    key_loc(forklift, 60, (f_base[0] - 0.7, f_base[1], f_base[2]))
    key_rot(forklift, 60, f_rot)

if forks:
    key_loc(forks, 1, forks_base)
    key_loc(forks, 22, forks_base)
    key_loc(forks, 32, (forks_base[0], forks_base[1], forks_base[2] + 0.95))
    key_loc(forks, 42, (forks_base[0], forks_base[1], forks_base[2] + 0.95))
    key_loc(forks, 52, forks_base)

# World & industrial architectural lighting (Cycles AgX)
scene = bpy.context.scene
world = bpy.data.worlds.new('Warehouse Ambient')
scene.world = world
world.use_nodes = True
world.node_tree.nodes.clear()
bg = world.node_tree.nodes.new('ShaderNodeBackground')
wo = world.node_tree.nodes.new('ShaderNodeOutputWorld')
world.node_tree.links.new(bg.outputs[0], wo.inputs['Surface'])
bg.inputs['Color'].default_value = (0.14, 0.17, 0.20, 1.0)
bg.inputs['Strength'].default_value = 0.55

def add_area_light(loc, target, energy, color, size):
    bpy.ops.object.light_add(type='AREA', location=loc)
    obj = bpy.context.object
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat('-Z', 'Y').to_euler()
    obj.data.energy = energy
    obj.data.color = color
    obj.data.size = size

add_area_light((-5.0, -2.5, 5.2), (-5.2, 0.6, 1.2), 1800, (1.0, 0.93, 0.80), 3.0)
add_area_light((-1.5, -2.0, 5.4), (-1.4, 1.2, 1.3), 2400, (1.0, 0.95, 0.84), 3.5)
add_area_light((2.5, -2.0, 5.4), (2.2, 1.2, 1.3), 2000, (0.85, 0.93, 1.0), 3.5)
add_area_light((6.0, -2.5, 5.0), (5.0, 1.0, 1.2), 1600, (0.82, 0.92, 1.0), 3.0)

# Camera choreography across the 4 stages (note: glTF Y-up imports into Blender Z-up with Y inverted)
bpy.ops.object.camera_add()
cam = bpy.context.object
scene.camera = cam
cam.data.lens = 32

cam_keys = [
    (1,  (-3.8, -5.8, 2.3), (-5.4, 0.6, 1.25)),   # Stage 1: Recebimento (Doca)
    (16, (-2.6, -5.2, 2.2), (-3.8, 0.8, 1.25)),   # Transition to forklift
    (30, (-0.4, -4.9, 2.15), (-1.8, 1.2, 1.45)),  # Stage 2: Armazenamento (Zona A + garfos subindo)
    (46, (1.8, -5.0, 2.15), (0.8, 1.2, 1.4)),     # Stage 3: Separação (corredor ABC)
    (64, (0.4, -8.8, 2.7), (-0.2, 1.0, 1.35)),    # Stage 4: Expedição (visão geral completa ABC)
]
for frame, pos, target in cam_keys:
    cam.location = pos
    cam.rotation_euler = (Vector(target) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    cam.keyframe_insert(data_path='location', frame=frame)
    cam.keyframe_insert(data_path='rotation_euler', frame=frame)

# Render settings (fast Cycles + denoiser, matching repository standard)
scene.render.engine = 'CYCLES'
scene.cycles.samples = 8
scene.cycles.use_denoising = True
scene.render.resolution_x = 720
scene.render.resolution_y = 406
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = -0.1

# 1) Render crisp poster JPG at frame 30 (forklift lifting inside Zona A)
scene.frame_set(30)
scene.render.image_settings.media_type = 'IMAGE'
scene.render.image_settings.file_format = 'JPEG'
scene.render.image_settings.quality = 88
scene.render.filepath = out_jpg
bpy.ops.render.render(write_still=True)

# 2) Render lightweight MP4 video (frames 1..64 step 3 @ 6fps -> smooth short clip ~3.7s)
scene.frame_start = 1
scene.frame_end = 64
scene.frame_step = 3
scene.render.fps = 6
scene.render.image_settings.media_type = 'VIDEO'
scene.render.image_settings.file_format = 'FFMPEG'
scene.render.ffmpeg.format = 'MPEG4'
scene.render.ffmpeg.codec = 'H264'
scene.render.ffmpeg.constant_rate_factor = 'MEDIUM'
scene.render.filepath = out_mp4
bpy.ops.render.render(animation=True)

shutil.rmtree(scratch, ignore_errors=True)
print(f'RENDER_DONE mp4={out_mp4} jpg={out_jpg}')
