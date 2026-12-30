"""
Medusa Lesson Visual Studio — Piloto 02: Gestão da Demanda e Estoques (dem-mod-5)
Cena 3D reproduzível em Blender (Cycles + AgX) seguindo a mesma linguagem visual
do piloto 01 (scripts/lesson-visuals/factory.py).

Uso:
  blender -b --python scripts/lesson-visuals/warehouse_abc.py -- --out <pasta> [--mode still|all]
"""

import bpy
import math
import os
import sys
from math import pi
from mathutils import Vector

# Parse argumentos após "--"
argv = sys.argv[sys.argv.index('--') + 1 :] if '--' in sys.argv else []
OUT = os.path.dirname(os.path.abspath(__file__))
MODE = 'still'  # 'still' (WebP + GLB + BLEND) ou 'all' (+ WebM 6s)

for i, arg in enumerate(argv):
    if arg == '--out' and i + 1 < len(argv):
        OUT = argv[i + 1]
    elif arg == '--mode' and i + 1 < len(argv):
        MODE = argv[i + 1]

os.makedirs(OUT, exist_ok=True)

# Reset cena
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

S = bpy.context.scene
S.render.engine = 'CYCLES'
S.cycles.device = 'CPU'
S.cycles.samples = 96
S.cycles.use_denoising = True
S.render.resolution_x = 1400
S.render.resolution_y = 680
S.render.resolution_percentage = 100
S.render.fps = 24
S.frame_start = 1
S.frame_end = 144  # 6 segundos a 24fps (loop limpo)
S.world.color = (0.24, 0.24, 0.24)
S.view_settings.view_transform = 'AgX'


def mat(name, color, metal=0.0, rough=0.4, em=0.0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1.0)
    m.use_nodes = True
    p = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if p is None:
        p = m.node_tree.nodes.new('ShaderNodeBsdfPrincipled')
    p.inputs['Base Color'].default_value = (*color, 1.0)
    p.inputs['Metallic'].default_value = metal
    p.inputs['Roughness'].default_value = rough
    if em:
        p.inputs['Emission Color'].default_value = (*color, 1.0)
        p.inputs['Emission Strength'].default_value = em
    return m


# Paleta 100% coerente com factory.py
steel = mat('Powder_Dark_Steel', (0.055, 0.10, 0.13), 0.55, 0.32)
silver = mat('Brushed_Aluminum', (0.58, 0.65, 0.67), 0.80, 0.27)
light = mat('Warm_Ivory_Enamel', (0.78, 0.82, 0.77), 0.18, 0.35)
teal = mat('Petrol_Blue_Enamel', (0.025, 0.26, 0.29), 0.35, 0.29)
orange = mat('Safety_Orange', (0.92, 0.28, 0.055), 0.20, 0.35)
rubber = mat('Tire_Rubber', (0.025, 0.035, 0.044), 0.05, 0.72)
floor_mat = mat('Warehouse_Concrete', (0.31, 0.36, 0.38), 0.04, 0.78)
base_mat = mat('Dark_Foundation', (0.055, 0.095, 0.12), 0.25, 0.42)
yellow = mat('Safety_Marking', (0.94, 0.68, 0.09), 0.08, 0.50)
boxmat = mat('Kraft_Box', (0.65, 0.40, 0.17), 0.0, 0.72)
boxmat_alt = mat('Kraft_Box_Light', (0.74, 0.49, 0.24), 0.0, 0.70)
tape = mat('Packing_Tape', (0.89, 0.76, 0.47), 0.0, 0.45)
wood = mat('Pallet_Wood', (0.46, 0.29, 0.14), 0.0, 0.76)
screen = mat('Display_Glass', (0.015, 0.05, 0.065), 0.10, 0.20)
green = mat('Green_Status', (0.08, 0.76, 0.32), 0.0, 0.28, 2.0)
amber = mat('Amber_Status', (0.95, 0.30, 0.03), 0.0, 0.25, 2.0)
white = mat('Sign_Text', (0.90, 0.96, 0.96), 0.0, 0.45, 0.18)
label_paper = mat('Barcode_Label', (0.92, 0.93, 0.90), 0.0, 0.60)
studio_mat = mat('Studio_Floor', (0.105, 0.16, 0.19), 0.0, 0.65)


