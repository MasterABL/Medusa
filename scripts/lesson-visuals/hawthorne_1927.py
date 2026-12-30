"""
Medusa Realistic Visual Studio — PSIC U1 (psic-mod-1) v2
Sala de Montagem de Relés de Hawthorne (1927, Western Electric) com texturas fotográficas CC0 reais
(Poly Haven: brick_4 + brown_planks_04) embutidas no .glb.gz para realismo direto no Three.js!

Uso:
  blender -b --python hawthorne_1927.py -- --out <dir> [--mode ref|glb|all]
"""

import bpy
import math
import os
import sys
import gzip
from math import pi
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1 :] if '--' in sys.argv else []
OUT = os.path.dirname(os.path.abspath(__file__))
PBR_ROOT = 'C:\\Users\\abima\\.gemini\\antigravity\\brain\\f9fb46c0-5a01-420c-b420-a57566fd6534\\scratch\\pbr-cc0'
MODE = 'all'

for i, arg in enumerate(argv):
    if arg == '--out' and i + 1 < len(argv):
        OUT = argv[i + 1]
    elif arg == '--mode' and i + 1 < len(argv):
        MODE = argv[i + 1]
    elif arg == '--pbr' and i + 1 < len(argv):
        PBR_ROOT = argv[i + 1]

os.makedirs(OUT, exist_ok=True)

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

S = bpy.context.scene
S.render.engine = 'CYCLES'
S.cycles.device = 'CPU'
S.cycles.samples = 48
S.cycles.use_denoising = True
S.render.resolution_x = 1400
S.render.resolution_y = 720
S.render.resolution_percentage = 100
S.view_settings.view_transform = 'AgX'
S.view_settings.look = 'AgX - Medium High Contrast'

world = S.world
world.use_nodes = True
bg = next((n for n in world.node_tree.nodes if n.type == 'BACKGROUND'), None)
if bg:
    bg.inputs['Color'].default_value = (0.34, 0.42, 0.52, 1.0)
    bg.inputs['Strength'].default_value = 0.55


def get_bsdf(m):
    m.use_nodes = True
    bsdf = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if bsdf is None:
        bsdf = m.node_tree.nodes.new('ShaderNodeBsdfPrincipled')
    return bsdf


def make_cc0_pbr(name, folder, uv_scale=(2.5, 2.5, 2.5), rough_mult=1.0, normal_str=0.85, tint=None):
    """Cria material PBR com mapas fotográficos CC0 reais (exportados dentro do .glb para o Three.js!)."""
    m = bpy.data.materials.new(name)
    bsdf = get_bsdf(m)
    nt = m.node_tree
    nodes, links = nt.nodes, nt.links

    tc = nodes.new('ShaderNodeTexCoord')
    mp = nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = uv_scale
    links.new(tc.outputs['UV'], mp.inputs['Vector'])

    diff_path = os.path.join(PBR_ROOT, folder, 'Diffuse.jpg')
    rough_path = os.path.join(PBR_ROOT, folder, 'Rough.jpg')
    nor_path = os.path.join(PBR_ROOT, folder, 'nor_gl.jpg')

    if os.path.exists(diff_path):
        img_d = bpy.data.images.load(diff_path, check_existing=True)
        tex_d = nodes.new('ShaderNodeTexImage')
        tex_d.image = img_d
        links.new(mp.outputs['Vector'], tex_d.inputs['Vector'])
        if tint:
            mix = nodes.new('ShaderNodeMix')
            mix.data_type = 'RGBA'
            mix.blend_type = 'MULTIPLY'
            mix.inputs['Factor'].default_value = 0.35
            mix.inputs['B'].default_value = (*tint, 1.0)
            links.new(tex_d.outputs['Color'], mix.inputs['A'])
            links.new(mix.outputs['Result'], bsdf.inputs['Base Color'])
        else:
            links.new(tex_d.outputs['Color'], bsdf.inputs['Base Color'])

    if os.path.exists(rough_path):
        img_r = bpy.data.images.load(rough_path, check_existing=True)
        img_r.colorspace_settings.name = 'Non-Color'
        tex_r = nodes.new('ShaderNodeTexImage')
        tex_r.image = img_r
        links.new(mp.outputs['Vector'], tex_r.inputs['Vector'])
        links.new(tex_r.outputs['Color'], bsdf.inputs['Roughness'])
    else:
        bsdf.inputs['Roughness'].default_value = 0.65 * rough_mult

    if os.path.exists(nor_path):
        img_n = bpy.data.images.load(nor_path, check_existing=True)
        img_n.colorspace_settings.name = 'Non-Color'
        tex_n = nodes.new('ShaderNodeTexImage')
        tex_n.image = img_n
        links.new(mp.outputs['Vector'], tex_n.inputs['Vector'])
        nmap = nodes.new('ShaderNodeNormalMap')
        nmap.inputs['Strength'].default_value = normal_str
        links.new(tex_n.outputs['Color'], nmap.inputs['Color'])
        links.new(nmap.outputs['Normal'], bsdf.inputs['Normal'])

    return m


