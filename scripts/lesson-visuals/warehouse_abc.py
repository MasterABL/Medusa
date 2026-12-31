"""
Medusa Realistic Visual Studio — Piloto 02 v2: Galpão Logístico Realista por Dentro (PR #81, dem-mod-5)
Substitui a maquete externa por um galpão logístico real visto por dentro, com texturas fotográficas CC0
(Poly Haven: concrete_floor_damaged_01, brick_4, corrugated_iron_02, brown_planks_04) embutidas no .glb.gz!
Preserva 100% os nomes de nós do WarehouseLiveViewer.tsx (Doca_Expedicao, ZonaA/B/C_Prateleira,
Empilhadeira_Root, Empilhadeira_Garfos_Root, Palete_A_Movel_Root).

Uso:
  blender -b --python warehouse_abc_realistic.py -- --out <dir>
"""

import bpy
import gzip
import math
import os
import sys
from math import pi
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1 :] if '--' in sys.argv else []
OUT = os.path.dirname(os.path.abspath(__file__))
PBR_ROOT = 'C:\\Users\\abima\\.gemini\\antigravity\\brain\\f9fb46c0-5a01-420c-b420-a57566fd6534\\scratch\\pbr-cc0'
for i, arg in enumerate(argv):
    if arg == '--out' and i + 1 < len(argv):
        OUT = argv[i + 1]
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
S.render.resolution_y = 680
S.render.resolution_percentage = 100
S.view_settings.view_transform = 'AgX'
S.view_settings.look = 'AgX - Medium High Contrast'

S.world.use_nodes = True
bg = next((n for n in S.world.node_tree.nodes if n.type == 'BACKGROUND'), None)
if bg:
    bg.inputs['Color'].default_value = (0.26, 0.34, 0.42, 1.0)
    bg.inputs['Strength'].default_value = 0.45


def get_bsdf(m):
    m.use_nodes = True
    bsdf = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if bsdf is None:
        bsdf = m.node_tree.nodes.new('ShaderNodeBsdfPrincipled')
    return bsdf


def cc0_pbr(name, folder, uv_scale=(2.5, 2.5, 1.0), normal_str=0.8, tint=None):
    m = bpy.data.materials.new(name)
    bsdf = get_bsdf(m)
    nt = m.node_tree
    nodes, links = nt.nodes, nt.links
    tc = nodes.new('ShaderNodeTexCoord')
    mp = nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = uv_scale
    links.new(tc.outputs['UV'], mp.inputs['Vector'])

    dp = os.path.join(PBR_ROOT, folder, 'Diffuse.jpg')
    if os.path.exists(dp):
        img = bpy.data.images.load(dp, check_existing=True)
        t = nodes.new('ShaderNodeTexImage')
        t.image = img
        links.new(mp.outputs['Vector'], t.inputs['Vector'])
        if tint:
            mix = nodes.new('ShaderNodeMix')
            mix.data_type = 'RGBA'
            mix.blend_type = 'MULTIPLY'
            mix.inputs['Factor'].default_value = 0.35
            mix.inputs['B'].default_value = (*tint, 1.0)
            links.new(t.outputs['Color'], mix.inputs['A'])
            links.new(mix.outputs['Result'], bsdf.inputs['Base Color'])
        else:
            links.new(t.outputs['Color'], bsdf.inputs['Base Color'])

    rp = os.path.join(PBR_ROOT, folder, 'Rough.jpg')
    if os.path.exists(rp):
        img = bpy.data.images.load(rp, check_existing=True)
        img.colorspace_settings.name = 'Non-Color'
        t = nodes.new('ShaderNodeTexImage')
        t.image = img
        links.new(mp.outputs['Vector'], t.inputs['Vector'])
        links.new(t.outputs['Color'], bsdf.inputs['Roughness'])

    np = os.path.join(PBR_ROOT, folder, 'nor_gl.jpg')
    if os.path.exists(np):
        img = bpy.data.images.load(np, check_existing=True)
        img.colorspace_settings.name = 'Non-Color'
        t = nodes.new('ShaderNodeTexImage')
        t.image = img
        links.new(mp.outputs['Vector'], t.inputs['Vector'])
        nm = nodes.new('ShaderNodeNormalMap')
        nm.inputs['Strength'].default_value = normal_str
        links.new(t.outputs['Color'], nm.inputs['Color'])
        links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
    return m