def addmat(o, m):
    o.data.materials.append(m)
    return o


def cube(name, loc, dim, m, bevel=0.02, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.dimensions = dim
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        b = o.modifiers.new('Machined_Edges', 'BEVEL')
        b.width = bevel
        b.segments = 1
        o.modifiers.new('Weighted_Normal', 'WEIGHTED_NORMAL')
    addmat(o, m)
    if parent:
        o.parent = parent
        o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o


def cyl(name, loc, r, d, m, rot=(0, 0, 0), vertices=28, parent=None):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=vertices, radius=r, depth=d, location=loc, rotation=rot
    )
    o = bpy.context.object
    o.name = name
    for p in o.data.polygons:
        p.use_smooth = True
    b = o.modifiers.new('Edge_Radius', 'BEVEL')
    b.width = min(0.014, r / 5.0)
    b.segments = 2
    o.modifiers.new('Weighted_Normal', 'WEIGHTED_NORMAL')
    addmat(o, m)
    if parent:
        o.parent = parent
        o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o


def rod(name, a, b, r, m, parent=None):
    va, vb = Vector(a), Vector(b)
    v = vb - va
    o = cyl(name, (va + vb) / 2.0, r, v.length, m, vertices=16)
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
    addmat(o, m)
    return o


def make_empty(name, loc=(0, 0, 0)):
    e = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(e)
    e.location = loc
    return e


def plate(name_prefix, x, y, text1, text2, width=2.45):
    cube(f'{name_prefix}_Plate', (x, y, 0.44), (width, 0.12, 0.68), steel, 0.045)
    label_3d(f'{name_prefix}_Title', text1, (x, y - 0.068, 0.55), 0.185, white)
    label_3d(f'{name_prefix}_Sub', text2, (x, y - 0.068, 0.31), 0.12, white)


def pallet_with_boxes(prefix, loc, box_layout='A', parent=None):
    """Cria um palete real de madeira com caixas kraft, fita adesiva e etiqueta."""
    root = make_empty(f'{prefix}_Root', loc)
    if parent:
        root.parent = parent
        root.matrix_parent_inverse = parent.matrix_world.inverted()

    px, py, pz = loc
    # 3 longarinas inferiores do palete
    for dy in (-0.42, 0.0, 0.42):
        cube(f'{prefix}_Runner_{dy:+.2f}', (px, py + dy, pz + 0.045), (1.06, 0.11, 0.09), wood, 0.008, root)
    # 5 tábuas superiores
    for idx in range(5):
        dx = -0.44 + idx * 0.22
        cube(f'{prefix}_Slat_{idx}', (px + dx, py, pz + 0.105), (0.16, 1.00, 0.03), wood, 0.005, root)

    top_z = pz + 0.12

    def add_box(bname, dx, dy, z_off, sx, sy, sz, alt=False, badge_mat=None):
        m_box = boxmat_alt if alt else boxmat
        cube(bname, (px + dx, py + dy, top_z + z_off + sz / 2.0), (sx, sy, sz), m_box, 0.015, root)
        # Fita adesiva no topo
        cube(f'{bname}_Tape', (px + dx, py + dy, top_z + z_off + sz + 0.004), (sx * 0.96, 0.075, 0.008), tape, 0.002, root)
        # Etiqueta frontal de código de barras
        cube(f'{bname}_Barcode', (px + dx + sx * 0.18, py + dy - sy / 2.0 - 0.004, top_z + z_off + sz * 0.58), (sx * 0.34, 0.008, sz * 0.28), label_paper, 0.001, root)
        if badge_mat:
            cube(f'{bname}_Tag', (px + dx - sx * 0.26, py + dy - sy / 2.0 - 0.005, top_z + z_off + sz * 0.72), (0.10, 0.009, 0.10), badge_mat, 0.002, root)

    if box_layout == 'A':
        # Classe A: 2 caixas grandes de alto valor + 1 caixa superior com selo laranja
        add_box(f'{prefix}_Box1', -0.24, 0.0, 0.0, 0.46, 0.84, 0.42, False, orange)
        add_box(f'{prefix}_Box2', 0.25, 0.0, 0.0, 0.46, 0.84, 0.42, True, orange)
        add_box(f'{prefix}_Box3', 0.0, 0.0, 0.42, 0.56, 0.64, 0.30, False, green)
    elif box_layout == 'B':
        # Classe B: 4 caixas médias em 2x2
        add_box(f'{prefix}_Box1', -0.24, -0.22, 0.0, 0.44, 0.40, 0.36, False, teal)
        add_box(f'{prefix}_Box2', 0.24, -0.22, 0.0, 0.44, 0.40, 0.36, True)
        add_box(f'{prefix}_Box3', -0.24, 0.22, 0.0, 0.44, 0.40, 0.36, True)
        add_box(f'{prefix}_Box4', 0.24, 0.22, 0.0, 0.44, 0.40, 0.36, False)
        add_box(f'{prefix}_Box5', -0.18, 0.0, 0.36, 0.44, 0.52, 0.28, True)
    else:
        # Classe C: alta variedade de caixas menores empilhadas
        for ix, dx in enumerate((-0.31, 0.0, 0.31)):
            for iy, dy in enumerate((-0.24, 0.24)):
                add_box(
                    f'{prefix}_Box_{ix}_{iy}',
                    dx,
                    dy,
                    0.0,
                    0.28,
                    0.38,
                    0.28,
                    alt=((ix + iy) % 2 == 1),
                )
        for ix, dx in enumerate((-0.22, 0.22)):
            add_box(f'{prefix}_Top_{ix}', dx, 0.0, 0.28, 0.34, 0.56, 0.24, alt=(ix == 1))

    return root