def make_solid_mat(name, color, metal=0.0, rough=0.45, em=0.0, em_color=None):
    m = bpy.data.materials.new(name)
    bsdf = get_bsdf(m)
    bsdf.inputs['Base Color'].default_value = (*color, 1.0)
    bsdf.inputs['Metallic'].default_value = metal
    bsdf.inputs['Roughness'].default_value = rough
    if em > 0:
        bsdf.inputs['Emission Color'].default_value = (*(em_color or color), 1.0)
        bsdf.inputs['Emission Strength'].default_value = em
    return m


# Materiais fotográficos CC0 reais (100% exportáveis no GLB!)
brick_wall = make_cc0_pbr('Factory_Brick_CC0', 'brick_4', uv_scale=(3.2, 2.0, 1.0), normal_str=0.9)
floor_wood = make_cc0_pbr('Floor_Planks_CC0', 'brown_planks_04', uv_scale=(4.0, 3.0, 1.0), normal_str=0.75, tint=(0.65, 0.52, 0.42))
bench_wood = make_cc0_pbr('Oak_Bench_CC0', 'brown_planks_04', uv_scale=(2.2, 1.2, 1.0), normal_str=0.45, tint=(0.95, 0.80, 0.62))
plaster_wall = make_cc0_pbr('Aged_Concrete_Plaster_CC0', 'concrete_floor_damaged_01', uv_scale=(2.5, 2.5, 1.0), normal_str=0.4)

cast_iron = make_solid_mat('Cast_Iron_Dark', (0.045, 0.052, 0.058), 0.72, 0.44)
enamel_green = make_solid_mat('Industrial_Enamel_Green', (0.025, 0.16, 0.105), 0.22, 0.22)
enamel_white = make_solid_mat('Lamp_Inner_White', (0.86, 0.85, 0.80), 0.05, 0.28)
brass = make_solid_mat('Aged_Brass', (0.58, 0.41, 0.16), 0.88, 0.30)
copper = make_solid_mat('Relay_Copper', (0.64, 0.28, 0.14), 0.90, 0.28)
bakelite = make_solid_mat('Bakelite_Slate', (0.032, 0.035, 0.038), 0.05, 0.52)
chalk_white = make_solid_mat('Chalk_Text', (0.86, 0.88, 0.84), 0.0, 0.85, em=0.12)
paper_mat = make_solid_mat('Clipboard_Paper', (0.86, 0.82, 0.72), 0.0, 0.82)
warm_bulb = make_solid_mat('Warm_Filament_Bulb', (1.0, 0.84, 0.56), 0.0, 0.15, em=14.0, em_color=(1.0, 0.78, 0.44))
window_sky = make_solid_mat('Window_Daylight_Glass', (0.76, 0.86, 0.96), 0.0, 0.1, em=3.0, em_color=(0.76, 0.87, 0.98))


def make_empty(name, loc=(0, 0, 0)):
    e = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(e)
    e.location = loc
    return e


def apply_box_uv(obj, scale=0.5):
    """Aplica projeção UV cúbica limpa para texturas fotográficas nunca esticarem em paredes ou bancadas."""
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.cube_project(cube_size=scale)
    bpy.ops.object.mode_set(mode='OBJECT')