def solid(name, color, metal=0.0, rough=0.4, em=0.0):
    m = bpy.data.materials.new(name)
    b = get_bsdf(m)
    b.inputs['Base Color'].default_value = (*color, 1.0)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    if em > 0:
        b.inputs['Emission Color'].default_value = (*color, 1.0)
        b.inputs['Emission Strength'].default_value = em
    return m


# Materiais CC0 reais do galpão
concrete = cc0_pbr('Warehouse_Concrete_CC0', 'concrete_floor_damaged_01', (3.2, 3.2, 1.0), 0.75)
brick = cc0_pbr('Warehouse_Brick_CC0', 'brick_4', (3.5, 2.0, 1.0), 0.85)
corrugated = cc0_pbr('Dock_Corrugated_CC0', 'corrugated_iron_02', (2.5, 2.0, 1.0), 0.85)
wood = cc0_pbr('Pallet_Wood_CC0', 'brown_planks_04', (1.8, 1.8, 1.0), 0.65)

steel = solid('Rack_Steel_Dark', (0.055, 0.095, 0.125), 0.65, 0.34)
silver = solid('Galvanized_Steel', (0.56, 0.62, 0.65), 0.82, 0.28)
light = solid('Sign_Enamel_Ivory', (0.82, 0.85, 0.80), 0.12, 0.32)
teal = solid('Rack_Petrol_Blue', (0.025, 0.25, 0.28), 0.35, 0.30)
orange = solid('Safety_Orange_Paint', (0.90, 0.27, 0.05), 0.22, 0.32)
rubber = solid('Tire_Rubber', (0.025, 0.030, 0.035), 0.05, 0.76)
yellow = solid('Floor_Safety_Yellow', (0.92, 0.65, 0.08), 0.05, 0.52)
boxmat = solid('Kraft_Cardboard', (0.58, 0.36, 0.16), 0.0, 0.78)
boxmat_alt = solid('Kraft_Cardboard_Alt', (0.66, 0.44, 0.22), 0.0, 0.76)
tape = solid('Packing_Tape', (0.84, 0.72, 0.44), 0.0, 0.42)
label_paper = solid('Shipping_Label', (0.92, 0.93, 0.90), 0.0, 0.60)
screen = solid('Totem_Glass', (0.015, 0.05, 0.065), 0.10, 0.20)
green = solid('LED_Green', (0.08, 0.78, 0.34), 0.0, 0.25, 2.2)
amber = solid('LED_Amber', (0.95, 0.32, 0.04), 0.0, 0.25, 2.4)
white = solid('Sign_White_Text', (0.92, 0.96, 0.96), 0.0, 0.45, 0.15)
lamp_glow = solid('HighBay_LED', (0.98, 0.94, 0.86), 0.0, 0.15, 8.0)


def make_empty(name, loc=(0, 0, 0)):
    e = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(e)
    e.location = loc
    return e


def apply_uv(obj, size=2.0):
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.cube_project(cube_size=size)
    bpy.ops.object.mode_set(mode='OBJECT')