def build_rack(zone_id, title_top, x_center, y_center, beam_mat, status_mat, layout_type, filled_slots):
    """Constrói um porta-paletes industrial real com 3 níveis, sapatas, travessas e sinalização."""
    root = make_empty(f'{zone_id}_Prateleira', (x_center, y_center, 0.0))
    width = 2.90
    depth = 1.32
    height = 3.25
    hx = width / 2.0
    hy = depth / 2.0

    # 4 colunas verticais + sapatas metálicas
    for sx in (-hx, hx):
        for sy in (-hy, hy):
            cube(f'{zone_id}_Foot_{sx:+.1f}_{sy:+.1f}', (x_center + sx, y_center + sy, 0.12), (0.20, 0.20, 0.08), silver, 0.01, root)
            cube(f'{zone_id}_Upright_{sx:+.1f}_{sy:+.1f}', (x_center + sx, y_center + sy, 0.16 + height / 2.0), (0.11, 0.11, height), steel, 0.015, root)

    # Contraventamento lateral em X (truss real de porta-paletes)
    for sx in (-hx, hx):
        for z0, z1 in ((0.35, 1.30), (1.30, 2.25), (2.25, 3.15)):
            rod(f'{zone_id}_BraceA_{sx:+.1f}_{z0:.1f}', (x_center + sx, y_center - hy, z0), (x_center + sx, y_center + hy, z1), 0.022, silver, root)
            rod(f'{zone_id}_BraceB_{sx:+.1f}_{z0:.1f}', (x_center + sx, y_center + hy, z0), (x_center + sx, y_center - hy, z1), 0.022, silver, root)

    # 3 níveis de longarinas horizontais (frente e fundo) + gradeado metálico
    level_zs = (0.22, 1.24, 2.26)
    for lvl_idx, lz in enumerate(level_zs):
        for sy in (-hy, hy):
            cube(f'{zone_id}_Beam_L{lvl_idx}_{sy:+.1f}', (x_center, y_center + sy, lz), (width, 0.09, 0.13), beam_mat, 0.015, root)
        # Travessas de apoio sob os paletes
        for tx in (-1.05, -0.35, 0.35, 1.05):
            cube(f'{zone_id}_Deck_L{lvl_idx}_{tx:+.1f}', (x_center + tx, y_center, lz + 0.045), (0.07, depth - 0.14, 0.035), silver, 0.005, root)

    # Topo com placa identificadora (estilo machine header do factory.py)
    cube(f'{zone_id}_Header', (x_center, y_center, 3.44), (width + 0.12, depth + 0.08, 0.36), beam_mat, 0.05, root)
    cube(f'{zone_id}_Header_Inset', (x_center, y_center - hy - 0.045, 3.44), (width - 0.45, 0.04, 0.22), light, 0.015, root)
    label_3d(f'{zone_id}_Header_Text', title_top, (x_center, y_center - hy - 0.072, 3.44), 0.155, steel)

    # Torre luminosa de status no topo direito
    cyl(f'{zone_id}_Beacon_Stem', (x_center + hx - 0.18, y_center - hy + 0.22, 3.74), 0.04, 0.24, steel, parent=root)
    cyl(f'{zone_id}_Beacon_Light', (x_center + hx - 0.18, y_center - hy + 0.22, 3.90), 0.075, 0.13, status_mat, parent=root)
    cyl(f'{zone_id}_Beacon_Cap', (x_center + hx - 0.18, y_center - hy + 0.22, 3.98), 0.078, 0.04, steel, parent=root)

    # Paletes nos slots preenchidos: lista de tuplas (level_idx, slot_side: -1 esquerdo / +1 direito)
    for lvl_idx, side in filled_slots:
        px = x_center + side * 0.68
        pz = level_zs[lvl_idx] + 0.065
        pallet_with_boxes(f'{zone_id}_Palete_L{lvl_idx}_{"L" if side < 0 else "R"}', (px, y_center, pz), layout_type, root)

    return root