def box(name, loc, dim, m, bevel=0.01, parent=None, rot=(0, 0, 0), uv_cube=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.dimensions = dim
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if uv_cube > 0:
        apply_box_uv(o, uv_cube)
    if bevel > 0:
        b = o.modifiers.new('Bevel', 'BEVEL')
        b.width = bevel
        b.segments = 2
        o.modifiers.new('WN', 'WEIGHTED_NORMAL')
    o.data.materials.append(m)
    if parent:
        o.parent = parent
        o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o


def cyl(name, loc, r, d, m, rot=(0, 0, 0), verts=24, parent=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=d, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    for p in o.data.polygons:
        p.use_smooth = True
    o.data.materials.append(m)
    if parent:
        o.parent = parent
        o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o


def cone(name, loc, r1, r2, d, m, verts=28, parent=None):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=d, location=loc)
    o = bpy.context.object
    o.name = name
    for p in o.data.polygons:
        p.use_smooth = True
    o.data.materials.append(m)
    if parent:
        o.parent = parent
        o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o


def chalk_text(name, body, loc, size, parent=None):
    cu = bpy.data.curves.new(name, 'FONT')
    cu.body = body
    cu.size = size
    cu.align_x = 'CENTER'
    cu.align_y = 'CENTER'
    cu.extrude = 0.001
    o = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (pi / 2, 0, 0)
    o.data.materials.append(chalk_white)
    if parent:
        o.parent = parent
        o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o


# 1. ARQUITETURA DA SALA HAWTHORNE (1927) COM TEXTURAS FOTOGRÁFICAS CC0 REAIS
room_root = make_empty('Sala_Hawthorne_1927')

box('Floor_Main', (0.0, 0.0, -0.025), (8.6, 6.4, 0.05), floor_wood, 0.0, room_root, uv_cube=2.2)
box('Wall_Back_Brick', (0.0, 2.65, 1.95), (8.8, 0.24, 4.0), brick_wall, 0.0, room_root, uv_cube=2.4)
box('Wall_Right_Plaster', (4.15, 0.0, 1.95), (0.24, 6.4, 4.0), plaster_wall, 0.0, room_root, uv_cube=2.4)
box('Ceiling_Slab', (0.0, 0.0, 3.85), (8.8, 6.4, 0.16), plaster_wall, 0.0, room_root, uv_cube=2.4)

for bx in (-2.4, 0.0, 2.4):
    box(f'Ceiling_Beam_{bx:.1f}', (bx, 0.0, 3.66), (0.18, 6.2, 0.24), cast_iron, 0.008, room_root)

# Parede esquerda com 2 grandes janelas industriais gradeadas
box('Wall_Left_Bottom', (-3.85, 0.0, 0.52), (0.24, 6.4, 1.05), brick_wall, 0.0, room_root, uv_cube=2.4)
box('Wall_Left_Top', (-3.85, 0.0, 3.40), (0.24, 6.4, 0.90), brick_wall, 0.0, room_root, uv_cube=2.4)
for py in (-2.55, 0.10, 2.55):
    box(f'Wall_Left_Pillar_{py:.1f}', (-3.85, py, 2.0), (0.26, 0.52, 2.30), brick_wall, 0.008, room_root, uv_cube=2.4)

for w_idx, wy in enumerate((-1.22, 1.32)):
    box(f'Window_Glass_{w_idx}', (-3.92, wy, 2.00), (0.03, 2.05, 1.85), window_sky, 0.0, room_root)
    for dy in (-1.0, -0.5, 0.0, 0.5, 1.0):
        box(f'Win_MullionV_{w_idx}_{dy:.1f}', (-3.78, wy + dy, 2.00), (0.05, 0.035, 1.88), cast_iron, 0.003, room_root)
    for dz in (-0.90, -0.30, 0.30, 0.90):
        box(f'Win_MullionH_{w_idx}_{dz:.1f}', (-3.78, wy, 2.00 + dz), (0.05, 2.06, 0.035), cast_iron, 0.003, room_root)

# Quadro negro real com texto em giz (legível na cena!)
board_root = make_empty('Quadro_Producao_Grupo', (0.0, 2.48, 2.05))
box('Board_Frame', (0.0, 2.50, 2.05), (2.35, 0.06, 1.12), bench_wood, 0.012, board_root, uv_cube=1.5)
box('Board_Slate', (0.0, 2.465, 2.05), (2.18, 0.02, 0.96), bakelite, 0.003, board_root)
chalk_text('Chalk_Title', 'HAWTHORNE · 1927', (0.0, 2.452, 2.33), 0.13, board_root)
chalk_text('Chalk_L1', 'Sala de Montagem de Reles', (0.0, 2.452, 2.13), 0.085, board_root)
chalk_text('Chalk_L2', 'Escuta & Grupo Informal -> Producao +', (0.0, 2.452, 1.94), 0.075, board_root)
chalk_text('Chalk_L3', 'Elton Mayo · Escola Relacoes Humanas', (0.0, 2.452, 1.76), 0.068, board_root)

# 2. BANCADA DE MONTAGEM DE RELÉS
bench_root = make_empty('Bancada_Montagem_Reles', (0.0, 0.15, 0.0))
box('Bench_Top', (0.0, 0.15, 0.84), (4.50, 1.05, 0.075), bench_wood, 0.012, bench_root, uv_cube=1.8)
box('Bench_LowerShelf', (0.0, 0.15, 0.24), (4.10, 0.72, 0.035), bench_wood, 0.006, bench_root, uv_cube=1.8)

for lx in (-2.0, 0.0, 2.0):
    for ly in (-0.30, 0.60):
        box(f'Bench_Leg_{lx:.1f}_{ly:.1f}', (lx, ly, 0.41), (0.075, 0.075, 0.82), cast_iron, 0.008, bench_root)
    box(f'Bench_CrossBar_{lx:.1f}', (lx, 0.15, 0.24), (0.06, 0.90, 0.06), cast_iron, 0.006, bench_root)

for s_idx, sx in enumerate((-1.42, 0.0, 1.42)):
    box(f'Tray_Base_{s_idx}', (sx - 0.34, 0.22, 0.895), (0.36, 0.26, 0.03), cast_iron, 0.005, bench_root)
    for r_i in range(3):
        rx = sx - 0.12 + r_i * 0.14
        box(f'Relay_Base_{s_idx}_{r_i}', (rx, 0.02, 0.905), (0.095, 0.075, 0.045), bakelite, 0.004, bench_root)
        cyl(f'Relay_Coil_{s_idx}_{r_i}', (rx - 0.015, 0.02, 0.945), 0.022, 0.052, copper, (0, pi / 2, 0), 18, bench_root)
        box(f'Relay_Armature_{s_idx}_{r_i}', (rx + 0.025, 0.02, 0.955), (0.035, 0.024, 0.022), brass, 0.003, bench_root)
    cyl(f'Driver_Handle_{s_idx}', (sx + 0.36, -0.05, 0.895), 0.016, 0.10, bench_wood, (0.0, pi / 2, 0.4), 14, bench_root)
    cyl(f'Driver_Shaft_{s_idx}', (sx + 0.45, -0.09, 0.895), 0.004, 0.12, cast_iron, (0.0, pi / 2, 0.4), 10, bench_root)

for b_idx, bx in enumerate((-1.42, 0.0, 1.42)):
    stool_y = -0.64 + (0.04 if b_idx == 1 else 0.0)
    cyl(f'Stool_Seat_{b_idx}', (bx, stool_y, 0.56), 0.19, 0.038, bench_wood, verts=24, parent=bench_root)
    for ang in (0.6, 2.15, 3.7, 5.25):
        lx = bx + math.cos(ang) * 0.14
        ly = stool_y + math.sin(ang) * 0.14
        cyl(f'Stool_Leg_{b_idx}_{ang:.1f}', (lx, ly, 0.28), 0.016, 0.56, cast_iron, (math.sin(ang) * 0.08, -math.cos(ang) * 0.08, 0), 10, bench_root)
    cyl(f'Stool_Ring_{b_idx}', (bx, stool_y, 0.20), 0.145, 0.018, cast_iron, verts=20, parent=bench_root)

# 3. PRANCHETA DO OBSERVADOR (ELTON MAYO) EM POSIÇÃO VISÍVEL À DIREITA
obs_root = make_empty('Prancheta_Observador_Mayo', (2.35, -0.85, 0.0))
box('Obs_Table_Top', (2.35, -0.85, 0.76), (0.86, 0.58, 0.045), bench_wood, 0.008, obs_root, uv_cube=1.4)
for ox in (-0.35, 0.35):
    for oy in (-0.22, 0.22):
        box(f'Obs_Leg_{ox:.1f}_{oy:.1f}', (2.35 + ox, -0.85 + oy, 0.38), (0.045, 0.045, 0.76), cast_iron, 0.005, obs_root)
box('Obs_Clipboard', (2.28, -0.82, 0.795), (0.28, 0.36, 0.012), bench_wood, 0.003, obs_root, (0, 0, -0.24))
box('Obs_Paper', (2.28, -0.82, 0.803), (0.24, 0.32, 0.004), paper_mat, 0.0, obs_root, (0, 0, -0.24))
box('Obs_Clip', (2.25, -0.67, 0.812), (0.10, 0.03, 0.015), brass, 0.002, obs_root, (0, 0, -0.24))

# 4. 3 LUMINÁRIAS PENDENTES ESMALTADAS VERDE-INDUSTRIAL
lamps_root = make_empty('Luminarias_Hawthorne', (0.0, 0.15, 2.55))
for idx, lx in enumerate((-1.50, 0.0, 1.50)):
    cyl(f'Lamp_Cord_{idx}', (lx, 0.15, 3.16), 0.012, 1.25, cast_iron, verts=10, parent=lamps_root)
    cyl(f'Lamp_Socket_{idx}', (lx, 0.15, 2.52), 0.048, 0.11, brass, verts=18, parent=lamps_root)
    cone(f'Lamp_Shade_{idx}', (lx, 0.15, 2.38), 0.28, 0.06, 0.22, enamel_green, 28, lamps_root)
    cone(f'Lamp_Inner_{idx}', (lx, 0.15, 2.365), 0.265, 0.055, 0.19, enamel_white, 28, lamps_root)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=0.055, location=(lx, 0.15, 2.30))
    bulb = bpy.context.object
    bulb.name = f'Lamp_Bulb_{idx}'
    for p in bulb.data.polygons:
        p.use_smooth = True
    bulb.data.materials.append(warm_bulb)
    bulb.parent = lamps_root
    bulb.matrix_parent_inverse = lamps_root.matrix_world.inverted()

    bpy.ops.object.light_add(type='SPOT', location=(lx, 0.15, 2.24))
    sp = bpy.context.object
    sp.name = f'Lamp_Light_{idx}'
    sp.data.energy = 210.0
    sp.data.color = (1.0, 0.78, 0.48)
    sp.data.spot_size = math.radians(82)
    sp.data.spot_blend = 0.55
    sp.data.shadow_soft_size = 0.14