def cube(name, loc, dim, m, bevel=0.015, parent=None, uv=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.dimensions = dim
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if uv > 0:
        apply_uv(o, uv)
    if bevel > 0:
        b = o.modifiers.new('Bevel', 'BEVEL')
        b.width = bevel
        b.segments = 1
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


def rod(name, a, b, r, m, parent=None):
    va, vb = Vector(a), Vector(b)
    v = vb - va
    o = cyl(name, (va + vb) / 2.0, r, v.length, m, verts=12)
    o.rotation_euler = v.to_track_quat('Z', 'Y').to_euler()
    if parent:
        o.parent = parent
        o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o


def label_3d(name, body, loc, size, m=white, rot=(pi / 2, 0, 0)):
    cu = bpy.data.curves.new(name, 'FONT')
    cu.body = body
    cu.size = size
    cu.align_x = 'CENTER'
    cu.align_y = 'CENTER'
    cu.extrude = 0.002
    o = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = rot
    o.data.materials.append(m)
    return o


def pallet_with_boxes(prefix, loc, box_layout='A', parent=None):
    root = make_empty(f'{prefix}_Root', loc)
    if parent:
        root.parent = parent
        root.matrix_parent_inverse = parent.matrix_world.inverted()
    px, py, pz = loc
    for dy in (-0.42, 0.0, 0.42):
        cube(f'{prefix}_Runner_{dy:+.2f}', (px, py + dy, pz + 0.045), (1.06, 0.11, 0.09), wood, 0.006, root, uv=1.2)
    for idx in range(5):
        dx = -0.44 + idx * 0.22
        cube(f'{prefix}_Slat_{idx}', (px + dx, py, pz + 0.105), (0.16, 1.00, 0.03), wood, 0.004, root, uv=1.2)
    top_z = pz + 0.12

    def add_box(bname, dx, dy, z_off, sx, sy, sz, alt=False, badge_mat=None):
        cube(bname, (px + dx, py + dy, top_z + z_off + sz / 2.0), (sx, sy, sz), boxmat_alt if alt else boxmat, 0.012, root)
        cube(f'{bname}_Tape', (px + dx, py + dy, top_z + z_off + sz + 0.004), (sx * 0.96, 0.075, 0.008), tape, 0.0, root)
        cube(f'{bname}_Barcode', (px + dx + sx * 0.18, py + dy - sy / 2.0 - 0.004, top_z + z_off + sz * 0.58), (sx * 0.34, 0.008, sz * 0.28), label_paper, 0.0, root)
        if badge_mat:
            cube(f'{bname}_Tag', (px + dx - sx * 0.26, py + dy - sy / 2.0 - 0.005, top_z + z_off + sz * 0.72), (0.10, 0.009, 0.10), badge_mat, 0.0, root)

    if box_layout == 'A':
        add_box(f'{prefix}_Box1', -0.24, 0.0, 0.0, 0.46, 0.84, 0.42, False, orange)
        add_box(f'{prefix}_Box2', 0.25, 0.0, 0.0, 0.46, 0.84, 0.42, True, orange)
        add_box(f'{prefix}_Box3', 0.0, 0.0, 0.42, 0.56, 0.64, 0.30, False, green)
    elif box_layout == 'B':
        add_box(f'{prefix}_Box1', -0.24, -0.22, 0.0, 0.44, 0.40, 0.36, False, teal)
        add_box(f'{prefix}_Box2', 0.24, -0.22, 0.0, 0.44, 0.40, 0.36, True)
        add_box(f'{prefix}_Box3', -0.24, 0.22, 0.0, 0.44, 0.40, 0.36, True)
        add_box(f'{prefix}_Box4', 0.24, 0.22, 0.0, 0.44, 0.40, 0.36, False)
        add_box(f'{prefix}_Box5', -0.18, 0.0, 0.36, 0.44, 0.52, 0.28, True)
    else:
        for ix, dx in enumerate((-0.31, 0.0, 0.31)):
            for iy, dy in enumerate((-0.24, 0.24)):
                add_box(f'{prefix}_Box_{ix}_{iy}', dx, dy, 0.0, 0.28, 0.38, 0.28, alt=((ix + iy) % 2 == 1))
        for ix, dx in enumerate((-0.22, 0.22)):
            add_box(f'{prefix}_Top_{ix}', dx, 0.0, 0.28, 0.34, 0.56, 0.24, alt=(ix == 1))
    return root


def build_rack(zone_id, title_top, x_center, y_center, beam_mat, status_mat, layout_type, filled_slots):
    root = make_empty(f'{zone_id}_Prateleira', (x_center, y_center, 0.0))
    width, depth, height = 2.90, 1.32, 3.25
    hx, hy = width / 2.0, depth / 2.0
    for sx in (-hx, hx):
        for sy in (-hy, hy):
            cube(f'{zone_id}_Foot_{sx:+.1f}_{sy:+.1f}', (x_center + sx, y_center + sy, 0.04), (0.20, 0.20, 0.08), silver, 0.008, root)
            cube(f'{zone_id}_Upright_{sx:+.1f}_{sy:+.1f}', (x_center + sx, y_center + sy, 0.08 + height / 2.0), (0.11, 0.11, height), steel, 0.012, root)
    for sx in (-hx, hx):
        for z0, z1 in ((0.25, 1.20), (1.20, 2.15), (2.15, 3.05)):
            rod(f'{zone_id}_BraceA_{sx:+.1f}_{z0:.1f}', (x_center + sx, y_center - hy, z0), (x_center + sx, y_center + hy, z1), 0.022, silver, root)
            rod(f'{zone_id}_BraceB_{sx:+.1f}_{z0:.1f}', (x_center + sx, y_center + hy, z0), (x_center + sx, y_center - hy, z1), 0.022, silver, root)
    level_zs = (0.14, 1.16, 2.18)
    for lvl_idx, lz in enumerate(level_zs):
        for sy in (-hy, hy):
            cube(f'{zone_id}_Beam_L{lvl_idx}_{sy:+.1f}', (x_center, y_center + sy, lz), (width, 0.09, 0.13), beam_mat, 0.012, root)
        for tx in (-1.05, -0.35, 0.35, 1.05):
            cube(f'{zone_id}_Deck_L{lvl_idx}_{tx:+.1f}', (x_center + tx, y_center, lz + 0.045), (0.07, depth - 0.14, 0.035), silver, 0.0, root)
    cube(f'{zone_id}_Header', (x_center, y_center, 3.36), (width + 0.12, depth + 0.08, 0.36), beam_mat, 0.04, root)
    cube(f'{zone_id}_Header_Inset', (x_center, y_center - hy - 0.045, 3.36), (width - 0.45, 0.04, 0.22), light, 0.01, root)
    label_3d(f'{zone_id}_Header_Text', title_top, (x_center, y_center - hy - 0.072, 3.36), 0.145, steel)
    cyl(f'{zone_id}_Beacon_Stem', (x_center + hx - 0.18, y_center - hy + 0.22, 3.66), 0.04, 0.24, steel, parent=root)
    cyl(f'{zone_id}_Beacon_Light', (x_center + hx - 0.18, y_center - hy + 0.22, 3.82), 0.075, 0.13, status_mat, parent=root)
    for lvl_idx, side in filled_slots:
        pallet_with_boxes(f'{zone_id}_Palete_L{lvl_idx}_{"L" if side < 0 else "R"}', (x_center + side * 0.68, y_center, level_zs[lvl_idx] + 0.065), layout_type, root)
    return root


def build_dock(x_center, y_center):
    root = make_empty('Doca_Expedicao', (x_center, y_center, 0.0))
    for sx in (-1.42, 1.42):
        cube(f'Doca_LineX_{sx:+.1f}', (x_center + sx, y_center, 0.01), (0.10, 3.30, 0.012), yellow, 0.0, root)
    for sy in (-1.62, 1.62):
        cube(f'Doca_LineY_{sy:+.1f}', (x_center, y_center + sy, 0.01), (2.90, 0.10, 0.012), yellow, 0.0, root)
    cube('Doca_Frame_L', (x_center - 1.35, y_center + 1.55, 1.80), (0.22, 0.24, 3.60), steel, 0.015, root)
    cube('Doca_Frame_R', (x_center + 1.35, y_center + 1.55, 1.80), (0.22, 0.24, 3.60), steel, 0.015, root)
    cube('Doca_Header', (x_center, y_center + 1.55, 3.72), (2.95, 0.28, 0.42), teal, 0.035, root)
    cube('Doca_Header_Inset', (x_center, y_center + 1.40, 3.72), (2.10, 0.04, 0.22), light, 0.01, root)
    label_3d('Doca_Header_Text', 'EXPEDIÇÃO', (x_center, y_center + 1.37, 3.72), 0.15, steel)
    # Porta metálica corrugada real CC0!
    cube('Doca_Corrugated_Door', (x_center, y_center + 1.62, 1.80), (2.48, 0.08, 3.55), corrugated, 0.0, root, uv=1.8)
    for idx, (bx, by) in enumerate(((x_center - 1.32, y_center - 1.48), (x_center + 1.32, y_center - 1.48))):
        cyl(f'Doca_Bollard_{idx}', (bx, by, 0.42), 0.085, 0.84, yellow, parent=root)
        cyl(f'Doca_Bollard_Band_{idx}', (bx, by, 0.62), 0.088, 0.12, steel, parent=root)
    tx, ty = x_center - 1.05, y_center + 0.45
    cube('Totem_Base', (tx, ty, 0.56), (0.36, 0.30, 1.12), steel, 0.025, root)
    cube('Totem_Screen', (tx, ty - 0.16, 0.88), (0.28, 0.03, 0.22), screen, 0.008, root)
    for j in range(3):
        cube(f'Totem_Bar_{j}', (tx - 0.08 + j * 0.08, ty - 0.18, 0.84 + j * 0.03), (0.048, 0.012, 0.05 + j * 0.04), green, 0.0, root)
    cyl('Totem_Light', (tx, ty, 1.18), 0.055, 0.10, green, parent=root)
    pallet_with_boxes('Doca_Palete_Pronto', (x_center + 0.30, y_center + 0.45, 0.01), 'A', root)
    return root


def build_forklift(start_loc):
    root = make_empty('Empilhadeira_Root', start_loc)
    fx, fy, fz = start_loc
    cube('Empilhadeira_Chassi', (fx + 0.10, fy, fz + 0.46), (1.38, 0.92, 0.48), orange, 0.05, root)
    cube('Empilhadeira_Contrapeso', (fx + 0.66, fy, fz + 0.56), (0.34, 0.90, 0.54), steel, 0.05, root)
    cube('Empilhadeira_Faixa', (fx + 0.84, fy, fz + 0.52), (0.03, 0.78, 0.10), yellow, 0.0, root)
    for wx, wr in ((-0.36, 0.24), (0.48, 0.20)):
        for wy in (-0.49, 0.49):
            cyl(f'Empilhadeira_Pneu_{wx:+.2f}_{wy:+.2f}', (fx + wx, fy + wy, fz + wr), wr, 0.16, rubber, (pi / 2, 0, 0), 22, root)
            cyl(f'Empilhadeira_Aro_{wx:+.2f}_{wy:+.2f}', (fx + wx, fy + wy, fz + wr), wr * 0.52, 0.175, silver, (pi / 2, 0, 0), 18, root)
    cube('Empilhadeira_Assento', (fx + 0.26, fy, fz + 0.82), (0.36, 0.42, 0.12), rubber, 0.015, root)
    cube('Empilhadeira_Encosto', (fx + 0.42, fy, fz + 1.04), (0.10, 0.40, 0.36), rubber, 0.015, root)
    rod('Empilhadeira_ColunaVolante', (fx - 0.18, fy, fz + 0.68), (fx - 0.02, fy, fz + 1.02), 0.032, steel, root)
    cyl('Empilhadeira_Volante', (fx - 0.02, fy, fz + 1.04), 0.14, 0.035, rubber, (0, 0.45, 0), 18, root)
    for rx in (-0.30, 0.52):
        for ry in (-0.39, 0.39):
            cube(f'Empilhadeira_Pilar_{rx:+.2f}_{ry:+.2f}', (fx + rx, fy + ry, fz + 1.18), (0.06, 0.06, 1.02), steel, 0.008, root)
    cube('Empilhadeira_Teto', (fx + 0.11, fy, fz + 1.70), (0.92, 0.86, 0.06), steel, 0.012, root)
    cyl('Empilhadeira_Giroflex', (fx + 0.42, fy, fz + 1.80), 0.065, 0.13, amber, parent=root)
    for my in (-0.28, 0.28):
        cube(f'Empilhadeira_Mastro_{my:+.2f}', (fx - 0.62, fy + my, fz + 1.12), (0.10, 0.09, 1.88), steel, 0.01, root)
    cube('Empilhadeira_Mastro_Topo', (fx - 0.62, fy, fz + 2.02), (0.10, 0.66, 0.08), steel, 0.008, root)
    cyl('Empilhadeira_Cilindro', (fx - 0.58, fy, fz + 0.96), 0.055, 1.38, silver, parent=root)
    forks = make_empty('Empilhadeira_Garfos_Root', (fx - 0.68, fy, fz + 0.32))
    forks.parent = root
    forks.matrix_parent_inverse = root.matrix_world.inverted()
    cube('Empilhadeira_GradeGarfos', (fx - 0.70, fy, fz + 0.54), (0.07, 0.82, 0.48), steel, 0.008, forks)
    for gy in (-0.24, 0.24):
        cube(f'Empilhadeira_Garfo_{gy:+.2f}', (fx - 1.24, fy + gy, fz + 0.31), (1.06, 0.10, 0.045), silver, 0.005, forks)
    pallet_with_boxes('Palete_A_Movel', (fx - 1.28, fy, fz + 0.335), 'A', forks)
    return root, forks


# 1. ARQUITETURA REAL DO GALPÃO LOGÍSTICO POR DENTRO (concreto desgastado + tijolo + vigas + luminárias)
cube('Warehouse_Floor_Real', (0.0, 0.0, -0.05), (22.0, 14.0, 0.10), concrete, 0.0, uv=3.0)
cube('Warehouse_Wall_Back', (0.0, 2.55, 2.80), (22.0, 0.25, 5.80), brick, 0.0, uv=2.8)
cube('Warehouse_Wall_Left', (-8.40, 0.0, 2.80), (0.25, 14.0, 5.80), brick, 0.0, uv=2.8)
cube('Warehouse_Wall_Right', (8.40, 0.0, 2.80), (0.25, 14.0, 5.80), brick, 0.0, uv=2.8)

# Vigas metálicas de teto + 4 luminárias industriais High-Bay
for gx in (-5.2, -1.6, 1.9, 5.4):
    cube(f'Roof_Truss_{gx:.1f}', (gx, 0.2, 5.35), (0.20, 10.0, 0.32), steel, 0.01)
    cyl(f'HighBay_Housing_{gx:.1f}', (gx, -0.4, 4.92), 0.32, 0.18, steel, verts=20)
    cyl(f'HighBay_Glow_{gx:.1f}', (gx, -0.4, 4.82), 0.26, 0.04, lamp_glow, verts=20)

# Faixas amarelas no piso de concreto real
cube('Aisle_Line_Front', (1.75, -1.60, 0.008), (11.6, 0.09, 0.012), yellow, 0.0)
cube('Aisle_Line_Back', (1.75, -0.12, 0.008), (11.6, 0.09, 0.012), yellow, 0.0)
for div_x in (0.15, 3.65):
    cube(f'Zone_Divider_{div_x:.2f}', (div_x, 1.30, 0.008), (0.08, 2.75, 0.012), yellow, 0.0)

# 2. DOCA + 3 ZONAS ABC + EMPILHADEIRA (MESMOS NOMES E COORDENADAS!)
build_dock(-5.85, 0.65)
build_rack('ZonaA', 'ZONA A · ALTO VALOR', -1.60, 1.55, orange, amber, 'A', [(0, 1), (1, -1), (1, 1), (2, -1), (2, 1)])
build_rack('ZonaB', 'ZONA B · INTERMEDIÁRIO', 1.90, 1.55, teal, green, 'B', [(0, -1), (0, 1), (1, -1), (1, 1), (2, -1), (2, 1)])
build_rack('ZonaC', 'ZONA C · MENOR VALOR', 5.40, 1.55, steel, white, 'C', [(0, -1), (0, 1), (1, -1), (1, 1), (2, -1), (2, 1)])
build_forklift((-2.25, -0.68, 0.01))

# Iluminação realista de galpão (luzes High-Bay quentes + luz natural fria da entrada)
for lx in (-4.8, -1.2, 2.4, 5.6):
    bpy.ops.object.light_add(type='AREA', location=(lx, -0.4, 4.72))
    l = bpy.context.object
    l.data.shape = 'DISK'
    l.data.size = 1.4
    l.data.energy = 380.0
    l.data.color = (1.0, 0.90, 0.76)

bpy.ops.object.light_add(type='AREA', location=(1.5, -5.5, 3.8))
fill = bpy.context.object
fill.data.size = 4.5
fill.data.energy = 420.0
fill.data.color = (0.76, 0.88, 1.0)
fill.rotation_euler = (Vector((-0.5, 1.0, 1.2)) - fill.location).to_track_quat('-Z', 'Y').to_euler()

# Câmera imersiva DENTRO do galpão enquadrando todas as 4 áreas (Doca + Zona A + Zona B + Zona C) sem corte!
bpy.ops.object.camera_add(location=(0.6, -9.2, 2.65))
cam = bpy.context.object
cam.rotation_euler = (Vector((-0.15, 1.4, 1.55)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
cam.data.type = 'PERSP'
cam.data.lens = 23.0
cam.data.dof.use_dof = True
cam.data.dof.focus_distance = 10.2
cam.data.dof.aperture_fstop = 5.6
S.camera = cam

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'medusa-deposito-abc-realistic.blend'))

# Exporta GLB sem Draco + .glb.gz (com as texturas fotográficas CC0 embutidas!)
bpy.ops.object.select_all(action='DESELECT')
for o in S.objects:
    if o.type in ('MESH', 'EMPTY'):
        o.select_set(True)
glb_path = os.path.join(OUT, 'medusa-deposito-abc.glb')
bpy.ops.export_scene.gltf(
    filepath=glb_path,
    export_format='GLB',
    use_selection=True,
    export_animations=False,
    export_apply=True,
    export_draco_mesh_compression_enable=False,
    export_image_format='JPEG',
    export_image_quality=75,
)
with open(glb_path, 'rb') as f_in, gzip.open(glb_path + '.gz', 'wb', compresslevel=9) as f_out:
    f_out.write(f_in.read())

S.render.image_settings.file_format = 'WEBP'
S.render.image_settings.quality = 86
S.render.filepath = os.path.join(OUT, 'medusa-deposito-abc.webp')
bpy.ops.render.render(write_still=True)

print('WAREHOUSE_REALISTIC_DONE', OUT)