def build_dock(x_center, y_center):
    """Doca de expedição com faixa zebrada, bolardos e totem de inventário/conferência."""
    root = make_empty('Doca_Expedicao', (x_center, y_center, 0.0))

    # Piso destacado da doca
    cube('Doca_Pad', (x_center, y_center, 0.10), (2.95, 3.35, 0.04), steel, 0.01, root)
    # Faixas amarelas nas bordas da doca
    for sx in (-1.42, 1.42):
        cube(f'Doca_LineX_{sx:+.1f}', (x_center + sx, y_center, 0.125), (0.10, 3.30, 0.012), yellow, 0.002, root)
    for sy in (-1.62, 1.62):
        cube(f'Doca_LineY_{sy:+.1f}', (x_center, y_center + sy, 0.125), (2.90, 0.10, 0.012), yellow, 0.002, root)

    # Portal da doca no fundo
    cube('Doca_Frame_L', (x_center - 1.25, y_center + 1.50, 1.55), (0.20, 0.22, 2.90), steel, 0.02, root)
    cube('Doca_Frame_R', (x_center + 1.25, y_center + 1.50, 1.55), (0.20, 0.22, 2.90), steel, 0.02, root)
    cube('Doca_Header', (x_center, y_center + 1.50, 3.02), (2.75, 0.28, 0.42), teal, 0.045, root)
    cube('Doca_Header_Inset', (x_center, y_center + 1.35, 3.02), (2.10, 0.04, 0.22), light, 0.015, root)
    label_3d('Doca_Header_Text', 'EXPEDIÇÃO', (x_center, y_center + 1.32, 3.02), 0.15, steel)

    # Porta seccional industrial fechada/semi-aberta no fundo da doca
    for slat in range(5):
        cube(f'Doca_Door_{slat}', (x_center, y_center + 1.58, 1.85 + slat * 0.21), (2.25, 0.06, 0.18), light, 0.008, root)

    # 2 bolardos de segurança amarelo/aço na frente da doca
    for idx, (bx, by) in enumerate(((x_center - 1.32, y_center - 1.48), (x_center + 1.32, y_center - 1.48))):
        cyl(f'Doca_Bollard_{idx}', (bx, by, 0.48), 0.085, 0.72, yellow, parent=root)
        cyl(f'Doca_Bollard_Band_{idx}', (bx, by, 0.66), 0.088, 0.12, steel, parent=root)

    # Totem de conferência / inventário rotativo (mesma linguagem do console do factory.py)
    tx, ty = x_center - 1.05, y_center + 0.45
    cube('Totem_Base', (tx, ty, 0.62), (0.36, 0.30, 1.02), steel, 0.03, root)
    cube('Totem_Screen', (tx, ty - 0.16, 0.92), (0.28, 0.03, 0.22), screen, 0.01, root)
    for j in range(3):
        cube(f'Totem_Bar_{j}', (tx - 0.08 + j * 0.08, ty - 0.18, 0.88 + j * 0.03), (0.048, 0.012, 0.05 + j * 0.04), green, 0.002, root)
    cyl('Totem_Light', (tx, ty, 1.22), 0.055, 0.10, green, parent=root)

    # 1 palete Classe A já conferido pronto para embarque na doca
    pallet_with_boxes('Doca_Palete_Pronto', (x_center + 0.30, y_center + 0.45, 0.12), 'A', root)
    return root