for wy in (-1.22, 1.32):
    bpy.ops.object.light_add(type='AREA', location=(-3.45, wy, 2.05))
    wl = bpy.context.object
    wl.data.shape = 'RECTANGLE'
    wl.data.size = 1.9
    wl.data.size_y = 1.6
    wl.data.energy = 220.0
    wl.data.color = (0.74, 0.86, 1.0)
    wl.rotation_euler = (Vector((0.2, wy * 0.4, 0.9)) - wl.location).to_track_quat('-Z', 'Y').to_euler()

bpy.ops.object.camera_add(location=(2.95, -2.75, 1.72))
cam = bpy.context.object
cam.rotation_euler = (Vector((-0.25, 0.35, 1.15)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
cam.data.type = 'PERSP'
cam.data.lens = 28.0
cam.data.dof.use_dof = True
cam.data.dof.focus_distance = 3.9
cam.data.dof.aperture_fstop = 4.5
S.camera = cam

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'hawthorne-1927-v2.blend'))

if MODE in ('glb', 'all'):
    bpy.ops.object.select_all(action='DESELECT')
    for o in S.objects:
        if o.type in ('MESH', 'EMPTY'):
            o.select_set(True)
    glb_path = os.path.join(OUT, 'hawthorne-1927.glb')
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format='GLB',
        use_selection=True,
        export_animations=False,
        export_apply=True,
        export_draco_mesh_compression_enable=False,
        export_image_format='JPEG',
        export_image_quality=78,
    )
    with open(glb_path, 'rb') as f_in, gzip.open(glb_path + '.gz', 'wb', compresslevel=9) as f_out:
        f_out.write(f_in.read())

if MODE in ('ref', 'all'):
    S.render.image_settings.file_format = 'WEBP'
    S.render.image_settings.quality = 88
    S.render.filepath = os.path.join(OUT, 'hawthorne-1927-ref.webp')
    bpy.ops.render.render(write_still=True)

print('HAWTHORNE_1927_V2_DONE', OUT, MODE)