def build_forklift(start_loc):
    """Empilhadeira industrial real em miniatura com garfos móveis carregando palete Classe A."""
    root = make_empty('Empilhadeira_Root', start_loc)
    fx, fy, fz = start_loc

    # Corpo / contrapeso laranja segurança (frente aponta para -X, indo da Zona A para a Doca)
    cube('Empilhadeira_Chassi', (fx + 0.10, fy, fz + 0.46), (1.38, 0.92, 0.48), orange, 0.055, root)
    cube('Empilhadeira_Contrapeso', (fx + 0.66, fy, fz + 0.56), (0.34, 0.90, 0.54), steel, 0.06, root)
    cube('Empilhadeira_Faixa', (fx + 0.84, fy, fz + 0.52), (0.03, 0.78, 0.10), yellow, 0.005, root)

    # 4 rodas (pneu borracha + cubo alumínio)
    for wx, wr in ((-0.36, 0.24), (0.48, 0.20)):
        for wy in (-0.49, 0.49):
            cyl(f'Empilhadeira_Pneu_{wx:+.2f}_{wy:+.2f}', (fx + wx, fy + wy, fz + wr), wr, 0.16, rubber, (pi / 2, 0, 0), 24, root)
            cyl(f'Empilhadeira_Aro_{wx:+.2f}_{wy:+.2f}', (fx + wx, fy + wy, fz + wr), wr * 0.52, 0.175, silver, (pi / 2, 0, 0), 20, root)

    # Assento + volante
    cube('Empilhadeira_Assento', (fx + 0.26, fy, fz + 0.82), (0.36, 0.42, 0.12), rubber, 0.02, root)
    cube('Empilhadeira_Encosto', (fx + 0.42, fy, fz + 1.04), (0.10, 0.40, 0.36), rubber, 0.02, root)
    rod('Empilhadeira_ColunaVolante', (fx - 0.18, fy, fz + 0.68), (fx - 0.02, fy, fz + 1.02), 0.032, steel, root)
    cyl('Empilhadeira_Volante', (fx - 0.02, fy, fz + 1.04), 0.14, 0.035, rubber, (0, 0.45, 0), 20, root)

    # Gaiola de proteção (ROPS) + farol giroflex âmbar
    for rx in (-0.30, 0.52):
        for ry in (-0.39, 0.39):
            cube(f'Empilhadeira_Pilar_{rx:+.2f}_{ry:+.2f}', (fx + rx, fy + ry, fz + 1.18), (0.06, 0.06, 1.02), steel, 0.01, root)
    cube('Empilhadeira_Teto', (fx + 0.11, fy, fz + 1.70), (0.92, 0.86, 0.06), steel, 0.015, root)
    cyl('Empilhadeira_Giroflex', (fx + 0.42, fy, fz + 1.80), 0.065, 0.13, amber, parent=root)

    # Mastro frontal (lado -X)
    for my in (-0.28, 0.28):
        cube(f'Empilhadeira_Mastro_{my:+.2f}', (fx - 0.62, fy + my, fz + 1.12), (0.10, 0.09, 1.88), steel, 0.012, root)
    cube('Empilhadeira_Mastro_Topo', (fx - 0.62, fy, fz + 2.02), (0.10, 0.66, 0.08), steel, 0.01, root)
    cyl('Empilhadeira_Cilindro', (fx - 0.58, fy, fz + 0.96), 0.055, 1.38, silver, parent=root)

    # Carro de garfos (filho animado no eixo Z) + palete Classe A carregado
    forks = make_empty('Empilhadeira_Garfos_Root', (fx - 0.68, fy, fz + 0.32))
    forks.parent = root
    forks.matrix_parent_inverse = root.matrix_world.inverted()

    cube('Empilhadeira_GradeGarfos', (fx - 0.70, fy, fz + 0.54), (0.07, 0.82, 0.48), steel, 0.01, forks)
    for gy in (-0.24, 0.24):
        cube(f'Empilhadeira_Garfo_{gy:+.2f}', (fx - 1.24, fy + gy, fz + 0.31), (1.06, 0.10, 0.045), silver, 0.006, forks)

    # Palete Classe A transportado sobre os garfos
    pallet_with_boxes('Palete_A_Movel', (fx - 1.28, fy, fz + 0.335), 'A', forks)

    return root, forks


# ============================================================================
# MONTAGEM DA CENA DO DEPÓSITO ABC
# ============================================================================

# 1) Base elevada chanfrada + piso de concreto (mesmo padrão do factory.py)
cube('Warehouse_Foundation', (0.0, 0.15, -0.14), (16.4, 6.2, 0.42), base_mat, 0.08)
cube('Warehouse_Floor', (0.0, 0.15, 0.04), (15.9, 5.7, 0.12), floor_mat, 0.03)

# 2) Faixas amarelas do corredor frontal da empilhadeira
cube('Aisle_Line_Front', (1.75, -1.60, 0.106), (11.6, 0.09, 0.012), yellow, 0.002)
cube('Aisle_Line_Back', (1.75, -0.12, 0.106), (11.6, 0.09, 0.012), yellow, 0.002)
# Faixas divisórias entre Zona A / B / C no piso
for div_x in (0.15, 3.65):
    cube(f'Zone_Divider_{div_x:.2f}', (div_x, 1.30, 0.106), (0.08, 2.75, 0.012), yellow, 0.002)

# 3) Doca de Expedição (extrema esquerda)
build_dock(-5.85, 0.65)

# 4) 3 Porta-Paletes Reais (Zona A, Zona B, Zona C) alinhados ao fundo do corredor
# Zona A (x=-1.60): mais próxima da doca, travessas laranja, status âmbar (contagem semanal)
build_rack(
    'ZonaA',
    'ZONA A · ALTO GIRO',
    -1.60,
    1.55,
    orange,
    amber,
    'A',
    filled_slots=[(0, 1), (1, -1), (1, 1), (2, -1), (2, 1)],  # slot (0, -1) recém-retirado pela empilhadeira!
)

# Zona B (x=1.90): corredor central, travessas azul-petróleo, status verde (contagem mensal)
build_rack(
    'ZonaB',
    'ZONA B · GIRO MÉDIO',
    1.90,
    1.55,
    teal,
    green,
    'B',
    filled_slots=[(0, -1), (0, 1), (1, -1), (1, 1), (2, -1), (2, 1)],
)

# Zona C (x=5.40): fundo/direita, travessas aço escuro/prata, estoque de reserva (contagem trimestral)
build_rack(
    'ZonaC',
    'ZONA C · BAIXO GIRO',
    5.40,
    1.55,
    steel,
    white,
    'C',
    filled_slots=[(0, -1), (0, 1), (1, -1), (1, 1), (2, -1), (2, 1)],
)

# 5) Empilhadeira animada no corredor frontal levando palete da Zona A -> Doca de Expedição
forklift_root, forklift_forks = build_forklift((-1.25, -0.68, 0.10))

# Keyframes suaves (144 frames = 6s a 24fps):
# Frame 1: saindo da Zona A (-1.05) com garfos elevados um pouco
# Frame 48 (still heroico): meio do corredor (-2.25) levando palete Classe A para a Doca
# Frame 84: chegando na Doca (-3.25) e abaixando garfos
# Frame 108: breve pausa na entrega
# Frame 144: retorno suave à posição inicial (-1.05)
fk_positions = [
    (1, -1.05),
    (48, -2.25),
    (84, -3.20),
    (104, -3.20),
    (144, -1.05),
]
for f, x_pos in fk_positions:
    forklift_root.location.x = x_pos
    forklift_root.keyframe_insert(data_path='location', index=0, frame=f)

fork_heights = [
    (1, 0.42),
    (48, 0.36),
    (84, 0.18),
    (104, 0.18),
    (144, 0.42),
]
for f, z_h in fork_heights:
    forklift_forks.location.z = z_h
    forklift_forks.keyframe_insert(data_path='location', index=2, frame=f)

# 6) Placas frontais chanfradas (mesma geometria e tipografia do factory.py)
plate('Plate_Doca', -5.85, -2.28, 'DOCA', 'Expedição', width=2.05)
plate('Plate_ZonaA', -1.60, -2.28, '01 Zona A', '20% itens · 80% valor', width=2.65)
plate('Plate_ZonaB', 1.90, -2.28, '02 Zona B', '30% itens · 15% valor', width=2.65)
plate('Plate_ZonaC', 5.40, -2.28, '03 Zona C', '50% itens · 5% valor', width=2.65)

# 7) Chão de estúdio + Iluminação 3 pontos + Câmera Ortográfica (idênticos ao factory.py)
cube('Studio_Floor', (0.0, 0.0, -0.44), (200.0, 200.0, 0.18), studio_mat, 0.0)


def add_area_light(name, loc, power, colour, size, target=(0, 0, 0.8)):
    bpy.ops.object.light_add(type='AREA', location=loc)
    o = bpy.context.object
    o.name = name
    o.data.energy = power
    o.data.color = colour
    o.data.shape = 'DISK'
    o.data.size = size
    o.rotation_euler = (Vector(target) - o.location).to_track_quat('-Z', 'Y').to_euler()
    return o


add_area_light('Large_Softbox', (-5.0, -8.5, 11.5), 2800, (1.0, 0.90, 0.78), 9.0)
add_area_light('Cool_Overhead', (4.0, 5.0, 9.5), 3100, (0.70, 0.89, 1.0), 7.0)
add_area_light('Front_Fill', (5.0, -7.5, 6.2), 1300, (0.75, 0.90, 1.0), 7.0)

bpy.ops.object.camera_add(location=(2.6, -18.5, 11.2))
cam = bpy.context.object
cam.name = 'Studio_Camera'
cam.rotation_euler = (Vector((-0.15, 0.10, 1.25)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 18.2
S.camera = cam

# Salva .blend fonte
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'medusa-deposito-abc.blend'))

# Exporta GLB limpo SEM Draco (100% compativel com GLTFLoader local sem CDN; comprimido via gzip estatico)
bpy.ops.object.select_all(action='DESELECT')
for o in S.objects:
    if o.type in ('MESH', 'EMPTY') and o.name != 'Studio_Floor':
        o.select_set(True)
glb_path = os.path.join(OUT, 'medusa-deposito-abc.glb')
bpy.ops.export_scene.gltf(
    filepath=glb_path,
    export_format='GLB',
    use_selection=True,
    export_animations=True,
    export_apply=True,
    export_draco_mesh_compression_enable=False,
)

# Gera tambem .glb.gz estatico para transferencia web leve sem decoder externo
import gzip
with open(glb_path, 'rb') as f_in, gzip.open(glb_path + '.gz', 'wb', compresslevel=9) as f_out:
    f_out.write(f_in.read())

if MODE != 'glb':
    # Render still heroico (frame 48) em WebP (1400x680)
    S.frame_set(48)
    S.render.image_settings.file_format = 'WEBP'
    S.render.image_settings.quality = 86
    S.render.filepath = os.path.join(OUT, 'medusa-deposito-abc.webp')
    bpy.ops.render.render(write_still=True)

if MODE == 'all':
    # Vídeo WebM ~6s (144 frames @ 24fps, 960x466 em Cycles 20 samples + denoise para ficar leve e fiel)
    S.cycles.samples = 20
    S.cycles.use_denoising = True
    S.render.resolution_x = 960
    S.render.resolution_y = 466
    S.render.image_settings.file_format = 'FFMPEG'
    S.render.ffmpeg.format = 'WEBM'
    S.render.ffmpeg.codec = 'WEBM'
    S.render.ffmpeg.constant_rate_factor = 'MEDIUM'
    S.render.ffmpeg.audio_codec = 'NONE'
    S.render.filepath = os.path.join(OUT, 'medusa-deposito-abc.webm')
    bpy.ops.render.render(animation=True)

print('WAREHOUSE_ABC_DONE', OUT, MODE)
